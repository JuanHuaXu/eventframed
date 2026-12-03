package nativewitness

import (
	"context"
	"errors"
	"math"
	"time"

	"github.com/JuanHuaXu/eventframed/internal/model"
	"github.com/JuanHuaXu/eventframed/internal/store"
)

const dim = 16

type backend interface {
	Search(context.Context, string, []float32, time.Time, int) ([]store.SearchResult, error)
	Snapshot(context.Context) model.Snapshot
}

type projection uint8

const (
	ids projection = iota + 1
	similarities
	availability
	priorities
)

type request struct {
	tenant   string
	asOf     time.Time
	limit    int
	vector   [dim]float32
	snapshot model.Snapshot
	project  projection
}

type key struct {
	tenant   string
	cutoff   time.Time
	limit    int
	snapshot model.Snapshot
	vector   [dim]uint32
}

type answer struct {
	IDs    []string  `json:"ids,omitempty"`
	Values []float64 `json:"values,omitempty"`
	Times  []string  `json:"times,omitempty"`
}

type counters struct {
	Calls    int   `json:"calls"`
	NativeNS int64 `json:"native_ns"`
}

var errScope = errors.New("invalid witness scope")

func readBatch(ctx context.Context, db backend, pinned model.Snapshot, requests []request, group bool) ([]answer, counters, error) {
	var c counters
	if len(requests) == 0 || len(requests) > 64 {
		return nil, c, errScope
	}
	if err := ctx.Err(); err != nil {
		return nil, c, err
	}
	if db.Snapshot(ctx) != pinned {
		return nil, c, store.ErrStaleSnapshot
	}
	var memo map[key][]store.SearchResult
	if group {
		memo = make(map[key][]store.SearchResult, len(requests))
	}
	out := make([]answer, 0, len(requests))
	for _, q := range requests {
		if err := ctx.Err(); err != nil {
			return nil, c, err
		}
		if q.snapshot != pinned || q.tenant == "" || q.asOf.IsZero() || q.limit < 1 || q.limit > 32 || q.project < ids || q.project > priorities {
			return nil, c, errScope
		}
		k := key{tenant: q.tenant, cutoff: q.asOf.UTC(), limit: q.limit, snapshot: q.snapshot}
		nonzero := false
		for j, x := range q.vector {
			if math.IsNaN(float64(x)) || math.IsInf(float64(x), 0) {
				return nil, c, errScope
			}
			nonzero = nonzero || x != 0
			k.vector[j] = math.Float32bits(x)
		}
		if !nonzero {
			return nil, c, errScope
		}
		rows, ok := memo[k]
		if !ok {
			start := time.Now()
			var err error
			rows, err = db.Search(ctx, q.tenant, q.vector[:], k.cutoff, q.limit)
			c.NativeNS += time.Since(start).Nanoseconds()
			c.Calls++
			if err != nil {
				return nil, c, err
			}
			if len(rows) > q.limit {
				return nil, c, errScope
			}
			for _, r := range rows {
				if r.Event.ID == "" || r.Event.TenantID != q.tenant || r.Event.AvailableAt.IsZero() || r.Event.AvailableAt.After(k.cutoff) ||
					math.IsNaN(r.Similarity) || math.IsInf(r.Similarity, 0) ||
					math.IsNaN(r.Event.Priority) || math.IsInf(r.Event.Priority, 0) {
					return nil, c, errScope
				}
			}
			if group {
				memo[k] = rows
			}
		}
		a := answer{}
		for _, row := range rows {
			switch q.project {
			case ids:
				a.IDs = append(a.IDs, row.Event.ID)
			case similarities:
				a.Values = append(a.Values, row.Similarity)
			case availability:
				a.Times = append(a.Times, row.Event.AvailableAt.UTC().Format(time.RFC3339Nano))
			case priorities:
				a.Values = append(a.Values, row.Event.Priority)
			}
		}
		out = append(out, a)
	}
	if err := ctx.Err(); err != nil {
		return nil, c, err
	}
	if db.Snapshot(ctx) != pinned {
		return nil, c, store.ErrStaleSnapshot
	}
	return out, c, nil
}

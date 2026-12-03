package pinnedaudit

import (
	"context"
	"errors"
	"fmt"
	"math"
	"sort"
	"strconv"
	"time"

	libra "github.com/xDarkicex/libravdb/libravdb"
)

const width = 4

type dataRow struct {
	id string
	at int
	v  [width]float32
}
type query struct {
	lsn    uint64
	col    int
	cutoff int
	v      [width]float32
	limit  int
	what   uint8
}
type rankKey struct {
	col, cutoff, limit int
	vec                [width]uint32
}
type rank struct {
	id   string
	dist float64
	at   int
}
type answer struct {
	ids   []string
	times []int
	dists []float64
}
type measures struct {
	Scans int   `json:"scans"`
	PinNS int64 `json:"pin_ns"`
}

func own(ctx context.Context, c *libra.Collection, lsn uint64) ([]dataRow, error) {
	rows := make([]dataRow, 0, 192)
	var reject error
	if err := c.ListVisibleAtLSN(ctx, lsn, func(r *libra.Record) bool {
		if e := ctx.Err(); e != nil {
			reject = e
			return false
		}
		stamp, ok := r.Metadata["stamp"].(string)
		at, err := strconv.Atoi(stamp)
		if !ok || err != nil || at < 0 || r.ID == "" || len(r.Vector) != width || len(rows) == 192 {
			reject = errors.New("historical row outside admitted shape or capacity")
			return false
		}
		var v [width]float32
		for j, x := range r.Vector {
			if math.IsNaN(float64(x)) || math.IsInf(float64(x), 0) {
				reject = errors.New("nonfinite stored coordinate")
				return false
			}
			v[j] = x
		}
		rows = append(rows, dataRow{r.ID, at, v})
		return true
	}); err != nil {
		return nil, err
	}
	if reject != nil {
		return nil, reject
	}
	return rows, ctx.Err()
}

func ranked(rows []dataRow, q query) []rank {
	x := make([]rank, 0, len(rows))
	for _, r := range rows {
		if r.at > q.cutoff {
			continue
		}
		var dist float64
		for i, a := range r.v {
			d := float64(a) - float64(q.v[i])
			dist += d * d
		}
		x = append(x, rank{r.id, dist, r.at})
	}
	sort.Slice(x, func(i, j int) bool {
		if x[i].dist == x[j].dist {
			return x[i].id < x[j].id
		}
		return x[i].dist < x[j].dist
	})
	return x[:min(q.limit, len(x))]
}
func projection(rows []rank, what uint8) answer {
	var a answer
	for _, r := range rows {
		switch what {
		case 0:
			a.ids = append(a.ids, r.id)
		case 1:
			a.times = append(a.times, r.at)
		case 2:
			a.dists = append(a.dists, r.dist)
		}
	}
	return a
}

func batch(ctx context.Context, db *libra.Database, cols [2]*libra.Collection, lsn uint64, qs []query, mode string) ([]answer, measures, error) {
	var m measures
	if len(qs) == 0 || len(qs) > 12 || lsn == 0 || mode != "separate" && mode != "exact" && mode != "owned" {
		return nil, m, errors.New("invalid historical batch")
	}
	keys := make([]rankKey, len(qs))
	for i, q := range qs {
		if q.lsn != lsn || q.col < 0 || q.col >= len(cols) || q.cutoff < 0 || q.limit < 1 || q.limit > 8 || q.what > 2 {
			return nil, m, errors.New("incompatible historical scope")
		}
		k := rankKey{col: q.col, cutoff: q.cutoff, limit: q.limit}
		for j, x := range q.v {
			if math.IsNaN(float64(x)) || math.IsInf(float64(x), 0) {
				return nil, m, errors.New("nonfinite query")
			}
			k.vec[j] = math.Float32bits(x)
		}
		keys[i] = k
	}
	if err := ctx.Err(); err != nil {
		return nil, m, err
	}
	pin, err := db.SnapshotAtLSN(ctx, lsn)
	if err != nil {
		return nil, m, err
	}
	start := time.Now()
	closePin := func() {
		if m.PinNS == 0 {
			pin.Close()
			m.PinNS = max(1, time.Since(start).Nanoseconds())
		}
	}
	defer closePin()
	if pin.LSN != lsn {
		return nil, m, errors.New("snapshot resolution changed")
	}
	fetch := func(i int) ([]dataRow, error) { m.Scans++; return own(ctx, cols[i], lsn) }
	blocks := map[int][]dataRow{}
	if mode == "owned" {
		for _, q := range qs {
			if _, ok := blocks[q.col]; !ok {
				rows, err := fetch(q.col)
				if err != nil {
					closePin()
					return nil, m, err
				}
				blocks[q.col] = rows
			}
		}
		closePin()
	}
	memo := map[rankKey][]rank{}
	out := make([]answer, len(qs))
	for i, q := range qs {
		if err := ctx.Err(); err != nil {
			closePin()
			return nil, m, err
		}
		hits, ok := memo[keys[i]]
		if !ok {
			rows, exists := blocks[q.col]
			if !exists {
				var err error
				rows, err = fetch(q.col)
				if err != nil {
					closePin()
					return nil, m, fmt.Errorf("scan: %w", err)
				}
			}
			hits = ranked(rows, q)
			if mode != "separate" {
				memo[keys[i]] = hits
			}
		}
		out[i] = projection(hits, q.what)
	}
	closePin()
	if err := ctx.Err(); err != nil {
		return nil, m, err
	}
	return out, m, nil
}

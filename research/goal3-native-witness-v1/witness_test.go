package nativewitness

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"math/rand/v2"
	"path/filepath"
	"reflect"
	"testing"
	"time"

	"github.com/JuanHuaXu/eventframed/internal/model"
	"github.com/JuanHuaXu/eventframed/internal/store"
	"github.com/JuanHuaXu/eventframed/internal/store/libravdbstore"
	"github.com/JuanHuaXu/eventframed/internal/testutil"
)

type fake struct {
	snap model.Snapshot
	run  func(*fake, string, time.Time) ([]store.SearchResult, error)
}

func (f *fake) Snapshot(context.Context) model.Snapshot { return f.snap }
func (f *fake) Search(_ context.Context, tenant string, _ []float32, at time.Time, _ int) ([]store.SearchResult, error) {
	return f.run(f, tenant, at)
}

func TestScopeAndFailClosed(t *testing.T) {
	ctx := context.Background()
	q := request{tenant: "A", asOf: time.Unix(1000, 0), limit: 4, vector: [dim]float32{1}, project: ids}
	f := &fake{run: func(_ *fake, tenant string, cut time.Time) ([]store.SearchResult, error) {
		return []store.SearchResult{{Event: model.Event{ID: "x", TenantID: tenant, AvailableAt: cut}}}, nil
	}}
	b := []request{q, q, q, q, q, q, q}
	b[1].project = availability
	b[2].tenant = "B"
	b[3].asOf = q.asOf.Add(-time.Second)
	b[4].limit = 5
	b[5].vector[1] = math.Float32frombits(1 << 31)
	b[6].vector[2] = 2
	got, c, e := readBatch(ctx, f, q.snapshot, b, true)
	if e != nil || c.Calls != 6 || len(got) != 7 || len(got[1].IDs) != 0 || len(got[1].Times) != 1 {
		t.Fatalf("scope merging: rows=%+v calls=%d err=%v", got, c.Calls, e)
	}
	fault := errors.New("deliberate backend failure")
	for _, tc := range []struct {
		name string
		run  func(*fake, string, time.Time) ([]store.SearchResult, error)
		want error
	}{
		{"motion", func(f *fake, _ string, _ time.Time) ([]store.SearchResult, error) {
			f.snap.RuntimeVersion++
			return nil, nil
		}, store.ErrStaleSnapshot},
		{"tenant", func(_ *fake, _ string, cut time.Time) ([]store.SearchResult, error) {
			return []store.SearchResult{{Event: model.Event{ID: "bad", TenantID: "Z", AvailableAt: cut}}}, nil
		}, errScope},
		{"future", func(_ *fake, a string, cut time.Time) ([]store.SearchResult, error) {
			return []store.SearchResult{{Event: model.Event{ID: "bad", TenantID: a, AvailableAt: cut.Add(time.Second)}}}, nil
		}, errScope},
		{"failure", func(_ *fake, _ string, _ time.Time) ([]store.SearchResult, error) { return nil, fault }, fault},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got, _, e := readBatch(ctx, &fake{run: tc.run}, q.snapshot, []request{q, q}, true)
			if !errors.Is(e, tc.want) || got != nil {
				t.Fatalf("got=%+v err=%v", got, e)
			}
		})
	}
	wrong := q
	wrong.snapshot.RuntimeVersion++
	if got, _, e := readBatch(ctx, f, q.snapshot, []request{q, wrong}, true); !errors.Is(e, errScope) || got != nil {
		t.Fatal("wrong snapshot accepted")
	}
	wrong = q
	wrong.project = 99
	if got, _, e := readBatch(ctx, f, q.snapshot, []request{q, wrong}, true); !errors.Is(e, errScope) || got != nil {
		t.Fatal("wrong projection accepted")
	}
	cancelled, cancel := context.WithCancel(ctx)
	cancel()
	if got, _, e := readBatch(cancelled, f, q.snapshot, []request{q, q}, true); !errors.Is(e, context.Canceled) || got != nil {
		t.Fatal("cancelled batch published")
	}
}

type batchMetric struct {
	ElapsedNS int64    `json:"elapsed_ns"`
	Counter   counters `json:"counter"`
}

func vector(r *rand.Rand) [dim]float32 {
	var v [dim]float32
	for i := range v {
		v[i] = float32(r.Float64()*2 - 1)
	}
	return v
}

func queries(base time.Time, pinned model.Snapshot, dup int, seed uint64) []request {
	r := rand.New(rand.NewPCG(seed, 0x4008))
	out := make([]request, 0, 48)
	var v [dim]float32
	for i := 0; i < 48/dup; i++ {
		if i%4 == 0 {
			v = vector(r)
		}
		tenant := []string{"A", "B"}[i%2]
		cut := base.Add(time.Duration(40+(i/2)%2*160) * time.Second)
		for j := 0; j < dup; j++ {
			out = append(out, request{tenant: tenant, asOf: cut, limit: []int{8, 12, 16}[(i/4)%3],
				vector: v, snapshot: pinned, project: projection(1 + (i+j)%4)})
		}
	}
	return out
}

func TestNativeWitnessReplay(t *testing.T) {
	ctx := context.Background()
	base := time.Date(2025, 1, 1, 0, 0, 0, 0, time.UTC)
	for _, n := range []int{96, 768} {
		for _, seed := range []uint64{98317, 271993} {
			t.Run(fmt.Sprintf("%d/%d", n, seed), func(t *testing.T) {
				cfg := libravdbstore.Config{Path: filepath.Join(t.TempDir(), "witness.libra"), Dimension: dim,
					Quantization: "none", MemoryMapping: true, EmbeddingModel: "synthetic-witness:d16"}
				first, e := libravdbstore.Open(cfg)
				if e != nil {
					t.Fatal(e)
				}
				defer func() {
					if first != nil {
						_ = first.Close()
					}
				}()
				r := rand.New(rand.NewPCG(seed, 4408))
				for _, tenant := range []string{"A", "B"} {
					for i := 0; i < n; i++ {
						id := fmt.Sprintf("event-%05d", i)
						event := testutil.Event(id, "synthetic event "+id, base.Add(time.Duration(i%240)*time.Second))
						event.TenantID = tenant
						event.Priority = float64(i%13) / 12
						v := vector(r)
						if _, e = first.Put(ctx, event, v[:], tenant+"/"+id); e != nil {
							t.Fatal(e)
						}
					}
				}
				pinned := first.Snapshot(ctx)
				if e = first.Close(); e != nil {
					t.Fatal(e)
				}
				first = nil
				reopened, e := libravdbstore.Open(cfg)
				if e != nil {
					t.Fatal(e)
				}
				defer reopened.Close()
				if reopened.Snapshot(ctx) != pinned {
					t.Fatal("reopen changed snapshot")
				}
				for _, dup := range []int{1, 2, 4} {
					qs := queries(base, pinned, dup, seed)
					want, _, e := readBatch(ctx, reopened, pinned, qs, false)
					if e != nil {
						t.Fatal(e)
					}
					for _, x := range want {
						if len(x.IDs)+len(x.Times)+len(x.Values) == 0 {
							t.Fatal("empty benchmark projection")
						}
					}
					if got, _, e := readBatch(ctx, reopened, pinned, qs, true); e != nil || !reflect.DeepEqual(want, got) {
						t.Fatalf("warm mismatch %v", e)
					}
					b, _ := json.Marshal(want)
					record := map[string]any{"n": n, "seed": seed, "dup": dup, "projections": len(want), "digest": fmt.Sprintf("%x", sha256.Sum256(b))}
					var direct, grouped []batchMetric
					for rep := 0; rep < 7; rep++ {
						for j := 0; j < 2; j++ {
							on := (j+rep)%2 == 1
							start := time.Now()
							got, c, e := readBatch(ctx, reopened, pinned, qs, on)
							metric := batchMetric{time.Since(start).Nanoseconds(), c}
							if e != nil || !reflect.DeepEqual(want, got) {
								t.Fatalf("projection drift dup=%d rep=%d grouped=%t err=%v", dup, rep, on, e)
							}
							if on {
								grouped = append(grouped, metric)
							} else {
								direct = append(direct, metric)
							}
						}
					}
					record["direct"] = direct
					record["grouped"] = grouped
					jsonRow, e := json.Marshal(record)
					if e != nil {
						t.Fatal(e)
					}
					fmt.Printf("NATIVE_WITNESS %s\n", jsonRow)
				}
			})
		}
	}
}

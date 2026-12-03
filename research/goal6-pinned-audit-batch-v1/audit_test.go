package pinnedaudit

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"math/rand/v2"
	"path/filepath"
	"reflect"
	"slices"
	"strconv"
	"sync"
	"testing"
	"time"

	libra "github.com/xDarkicex/libravdb/libravdb"
)

type change struct {
	lsn    uint64
	col    int
	row    dataRow
	remove bool
}
type result struct {
	NS       int64    `json:"ns"`
	Elapsed  int64    `json:"work_ns,omitempty"`
	LSN      uint64   `json:"lsn,omitempty"`
	Measures measures `json:"measures,omitempty"`
	err      error
	witness  []answer
	qs       []query
}

func fixture(t *testing.T, seed uint64) (*libra.Database, [2]*libra.Collection, [2]map[string]dataRow) {
	t.Helper()
	ctx := context.Background()
	db, e := libra.Open(libra.WithStoragePath(filepath.Join(t.TempDir(), "audit.db")), libra.WithMetrics(false))
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(func() {
		if e := db.Close(); e != nil {
			t.Error(e)
		}
	})
	var cols [2]*libra.Collection
	var state [2]map[string]dataRow
	rng := rand.New(rand.NewPCG(seed, 768))
	for i := range cols {
		col, e := db.CreateCollection(ctx, fmt.Sprintf("audit_%d", i), libra.WithDimension(width), libra.WithMetric(libra.L2Distance),
			libra.WithMetadataSchema(libra.MetadataSchema{"stamp": libra.StringField}))
		if e != nil {
			t.Fatal(e)
		}
		cols[i] = col
		state[i] = map[string]dataRow{}
		for j := 0; j < 100; j++ {
			row := dataRow{fmt.Sprintf("base-%03d", j), j, [width]float32{rng.Float32(), rng.Float32(), rng.Float32(), rng.Float32()}}
			if e = col.Insert(ctx, row.id, row.v[:], map[string]any{"stamp": strconv.Itoa(row.at)}); e != nil {
				t.Fatal(e)
			}
			state[i][row.id] = row
		}
	}
	return db, cols, state
}

func selected(state map[string]dataRow, q query) answer {
	var out answer
	scores := map[string]float64{}
	for id, x := range state {
		if x.at <= q.cutoff {
			s := 0.0
			for i, y := range x.v {
				s += math.Pow(float64(y)-float64(q.v[i]), 2)
			}
			scores[id] = s
		}
	}
	for i := 0; i < q.limit && len(scores) > 0; i++ {
		found, distance := "", math.Inf(1)
		for k, v := range scores {
			if v < distance || v == distance && k < found {
				found, distance = k, v
			}
		}
		delete(scores, found)
		switch q.what {
		case 0:
			out.ids = append(out.ids, found)
		case 1:
			out.times = append(out.times, state[found].at)
		case 2:
			out.dists = append(out.dists, distance)
		}
	}
	return out
}

func TestPinnedIntegrity(t *testing.T) {
	ctx := context.Background()
	db, cols, seed := fixture(t, 104)
	pinned, e := db.LatestCommitLSN(ctx)
	if e != nil {
		t.Fatal(e)
	}
	if e = cols[0].Delete(ctx, "base-000"); e != nil {
		t.Fatal(e)
	}
	after, e := db.LatestCommitLSN(ctx)
	if e != nil || after <= pinned {
		t.Fatalf("delete commit %d %v", after, e)
	}
	q := query{lsn: pinned, col: 0, cutoff: 0, v: seed[0]["base-000"].v, limit: 1, what: 0}
	x, _, e := batch(ctx, db, cols, pinned, []query{q}, "owned")
	if e != nil || !reflect.DeepEqual(x, []answer{{ids: []string{"base-000"}}}) {
		t.Fatalf("old view %v %v", x, e)
	}
	if out, _, e := batch(ctx, db, cols, after, []query{q}, "owned"); e == nil || out != nil {
		t.Fatal("mixed generation admitted")
	}
	q.lsn = after
	if out, _, e := batch(ctx, db, cols, after, []query{q}, "owned"); e != nil || len(out) != 1 || len(out[0].ids) != 0 {
		t.Fatalf("new view %v %v", out, e)
	}
	ctx, cancel := context.WithCancel(ctx)
	cancel()
	if out, _, e := batch(ctx, db, cols, after, []query{q}, "owned"); e == nil || out != nil {
		t.Fatal("cancelled plan admitted")
	}
}

func TestPinnedCapacityAndInvalidRow(t *testing.T) {
	ctx := context.Background()
	db, cols, _ := fixture(t, 692)
	v := []float32{.33, .4, .5, .6}
	if e := cols[1].Insert(ctx, "bad-stamp", v, map[string]any{"stamp": "not-a-tick"}); e != nil {
		t.Fatal(e)
	}
	for i := 0; i < 93; i++ {
		if e := cols[0].Insert(ctx, fmt.Sprintf("overflow-%d", i), v, map[string]any{"stamp": "50"}); e != nil {
			t.Fatal(e)
		}
	}
	lsn, e := db.LatestCommitLSN(ctx)
	if e != nil {
		t.Fatal(e)
	}
	for _, mode := range []string{"separate", "exact", "owned"} {
		for _, col := range []int{0, 1} {
			q := query{lsn: lsn, col: col, cutoff: 0, v: [width]float32{1}, limit: 1}
			got, _, e := batch(ctx, db, cols, lsn, []query{q}, mode)
			if e == nil || got != nil {
				t.Fatalf("mode %s collection %d did not fail closed: %v %v", mode, col, got, e)
			}
		}
	}
	stat, e := db.TemporalStats(ctx)
	if e != nil || stat.ActiveLeaseCount != 0 {
		t.Fatalf("failed batch leaked pin: %+v %v", stat, e)
	}
}

func scope(lsn uint64, tick int, shape string) []query {
	out := make([]query, 12)
	for i := range out {
		j := i
		if shape == "dense" {
			j = i % 4
		}
		out[i] = query{lsn: lsn, col: j % 2, cutoff: 28 + (j/2)%3*55,
			v: [width]float32{float32(j+1) / 17, float32(tick+1) / 17, .25, .6}, limit: 4 + j%3, what: uint8(i / 4)}
	}
	return out
}

func TestLoadedPinnedAudit(t *testing.T) {
	for _, shape := range []string{"sparse", "dense"} {
		for _, seed := range []uint64{3125, 83123} {
			order := []string{"separate", "exact", "owned"}
			if seed == 83123 {
				slices.Reverse(order)
			}
			for _, mode := range order {
				t.Run(fmt.Sprintf("%s/%d/%s", shape, seed, mode), func(t *testing.T) {
					runWave(t, shape, seed, mode)
				})
			}
		}
	}
}

func runWave(t *testing.T, shape string, seed uint64, mode string) {
	ctx, cancel := context.WithTimeout(context.Background(), 12*time.Second)
	defer cancel()
	db, cols, state := fixture(t, seed)
	t0 := time.Now().Add(30 * time.Millisecond)
	writes := make([]result, 40)
	reads := make([]result, 100)
	audits := make([]result, 12)
	history := make([]change, len(writes))
	var wg sync.WaitGroup
	wg.Add(3)
	go func() {
		defer wg.Done()
		for i := range writes {
			offer := t0.Add(time.Duration(i) * 25 * time.Millisecond)
			time.Sleep(time.Until(offer))
			col := i % 2
			rm := i%4 < 2
			row := dataRow{fmt.Sprintf("new-%03d", i), 75 + i, [width]float32{.03, float32(i+1) / 40, .625, .6}}
			var e error
			if rm {
				row.id = fmt.Sprintf("base-%03d", i/4)
				e = cols[col].Delete(ctx, row.id)
			} else {
				e = cols[col].Insert(ctx, row.id, row.v[:], map[string]any{"stamp": strconv.Itoa(row.at)})
			}
			elapsed := time.Since(offer).Nanoseconds()
			lsn := uint64(0)
			if e == nil {
				lsn, e = db.LatestCommitLSN(ctx)
			}
			writes[i] = result{NS: elapsed, LSN: lsn, err: e}
			history[i] = change{lsn, col, row, rm}
		}
	}()
	go func() {
		defer wg.Done()
		var pending sync.WaitGroup
		for i := range reads {
			offer := t0.Add(time.Duration(i)*10*time.Millisecond + time.Millisecond*2)
			time.Sleep(time.Until(offer))
			pending.Add(1)
			go func() {
				defer pending.Done()
				x, e := cols[i%2].Search(ctx, []float32{float32(i%13) / 13, .6, .2, .8}, 8)
				if e == nil && (x == nil || len(x.Results) != 8) {
					e = fmt.Errorf("short native foreground result")
				}
				reads[i] = result{NS: time.Since(offer).Nanoseconds(), err: e}
			}()
		}
		pending.Wait()
	}()
	go func() {
		defer wg.Done()
		var pending sync.WaitGroup
		for i := range audits {
			offer := t0.Add(time.Duration(i)*time.Second/12 + time.Millisecond*5)
			time.Sleep(time.Until(offer))
			pending.Add(1)
			go func() {
				defer pending.Done()
				start := time.Now()
				lsn, e := db.LatestCommitLSN(ctx)
				q := scope(lsn, i, shape)
				var got []answer
				var m measures
				if e == nil {
					got, m, e = batch(ctx, db, cols, lsn, q, mode)
				}
				audits[i] = result{NS: time.Since(offer).Nanoseconds(), Elapsed: time.Since(start).Nanoseconds(), LSN: lsn, Measures: m, err: e, witness: got, qs: q}
			}()
		}
		pending.Wait()
	}()
	wg.Wait()
	prev := uint64(0)
	for _, x := range writes {
		if x.err != nil || x.LSN <= prev {
			t.Fatalf("write not accounted: %v lsn=%d", x.err, x.LSN)
		}
		prev = x.LSN
	}
	for _, x := range reads {
		if x.err != nil {
			t.Fatal(x.err)
		}
	}
	for _, x := range audits {
		if x.err != nil || len(x.witness) != 12 {
			t.Fatalf("audit failed: %v", x.err)
		}
		view := [2]map[string]dataRow{{}, {}}
		for col := range view {
			for k, v := range state[col] {
				view[col][k] = v
			}
		}
		for _, h := range history {
			if h.lsn > x.LSN {
				break
			}
			if h.remove {
				delete(view[h.col], h.row.id)
			} else {
				view[h.col][h.row.id] = h.row
			}
		}
		for i, q := range x.qs {
			if want := selected(view[q.col], q); !reflect.DeepEqual(x.witness[i], want) {
				t.Fatalf("historical projection mismatch lsn=%d q=%+v got=%+v want=%+v", x.LSN, q, x.witness[i], want)
			}
		}
	}
	stat, e := db.TemporalStats(ctx)
	if e != nil || stat.ActiveLeaseCount != 0 {
		t.Fatalf("snapshot cleanup: %+v %v", stat, e)
	}
	buf, e := json.Marshal(map[string]any{"seed": seed, "shape": shape, "mode": mode, "write": writes, "read": reads, "audit": audits})
	if e != nil {
		t.Fatal(e)
	}
	fmt.Printf("PINNED_AUDIT %s\n", buf)
}

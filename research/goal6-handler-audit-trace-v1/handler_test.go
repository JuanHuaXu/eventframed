package handleraudit

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"reflect"
	"slices"
	"sort"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/JuanHuaXu/eventframed/internal/api"
	"github.com/JuanHuaXu/eventframed/internal/embed"
	"github.com/JuanHuaXu/eventframed/internal/model"
	"github.com/JuanHuaXu/eventframed/internal/service"
	"github.com/JuanHuaXu/eventframed/internal/store/libravdbstore"
	"github.com/JuanHuaXu/eventframed/internal/testutil"
)

var tenants = [2]string{"lab-a", "lab-b"}

type fixture struct {
	db      *libravdbstore.Store
	view    libravdbstore.ResearchAuditView
	h       http.Handler
	initial [2][]string
	base    time.Time
}

func setup(t *testing.T, ctx context.Context, seed int) fixture {
	t.Helper()
	cfg := libravdbstore.Config{Path: filepath.Join(t.TempDir(), "handler.libra"), Dimension: 16, Quantization: "none", MemoryMapping: true, EmbeddingModel: "hash:16"}
	db, e := libravdbstore.Open(cfg)
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(func() {
		if e := db.Close(); e != nil {
			t.Error(e)
		}
	})
	emb, e := embed.NewHashEmbedder(16)
	if e != nil {
		t.Fatal(e)
	}
	base := time.Date(2025, 1, 1, 0, 0, 0, 0, time.UTC)
	f := fixture{db: db, base: base}
	for i, key := range tenants {
		for j := 0; j < 24; j++ {
			id := fmt.Sprintf("seed-%d-%02d", seed, j)
			event := testutil.Event(id, fmt.Sprintf("lab note %d project %d", seed, j), base.Add(time.Duration(j)*time.Second))
			event.TenantID = key
			v := make([]float32, 16)
			v[j%16] = 1
			v[(j+5)%16] = .3
			if _, e = db.Put(ctx, event, v, id); e != nil {
				t.Fatal(e)
			}
			f.initial[i] = append(f.initial[i], id)
		}
	}
	f.view, e = db.ResearchAuditView(ctx, tenants)
	if e != nil {
		t.Fatal(e)
	}
	runtime, e := service.New(db, emb, service.Config{DefaultRecallK: 12, DefaultPackK: 4, DefaultTokenBudget: 240, Quantization: "none"})
	if e != nil {
		t.Fatal(e)
	}
	f.h = api.NewServer(runtime, slog.New(slog.NewTextHandler(io.Discard, nil))).Handler()
	return f
}

func TestPhaseIsolation(t *testing.T) {
	ctx := context.Background()
	f := setup(t, ctx, 41)
	lsn, e := f.view.Latest(ctx)
	if e != nil {
		t.Fatal(e)
	}
	pin, e := f.view.Pin(ctx, lsn)
	if e != nil {
		t.Fatal(e)
	}
	defer pin.Close()
	epoch := time.Now()
	clock := func() int64 { return time.Since(epoch).Nanoseconds() }
	release := make(chan struct{})
	lockHeld := make(chan struct{})
	lockDone := make(chan error, 1)
	go func() { lockDone <- f.view.Hold(func() { close(lockHeld); <-release }) }()
	<-lockHeld
	arrived := make(chan struct{})
	scanned := make(chan libravdbstore.ResearchNativeSpan, 1)
	failed := make(chan error, 1)
	go func() {
		first := true
		_, span, e := f.view.Scan(ctx, 0, lsn, func() int64 {
			if first {
				first = false
				close(arrived)
			}
			return clock()
		})
		scanned <- span
		failed <- e
	}()
	<-arrived
	time.Sleep(8 * time.Millisecond)
	close(release)
	if e = <-lockDone; e != nil {
		t.Fatal(e)
	}
	held := <-scanned
	if e = <-failed; e != nil || held.Acquired-held.Intent < 5e6 {
		t.Fatalf("held lock not observed: %+v %v", held, e)
	}
	pending := make(chan int64, 1)
	pending <- clock()
	time.Sleep(8 * time.Millisecond)
	enqueue := <-pending
	start := clock()
	rows, span, e := f.view.Scan(ctx, 0, lsn, clock)
	if e != nil || !reflect.DeepEqual(rows, f.initial[0]) || start-enqueue < 5e6 || span.Acquired-span.Intent >= start-enqueue {
		t.Fatalf("queue/lock not separated: queue=%d lock=%d err=%v", start-enqueue, span.Acquired-span.Intent, e)
	}
	fmt.Printf("PHASE_CONTROL %d %d %d\n", held.Acquired-held.Intent, start-enqueue, span.Acquired-span.Intent)
	locked := make(chan struct{})
	resume := make(chan struct{})
	lockOK := make(chan error, 1)
	go func() { lockOK <- f.view.Hold(func() { close(locked); <-resume }) }()
	<-locked
	begin := make(chan struct{})
	timed := make(chan libravdbstore.ResearchNativeSpan, 1)
	pinOK := make(chan error, 1)
	go func() {
		first := true
		p, x, e := f.view.TimedPin(ctx, lsn, func() int64 {
			if first {
				first = false
				close(begin)
			}
			return clock()
		})
		if p != nil {
			p.Close()
		}
		timed <- x
		pinOK <- e
	}()
	<-begin
	time.Sleep(8 * time.Millisecond)
	close(resume)
	if e = <-lockOK; e != nil {
		t.Fatal(e)
	}
	x := <-timed
	if e = <-pinOK; e != nil || x.Acquired-x.Intent < 5e6 {
		t.Fatalf("pin lock not observed: %+v %v", x, e)
	}
	fmt.Printf("PIN_CONTROL %d\n", x.Acquired-x.Intent)
}

type observation struct {
	Offer     int64                              `json:"offer"`
	Enqueue   int64                              `json:"enqueue"`
	Start     int64                              `json:"start"`
	Done      int64                              `json:"done"`
	Status    int                                `json:"status"`
	LSN       uint64                             `json:"lsn,omitempty"`
	Published int64                              `json:"published,omitempty"`
	Pinned    int64                              `json:"pinned,omitempty"`
	PinLock   libravdbstore.ResearchNativeSpan   `json:"pin_lock"`
	Spans     []libravdbstore.ResearchNativeSpan `json:"spans,omitempty"`
	rows      [2][]string
	id        string
}

func TestHandlerAuditTrace(t *testing.T) {
	for _, arrival := range []string{"steady", "burst"} {
		for _, seed := range []int{17539, 61283} {
			order := []string{"sham", "history"}
			if seed == 61283 {
				slices.Reverse(order)
			}
			for _, mode := range order {
				t.Run(fmt.Sprintf("%s/%d/%s", arrival, seed, mode), func(t *testing.T) { wave(t, arrival, seed, mode) })
			}
		}
	}
}

func wave(t *testing.T, arrival string, seed int, mode string) {
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	f := setup(t, ctx, seed)
	origin := time.Now().Add(25 * time.Millisecond)
	clock := func() int64 { return time.Since(origin).Nanoseconds() }
	startLSN, e := f.view.Latest(ctx)
	if e != nil {
		t.Fatal(e)
	}
	var published atomic.Uint64
	published.Store(startLSN)
	var custody sync.Mutex
	caps := make([]observation, 40)
	recs := make([]observation, 100)
	audits := make([]observation, 12)
	var workers, producers sync.WaitGroup
	producers.Add(3)
	dispatch := func(data []observation, width, cap int, slot func(int) time.Duration,
		atOffer func(*observation), operate func(int, *observation)) {
		pending := make(chan int, cap)
		for j := 0; j < width; j++ {
			workers.Add(1)
			go func() {
				defer workers.Done()
				for i := range pending {
					r := &data[i]
					r.Start = clock()
					operate(i, r)
					if r.Done == 0 {
						r.Done = clock()
					}
				}
			}()
		}
		go func() {
			defer producers.Done()
			defer close(pending)
			for i := range data {
				d := slot(i)
				time.Sleep(time.Until(origin.Add(d)))
				r := &data[i]
				r.Offer = d.Nanoseconds()
				if atOffer != nil {
					atOffer(r)
				} else {
					r.Enqueue = clock()
				}
				select {
				case pending <- i:
				default:
					r.Status = 429
					r.Done = clock()
				}
			}
		}()
	}
	request := func(path string, input any) *httptest.ResponseRecorder {
		raw, e := json.Marshal(input)
		if e != nil {
			panic(e)
		}
		w := httptest.NewRecorder()
		req := httptest.NewRequestWithContext(ctx, "POST", path, bytes.NewReader(raw))
		f.h.ServeHTTP(w, req)
		return w
	}
	dispatch(caps, 1, 32, func(i int) time.Duration {
		if arrival == "burst" {
			return time.Duration(i/4)*100*time.Millisecond + time.Duration(i%4)*2*time.Millisecond
		}
		return time.Duration(i) * 25 * time.Millisecond
	}, nil, func(i int, r *observation) {
		id := fmt.Sprintf("cap-%d-%03d", seed, i)
		a := f.base.Add(time.Duration(i+31) * time.Second)
		w := request("/v1/turns:capture", model.CaptureTurnRequest{ProtocolVersion: model.ProtocolVersion, IdempotencyKey: id,
			Turn: model.TurnCapture{ID: id, TenantID: tenants[i%2], SessionID: fmt.Sprintf("capt-%d", i), Sequence: 1,
				UserText: fmt.Sprintf("Please review project %d note %d", seed, i), AssistantText: "The synthetic test note is reviewed.",
				OccurredAt: a.Add(-2 * time.Second), ObservedAt: a.Add(-time.Second), AvailableAt: a}})
		r.Status = w.Code
		r.Done = clock()
		if w.Code != 200 {
			return
		}
		var res model.ObserveResponse
		if json.Unmarshal(w.Body.Bytes(), &res) != nil || res.EventID != id || res.Duplicate {
			r.Status = 500
			return
		}
		lsn, e := f.view.Latest(ctx)
		if e != nil {
			r.Status = 500
			return
		}
		custody.Lock()
		published.Store(lsn)
		r.Published = clock()
		r.LSN = lsn
		r.id = id
		custody.Unlock()
	})
	dispatch(recs, 4, 32, func(i int) time.Duration {
		if arrival == "burst" {
			return time.Duration(i/10)*100*time.Millisecond + time.Duration(i%10)*2*time.Millisecond + time.Millisecond
		}
		return time.Duration(i)*10*time.Millisecond + time.Millisecond
	}, nil, func(i int, r *observation) {
		asOf := f.base.Add(time.Duration(46+i%50) * time.Second)
		w := request("/v1/context:recall", model.RecallRequest{ProtocolVersion: model.ProtocolVersion, TenantID: tenants[i%2], SessionID: fmt.Sprintf("read-%d", i),
			Query: fmt.Sprintf("Review project note %d", i%13), AsOf: asOf, RecallK: 12, PackK: 4, TokenBudget: 240})
		r.Status = w.Code
		r.Done = clock()
		if w.Code != 200 {
			return
		}
		var p model.ContextPacket
		if json.Unmarshal(w.Body.Bytes(), &p) != nil || p.ProtocolVersion != model.ProtocolVersion {
			r.Status = 500
			return
		}
		for _, x := range p.Candidates {
			if x.Event.TenantID != tenants[i%2] || x.Event.AvailableAt.After(asOf) {
				r.Status = 500
				return
			}
		}
	})
	dispatch(audits, 1, 4, func(i int) time.Duration { return time.Duration(i)*time.Second/12 + 3*time.Millisecond },
		func(r *observation) { custody.Lock(); r.LSN = published.Load(); r.Enqueue = clock(); custody.Unlock() },
		func(_ int, r *observation) {
			if mode == "sham" {
				r.Status = 200
				return
			}
			pin, span, e := f.view.TimedPin(ctx, r.LSN, clock)
			r.PinLock = span
			if e != nil {
				r.Status = 503
				return
			}
			defer pin.Close()
			r.Pinned = clock()
			for i := range tenants {
				rows, span, e := f.view.Scan(ctx, i, r.LSN, clock)
				if e != nil {
					r.Status = 503
					return
				}
				r.rows[i] = rows
				r.Spans = append(r.Spans, span)
			}
			r.Status = 200
		})
	producers.Wait()
	workers.Wait()
	for _, group := range [][]observation{caps, recs, audits} {
		for _, r := range group {
			if r.Status == 0 || r.Status == 500 || r.Enqueue < r.Offer || r.Done < r.Enqueue {
				t.Fatalf("unusable observation: %+v", r)
			}
		}
	}
	for _, a := range audits {
		lsn := startLSN
		want := [2][]string{slices.Clone(f.initial[0]), slices.Clone(f.initial[1])}
		for i, c := range caps {
			if c.Status == 200 && c.Published <= a.Enqueue {
				lsn = c.LSN
				want[i%2] = append(want[i%2], c.id)
			}
		}
		if a.LSN != lsn {
			t.Fatalf("audit offer moved from %d to %d", lsn, a.LSN)
		}
		if mode != "history" || a.Status != 200 {
			continue
		}
		for i := range want {
			sort.Strings(want[i])
			if !reflect.DeepEqual(want[i], a.rows[i]) {
				t.Fatalf("historical scope mismatch expected %v got %v", want[i], a.rows[i])
			}
		}
	}
	buf, e := json.Marshal(map[string]any{"arrival": arrival, "seed": seed, "mode": mode, "start_lsn": startLSN, "capture": caps, "recall": recs, "audit": audits})
	if e != nil {
		t.Fatal(e)
	}
	fmt.Printf("HANDLER_AUDIT %s\n", buf)
}

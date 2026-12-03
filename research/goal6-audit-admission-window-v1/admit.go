package pinnedaudit

import (
	"context"
	"sync"
	"time"
)

type pressure struct {
	mu     sync.Mutex
	busy   int
	change chan struct{}
	lsn    uint64
}

func monitor(initial uint64) *pressure { return &pressure{lsn: initial, change: make(chan struct{})} }
func (p *pressure) delta(n int) {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.busy += n
	close(p.change)
	p.change = make(chan struct{})
}
func (p *pressure) publish(lsn uint64, t0 time.Time) int64 {
	p.mu.Lock()
	defer p.mu.Unlock()
	p.lsn = lsn
	return time.Since(t0).Nanoseconds()
}
func (p *pressure) capture(t0 time.Time) (uint64, int64, int) {
	p.mu.Lock()
	defer p.mu.Unlock()
	return p.lsn, time.Since(t0).Nanoseconds(), p.busy
}
func (p *pressure) state() (int, <-chan struct{}) {
	p.mu.Lock()
	defer p.mu.Unlock()
	return p.busy, p.change
}

func admit(ctx context.Context, p *pressure, mode string, offer time.Time) (int, bool, error) {
	if e := ctx.Err(); e != nil {
		return 0, false, e
	}
	now := time.Now()
	if mode != "quiet" && mode != "fixed" {
		b, _ := p.state()
		return b, false, nil
	}
	limit := 8 * time.Millisecond
	if mode == "fixed" {
		limit = 4 * time.Millisecond
	}
	cut := offer.Add(limit)
	timer := time.NewTimer(max(0, cut.Sub(now)))
	defer timer.Stop()
	for {
		if e := ctx.Err(); e != nil {
			return 0, false, e
		}
		busy, change := p.state()
		if mode == "quiet" && busy == 0 {
			return 0, false, nil
		}
		if !time.Now().Before(cut) {
			return busy, mode == "quiet" && busy != 0, nil
		}
		if mode == "fixed" {
			change = nil
		}
		select {
		case <-timer.C:
		case <-change:
		case <-ctx.Done():
			return 0, false, ctx.Err()
		}
	}
}

func writeOffset(i int, arrival string) time.Duration {
	if arrival == "burst" {
		return time.Duration(i/4)*100*time.Millisecond + time.Duration(i%4)*2*time.Millisecond
	}
	return time.Duration(i) * 25 * time.Millisecond
}
func readOffset(i int, arrival string) time.Duration {
	if arrival == "burst" {
		return time.Duration(i/10)*100*time.Millisecond + time.Duration(i%10)*2*time.Millisecond + 2*time.Millisecond
	}
	return time.Duration(i)*10*time.Millisecond + 2*time.Millisecond
}

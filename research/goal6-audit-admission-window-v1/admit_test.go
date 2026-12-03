package pinnedaudit

import (
	"context"
	"errors"
	"testing"
	"time"
)

func TestAdmissionContract(t *testing.T) {
	p := monitor(10)
	base := time.Now()
	lsn, old, at := p.capture(base)
	if lsn != 10 || at != 0 {
		t.Fatal("bad initial publication")
	}
	p.delta(1)
	stamp := p.publish(11, base)
	next, read, at := p.capture(base)
	if next != 11 || at != 1 || stamp < old || read < stamp {
		t.Fatal("bad captured ordering")
	}
	if b, f, e := admit(context.Background(), p, "quiet", base.Add(-time.Second)); e != nil || !f || b != 1 {
		t.Fatalf("fallback %d %t %v", b, f, e)
	}
	p.delta(-1)
	if b, f, e := admit(context.Background(), p, "quiet", time.Now()); e != nil || f || b != 0 {
		t.Fatalf("idle %d %t %v", b, f, e)
	}
	p.delta(1)
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if _, _, e := admit(ctx, p, "quiet", time.Now()); !errors.Is(e, context.Canceled) {
		t.Fatal("cancelled offer entered")
	}
}

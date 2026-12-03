package fixedread

import (
	"fmt"
	"testing"
	"time"

	"github.com/JuanHuaXu/eventframed/internal/bayes"
	"github.com/JuanHuaXu/eventframed/internal/model"
	"github.com/JuanHuaXu/eventframed/internal/store"
)

func TestValidHistoricalWitnessDoesNotImplyDecisionParity(t *testing.T) {
	cut := time.Unix(100, 0)
	old := model.Snapshot{RuntimeVersion: 10, EvidenceEpoch: 10}
	current := old
	current.RuntimeVersion++
	current.EvidenceEpoch++
	if !store.JournalSnapshotCompatible(old, current, cut, map[uint64]time.Time{11: cut.Add(time.Second)}) {
		t.Fatal("expected a future-only Capture to preserve the original cutoff witness")
	}
	candidates := make([]bayes.Candidate, 64)
	for i := range candidates {
		candidates[i] = bayes.Candidate{EventID: fmt.Sprintf("fixture-%d", i), EvidenceReady: true}
	}
	policy := bayes.Policy{AuditProbability: .5}
	a := bayes.Evaluate(candidates, old.EvidenceEpoch, policy)
	b := bayes.Evaluate(candidates, current.EvidenceEpoch, policy)
	changed := 0
	for i := range a.Decisions {
		if a.Decisions[i].AuditSelected != b.Decisions[i].AuditSelected {
			changed++
		}
	}
	if changed == 0 {
		t.Fatal("fixture no longer distinguishes old and fresh decision epochs")
	}
	t.Logf("identical nomination; changed audit selections: %d/%d", changed, len(candidates))
}

# Test whether lock coupling is removable

Keep both timing families and the untraced comparator. The
ownership trace does not establish which reader holds the
event lock while a Capture waits. If needed, add bounded
shared event-reader intervals with an independently checked
perturbation budget.

A scoped Capture admission candidate, if waiting for the event
lock accounts for a material part of receipt blocking, can test for the event
lock while holding the corpus writer gate and release the
writer gate before waiting when that test fails. It must not
touch the event set or runtime snapshot until both locks are
held in the existing order. A wait for the event lock alone
must release it before attempting to reacquire the writer
gate, otherwise existing writer paths can deadlock. Bound
retries and preserve an explicit fallback, cancellation,
receipt ordering, and the same recovery oracle. Charge both
the extra writer attempts and delaying a Capture against
the original offer. Keep a directed reader/queued-writer
interleave test, with the no-contention fast path as a control.

Prioritize partitioning active Capture holds where they dominate:
record duplicate detection, index and transaction preparation,
native durability, and post-commit graph and catalog publication
under the same ownership window. Reuse the existing boot phase
markers where their boundaries match, but time normal steady
commits as well. Then test moving only invariant preparation
outside the fence and revalidate authority at commit. Never move
durability or acknowledge before it. Wait overlap is a diagnostic
and cannot be converted to savings without a measured counterfactual.

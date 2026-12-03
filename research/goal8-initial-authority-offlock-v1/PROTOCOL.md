# Initial authority sync off the receipt mutex

Compare no backup, timed single sidecar, generation with only
final authority outside the mutex (control), and generation with
both publications outside the mutex. Use the same fair generation
gate, blocking proof admission, six-second handler/audit workload,
two seeds, six offers, three rotations, ordinary gates and clustered
race subset as the prior screen. Report all failures and stage costs.

Pause only new receipt inserts. Under the journal mutex snapshot the
predecessor witness and pending authority; keep predecessor readable
and immutable while the authority is written outside the mutex.
Do not acknowledge successor writes until durable publication
and the in-memory successor switch. Retry a paused Store write after
releasing both Store and journal locks and revalidate its snapshot.
Equal predecessor retries may complete without mutation. Backups
during the pause may capture the unchanged predecessor as their
suffix; they must not include any uninstalled successor.

Verify that a real Store writer waits without pinning the corpus
fence, that a backup can capture the predecessor, that unpublished
successor writes cannot acknowledge, and that process cuts before
and after initial disk publication recover exact receipts. Keep
existing proof, corruption, and restore validation. Count wait and
phase times separately; a reduced lock hold is not reduced total
publication time. No runtime release, migration or host power-loss
claim.

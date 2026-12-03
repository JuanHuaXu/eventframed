# Transfer bound journal isolation to the current handler fixture

At four Recall workers, compare the embedded journal against a
corpus-bound SQLite sidecar in DELETE/FULL and WAL/FULL modes.
Use the actual Capture and Recall handlers, same native index,
ranking and committed-view audit work. Keep the corpus snapshot
read lock through durable journal commit. Do not weaken the
snapshot fence, acknowledge an asynchronous write, or fall back
to an unbound store. Verify sidecar mode without changing the
mode of an existing file during open.

Run two fresh seeds each under steady and clustered foreground,
40 Capture/s, 100 Recall/s, and 12 audit offers/s. The prior
historical-audit worker and bounded ready-only retention policy
are unchanged. Keep every offer in the denominator. Retain the
100 ms serving and 20 ms audit deadlines, exact historical
audits, and persisted acknowledged scopes after reopen. Compare
writer wait and actual insert spans. In ordinary blocks require
no misses, Capture p99 within 5% of the native arm, clustered
Recall p99 below native on both seeds, and packet/receipt parity
on separately frozen corpora. Do not assert identical state in
the timing runs merely because their schedules match.

Check identical-input packets and stored receipts on a frozen
source; independently force a process death after the sidecar
Put acknowledgment. Require exact reopen and equal retry.
Cover conflicting bodies, missing/foreign sidecars, wrong mode
and invalid snapshot rejection before treating the path as a
candidate. This is not a mid-sync or power-loss test. Run the
targeted race stress and preserve failures. Do not deploy.

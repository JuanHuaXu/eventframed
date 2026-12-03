# Pending handoff reduced writer stalls, not total rotation

All three ordinary matched runs restored all 296 expected receipts
per arm, including the 40 offered during rotation. The directed
test held verification while the successor acknowledged a write,
checked equal and conflicting predecessor retries, and refused
backup and a second rotation without creating a pending bundle.
Once validation finished, the exact combined archive restored.

| Component metric | Serial rotation | Pending handoff |
| --- | ---: | ---: |
| Total writer fence | 22.83-24.91 ms | 14.68-18.36 ms |
| Offered put p99 | 23.64-25.61 ms | 9.04-10.76 ms |
| Wall time to verified rotation | 23.41-25.51 ms | 53.35-58.84 ms |
| Background validation | not separate | 25.85-27.63 ms |
| Archive after rotation | 18.69-20.72 ms | 16.91-18.23 ms |
| Reopen after verified rotation | 12.32-12.70 ms | 11.40-11.74 ms |

There are 40 puts per trial, so the measured p99 is the maximum
for that trial, not a population estimate. These are component
numbers on the same host, not verified Capture/Recall tails.
Validation scans payloads from SQLite and hashes the physical
file separately, and the handoff requires two durable authority
publications. No backup can start in the intervening pending state.
The brief reopen numbers above are after verified completion, not
an estimate of pending-crash recovery time.

All four new process cuts passed in ordinary and race builds. A cut
after successor acknowledgment and before predecessor promotion
recovered the two receipts and resolved the pending authority on open.
A logically valid SQLite edit to a pending payload was refused by the
receipt witness, so the recomputed file checksum did not silently
bless altered data. Exclusive-root ownership still matters.

**Decision:** keep off-lock verification as a writer-liveness
component, not a baseline. Next, bind the pending/verified journal
authority to a matched native corpus snapshot and test repeated
backup offers during rotation with real receipts and background
audits. Include time blocked from admitting backups and charge
validation failures, unreferenced stages, cold recovery, and
retention; the shorter writer lock does not remove those costs.
No release or production change.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.

# Relevant writes usually invalidate live Recall while the journal waits

**Keep the comparison baseline.** This was a diagnostic, with four
startup workers and verified timestamp reuse held fixed. Both Go
suites passed and the scorer reconciled every stale fence decision
with a witnessed publication. No race was reported.

| Build / live mix | Stale attempts | Before journal entry | Entry to lock request | While awaiting lock | Terminal conflicts |
| --- | --- | --- | --- | --- | --- |
| Ordinary 25% | 40 | 0 | 0 | 40 | 0 |
| Ordinary 50% | 91 | 15 | 0 | 76 | 0 |
| Race 25% | 234 | 30 | 8 | 196 | 38 |
| Race 50% | 404 | 47 | 17 | 340 | 47 |

Each row aggregates two blocks. The publication timestamp is the
first relevant append's in-memory publication marker under the
shared owner mutex, not the client's Capture ACK. It was after
the journal requested the lock for 536/638 stale race attempts
(84%). Among all 85 terminal race conflicts, 80 final attempts
were invalidated in that window. Stale race journal mutex wait
had medians of 6.52--6.93 ms and p95 of 16.60--18.84 ms across
blocks. No historical attempt went stale; writes in the fixture
were outside its cutoff. These observations do not identify every
lock holder or prove that moving one operation would eliminate
all such failures.

| Build / live mix | First ACK (ms) | Timely Capture / 160 | Timely historical | Timely live | Timely audits |
| --- | --- | --- | --- | --- | --- |
| Ordinary 25% | 35.93, 34.18 | 160, 160 | 300, 300 | 100, 100 | 243, 245 |
| Ordinary 50% | 34.49, 33.31 | 160, 160 | 200, 200 | 200, 200 | 293, 298 |
| Race 25% | 95.83, 99.56 | 160, 160 | 300, 300 | 78, 82 | 154, 158 |
| Race 50% | 97.41, 98.86 | 160, 160 | 200, 197 | 169, 160 | 87, 66 |

In block order within each mix. All race first ACKs were below
100 ms; no Recall queue refusals occurred. At 25% live the
denominators are 300 historical and 100 live; at 50% they are
200 each. Successful live packets missed the deadline once in
each 25% race block and 5/19 times in the 50% race blocks.
All 104 crash receipts and subsequent acknowledged records
replayed, and returned packets kept cutoff membership and
durable journals. No production behavior was changed.

Next isolate the Capture native write from the owner mutex in
the lab under a single pending intent. The visibility transition
must remain the durable ready receipt; old pins must not see
the pending row, and a journal after publication must still
fence a backdated insert. Park the native step to test journal
progress there, then test crash recovery on either side of the
pending-to-ready transition. The current trace supports that
boundary as a candidate; it does not validate the change.

Replay with `bash research/goal8-archive-conflict-window-v1/run.sh OUT`.
Rescore decompressed `ordinary.txt` and `race.txt` with
`node score.mjs OUT`. Apple M4, Go 1.27.4, disposable build
storage and module downloads disabled.

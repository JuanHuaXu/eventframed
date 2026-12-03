# Coherent graph reads remove most Recall misses but not the joint serving gate

Eight untraced waves used the actual daemon, fixed cutoff, no backups
and identical 24-second schedules at 40 Capture/s, 100 Recall/s and
12 historical reads/s. All 7,680 Captures met their deadline and
replayed exactly. All 2,690 historical journals per wave reopened;
returned packets excluded future evidence. Each of the four
published-pair arms recorded exactly 2,689 pre-restart bundle hits,
matching the number of delivered historical reads and Recalls then,
including the pre-wave Recall. Separate-read controls recorded zero.

| Run | Worker | Reads | Capture p99 (ms) | Recall p99 (ms) | Historical read p99 (ms) | Misses C / R / H | Restart to fresh Capture (ms) | Audit jobs within 1 s |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | Off | Separate | 76.19 | 115.84 | 123.69 | 0 / 142 / 156 | 129.37 | 0 |
| 208593690 | Off | Paired | 76.77 | 76.39 | 85.04 | 0 / 1 / 160 | 125.92 | 0 |
| 208593690 | Wake | Separate | 79.54 | 111.15 | 112.25 | 0 / 114 / 155 | 126.14 | 391 |
| 208593690 | Wake | Paired | 77.17 | 76.69 | 83.71 | 0 / 1 / 162 | 134.91 | 390 |
| 1469792172 | Off | Separate | 78.34 | 113.60 | 114.76 | 0 / 146 / 158 | 124.96 | 0 |
| 1469792172 | Off | Paired | 79.71 | 79.51 | 89.65 | 0 / 0 / 164 | 133.33 | 0 |
| 1469792172 | Wake | Separate | 75.34 | 116.32 | 106.13 | 0 / 155 / 151 | 123.27 | 390 |
| 1469792172 | Wake | Paired | 76.35 | 75.96 | 81.69 | 0 / 0 / 165 | 133.64 | 396 |

Recall p99 fell 34.09-40.36 ms across matched pairs. Recall deadline
misses fell from 557 to two out of 9,600 offers per policy. Both
remaining late Recalls were the same offered slot in the first
schedule (15.971 s, observed 100.44 and 100.66 ms); the untraced
run does not identify the remaining wait. Both worker-on pairs
retained their one-second completion counts within the 95% guard
over 2,689 nominations per wave.

Historical-read p99 improved in all four pairs, but **four to
14 more** reads in each pair missed their 20 ms deadline. No pair
passed the joint relative or absolute guard. The candidate still
took 125.92-134.91 ms from reap to a new durable Capture and was
slower in three matched restart comparisons. Do not substitute
Recall p99 or earlier RPC readiness for those requirements.

## Correctness and the rejected setup

The race-enabled forced interleaving reproduced legacy mixed
state: the old graph was used in a packet journaled under the
new graph version. The candidate's old pair was rejected by the
unchanged journal admission and a fresh attempt returned the
new graph with its matching snapshot. Visible backfill and
delete/reinsert also required a retry; the delivered packets
and reopened journals reflected the new state. The grouped
backfill case used the actual generation-journal backend.
An unenrolled tenant used coherent fallback, an invalid
publication precondition left the old pair intact, and the
returned graph's nested slices did not alias the publication.
This does not qualify changes before nomination completes or
an ambiguous storage commit failure.

The first runner did not compile because the graph check
preceded an inherited worker helper. After that was corrected,
the first daemon setup still failed closed with 409: grouped
Capture, unlike individual Capture, had not advanced the pair.
All candidate arms then stopped before timed demand. The
[rejected raw run](rejected-grouped-hook.txt.gz) preserves
those refusals and its unmatched control waves. Only the
complete rerun after adding the grouped commit hook and race
regression is scored above.

**Decision:** keep the graph pair as the strongest observed
Recall component on this daemon fixture. No shipping baseline
move. Test the remaining historical-read/receipt tail and
restart separately, then requalify them together with wake
enabled. See [next steps](NEXT.md).

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.

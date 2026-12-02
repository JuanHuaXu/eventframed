# Exact late decode reduces loaded handler pressure

**Retain as feedstock, no baseline change.** The matched candidate
improved Recall and audit freshness in both ordinary blocks and
recovered 73 timely race Captures per block, but passed only one of
two ordinary screens and did not clear the race Recall deadline.
Both targeted Go suites passed, without a race report.

| Build / arm | First ACK (ms) | Timely Capture / 160 | Timely Recall / 400 | Packet p99 (ms) | Timely audits |
| --- | --- | --- | --- | --- | --- |
| Ordinary eager | 40.42, 45.22 | 160, 160 | 396, 390 | 95.78, 124.04 | 206, 193 |
| Ordinary late | 47.39, 32.36 | 160, 160 | 398, 395 | 71.05, 84.97 | 214, 208 |
| Race eager | 136.36, 137.41 | 84, 86 | 6, 6 | 974.46, 873.50 | 36, 38 |
| Race late | 134.52, 135.22 | 157, 159 | 13, 51 | 586.64, 499.74 | 79, 56 |

Each pair is shown in block order. Packet p99 excludes refusals;
timely Capture and Recall use the entire original-offer schedule.
Race Recall queue refusals fell from 245 and 241 to 161 and 135.
Timely audits are completions within 25 ms of enqueue. Audit
admission, freshness proof and queues were identical across arms.
The first ordinary candidate ACK was 17.2% slower than its control,
outside the frozen 10% guard. The second was faster. These runs do
not isolate causal restart cost or show repeatable non-inferiority.

The candidate decoded 7,579/41,912 and 8,260/45,944 eligible
read-only shard hits in ordinary runs, and 12,154/82,936 and
12,685/86,768 in race runs. That avoided application payload decode
on about 82% and 85%, respectively. The native engine still scored
and returned metadata for the complete bounded shard inventory.
These are conditional hit counts, not fractions of corpus queried or
lower asymptotic complexity. No loaded nomination needed fallback.

The directed parity guard matched raw payloads, ordering and native
scores across cutoff equality, ties, small/full K, archived plus
mutable shards, and a deliberately broken inventory witness that
forced eager fallback. Both arms used staged recovery, verified the
same 104 post-commit receipts, verified durable journals for returned
packets and replayed every acknowledged record. No network or
production endpoint was exercised.

Next separate mixed historical and live Recall queue pressure at
equal worker and queue capacity, with late decode held fixed.
Confirm startup independently rather than retuning the 10% guard.

Replay with `bash research/goal8-archive-handler-late-decode-v1/run.sh OUT`
using an existing output directory and the pinned dependencies from
the archive-handler checkpoint. The runner uses scratch build
storage and disables Go module downloads. Decompress the two
archived traces to their original `.txt` names and use
`node score.mjs OUT` to reproduce the scores. Recorded on Apple M4
with Go 1.27.4.

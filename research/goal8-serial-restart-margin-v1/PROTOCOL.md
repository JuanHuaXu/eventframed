# Replicate the fixed staged-serial restart boundary

The two fresh serving waves already passed. Do not repeat serving
or replace the failed restart pair in the original confirmation.
Keep the backup policy, child workload (256 Captures and 16 audit
receipts), exact replay verification, and measurement boundaries
from the prior restart fixture. Start the clock after the old
owner is killed and reaped; time Open and the first new durable
Capture separately. Compare staged serial with interleaving at
both the unsealed and sealed process cuts, with a new root for
every launch. This is process-cold with uncontrolled host cache.
No host cache purge or production access is permitted.

Run eight launch blocks (16 ordinary pairs, 32 total launches):

| Block | Seed | First cut | First arm in first cut |
| --- | ---: | --- | --- |
| 0 | 3819015081 | Unsealed | Staged serial |
| 1 | 4017596883 | Unsealed | Staged serial |
| 2 | 1416757200 | Unsealed | Interleaved |
| 3 | 2346637153 | Sealed | Staged serial |
| 4 | 4116445869 | Unsealed | Interleaved |
| 5 | 1407206945 | Sealed | Staged serial |
| 6 | 1472527130 | Sealed | Interleaved |
| 7 | 1856751185 | Sealed | Interleaved |

Seeds are the first big-endian uint32 of SHA-256 of
`eventframed-fixed-serial-restart-pairs-v1:<block>`. Sort the
blocks by the hex SHA-256 of the same label with
`:mode:<block>` or `:cut:<block>` appended (instead of
`:<block>`) and assign the first four in each order to serial
first or sealed first, respectively. Reverse arm order at the
second cut in each block. Run one block under the race build as
a correctness diagnostic; exclude its timings from inference.

Preserve the original individual screen: candidate ACK at most
100 ms and no more than 5% slower than interleaved in each pair.
As a separate uncertainty diagnostic report the worst ACK ratio
in each block (across both cuts), its observed median, and the
seventh smallest of the eight values as a one-sided 96.48%
distribution-free upper confidence bound on the median
(247/256 under independent blocks from a common continuous
distribution). The same-host result depends on that assumption;
no p99 claim or waiver of individual misses follows from it.
Report Open and post-Open ACK deltas on each missed pair.

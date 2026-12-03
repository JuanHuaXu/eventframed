# Transactional Flat meets the scoped loaded restart target

Eight ordinary serving waves crossed capture-tenant HNSW/Flat
and native checkpoint off/on. Each offered 40 Capture/s,
100 Recall/s, 12 historical reads/s and 40 rotations for
24 seconds. The historical collection remained HNSW. All
7,680 Captures met their deadlines and replayed exactly;
all 2,690 historical journals per wave reopened. Startup
timings include the same child markers in all arms.

| Run | Capture index | Checkpoint | Restart to fresh Capture (ms) | Native open (ms) | First Capture handler (ms) | Capture p99 (ms) | Recall p99 (ms) | Historical misses / 288 | Timely worker jobs |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 208593690 | HNSW | No | 151.93 | 96.83 | 30.11 | 64.11 | 65.41 | 115 | 472 |
| 208593690 | Flat | No | 58.73 | 24.22 | 6.31 | 19.62 | 37.48 | 87 | 480 |
| 208593690 | HNSW | Yes | 103.99 | 49.84 | 29.11 | 61.28 | 61.47 | 131 | 478 |
| 208593690 | Flat | Yes | 42.00 | 10.87 | 5.02 | 24.17 | 42.13 | 95 | 479 |
| 1469792172 | HNSW | No | 149.65 | 95.64 | 29.60 | 63.78 | 64.73 | 129 | 473 |
| 1469792172 | Flat | No | 59.31 | 25.65 | 4.41 | 19.93 | 37.88 | 83 | 480 |
| 1469792172 | HNSW | Yes | 102.13 | 49.46 | 29.09 | 64.43 | 64.77 | 121 | 476 |
| 1469792172 | Flat | Yes | 42.51 | 10.90 | 4.72 | 18.67 | 36.76 | 84 | 480 |

Every Flat arm met the 100 ms restart gate; none of the matched
HNSW arms did. The fallback index-construction span in the
first Capture fell from 24.61-24.66 ms to 0.10-0.11 ms.
Flat passed all four paired non-harm and one-second audit
retention gates, counting all 2,689 nominations per wave.
Every Recall met its own 100 ms deadline in both indexes.
Historical-read p99 and misses improved in all four Flat pairs,
but 83-95 reads per Flat wave still missed the 20 ms absolute
deadline. These results do not pass the combined release target.

## Native retrieval before and after recovery

All waves held the same 960-row corpus, with 911 distinct
vectors and 720 rows eligible under the earlier cutoff. Flat
and HNSW both matched 192/192 top-20 probe score sequences,
12 queries at each cutoff before and after each wave's restart.
This permits different IDs at exact ties. The index type
persisted over reopen, corpus digests matched, and oracle
queries returned no duplicate, unknown or future candidate.
The capture-heavy queries were outside the timed serving
windows and outside the restart deadline. Timed Recall and
historical reads targeted the much smaller historical
collection. These data do not establish load parity for
lookups of a large Flat index or downstream answer utility.

The stage-clock/demand verification and negative scorer tests
passed along with the inherited checkpoint, graph and audit
controls. The checkpoint further shortened Flat restart,
but was unnecessary to pass the scoped restart gate and added
a maintenance request during serving.

**Decision:** use Flat without scheduled checkpointing as
the provisional **lab comparator for this 960-row capture
fixture**, not a shipping baseline. Qualify varied mixed
queries against the capture-heavy collection and sweep corpus
size before proposing migration. See [next steps](NEXT.md).
No production or provider changes.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.

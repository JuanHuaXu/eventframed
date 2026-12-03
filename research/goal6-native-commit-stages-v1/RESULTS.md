# Native Capture preparation and sync both cost audit freshness

Four all-ready ordinary waves per arm gave 368/384 timely audits
with and without tracing. All 384 eventually applied. Every ordinary
Capture and Recall met 100 ms, but only two waves per arm met the joint
gate. All four ordinary pairs met probe neutrality. No race pair did;
race had zero timely audits and missed serving. Reopen, duplicate
replay and directed recovery checks passed in both builds.

| Component | Four traced ordinary Capture lock holds | Overlap with late ordinary audit waits |
| --- | ---: | ---: |
| Before native storage engine entry, after outer staging | 738.844 ms | 2.496 ms |
| Synchronous WAL call | 572.282 ms | 4.825 ms |
| After native engine return, before transaction returns | 62.390 ms | 0.854 ms |
| WAL append | 5.251 ms | 0.141 ms |
| Checkpoint probe | 0.007 ms | less than 0.001 ms |

Total Capture lock hold was 1,456.293 ms. Total measured writer wait
over the two late ordinary audit batches was 13.210 ms, of which
4.752 ms overlapped the Recall journal's read hold. The remaining
audit wait includes other directions of blocking and uncovered gaps.
This does not identify physical storage latency, and the table
does not show time removable by a patch.

**Next rescue:** compare pinned HNSW against exact Flat on new,
paired small-corpus runs. The actual Capture collection is HNSW.
The pinned LibraVDB builder enumerates collection vectors for
non-delta indexes, but uses touched records for delta indexes.
That is a falsifiable explanation for part of the pre-engine cost.
Keep synchronous WAL logging, atomic publish, outcome order and
deadline gates. Compare ordered candidates against an exact reference
and price Recall performance at growing corpus sizes. A faster
Capture path must not promote an unsuitable large-corpus index.

Do not tune the buffered group-commit sleep for this transaction
path: the measured native call goes through direct CommitTx, not
the buffered flusher. No baseline or production change.

Run `bash run.sh FRESH_OUTPUT_DIR` and `node score.mjs FRESH_OUTPUT_DIR`.
The runner uses a private copy of the pinned dependency, never edits
the module cache and removes its isolated Go build cache at exit.

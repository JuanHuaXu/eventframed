# Named writer probe: off-checkpoint waits reproduced

The [unprobed v4 replay](../goal8-two-slot-user-replay-v4/RESULTS.md)
had 195 off-checkpoint late recalls, 183 with daemon handler time
above 100 ms. In the trace, subtracting a single recorded wait would
leave only 27 at or below 100 ms for the event mutex, 57 for the
writer mutex, or 62 for journal admission. This arithmetic does not
simulate a change to any of these waits.

The fresh probe-on run completed all 21,600 offers with no harness
rejects. Recall/capture/delete p99 were 64.07/34.86/34.27 ms;
102 responses exceeded 100 ms, 25 overlapping the primary
checkpoint. The worst was 533.59 ms. There were 76 late recalls
outside checkpoint overlap; the worst of those took 270.90 ms.
Neither this difference from v4 nor the comparison with the archived
probe-off arm estimates probe overhead.

| Off-checkpoint waits of at least 10 ms | Count | Wait ms | Delete overlap ms | Capture pre-receipt ms | Capture post-receipt ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Graph | 591 | 11,937.57 | 7,062.70 | 4,733.42 | 1.19 |
| Snapshot | 262 | 4,286.07 | 2,198.32 | 2,072.11 | 0.52 |
| Journal | 259 | 4,933.19 | 2,418.17 | 2,468.62 | 0.53 |
| Search event mutex | 924 | 14,679.35 | not joined | not joined | not joined |

All 1,112 named outer-lock waits intersected a named hold. Delete or
pre-receipt capture spans overlapped 99.0% of their measured wait.
These are sums over concurrent readers, not elapsed experiment time.
The probe reported zero drops, but thresholding and asynchronous
collection limit coverage. The longest off-checkpoint writer hold
was a 123.02 ms delete with 122.91 ms in the transaction wrapper.
That wrapper does not distinguish engine work from durable sync.
These spans do not establish ownership of the separate event mutex
or identify the holder responsible for an individual late response.

Of 2,724 accepted audits, 2,722 completed within 500 ms (2,347
within 100 ms), two went stale, and none failed or remained pending.
Three more nominations were dropped at capacity. All 17,264 common
recall responses matched the archived probe-off arm; full-offer
parity is unavailable because that arm rejected 16 recalls.
Restart probes matched and retired-ID retry returned HTTP 410.

**Baseline decision:** No change. Keep the replicated pre-receipt
and delete timing witness. Prioritize transaction subphase timing and
reader isolation from durable writes, without weakening acknowledgments
or retirement visibility. Widening journal admission alone is not
supported as a sufficient rescue. No runtime changes or production access.

[Protocol](PROTOCOL.md) | [Census](census.json) | [Attribution](attribution.json) |
[Verification](verified.json) | [Trace](probe-1.json.gz) | [Analyzer tests](tests.txt)

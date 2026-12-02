# Goal 8: Batch and spare preparation shorten the archive maintenance window

Four matched modes each ran twice per build under independently
scheduled 40/s native writes and 100/s exact archive lookups. All
foreground offers finished within 100 ms, including the intentional
cutoff misses. Each replacement kept the payloads, vectors and receipt
routes exact across publication and one subsequent source reuse.

| Mode | Ordinary merge + recycle | Race merge + recycle | Race including prep |
| --- | ---: | ---: | ---: |
| Serial control | 215.82--226.28 ms | 253.76--258.18 ms | 253.76--258.18 ms |
| Batch only | 118.24--122.87 ms | 133.14--141.15 ms | 133.14--141.15 ms |
| Prepared only | 184.71--195.42 ms | 203.43--221.43 ms | 241.61--262.65 ms |
| Batch and prepared | 83.91--88.06 ms | 100.90--103.34 ms | 140.96--143.70 ms |

Batching accounts for most of the total reduction. The combined
candidate's race merge took 87.07--88.55 ms and recycle took
13.83--14.80 ms, versus 207.11--207.75 and 46.01--51.07 ms in
controls. Spare preparation cost 40.06--40.36 ms before the load; with
that included, combined work was not reliably less than batch alone.
The spare moves work earlier. The staged optimization may transiently
use one additional native path; this test does not bound disk bytes.

Race foreground p95 was 10.73--10.90 ms for direct writes and
2.15--2.49 ms for exact lookups in the combined arms. Controls were
12.85--13.43 and 2.24--3.77 ms, respectively. These are small sampled
ranges, not a foreground non-inferiority result. Active writes used
an independent Store rather than the daemon's admission path, and
the reader did not run vector search or background audits.

Serial and combined modes each passed all six SIGKILL cuts and the
missing-replacement refusal in both builds, including restart when
the moved spare had not yet been published. Old-view leases and
exact replay checks held. Neither build reported a race. The tests
do not establish power-loss safety or restart latency parity.

**Decision: retain the batch and the pre-staged spare as components,
without baseline promotion.** The combined window is below the
200 ms eight-offer planning budget here; even with prep charged,
this fixture fits that budget. The next useful comparison is a
repeated bounded maintenance loop with real admission, vector Recall
and audits, comparing batch alone, combined and equal-capacity controls.
Bound the staging footprint and include exit-to-first-ACK, unavailable
intervals and demand the system refused before drawing a serving claim.

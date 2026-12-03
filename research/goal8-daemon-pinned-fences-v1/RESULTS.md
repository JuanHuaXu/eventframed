# Historical tails still wait at two store fences

Eight 24-second waves used the attested native pinned view, 960 prefill
rows, 40 Captures/s, 100 live Recalls/s, 12 historical reads/s, checkpoint
publication and background audits. Two new seeds of the same synthetic
generator crossed aligned and shifted arrivals with timing off/on. The
instrumented path exported fixed-size timing records after each wave,
not through request response trailers.

| Seed | Clock | Historical p99 ms, off / on | Misses of 288, off / on | Trace non-harm screen | Decision / receipt wait, ms | Receipt larger in warm tail |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| 30153421 | Aligned | 44.51 / 52.48 | 71 / 71 | No | 8.28 / 7.90 | 7/12 |
| 30153421 | Shifted | 24.43 / 20.16 | 10 / 3 | Yes | 4.66 / 4.37 | 5/12 |
| 10825048 | Shifted | 22.63 / 21.50 | 7 / 6 | No | 5.46 / 4.80 | 6/12 |
| 10825048 | Aligned | 48.79 / 50.77 | 73 / 67 | Yes | 7.20 / 12.08 | 12/12 |

Waits are separate medians over each traced wave's 12 slowest warm offers,
not additive p99 components. The second aligned pair passed both the
one-sided screen and the descriptive 5% historical p99 closeness check.
It yielded the only predeclared single-fence lead: receipt waiting exceeded
decision waiting on all 12 sampled tails. The first aligned pair failed the
screen and is diagnostic only. Neither shifted trace gave a consistent
single-fence lead, and the passing shifted pair's historical p99 was more
than 5% lower than its control. Trace non-harm is not timing equivalence.

Across the four tail subsets, median native scan was 0.20--0.40 ms, payload
decode 0.34--0.46 ms, and measured journal commit 0.55--0.83 ms. On the
qualifying aligned trace, subtracting decision wait alone from the same
warm receipts left 49 of 64 misses; subtracting receipt wait alone left
23, and subtracting both left 6. This is exploratory arithmetic on a
fixed trace, not the observed outcome of removing either gate. Request
order and other work may change under intervention.

All 1,152 instrumented offers had a unique out-of-band record and reconciled
phase durations. No service retries occurred in the warm trace rows. All
7,680 Captures and 19,200 live Recalls met 100 ms, all acknowledged Captures
replayed, returned receipts reopened, and all 384 native oracle probes plus
192 extra ordered pinned comparisons matched. Backfill, retirement,
future-only epoch and interrupted checkpoint checks passed. The timed
matrix was ordinary, not race-instrumented. A separate race-instrumented
collector test accepted 288 concurrent records and rejected duplicate and
wrong-lane IDs without overwriting evidence.

**Decision:** no baseline promotion. Test receipt contention on a causal
control before implementing lock avoidance. Keep the decision fence as a
separate variable, and keep the receipt durable and guarded. See [next
steps](NEXT.md).

Re-score with `node score.mjs | diff -u summary.json -`, verify scorer
guards with `node --test schedule.test.mjs`, and replay with
`sh run.sh EMPTY_DIR REPO`. Run `sh test-collector.sh` separately; it is
not part of the latency matrix.

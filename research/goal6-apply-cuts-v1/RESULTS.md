# Ready-eight survives process cuts, but freshness varies with arrivals

All six application-store SIGKILL cuts passed under race instrumentation.
Both one- and eight-outcome groups were absent after a staged-before-
commit cut, and retried as fresh work. At the committed-before-return
and acknowledged cuts, the whole group reopened and every replay was
a duplicate. In every case the final recovered snapshot, primary and
parent posteriors, and residual candidates matched stock serial
application. This does not qualify power-loss recovery or the interval
between committing the separate booking ledger and starting application.

| Ordinary schedule | Audit within 20 ms, serial / ready-eight (of 96) | Ready-eight commit groups | Ready-eight audit p95 |
| --- | ---: | ---: | ---: |
| Aligned bursts | 24 / 88 | 12 | 20.458 ms |
| Bursts +5 ms | 28 / 88 | 12 | 20.053 ms |
| Bursts +13 ms | 27 / 80 | 12 | 21.651 ms |
| Each burst spread over 7 ms | 26 / 48 | 29 | 37.867 ms |

Ordinary ready-eight brought **304/384** audits in by 20 ms versus
**105/384** serial, and all admitted outcomes survived reopen.
Every ordinary Capture met 100 ms in both arms; timely Recall was
400/400 ready-eight versus 358/400 serial. No ordinary ready-eight
pair exceeded the paired +3 ms Capture or Recall p95 guard, but none
passed the full gate, because of audit misses. The staggered schedule
fragmented ready groups and gave up some commit amortization. Each
schedule had only one pair per build; phase comparisons are not a
latency distribution guarantee.

Race ready-eight applied all 384 audit offers eventually versus 170
for serial, but both arms had zero timely audits and zero timely
Recalls. Race ready-eight therefore passed the admission/drain
component but not the serving or freshness gates. Refusals stayed in
the offered denominators.

**Decision:** retain ready-eight for aligned arrivals and retain the
single-store recovery proof. Do not promote it as the serving baseline.
Test a bounded collection window controlled by the oldest offer's
deadline, with zero-wait retained as a control. The observation that
all shifted bursts still missed rules out blaming fragmentation alone.
Recheck Capture, Recall, and the fixed 20 ms audit target. A separate
durable booking-to-application handoff test remains open.

Apple M4, Go 1.27.4 darwin/arm64, GOMAXPROCS=4. Run
`bash run.sh FRESH_OUTPUT_DIR /path/to/eventframed`, then
`node score.mjs FRESH_OUTPUT_DIR`. Archived logs also rescore from gzip.

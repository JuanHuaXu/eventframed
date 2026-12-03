# Faster audit application cannot meet an unavailable source's deadline

This replay separates the policy's earliest legal application time
from the time spent in and around application. For a recovered head,
the floor is the later of its availability and the younger jobs'
3 ms availability. For an expired head, the floor includes the full
lease. The clock starts at the original offer, not at admission.
Within the tested bursts, acknowledgments share one completion boundary.

| Lease | Actual in 20 ms | Zero post-ready elapsed | Remove measured application only | Remove all other post-ready elapsed |
| --- | ---: | ---: | ---: | ---: |
| 12 ms | 116 / 155 / 153 | 354 / 354 / 354 | 347 / 354 / 347 | 189 / 211 / 181 |
| 30 ms | 112 / 104 / 104 | 192 / 192 / 192 | 152 / 176 / 176 | 120 / 112 / 112 |
| 60 ms | 104 / 104 / 96 | 192 / 192 / 192 | 176 / 168 / 168 | 120 / 128 / 120 |

Each cell gives two archived ordinary counts and the fresh ordinary
repeat, each out of 384 offers. The fresh ordinary runs met all
160 Capture and 400 Recall deadlines per lease at 100 ms. The actual
fresh audit applications were 354, 365, and 378 per lease, respectively,
all reproduced during receipt replay. Projections hold the disposition and measured charges
fixed rather than substituting timing from a different arm.
At 60 ms, 186 of the eventual applications were already late at
the policy floor and another six offers expired. At 12 ms, the
floor permits more timely siblings but 30 heads expire. Thus zero
application time cannot meet the end-to-end gate under any tested
lease. Shortening the clock to start at the readiness floor would
instead yield 362/384, 362/384, and 370/384 in the 60 ms runs. That is useful
attribution, not a pass or a replacement deadline.

Among bursts that could still make the 20 ms deadline at the floor,
the median application charge was about 9.3 to 10.1 ms across the
ordinary arms, versus 1.6 to 2.3 ms for the combined post-ready
remainder. The remainder includes wait and bookkeeping, not a
named independently removable phase. Removing application wins
more in the replay than removing that entire remainder. Neither
projection is a measured effect of a software change. The race
traces had zero actual timely completions and are not release
timing estimates.

**Decision:** retain the diagnostic and fast application as a
ready-work lead. Retire storage-only or dispatcher-only tuning
as a rescue for the full freshness contract with these arrival
schedules and fixed dispositions. A different scheduling policy
needs an independently defensible dependency boundary, or earlier
sources; these fixtures share a target and provide no permission
to reorder. Require actual mixed-load foreground, receipt replay,
ordering, and original-clock freshness evidence before promotion.
No daemon or baseline change.

Run `node --test score.test.mjs` and `node score.mjs` from this
directory. To collect another repeat, run
`bash ../goal6-source-delay-v1/run.sh FRESH_OUTPUT_DIR` and pass
that directory as the third scorer argument, after the archived log
directory and its first repeat. The replay uses validated raw
traces. The original runner's lab source is synthetic, and repeating
its schedules does not provide independent confirmation.

# Ready groups improve normal booking bursts without a collection timer

The queue and crash tests passed under race instrumentation.
Across all 72 waves, each accepted booking committed and was
retained after reopen. Refusals remained visible in the 384
offered-per-cell denominator. The table reports completions
within 2 ms of the intended offer.

| Build / arrivals | Singleton | Ready-only groups | With collection timer |
| --- | ---: | ---: | ---: |
| Ordinary paced | 384 | 384 | 382 |
| Ordinary burst | 139 | 384 | 384 |
| Ordinary pressure | 148 | 384 | 384 |
| Race paced | 384 | 384 | 384 |
| Race burst | 8 | 56 | 72 |
| Race pressure | 8 | 32 | 32 |

Ready-only ordinary mean group size was 1.00 paced, 8.00 burst,
and 2.84 pressure. Ordinary pressure p99 fell from 5.059 ms
to 1.106 ms with ready grouping and .668 ms with collection.
The collection timer raised paced p95 from .617 to .860 ms
ordinary and .726 to 1.621 ms under race instrumentation
compared with ready-only. The nominal 250 us collection wait
measured .327 ms ordinary and .398 ms race p95 on paced traffic,
including scheduling effects.

Race pressure booked 91/384 singleton and 160/384 in each
grouped arm. Race burst grouped arms accepted all 384 but
missed most deadlines. Booking durability remained intact; this
is capacity and latency evidence, not a logical failure.

**Decision:** retain ready-only grouping as the next isolated
booking control. Do not enable the timer by default: its savings
on pressure traded off paced latency without fixing race tails.
Next qualify competing foreground requests and verifier completion
at a declared load. No production or serving baseline change.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY`, then
`node score.mjs EXISTING_OUTPUT_DIRECTORY`. Raw wave traces
and summaries for both builds are archived.

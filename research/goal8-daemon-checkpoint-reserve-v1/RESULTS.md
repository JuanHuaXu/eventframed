# Checkpoint and reserve preserve two gains, but not the joint serving gate

Two serial eight-wave matrices crossed checkpoint publication
and the earlier-cutoff reserve on aligned and shifted clocks.
Each wave used 960 prefilled rows and the 40 Capture/s,
100 live Recall/s and 12 historical reads/s schedule. The four
arms observed the same maintenance snapshot within each seed
and clock family (runtime 1,700 or 1,702). Ready-only Capture
grouping, exact Flat prefilter, audit credit and durable receipt
validation remained fixed.

| Clock | Seed | Restart ms, baseline / combined | Timely audits, baseline / combined (of 2689) | Historical misses, baseline / combined (of 288) | Earlier/ordinary audits retained? | Relative joint gate |
| --- | --- | ---: | ---: | ---: | --- | --- |
| Aligned | 87618181 | 118.54 / 74.54 | 68 / 99 | 70 / 75 | Yes | Fail |
| Aligned | 41927788 | 114.53 / 68.96 | 68 / 99 | 74 / 74 | Yes | Pass |
| Shifted | 87618181 | 118.62 / 76.86 | 77 / 117 | 10 / 11 | Yes | Fail |
| Shifted | 41927788 | 114.66 / 68.94 | 59 / 118 | 7 / 7 | No (ordinary 3 to 2) | Fail |

All four combined restarts met 100 ms; all four observe/FIFO
restarts missed. The measured publication requests across the
publication arms completed in 19.11--20.82 ms from the offer.
The reserve raised one-second audit completions with or without
publication. Without checkpointing it added 30--58 timely jobs
per matched set; with checkpointing it added 14--29. The observed
interaction was -1 to -37 completions. Do not add the two
components' separately observed gains or infer a causal
mechanism from these eight pairwise contrasts.

The combined arms completed 433 timely audits versus 272 for
baseline at 1,920 versus 1,916 starts and 10,756 nominations
per policy. Most jobs still did not finish within a second.
The combined arms had 167 historical deadline misses versus
161 in baseline. All historical arms missed the absolute
20 ms target, so even the relative aligned pass is not a
release qualification. The shifted reverse-order baseline
also missed four Capture and 11 live Recall deadlines; keep
that adverse baseline in the record.

All 15,360 acknowledged Captures replayed exactly; returned
journal IDs reopened, all 768 native oracle checks matched,
and the cutoff, retirement and interrupted-checkpoint controls
passed. These are process-death and cutoff checks, not
power-loss or downstream learning validation.

**Decision:** retain checkpoint and reserve as compatible
component candidates in this fixture, but leave the serving
baseline unchanged. See [next steps](NEXT.md) for historical
reads and bounded maintenance. No deployment.

Re-score with `node score.mjs aligned`, `node score.mjs shifted`
and `node matrix.mjs`, and replay with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`. The archived summaries
contain all four arms, interaction contrasts and cohort counts.

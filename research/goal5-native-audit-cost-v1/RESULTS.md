# Cutting audit work does not restore native Recall deadlines

Each arm offered 160 Captures at 40/s and 800 Recalls at 200/s
after restart. Both Go builds passed exact recovery, cutoff,
persisted packet, duplicate, and audit counter checks. All 18
resumed waves met 160/160 Capture deadlines.

| Build | Schedule | Timely Recall (of 800), full / nomination-only / off | Returned-packet p99 ms, full / nomination-only / off |
| --- | ---: | --- | --- |
| Ordinary | 2609 | 800 / 800 / 800 | 21.67 / 21.09 / 9.32 |
| Ordinary | 2621 | 800 / 800 / 800 | 17.73 / 7.20 / 8.03 |
| Ordinary | 2657 | 800 / 800 / 800 | 16.47 / 8.78 / 8.52 |
| Race | 2609 | 616 / 692 / 622 | 136.23 / 121.50 / 156.98 |
| Race | 2621 | 649 / 695 / 695 | 132.97 / 129.53 / 132.32 |
| Race | 2657 | 607 / 598 / 701 | 152.21 / 138.82 / 119.18 |

Nomination-only had lower returned-packet p99 than full in all six
matched comparisons, but lost nine timely Recalls on the last race
schedule. Fewer replies or more refusals can change returned-packet
p99, so it does not substitute for the offered-request deadline.
Removing preparation after removing queue/worker execution had
mixed race effects: -70, 0, and +103 timely Recalls. This contrast
does not isolate a stable preparation penalty.

The full arm completed 305-311 ordinary or 156-176 race audits
within 25 ms. The diagnostic cuts admitted and completed none.
No race arm met the Recall deadline, including all three off
arms. Ordinary first ACK always met 100 ms; race first ACK missed
on one schedule per arm. Because the resumed arm also changes
post-ready work, this does not isolate restart timing.

**Decision:** retire further tuning of the same slot/pacing policy
as a standalone rescue for the 200/s race Recall target. Keep
the two-slot ordinary result and measured audit counts; neither
diagnostic is a serving candidate. Move the next diagnostic to
foreground Recall: align time spent waiting before dequeue,
pinning/cutoff checks, and packet journal commit under concurrent
Capture. The missing deadline is not itself evidence of which
foreground stage dominates. No deployment, power-loss, or
downstream utility claim.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY`. Rescore archived
traces with `node score.mjs .`. The isolated runner removes its
disposable Go build cache.

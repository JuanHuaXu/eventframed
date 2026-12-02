# Exact journal suffix removes receipt work, not the serving gap

Both builds passed the dense-history parity matrix and negative
checks for missing revisions and cutoff equality. Integrated
receipt recovery, cutoffs, duplicates, packet journals and audit
accounting passed all 16 waves. Every resumed wave met 160/160
Capture deadlines. Both arms had four shared Recall workers.

| Build | Schedule | Receipt visits, full / suffix | Motion p99 µs, full / suffix | Timely Recall (of 800), full / suffix | Joint pass |
| --- | ---: | ---: | ---: | ---: | --- |
| Ordinary | 2741 | 156,280 / 47 | 16 / 1 | 800 / 800 | Yes |
| Ordinary | 2753 | 158,767 / 56 | 20 / 1 | 800 / 800 | Yes |
| Ordinary | 2777 | 151,329 / 32 | 19 / 1 | 800 / 800 | No |
| Ordinary | 2791 | 156,024 / 33 | 19 / 1 | 800 / 800 | Yes |
| Race | 2741 | 180,832 / 240 | 89 / 10 | 796 / 779 | No |
| Race | 2753 | 181,190 / 224 | 110 / 8 | 771 / 796 | No |
| Race | 2777 | 181,550 / 215 | 109 / 9 | 793 / 795 | No |
| Race | 2791 | 180,494 / 248 | 92 / 10 | 799 / 798 | No |

Each arm executed about 819-985 journal validation calls per resumed
wave, including retries. The suffix reduced receipt visits by more
than 99.8% in each matched pair. It leaves the same cutoff and semantic
checks in the shared predicate and retains the SQLite durable write
and the archive lock. The visits and phase times are per fixture,
not proof that all lock-held activity fell by the same amount.

Ordinary schedule 2777 missed the Capture-p99 guard (17.95 vs
15.38 ms). The four race suffix arms all missed the absolute
Recall gate. Only the first race suffix run met the 100 ms first
ACK gate (99.433 ms); the others were 100.384-102.568 ms.
Recall p99 improved in three race pairs but regressed in the
first; returned-packet p99 does not account for refused or
conflicted offers. Both race pairs with improved timely Recall
met the relative guard, not the absolute gate.

**Decision:** keep as an exact work reduction within the verified
dense-prefix adapter, not a new serving baseline. Microsecond
savings do not justify treating snapshot-motion computation as
the source of the remaining millisecond-scale tails. Next
qualify the prior ready-only journal batching lead on this
native archive fixture, preserving per-request cutoff checks,
ACK-after-commit, restart and audit gates. No deployment,
power-loss, or downstream utility result.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY` and rescore archived
logs with `node score.mjs .`. The isolated runner removes its Go cache.

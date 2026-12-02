# Exact service shortcuts help native recovery serving but do not qualify it

Both ordinary and race suites passed their correctness checks on the
isolated native archive fixture. Each wave recovered the 104-receipt
crash boundary, ran real handlers and background audits, verified
every returned packet's persisted journal, reopened the final
acknowledged receipts, and checked a duplicate Capture. All eight
resumed waves met all 160 Capture deadlines. The exact arms
executed the shortcut on 411, 859, 479 and 950 rank attempts.

| Build | Recall/s | Timely Recall original / exact | Returned Recall p99 original / exact | First ACK original / exact | Timely audits original / exact |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ordinary | 100 | 400 / 400 | 15.50 / 14.05 ms | 34.24 / 36.51 ms | 267 / 263 |
| Ordinary | 200 | 800 / 800 | 21.99 / 17.07 ms | 33.87 / 34.49 ms | 295 / 303 |
| Race | 100 | 396 / 399 | 56.60 / 44.18 ms | 98.57 / 100.78 ms | 116 / 173 |
| Race | 200 | 211 / 747 | 190.70 / 129.86 ms | 97.25 / 101.68 ms | 10 / 23 |

The two ordinary pairs passed the absolute and relative gates.
The two race pairs improved the relative measures but both
missed the absolute gate. At 200/s the exact race arm returned
783 packets: 36 were late, 16 offers were refused, and one
conflicted. The original arm had 201 refusals and eight conflicts.
At 100/s the exact race arm missed one live Recall to conflict.
First ACK exceeded 100 ms in both exact race pairs.

The change is the joint service shortcut, not new native search or
an isolated estimate of either component. Counters prove route use;
historical cutoff, restart receipt and packet-journal checks prove
the fixture invariants, not universal packet equality over different
live interleavings. There is one matched schedule per rate and build.
No power-loss, network, deployed, or downstream utility result.

**Decision:** retain as a native serving candidate and keep the
existing baseline. Confirm on independent schedules, and address
the restart and overload misses without trading away exact receipts
or audit accounting. Ordinary passes do not clear the race gate.

Replay with `bash run.sh EXISTING_OUTPUT_DIRECTORY`. The runner
uses pinned offline dependencies and a disposable Go cache.
Recompute the summary with `node score.mjs EVIDENCE_DIRECTORY`;
it reads the compressed logs when raw logs are absent.

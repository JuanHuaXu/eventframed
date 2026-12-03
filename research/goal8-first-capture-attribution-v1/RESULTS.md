# The restart margin can miss without a policy change

Eight fresh launch blocks ran the three paired comparisons in
[the protocol](PROTOCOL.md). All 48 ordinary launches recovered
the exact live receipts and correct sealed or unsealed archive
state. All first durable Capture acknowledgments were 22.64-30.42 ms,
under the 100 ms absolute limit.

| Pair | 5% checks passed | Median role-1 / role-0 ratio | Observed ratio range |
| --- | ---: | ---: | ---: |
| Staged vs. staged, trace off | 5/8 | 1.0090 | 0.9266-1.1848 |
| Interleaved vs. staged, trace off | 8/8 | 1.0014 | 0.9580-1.0349 |
| Interleaved vs. staged, trace on | 7/8 | 0.9855 | 0.9035-1.1550 |

Thus unchanged backup policy can miss the 5% gate on this host.
This is not evidence that the earlier cross-policy misses can
all be dismissed: the previous 16-pair replay passed 12/16,
and eight new passing cross-policy pairs do not prove a general
restart speed advantage or satisfy a release gate. Host cache
state remained uncontrolled and these counts are small.

## First Capture attribution

| Traced phase across 16 launches | Median | Observed range |
| --- | ---: | ---: |
| Store Open | 19.42 ms | 16.66-21.39 ms |
| Native transaction | 8.54 ms | 7.54-9.33 ms |
| Capture queue configuration and mark setup | 3.67 us | 2.33-10.96 us |
| Enqueue to worker pickup | 2.08 us | 1.63-2.75 us |
| Writer/event lock wait | 0.44 us | 0.33-0.88 us |

Clock boundaries partition the ACK duration, but per-phase
medians do not add. The only traced cross-policy relative miss
was 15.5%; the pair differed by 2.71 ms in Open and 1.13 ms in
the native transaction. Only five of eight blocks passed the
one-sided trace perturbation screen, so use the phase sizes to
choose where to investigate, not as evidence for profiler
non-interference or causal effects of the seal policy.

The six race-build launches in the first block also recovered the
right cut and emitted no race report. Their first ACKs took
192-203 ms; those timings were excluded from every timing summary
and gate for ordinary launches. The scorer rejects a changed
same-policy arm, an impossible timestamp, and a trace on an
untraced arm. An initial setup stopped on an ambiguous runner
anchor before any timed launch.

**Decision:** retain the previously confirmed fixed-schedule
serving result, but do not promote the combined restart/default
baseline. Retire queue readiness as the next restart rescue for
this fixture; it did not account for the measured delays.
[Next](NEXT.md), check the isolated configured-service path
without changing the restart guard or any production setting.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay on Darwin/arm64 and APFS
with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.

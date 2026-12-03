# Registration changes identify stale answers on executable tests

Nineteen literal argument combinations came from four public
configuration tests. The collector preserved the original grouping
and stripped assertions. Old and target results came from executing
the exact revision's Config.Parse with a disposable HOME. The daemon,
listeners, providers and production stores were not started.

| Policy | Target checks | Correct / wrong per Codex replica | Stale answers repaired |
| --- | ---: | ---: | ---: |
| Raw old parser, deterministic reference | 0 | 16 / 3 | 0 |
| Fixed-seed random | 5 | 16 / 3 | 0 |
| Old-rejection uncertainty | 5 | 16 / 3 | 0 |
| Changed-registration priority | 5 | 19 / 0 | 3 |

All six outputs were valid. The prioritized checks found all three
changed outcomes in both replicas, passing the predeclared pilot
gate. The random and uncertainty selections coincided; they are not
independent acquisition comparisons. The finite-suite expectation
for uniform random selection was 0.79 repairs per five checks.
All three actual discrepancies were in the single working-belief
and composition test group; this is one clustered policy-change
case, not evidence across independent configuration changes.

| Repeated acquisition cost | Random | Uncertainty | Targeted |
| --- | ---: | ---: | ---: |
| Median for five in-process Parse calls | 46.0 us | 46.2 us | 47.7 us |
| Median child-process wall time | 1.86 ms | 1.90 ms | 1.95 ms |

The acquisition repeat contains 12 interleaved launches per arm.
Extracting both flag registries cost an additional 6.58 ms once
in this run and is needed only by targeted selection. Process and
parser timings exclude agent inference. Warm parsing costs were
close, but the total cold costs are not matched. A single direct
parser batch of all 19 labels spent 296 us in Parse; if the exact
parser is cheap and accessible, invoking it directly remains the
control to beat. The first-call wall times varied strongly and
do not establish a direct-vs-selective latency advantage.

**Decision:** keep registration changes as a prioritization signal
for versioned fallback when rechecks are actually expensive or
capped. Do not promote it over direct parsing in this fixture.
This is a downstream, executable public-test pilot, not proof of
utility on unstructured agent tasks or a Goal 7 equal-total-cost
win. No baseline or production change and no sealed task use.

Rescore with `node score.mjs`; run `node --test priority.test.mjs`
for the allocation check. The plan and label modes of `run.sh`
rebuild from immutable public commits and remove the private Go
cache. Selection preceded every target check, and reference labels
were collected only after the agent replies.

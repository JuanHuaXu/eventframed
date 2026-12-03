# Research checkpoint: delayed evidence and durable result observation

This branch archives six completed studies. It does not change the
published EventFramed runtime or promote a serving baseline.

| Research question | Evidence | Decision |
| --- | --- | --- |
| Can delayed labels recover adaptation without reversal harm? | [Carry and mixture](../goal2-delayed-mix-v1/RESULTS.md), [carry fences](../goal2-delayed-fence-v1/RESULTS.md) | Keep carry and the gap fence as component controls; no promotion. |
| Can revision differences select useful rechecks? | [Executable configuration pilot](../goal5-config-agent-v1/RESULTS.md) | Retain as a prioritization lead; only one cluster changed, and total cost was not matched. |
| Can forecast-guided checks beat a timer under load? | [Matched timer comparison](../goal8-tau-forecast-loaded-v2/RESULTS.md), [visibility attribution](../goal8-tau-visibility-v1/RESULTS.md), [acknowledgment intervention](../goal8-tau-sink-autocommit-v1/RESULTS.md) | Keep the timer and the measurement witnesses; no promotion. This concerns when to check for a durable result, not when to start an agent turn. |

The captured evidence consists of synthetic runs and a public
configuration-test pilot with constrained answer labels. There are
no production conversations, runtime data, or downloaded pilot ZIPs
in this checkpoint.

From each experiment's directory, run `node score.mjs | diff -u summary.json -`.
Where present, run `node --test *.test.mjs`. These commands verify the
archived evidence and directed checks. A fresh Go replay is a
separate step: some `run.sh` scripts require pinned lab revisions
and cached dependencies beyond this curated branch. See their
protocols and runners for the exact inputs. Observed timings are
specific to the lab; they are not production latency estimates.

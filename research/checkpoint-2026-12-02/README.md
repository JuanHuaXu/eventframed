# December 2 research checkpoint

This checkpoint extends the native Recall and audit research branch.
It contains synthetic fixtures, isolated research overlays, and
results. It does not change the shipped daemon or promote a baseline.

| Study | Retained component | Gate still missed |
| --- | --- | --- |
| [Balanced parity](../goal4-balanced-information-v1/RESULTS.md) and [activation attribution](../goal4-activation-attribution-v1/RESULTS.md) | Better matched-receipt early scoring than the centered estimator; simulator-only feature-selection diagnostic | Early recovery and hard-scout retention; looser admission made recovery worse |
| [Native stale-journal confirmation](../goal5-native-early-confirm-v1/RESULTS.md) | Reject-only guard moved about 77% of stale verdicts out of the journal lock in race runs | Timely Recall advantage did not repeat; full gate passed only one race schedule |
| [Equal-cost falsification](../goal7-recoverable-prefix-v1/RESULTS.md) | Structural actionability improved sparse correction yield | Refutation coverage fell; no non-null joint pass |

The individual reports link their protocols, runners and archived
results. Same-seed timing repeats are reproducibility checks, not
independent confirmation. No production traffic or private session
content is part of this checkpoint.

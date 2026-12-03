# December 3 research checkpoint: serving and recovery

No release or production changes. The isolated handler comparator is four
Recall workers with a corpus-bound SQLite DELETE journal in synchronous=FULL
mode. Native journaling remains the matched control. The studies use
synthetic data, not production sessions. The live-backup failure is included.

| Study | What survived | What did not |
| --- | --- | --- |
| [Exact native witness reuse](../goal3-native-witness-v1/RESULTS.md) | Exact same-scope reuse reduced native search calls without changing checked projections. | No evidence yet of faster valid split decisions or live overlap at those rates. |
| [Pinned historical audits](../goal6-pinned-audit-batch-v1/RESULTS.md), [admission window](../goal6-audit-admission-window-v1/RESULTS.md) | Bounded historical reads preserved the tested offer-time inventory. | No promotion on the joint serving gate. |
| [Handler trace](../goal6-handler-audit-trace-v1/RESULTS.md), [ready-only reuse](../goal6-ready-pin-reuse-v1/RESULTS.md), [worker width](../goal6-handler-width-audit-v1/RESULTS.md) | Ready-only reuse cut pin resolutions on clustered audits, and four workers were the stronger comparator. | Fewer pins and more workers did not solve the foreground tail. |
| [Split journal](../goal6-flat-split-journal-v1/RESULTS.md), [matched handler screen](../goal6-handler-journal-isolation-v1/RESULTS.md) | DELETE/FULL passed both ordinary joint screens and preserved checked durable receipts. | WAL/FULL missed a repeat Capture guard; neither became a release default. |
| [Paired startup and restore](../goal8-sidecar-paired-recovery-v1/RESULTS.md), [live backup screen](../goal8-sidecar-loaded-backup-v1/RESULTS.md) | Reserved startup survived process cuts; fenced backup restored the checked corpus and journal together. | Fenced live backup missed the relative tail guard; unfenced copy stalled a clustered wave. |

Each linked experiment has its own scope and replay instructions.
The overlay-running scripts use the checked-out checkpoint as the default
source of synthetic research inputs; set `EVENTFRAMED_REPLAY_REF` to the
checkpoint commit to run against another checkout without changing its branch.
The shipped EventFramed and LibraVDB source pins are unchanged.
The live backup screen is an interrupted run, not a successful confirmation.

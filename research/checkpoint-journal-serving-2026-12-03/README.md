# Sustained serving and paired journal recovery

This checkpoint contains isolated overlays, synthetic measurements, and
scorers. It does not change the daemon or any release default.

| Study | Result and decision |
| --- | --- |
| [Receipt execution attribution](../goal8-receipt-sync-attribution-v1/RESULTS.md) and [corpus fences](../goal8-receipt-fence-breakdown-v1/RESULTS.md) | Retain as diagnostics; execution spans do not isolate storage-flush cost. |
| [Ready-only Capture grouping](../goal8-capture-group-paired-load-v1/RESULTS.md) and [sustained serving and restart](../goal8-capture-group-sustained-restart-v1/RESULTS.md) | Keep cap four as the clustered lab comparator. The bounded-map restore still rejects late backups. |
| [Verified-generation installation](../goal8-direct-generation-restore-v1/RESULTS.md) | Keep as the lab restore comparator on the tested budgets. |
| [Journal compaction](../goal8-journal-generation-compaction-v1/RESULTS.md) and [paired-backup serving under part pressure](../goal8-compaction-paired-load-v1/RESULTS.md) | Keep compaction and archive isolation as recovery components. Do not promote the fixed schedule. |
| [Early admission and watermark scheduling](../goal8-journal-watermark-v1/RESULTS.md) | Evaluate rejection cost, recovery coverage, and serving separately. |

Each study's protocol specifies its denominators, workload, and checks.
Use the saved logs and scorer before replaying. For full replay, the
study scripts require Darwin/arm64, APFS, Node, a local Go toolchain and
the pinned Go modules already available locally. The journal wrappers
pin a single committed checkpoint tree for the nested overlays. Run
them from this branch with a fresh output directory; the historical
daemon source and older research dependencies are separately pinned.
No private transcripts, database images, or production configuration
are inputs to these studies.

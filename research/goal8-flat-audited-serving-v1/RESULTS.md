# Flat is faster but loses retrieval hits and audit breadth

| Arm | Recall/capture/delete p99 ms | Hits / 4320 | Audits completed | Distinct audited scopes | CPU s | Restart to health ms |
|---|---|---:|---:|---:|---:|---:|
| HNSW 1 | 13.92 / 15.04 / 15.40 | 4301 | 430 | 391 | 51.57 | 413.04 |
| Flat 1 | 12.99 / 8.19 / 9.24 | 4142 | 418 | 211 | 22.31 | 197.60 |
| Flat 2 | 12.93 / 7.80 / 10.16 | 4142 | 421 | 209 | 22.25 | 193.87 |
| HNSW 2 | 14.37 / 15.49 / 16.12 | 4301 | 425 | 385 | 51.92 | 416.43 |

All 21,600 scheduled requests completed within 100 ms, with no
observed leaks, request errors, or retired-ID replay. Completed
audits were all within one second and all arms ended with eight
pending. Flat dropped 786/814 nominations, compared with 487/479,
and each Flat arm audited substantially fewer distinct query scopes.
The trace records scope, not independence or audit usefulness.

Both matched [gates](PROTOCOL.md) failed: Flat lost 159 relevant hits
per paired arm (3.68 points of all recalls), and did not meet the
100 ms restart screen. Capture p99 dropped 46-50%, CPU fell about
57%, and process exit to health dropped about 52-53%. The process
kill was after serving had ended, not a loaded failover test.

Keep the speed and resource evidence, not Flat as the release
baseline. Diagnose where expected targets leave the pipeline before
considering rescue. These are unquantized bounded synthetic stores;
the target deficit is not a general property of exact Flat search.

Apply [activation patch](activation.patch) with the earlier Flat
store patch. Set receipt/long-cooldown/scope-trace flags to 1 and
EVENTFRAMED_LAB_INDEX to hnsw/flat/flat/hnsw on the prior harness.
[Raw rows](mixed.jsonl), [verifier](verify.mjs); exit 1 is the measured
gate failure. Daemon SHA-256:
4fd2f8b01dd41da524fa868211772bdb8988ff9cba2d3ea6e86af8282609ee19.

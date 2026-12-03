# Ready-only pin reuse saves resolutions when audits arrive together

The ordinary handler screen and same-seed replay each crossed
steady and clustered foreground arrivals with spaced or clustered
audit offers. All exposed audit results matched the historical
inventory at the offered commit. A directed native test held the
old pin across a newer committed write, read the unchanged old
inventory, and verified the lease count returned to zero after
release. FIFO and non-wait tests passed in both build modes.

| Per ordinary 12-audit wave | Separate pins | Ready-only pins | Historical scans, either arm |
| --- | ---: | ---: | ---: |
| Spaced audit offers | 12 | 12 | 24 |
| Clustered audit offers | 12 | 4 | 24 |

The exact groups were observed in every clustered block in both
runs, while no spaced offer found another ready audit to share.
The candidate reused retention only within the group, kept the
pin through each scan, and released it before publishing the
group's results. No cross-batch caching or cross-LSN reuse.
Followers in the initial ordinary burst/cluster blocks spent up
to 1.58 ms at queue p95, including work ahead of them; the lack
of a second native lock acquisition did not remove that wait.

Every ordinary deadline was met. Across both builds and passes
all 432 audits met 20 ms; successful audits verified 864 tenant
inventories. The relative foreground gate passed only 6/8
ordinary blocks on each run. Some misses occurred in spaced
blocks with zero reuse, which does not establish that sharing
caused the regression. Audit timing also varied: the clustered
burst replay had one pair in which audit p95 rose from 0.83 to
5.02 ms, even with only four pins. A short storage wait on the
group leader can affect multiple already-offered jobs.

In the race subset, both arms missed Recall deadlines: 12
versus 19 in the first run and 15 versus 34 in the replay
(separate versus ready-only). These one-wave race comparisons
did not qualify tail latency and do not estimate a release-build
penalty. The audit results and retention checks still passed.

**Decision:** keep ready-only pin reuse for exact same-commit
work as a measured component. Do not enable it as a serving
default or add a timer to manufacture overlap. Independent
foreground-capacity tests are still needed; pin counts alone
do not predict the shared foreground tail. No baseline or
production change.

Verify both archives with `node score.mjs | diff -u summary.json -`.
Rebuild the replay variant with
`sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`. The
runner uses pinned source, cached offline modules, and a
disposable Go cache.

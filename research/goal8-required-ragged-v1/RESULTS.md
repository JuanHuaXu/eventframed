# Goal 8: Required noncanonical compaction avoids the observed stop

All four ordinary runs reached the identical 262-row, 20-image
layout. The frozen images had sizes 2, 4, 6, 8, and fifteen 16s;
the hot image had two rows. No canonical pair existed. Both controls
stopped at the fan-out cap and refused the first duplicate replay
with `placement_degraded`. Both candidates merged the frozen 2+4
pair once and continued. The hot image was excluded.

| Ordinary arm | Timely resumed Capture / 160 | Timely valid resumed Recall / 400 | Receipt replay | Terminal images |
| --- | ---: | ---: | --- | ---: |
| Control 1 | 159 | 398 | Stopped / 503 | No terminal witness |
| Required 1 | 160 | 400 | 160/160 exact | 18 |
| Required 2 | 160 | 400 | 160/160 exact | 18 |
| Control 2 | 159 | 398 | Stopped / 503 | No terminal witness |

Both ordinary candidates also passed the first wave, verified all
eight pre-crash receipts, and retained all 264 rows. Accepted audits
completed in both (462/462 and 466/466). No observed manifest exceeded
20 images, and the largest terminal image held 16 rows. Ordinary
candidate exit-to-ready was 62.6--65.7 ms and exit-to-first-fresh-ACK
was 71.1--75.8 ms; the terminated controls did not emit a complete
paired host timing report, so ordinary restart non-inferiority is
not established.

In race builds, the required fallback never fired. Resumed timely
Capture was 90/160 and 86/160 in the candidates versus 81/160 and
88/160 in controls. All 400 Recalls per wave were on time and valid
in all four. All ACKs retired and replayed, all accepted audits
completed, and all arms ended at 15 images. Exit-to-first-fresh-ACK
was 116.2--116.9 ms versus 115.0--117.7 ms. The race results establish
neither a Capture speedup nor restart non-inferiority.

The focused required-selector fixture passed before, during and
after manifest-commit SIGKILL in ordinary and race builds. Each reopen
verified all seven rows, vector and payload matches, unchanged hot
image, receipt replay, and orphan reconciliation. This is process-death
evidence through the required commit route, not power-loss coverage.
Existing guards passed with no race report. The replay script returns
nonzero because ordinary controls reproduced the stop; it still
records all candidate and control scores.

**Decision: retain as a cap-availability component, no baseline
change.** This fixes a concrete selector rejection at the named
layout without raising limits. An arbitrary at-cap layout may still
have no eligible pair, and the race Capture bottleneck occurs even
without entering this fallback. Keep the headroom experiment closed;
attack physical-release time in the earlier loaded phase separately,
and test a genuinely no-fit layout before changing retention policy.

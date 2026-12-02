# Goal 8: Twelve slots recover but do not rescue the longer load

Each old owner acknowledged its configured maximum, refused the next
offer, and was killed before placing those rows. The replacement served
96 first-wave and 160 resumed Captures at 40/s, with 400 Recalls per
wave at 100/s and background audits enabled.

| Race arm | Timely resumed Capture / 160 | Eventual ACK / 160 | Timely valid resumed Recall / 400 | Exit to ready / first fresh ACK |
| --- | ---: | ---: | ---: | ---: |
| Eight 1 | 91 | 121 | 400 | 102.6 / 116.1 ms |
| Twelve 1 | 87 | 121 | 400 | 105.3 / 124.1 ms |
| Twelve 2 | 87 | 119 | 399 | 104.4 / 123.4 ms |
| Eight 2 | 85 | 122 | 400 | 104.5 / 120.2 ms |

All race first waves met both targets. Both twelve-row reopens
verified the old payloads, cutoff results and duplicate receipts. New
ACKs all retired and replayed exactly. Every accepted audit finished.
The larger cap did not improve total on-time ACKs consistently, did
not reduce refusals consistently, and reached the first fresh ACK
later in both paired observations. All race resumed arms served 40/40
Captures on time in their first 40-offer window, but only 5--13/40 in
their last. This is not a sustained 40/s pass.

**Ordinary hard failure.** All four ordinary arms hit 20 active
images. The placement worker stopped at `scan-manifest` with
`sealed segment fan-out cap`. The measured resumed traffic produced
159/160 timely Capture in both eight-slot runs and 159/160 and 160/160
in the twelve-slot runs. The first attempted duplicate replay returned
HTTP 503 `placement_degraded` in all four. In particular, 160/160
timely ACKs did not imply the system remained able to replay them.
The driver then stopped, so the full ordinary retirement, replay,
and audit-completion witnesses are incomplete. This is an observed
serving failure, not evidence of lost receipts or corrupt payloads.

The first ordinary pilot also failed replay in all four arms. The
recorded replay added failure reporting without changing serving;
it ran both builds even after the ordinary failure. The required
compaction selector can stop at the image cap when no canonical
pair or four-way group is selected; the ragged fallback is currently
idle-only. The artifacts do not establish that a legal ragged pair
existed in every failed layout.

**Decision: no baseline change; reject twelve-slot headroom as a
standalone rescue.** First preserve the at-cap manifest shape in the
failure evidence. Test whether a bounded noncanonical merge can free
an image on the required path without exceeding 16 rows per image or
reusing the hot image, and exercise its commit cuts before retesting
the longer workload. If no legal merge exists, retain the limit and
treat persistent retention geometry separately from append throughput.

# Native paired generations restored, but rotation blocked half the offers

The actual isolated Capture, Recall, and historical-audit handlers
completed all sixteen ordinary six-second waves. All ordinary
foreground offers met 100 ms and all historical audits met 20 ms.
Each generation run completed three rotations. The native-only
backup was refused on a generation-bound corpus; a verified
paired restore preserved the snapshot and pre-offer receipts,
excluded later messages, and rejected tampered native bytes.

| Variant | On-time restored offers | Relative serving passes | Joint passes |
| --- | ---: | ---: | ---: |
| Single sidecar, fixed timer | 24/24 | 1/4 | 1/4 |
| Generation journal, no backup | not offered | 1/4 | Serving diagnostic |
| Generation journal, fixed timer | 12/24 | 2/4 | 0/4 |

Every generation offer scheduled near a rotation saw a pending
predecessor and was refused before staging. The remaining twelve
sealed in 84.49-90.80 ms, versus 87.41-99.06 ms for the single
sidecar's 24. These are different admission cohorts: faster
accepted completions do not establish a faster policy.
Generation restore took 65.93-216.63 ms, versus 35.22-73.39 ms
for single-sidecar restore. The generation restore's offline,
private rebuild re-inserted verified receipts individually; that
work is charged, not hidden. Bootstrap interruption and atomic
publication of the restored directory were not qualified.

The no-backup generation arm missed the relative serving gate in
three profiles with rotation alone, so solving pending refusal
does not establish that the backend meets the tail requirement.
The rotation offset was chosen to expose the pending case, not
to estimate its natural frequency.

The race build reported no data race and both backup arms
restored 6/6 on time in its single clustered profile; no
rotation hit the pending backup boundary there. Its no-backup
control missed 135 Capture and 470 Recall deadlines, and its
absolute timings do not qualify serving performance.

**Decision:** preserve the paired correctness result; do not
promote either generation arm. Next isolate two costs: retain
proof-pinned offer-time snapshots while pending validation runs,
and reconstruct restores with a bounded bulk transaction in
a staging directory published only after verification. Retest the
same load and account for any stage expiry or rotation contention.
Retention of referenced frozen files and independent-device
backup remain out of scope. No production or release change.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.

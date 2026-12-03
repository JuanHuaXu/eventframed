# Bounded part selection under sustained load

Use the same two matched synthetic seeds as the watermark study:
414197 and 786433. Each ordinary wave lasts 24 seconds at 40
Captures/s, 100 Recalls/s, 12 audits/s, and 40 journal rotations.
Backup arms offer 24 paired backups. Keep the existing early
part-count admission, verified-generation restore, four-part merge,
one-item ready worker, and 27-part watermark.

The two watermark schedules each have a no-backup and backup arm.
The fixed control merges every fourth rotation and has backup
enabled. Only the `group-high-small*` arms select the minimum-byte
contiguous window within the newest 32 frozen parts. The
suffix remains the other watermark's selection policy. If scores tie,
select the newest window. Selection cannot bypass either the existing
part integrity checks or the authority revalidation at publication.

For both ordinary seeds, require the candidate backup arm to restore
the exact corpus cut and receipts on all 24 offers, finish every
Capture and Recall within 100 ms and every audit within 20 ms, and
stay within 5% of Capture and Recall p99 in each of the fixed backup,
suffix watermark backup, and smaller-window watermark no-backup
controls. The 1.5 s backup deadline measures offer-to-seal and is
separate from offline restore time. Count refused and late offers.
Record selected bytes and rewritten rows, reused output count, build
and publication duration, and the graceful Open diagnostic.
Graceful Open is not a test of restart latency after process death.

Run suffix and interior-window controls and directed process cuts
before/after authority publication in ordinary and race builds.
The two race serving arms run a full 24-second clustered wave for
the first seed, so they actually reach the watermark. Their timings
are diagnostics, not release qualifications. Require evidence that
the window choice was exercised, not just the absence of race reports.

Neither this replay nor the previous watermark run changes the
production binary or defaults. The results cannot establish
generalization, even if both seeds pass. A new confirmation fixture
is reserved for an ordinary pass. Trace backup seal subphases in a
separate study; aggregate seal time is not a phase-level diagnosis.

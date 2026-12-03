# Bound staged frozen-file sync to two workers

For each of two synthetic seeds (414197 and 786433), run both the
fixed-period suffix and the smaller-window 27-part watermark
fixtures. Each fixture runs three policies: interleaved clone/file
sync, stage all clones then sync in series, and the same staging
with two file syncs in flight. Reverse the policy run order on the
second seed. Every ordinary wave offers 40 Captures/s, 100 Recalls/s,
12 audits/s, 40 rotations and 24 paired backups over 24 seconds.
Use the same timers on all arms. The backup lane and a single
frozen batch slot per journal prevent multiplication across archives.

Do not replace file sync with directory sync or move it outside the
archive lease. Seek the first file error or expired context before
admitting additional work. Wait for any admitted syscall to finish;
only a successful batch can advance to directory sync, shape checks
and the manifest. Preserve earlier source and destination integrity
checks. Directed checks include canceled work, a paired sync failure,
directory failure, publication process cuts, and exact retained
archive restore after reclaim. Run them in ordinary and race builds.
The abbreviated race serving replay runs the three fixed-schedule
policies with six backup offers. Race serving timings are diagnostic.

Measure starts, successes, maximum in flight and both per-file
duration sum and first-start-to-last-finish wall duration. The
interleaved arm's wall span includes clone gaps; only staged
serial and staged parallel share ordering. Compare wall p95 on
matched offer times with equal frozen-file counts. Count all sealed
and exactly restored pairs, every failed or late serving offer,
and p99 for serving. Require the parallel arm to restore 24/24
pairs on time, finish every Capture and Recall within 100 ms
and every audit within 20 ms, and stay within 5% of Capture and
Recall p99 in both serial controls in each seed and fixture.
A favorable phase timing alone cannot substitute for this gate.
This stage has no new no-backup comparator; a serving pass would
still need an untouched and no-backup check before promotion.

# Smaller windows reduce rewrite work, not enough to qualify serving

These 24-second waves reused the part-pressure workload and seeds,
with 40 Capture/s, 100 Recall/s, 12 audits/s and 40 rotations.
All backup waves in the ordinary replay completed the 24 exact pair
restores within the offer-to-seal rule; restore itself ran offline.

| Ordinary backup arm | Rows rewritten | Build time | Capture p99 | Recall p99 | Audit p99 | Deadline misses: C / R / A |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 414197 fixed | 2,300 | 674.44 ms | 57.64 ms | 61.21 ms | 8.47 ms | 0 / 0 / 0 |
| 414197 watermark, suffix | 2,800 | 737.98 ms | 59.09 ms | 76.42 ms | 13.10 ms | 0 / 2 / 0 |
| 414197 watermark, smaller | 1,000 | 366.21 ms | 62.31 ms | 81.00 ms | 13.03 ms | 0 / 3 / 0 |
| 786433 fixed | 2,286 | 883.19 ms | 160.56 ms | 382.09 ms | 185.70 ms | 15 / 109 / 6 |
| 786433 watermark, suffix | 2,793 | 1,028.43 ms | 65.06 ms | 254.57 ms | 16.04 ms | 1 / 89 / 0 |
| 786433 watermark, smaller | 999 | 362.33 ms | 53.12 ms | 85.02 ms | 17.59 ms | 0 / 13 / 0 |

The smaller selector reduced rewrite volume by about 64% and summed
build duration by 50-65% against the respective suffix windows with
backup. None of its selected inputs had been produced by a previous
merge in the same run; both suffix waves reselected four outputs.
Both smaller backup waves left 25 frozen parts, as did both suffix
backup waves. The smaller selector failed the joint gate in both
seeds. It lost to the suffix on seed 414197 and beat both backup
controls on seed 786433, but missed 13 absolute Recall deadlines
and exceeded the relative p99 limits against its own no-backup
arm. Its no-backup Recall p99 was 53.87 and 49.11 ms, respectively.

The slow fixed wave on seed 786433 concentrated all misses in the
last six seconds. The suffix no-backup arm also missed 18 Recalls
in its second block, before its first compaction could run. These
control excursions caution against attributing the entire tail
reduction on that seed to window selection.

The candidate's backup-fence p95 was only 0.65/1.22 ms; the
after-callback seal duration was 198.42/197.42 ms at p95, versus
110.63/138.67 ms with fixed compaction. Those spans combine several
operations and are not proof of a cloning, sync, or verification
bottleneck individually. Graceful Open with backup took 63.57/62.16
ms for the candidate and 62.80/62.76 ms for the suffix control.
That is not a non-inferiority result for process-death restart.

The first setup reached the directed tests but ran no timed waves.
The interior planner exposed a suffix assumption: copying from the
selected start to the end picked up extra inputs and the publication
revalidation refused the merge. The corrected replay takes exactly
four inputs from either start and leaves that revalidation unchanged.
See [the rejected setup log](rejected-setup.txt).

The full clustered race waves published all five merges and restored
all 24 pairs in each arm, with no race report. The smaller and suffix
arms missed 799/798 Capture deadlines and 2,226/2,224 Recall
deadlines. These instrumentation-heavy waves confirm that the
watermark executed under race checking, not that serving qualified.
The directed process-cut checks also passed in both builds.

**Decision:** retain bounded window selection as a measured reduction
in compaction work, not as a serving or release policy. Keep the
existing baseline and leave untouched confirmation sealed. Next
isolate per-part clone and sync, peer/active hash and sync, exact
shape scans, and manifest publication in the post-callback path.
Test instrumentation overhead before choosing a rescue. Do not
defer a required durability or verification step past success.

Re-score from the saved evidence with `node score.mjs | diff -u summary.json -`
and run the scorer's negative controls with `node --test score.test.mjs`.
Replay on Darwin/arm64 and APFS with `sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.

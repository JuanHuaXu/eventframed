# Absolute restart timing held; the 5% margin did not

The [frozen protocol](PROTOCOL.md) produced 16 ordinary matched
pairs in eight fresh launch blocks. Every ordinary launch
recovered the exact 256 pre-exit Captures and 16 audit receipts,
and preserved the sealed/unsealed archive distinction. The
staged candidate reached the first fresh durable Capture in
24.97-30.42 ms and passed 16/16 absolute 100 ms checks. It
passed only 12/16 individual relative checks. These are
process-cold restarts on the same lab host with uncontrolled
host-cache state, not a host reboot or OpenClaw startup.

| Block / cut | Interleaved ACK | Staged ACK | Difference in Open | Difference after Open | Relative miss |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0 / unsealed | 25.78 ms | 28.65 ms | +0.23 ms | +2.64 ms | +11.1% |
| 1 / sealed | 27.35 ms | 30.42 ms | +0.72 ms | +2.36 ms | +11.2% |
| 4 / sealed | 23.14 ms | 27.68 ms | +4.74 ms | -0.19 ms | +19.6% |
| 5 / sealed | 27.47 ms | 29.48 ms | -0.09 ms | +2.11 ms | +7.3% |

The median ratio across all 16 pairs was 0.9585. In contrast,
the median of the eight worst-within-block ratios was 1.0501,
and its predeclared one-sided 96.48% upper order-statistic
bound was 1.1125, conditional on the launch-block assumptions.
A favorable typical single pair cannot qualify the tails.

Three misses arose primarily after Open, while the largest arose
during Open. Three of four misses were staged-first pairs, out of
eight staged-first and eight interleaved-first pairs overall.
This is a small order-stratified diagnostic, not a cause or an
excuse to discard those pairs. No same-policy noise control was
run. The post-Open interval includes queue setup and the first
durable Capture, and does not yet isolate either operation.

The four race-build launches in the first block also recovered
the correct cuts without a reported race. Their first ACKs
took 191-197 ms. They are excluded from all restart timing gates
and inference. The scorer rejected changed launch order, a
negative phase duration, and the wrong post-cut archive state.

**Decision:** preserve the confirmed staged-serial serving result.
Do not promote the combined serving/restart baseline: the
relative margin missed despite correct recovery and absolute timing.
Next [calibrate same-policy restart noise and trace the first
Capture path](NEXT.md); do not relax the original 5% criterion.

Re-score with `node score.mjs | diff -u summary.json -` and run
`node --test score.test.mjs`. Replay on Darwin/arm64 and APFS with
`sh run.sh EMPTY_OUTPUT_DIRECTORY REPO`.

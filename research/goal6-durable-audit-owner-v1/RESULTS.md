# Capture owns the shared lock during late ordinary audit batches

Four paired all-ready waves per build kept the same 40 Capture/s,
100 Recall/s and 96 audit offers. Ordinary trace-off/on arms completed
352/360 of 384 audits within 20 ms, respectively. All ordinary audits
eventually applied and all 160 Captures and 400 Recalls per arm
finished within 100 ms. One wave per arm met the joint target.

Three traced ordinary batches were late. Of 25.721 ms of combined
audit writer wait in those batches, 25.610 ms (99.57%) overlapped
exclusive Capture Put ownership. Put overlapped 7.213, 8.632 and
9.765 ms in the three affected waves. Recall journal and graph
read holds and uncovered gaps account for the remainder. Earlier
attribution of Capture waits to Recall journal owners was the
opposite direction and a different fixture; it does not identify
the owner of these audit waits.

All four ordinary pairs passed the predeclared trace-neutrality
screen; their audit count differed by at most one burst and the
largest absolute foreground p95 difference was 2.562 ms. No race
pair passed neutrality or had a timely audit. Race owner breakdown is
preserved for investigation, not transferred to ordinary runs.

**Decision:** no baseline move. Trace Put subphases next: event lock,
lookup and encoding, and native transaction through snapshot
publication. Test shortening the measured dominant phase, not assuming
that moving encoding suffices. Keep durable event/runtime-state
atomicity, snapshot publication after commit, ambiguous-commit
reconciliation, and strict FIFO. Owner overlap is not a removable
latency budget. No production or provider access.

Run `bash run.sh FRESH_OUTPUT_DIR` in the research checkout, then
`node score.mjs FRESH_OUTPUT_DIR`. `node --test score.test.mjs` checks
partitioning; gzip logs reproduce the archived score.

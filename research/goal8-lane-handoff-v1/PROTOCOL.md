# Durable one-way append-lane handoff component

Use the pinned EventFramed Store and SQLite WAL with synchronous FULL in a
fresh synthetic root. Compare one eight-row lane, one sixteen-row lane,
and two precreated eight-row lanes. All use the same intent, native write
and checked receipt publication. Two lanes may switch once. The frozen
lane stays readable and counts against a sixteen-row physical cap. There
is no compaction, archive, lane reuse, or full service in this experiment.
All payloads are synthetic and at most 16 KiB serialized in the intent.
This limits logical payload volume, not file size or SQLite WAL growth.

Under one ordered owner, publish the lane-index change durably before
any native write to the successor. Reject the next new write when both
lanes are full, while exact repeats still return their original global
revision. A committed slot has both a checked receipt and exact native
content/vector. Before recovering any missing receipt, prove whether the
one unresolved native write exists and matches. Do not infer absence
from an EventFrame decoding error. Refuse unpublished reads and preserve
the availability cutoff on both lanes. An unexplained extra native row
must fail recovery without changing an otherwise valid pending receipt.

Kill the process at six boundaries: before the flip, after the SQLite
update before commit, after the flip commits, after the new intent, after
native write, and after receipt publication. Reopen after kill/reap and
verify the active pointer, prior receipts, absence or exact replay of
the ninth row, the physical cap, and exact historical reads. Process
death is not a lost-write or power-loss test. Run ordinary and race builds.

For each policy, run two short mirrored blocks. Seed seven rows; offer
eleven Captures at 40/s and 32 exact historical lookups at 100/s, including
future cutoffs that must remain absent. Score from original offer time,
including refusals in accepted/deadline counts. Compare the ninth total
write against the equal-capacity single lane. The load uses exact lookups,
not vector Recall or background audits, and ends deliberately at the
cap. It cannot clear the sustained joint serving or restart gates.

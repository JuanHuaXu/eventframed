# Shared exact witness acquisition at matched local cost

Test whether replacing point queries with a bounded exact SQLite
batch changes the price of audit coverage. The storage query must
preserve as-of validity, requested scope identity, missing results,
and subsequent corrections exactly. A batch of at most 24 distinct
candidate-selected scopes uses one statement, not one independent
witness per array element. Compare point and batch for each of
random, uncertainty, minimax and the previously frozen 1/4 lanes.
Give both controls identical evidence and both transport options.
Do not tune the selector during this study.

Use eight fresh scope streams in mixed, hidden-consensus, visible
dissent, reversed-lineage and null regimes with full and partial
leases. Pending/expired witnesses do not authorize corrections.
At 16 scopes compare exact dispositions; time online lease
filtering, grouping, selection, serialization, SQLite, and
adjudication together. Calibrate prefixes 4/8/12/16/20/24 with
interleaved repetitions. Compare within each backend budget
(median uncertainty at 16) and across backends at the common
point uncertainty budget. The upper limit of 24 scopes applies
equally to all arms. Offline scoring and setup are excluded.
Repeat on the same seeds to check timing instability, not to
increase independent sample count.

Mechanism screen: exact disposition parity everywhere, and
at least 10% lower median online time at 16 in at least 6/8
streams per non-null regime for the selector in question.
Observation screen retains the earlier 6/8 dominance versus
both random and uncertainty on refutations and corrected scopes
in every non-null regime and lease condition, visible-dissent
retention of at least 95% of minimax, and zero wrong/unverified
outputs or null refutations. This prices local synthetic lookup,
not annotator cost, live serving p99 or outcome utility.

# Compiled history-free recoverability ranking

Compare random, incumbent uncertainty, minimax disagreement and a
history-free recoverability selector. Under a neutral binary model,
rank by the number (0, 1 or 2) of currently represented values that
could both refute an incumbent and be recovered from an eligible
rival. Give non-binary and unsupported scopes score zero, tie by
exact disagreement and uncertainty. This is not a probability
guarantee: the witness may establish an unrepresented value.

Use four rounds on one immutable snapshot and charge preparation
once per episode in every arm, including compilation of each
method's own order, then charge all exact SQLite witness reads
and adjudication. Buy at most one lookup per scope across rounds;
audit outputs may not influence subsequent ranks in this test.
Benchmark prefixes 2/4/6/8/10/12 per round, with a common measured
budget set by uncertainty at 8 per round. No cached authority values.

Use eight fresh seeded streams per mixed, hidden, visible dissent,
sparse rival, unrepresented truth, and null regime, under full and
partial lease coverage. Retain fixed-count comparisons, require
zero wrong corrections and null refutations, beat both random
and uncertainty on distinct corrected and refuted scopes in at
least 6/8 streams in each non-null cell, and retain 95% of
minimax corrections per visible-dissent stream. Repeat timing on
the same seeds. This is measured local cost, not agent utility.

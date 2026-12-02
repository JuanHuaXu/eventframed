# Charge exact preparation across repeated audit rounds

Compare rebuilding as-of groups for every round versus retaining
one prepared group array keyed by immutable input snapshot
identity and exact cutoff. All selectors receive both preparation
modes and the same bounded SQLite batch authority. Cache no
authority values. Build cost is included at the first use, and
any snapshot or cutoff change forces a build. Cost of constructing
the incoming fixture snapshots is outside both timed arms.

Each episode has eight audit rounds, with a frozen input lifetime
of 1, 2, or 8 rounds. Actual observations and leases are as-of those
snapshots. Each authority scope is spent on at most once per
episode, including failed reads. Score distinct corrected and
refuted scopes, unsafe output and attempts. Use eight new streams
in mixed, hidden, dissent, reversed-lineage, and null worlds with
both full and partial leases. Do not retune the selector.

Require complete outcome parity at common fixed prefixes 2, 4,
6, 8, 10 and 12 per round. Charge the entire local replay
including the cache build, grouping, filtering previously
attempted scopes, ranking, SQLite, and adjudication. Compare
affordable prefixes within each preparation mode at that mode's
uncertainty cost for eight per round; also report fixed prefixes.
Repeat timing with the same seeds (not new independent outcomes).

Mechanism screen: at eight per round cached time is at least 10%
lower in at least 6/8 streams per non-null cell at lifetime 8.
Require no more than 10% slowdown on at least 6/8 of each lifetime-1
cell. Allocation screen: lanes must beat random and uncertainty in
both refuted and corrected scopes in at least 6/8 streams per non-null
cell, retain at least 95% of minimax corrections in each dissent
stream, and emit no unsafe result or null refutation. All costs
here are local; no observed external cost or agent utility.

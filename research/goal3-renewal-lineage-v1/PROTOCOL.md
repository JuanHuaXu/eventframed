# Qualify split renewal under repeated verifier lineages

Compare 24 physical receipts per block at equal modeled cost.
Each root pair is drawn once in advance from the frozen law;
size 1, 2, 4 or 8 receipts share that root. In exact-copy
cells they also share the flip errors. In fresh-flip cells
each receipt has its own 2.5% symmetric member errors, but
the underlying truth is still repeated. At a block start the
root IDs, member slots and deterministic release schedule
are fixed. A novel ID does not make a repeated root independent.

Compare per-receipt anytime and fixed-end sign rules (intentionally
misspecified under repeated roots), one predeclared first slot per
root, and one bounded mean contribution per completed root.
Test the two root conditions separately. When each root mean
signed contrast has conditional mean at most zero given previous
root blocks, one plus lambda multiplied by that signed mean yields a
nonnegative supermartingale factor at the root level. Do not
multiply within-root members. Only process consecutive started
roots with all declared receipts present as of their close;
an incomplete root blocks later scoring. Root-first uses the
first fixed slot only, not the first favorable reply.
Fixed-end sign testing on first slots additionally needs the
stronger independent-root sign condition. Unknown lineage or
unverified roots do not qualify for a renewal in a real system.

Generate 4,096 new seeds per 4 x 2 x 3 cell, with common base
.34 and group differences 0, .12 or .25. Keep the fixed per-block
.01 level, initial direction, and same receipt budget. Record
grants and first-crossing clock, without treating these as
operational change authority or measuring actual verifier pricing.

# Separate historical-read phase from other arrival phases

Use the same exact eligibility-first Flat retrieval, 960-row
prefill, durable replay, eight-slot FIFO, and no native
checkpoint or timing trace in all arms. Cross two binary
factors: aligned versus staggered historical reads, and
aligned versus staggered Capture/live Recall/rotation.
Re-use the two frozen seeds from the previous phase study
for attribution rather than claiming fresh independent
confirmation. Re-run all four arms and reverse their order
on the second seed. Same operation counts, cutoffs and
absolute deadlines. No serving behavior is changed.

For each schedule, compare the historical miss count per
288 original offers, p99, Capture/Recall counts, one-second
audits per nomination, and restart. Report simple effects
at both levels of the other factor, and the difference of
those effects (interaction). Report historical misses by
steady/burst block. The predeclared dominance screen is strict:
within each seed, the smaller historical-only reduction across
the two other-lane levels must exceed the larger other-lane
reduction across the two historical levels, and zero. Do not
select a p-value or generalize from two seeds.
Do not use changed offer times as evidence of a server-side
speedup. Keep all correctness and receipt guards.

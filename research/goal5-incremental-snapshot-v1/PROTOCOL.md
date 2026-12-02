# Fold incremental writes before coalescing rebuild notifications

Accept an ordered sequence of source mutations into one authoritative
map. Each batch has a sequence, monotonically increasing cutoff,
unique document IDs and an atomic validation step. Reject gaps,
duplicates, cutoff regression and invalid mutations without changing
state. A builder receives a copy of the latest complete source and
its exact generation under the same lock; coalesce its notification,
not its mutations. The source is in memory, not a durable journal.

Use the prior in-process HTTP rebuild comparison at 9,000 and
12,000 offers/s. Offer six batches of 16 edits, eight deletions
and eight insertions against an 8,192-document input, with fresh
layouts. Preserve the previous 480 overlapping and 320 post-build
queries, bounded builder, view ownership and 256 KiB dense charge.
Take the latest complete snapshot before building. The validation
oracle independently replays the original mutations in sequence
after the timed window. Exact rankings must match the admitted
view, including deletions and changed document lengths.

Keep the previous deadline, peak and latest-publication gates.
Verify that all six source batches are accepted and exactly
accounted as built or coalesced; the final index may not omit
earlier writes. Force gap, duplicate, cutoff and rollback cases
in directed tests. This tests safe coalescing and runtime cost,
not storage durability or held-out task quality.

Confirm on layout base 7151 with the same schedule and score
gates. Run the concurrent fold/take witness under race to
validate that the copied generation cannot straddle two batches.

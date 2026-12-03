# Isolate the historical read tail

The restart benchmark does not resolve the 20 ms historical-read
gate. The checked-in Store search expands the unfiltered probe
until it finds enough cutoff-eligible results. Under Flat search,
that can repeat a corpus scan; it does not prove those scans drove
the observed tail. First measure probe count and search time,
event/corpus fence wait, candidate packing, and journal receipt
latency in disjoint traced versus untraced arms.

If repeated scans are material, port the prior bounded ordinal
availability lead to the transactional Flat fixture. The earlier
prototype targeted HNSW and capped the inventory at 1,024 records;
neither constraint can be silently reused here. The pinned Flat
core accepts an ordinal predicate before scoring. Verify that
collection record ordinals match those supplied to the predicate
after update, retirement, checkpoint and reopen before timing it.
Retain final tenant/cutoff checks and an exact fallback whenever
the inventory is incomplete. Use parsed times, not lexicographic
comparison of variable-width fractional timestamp strings.

Charge inventory build, warm rebuild after restart, and updates to
the appropriate caller or background clock. A versioned eligibility
view cannot be reused across a backfill that enters its cutoff or a
retirement that removes visible evidence. Test equality at the exact
cutoff, same-second fractional boundaries, partial top-K, and all
future candidates. Compare with an independent eligible-set oracle
and retain the same journal durability and foreground deadlines.

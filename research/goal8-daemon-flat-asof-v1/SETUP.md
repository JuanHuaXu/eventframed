# Rejected initial attempt

The first run stopped during the postflight checks. The existing
Flat route returned `arena exhausted: insufficient space for
allocation` for a test request that started with a 2,048-result
limit (bounded by the collection size) to enumerate the whole
eligible subset. This was a lab control, not an offered Recall.
That partial run was not scored.

The completed run retained the same offered reads, writes,
order, worker and acceptance gates. The common postflight control
retains exact visible-at-cutoff and retired-ID checks. Instead of
enumerating the corpus, the candidate additionally searches a
cutoff with one eligible record, verifies exclusion one nanosecond
before it, then verifies an empty result after retirement.
Normal top-20 oracle comparisons remain enabled for both arms.

# Loaded packet parity and receipt timing

Repeat fresh paired 640/960-event Flat stores, native and bound FULL
synchronous SQLite receipts, once on stock Flat and once with stable
Core/public merge ties. One ready and one delayed tape per size.
Offer 40 Capture/s, 100 Recall/s and 96 audits at the split-journal
rates. Preserve the 100 ms serving and 20 ms audit gates, and exact
receipt binding, reopen/replay, no-future eligibility and score probes.

Fix query cutoff, seed corpus times, issuer key and query across
matching waves. Capture and audit actual offer/source times remain
wall-clock driven and later than the historical cutoff.
After the run, join each packet's captured posterior version to the
ordered, successfully applied audit observation IDs. Offline joins
do not affect admission. Report whole-offer target hits and losses;
also report exact ordered packets and targets in a subgroup that
matches both Snapshot and ordered audit identity prefix. Same
version alone is insufficient. The join does not establish equality
of every durable row or replay the counterfactual arrival schedule.
Report subgroup size and differences even if the subgroup is small;
never use it to remove misses from the original gate.

Keep the previous paired serving, eventual-application, returning-
head and packed-target guards. Keep the 96/96 full-ready target and
the unchanged delayed-source target separately. In the equal-state
subgroup report at least half coverage or mark it underpowered,
and track runtime version, posterior version grouping and other
scope failures independently. Race timings remain diagnostic.

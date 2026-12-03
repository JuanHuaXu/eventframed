# Fresh decision binding after historical nomination reuse

Repeat the mixed-load fixed-cutoff protocol on two previously unused
schedule seeds (84726019, 90368130). Both aligned and shifted clocks use
960 prefill rows, 24 seconds at 40 Captures/s, 100 live Recalls/s, and
12 historical reads/s, scheduled checkpoint publication, eight-slot audits
with earlier-cutoff reserve, and the same alternating repeated/unique
queries. The old-epoch implementation is not a candidate or the control.

The cache holds only detached exact search results and the original cutoff
witness. Revalidate it under the store's read fence and bind the current
decision snapshot and graph there. Recompute all decisions and hold the
existing receipt validation. Compare cached results to native search and
their bound snapshot/graph with the authoritative pair on each oracle probe.
After reopen, force a future-only Capture between two identical historical
lookups: the second must hit the cache yet return the Capture's new decision
epoch. Backfill and retirement must still change previously cached results.
This covers the tested boundary, not arbitrary generated full-packet parity.
Freshness here is at decision binding, not at receipt emission: the unchanged
receipt rule can still accept future-only Captures after binding, as it does
in the control. The new path does not advance decision state after scoring.

Use the predecessor's frozen gates: historical p99 at least 5% lower with
no extra misses; other serving p99 within 5% without extra misses; at least
95% of timely audit completions retained with no failed jobs; restart within
5%. Report absolute serving and restart targets independently. Do not
promote pooled results over per-pair failures or treat component validity
as launch readiness. Record ordinary, not race-instrumented, service times.

# Pinned native Flat view for novel historical queries

Match no-cache native Flat against a single pinned historical-cutoff view
over two fresh schedule seeds, aligned and shifted clocks, 960 prefilled
rows, 40 Capture/s, 100 live Recall/s, 12 historical reads/s, checkpoint
publication, and background audits. Retain the repeated/distinct query mix
and original relative and absolute gates. Count build work inside serving.

For the cut predeclared by the offered requests, pin the native root and
detached payloads as one view. Use the native kernel and tie handling for all
query vectors. Pin at most one view, including a retired-but-leased view;
limit native record footprints to 32 MiB and encoded payload plus IDs to
4 MiB, with an inventory cap of 4,096 rows. These are charged logical bytes,
not an RSS bound. Different cuts or unverified state use ordinary search.
At construction, bind each eligible ordinal and ID to its stored canonical
vector bit for bit. An index version of zero means unavailable, as in the
native hydration path; a known version must match the storage record.

Require at least 288 view scans in each enabled wave, exact comparison with
authoritative results against the still-pinned serving root, decision-state
parity and fresh epoch after a future-only Capture. Invalidate on cutoff-
visible inserts or retirement. Keep the existing receipt validation and
report exact replay, reopened returned receipts, and interrupted checkpoint
checks. Separately test an old native pin held across a new commit; do not
count its retained bytes as freed until the reader releases the lease.

Keep both the historical latency and adjacent foreground non-harm gates.
Report cold build time, charged bytes, and the p99 and deadline misses of
distinct and repeated queries separately. Neither a component win nor an
aggregate mean overrides a failing matched pair.

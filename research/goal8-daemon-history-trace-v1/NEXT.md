# Separate search work from time behind writers

Use disjoint controls for the two mechanisms. First, retain
the exact serving contract and attach capture hold windows to
historical offers, preserving the order of lock acquisition,
native transaction commit, and publication. This distinguishes
a slow writer from readers simply arriving during ordinary
writes. Do not infer which writer held a lock from a stopwatch
around acquisition alone. Keep an untraced perturbation control.

The parallel search candidate is the bounded warm ordinal
filter from feedstock, adapted to transactional Flat. It should
avoid expanding an unfiltered top-K only to discard future
records. Validate the ordinal mapping after mutation and reopen,
keep a verified exact fallback, and charge its build and update
costs. Use shifted cutoffs and independent query aliases as
well as the fixed-cutoff regression. Run the same concurrent
Capture and durable journal load; a lower native-call duration
alone does not qualify serving.

Do not simply remove the event or receipt fence. A Recall must
still tie the actual candidate and graph cut to the journal's
validated version. An optimistic immutable-read design would
need a version bound before nomination and a fail-closed
validation against backfills, retirement, and semantic changes.
The observation that receipt commit is a small timed component
does not authorize weaker durability.

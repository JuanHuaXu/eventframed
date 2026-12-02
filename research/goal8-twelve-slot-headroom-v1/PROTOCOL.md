# Twelve-slot burst headroom

Compare eight and twelve coupled append slots in ordinary and race
builds, in eight/twelve/twelve/eight order. Use staged startup, the
same one-slot seal pipeline, cutoff-aware leases, idle fallback and
post-lock exact reuse. The trace-only and notification branches are
off. No production access.

Each old owner acknowledges exactly its full cap and refuses the next
offer before SIGKILL. Both arms use verified staged recovery, reopen
the same store and prove exact payload and idempotent receipt recovery
for all old rows, including cutoff checks. The first wave offers 96
Captures and 400 Recalls. The resumed wave offers 160 Captures over
four seconds at 40/s, with 400 Recalls at 100/s, 25% live cutoffs,
and background audits on both waves. The historical search cutoffs
and expected fixed packets are unchanged.

Report 100 ms deadline counts, busy and eventual ACKs, the four
consecutive 40-offer windows, exit-to-ready, and exit-to-first fresh
ACK. Keep the original Recall gate of at least 396/400 on time, with
every successful result valid, and require all Captures on time for
the joint gate. Require exact replay and retirement, accepted-audit
completion and the unchanged 20-image cap. No promotion if the
repeated gate fails, or if restart is observably slower. The twelve
arm starts with four more old rows, so the test estimates a full-cap
policy change, not an isolated steady-state throughput effect.

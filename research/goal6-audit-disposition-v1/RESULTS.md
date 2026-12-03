# Audit dispositions preserve ordering and reconcile receipts first

The three disposition scenarios passed in ordinary and race builds,
along with all 20 inherited booking/application process-kill cases
and the handoff integrity controls.

| Scenario | Verified outcome |
| --- | --- |
| Source missing behind a ready prefix | The prefix applied. The missing middle intent deferred durably across reopen; a younger ready intent did not overtake it. At lease expiry the middle intent was classified expired and the younger one applied. |
| Registry scope mismatch, then exact revocation | A revoked key for a different tenant did not authorize retirement. The ready intent stayed deferred until the executor saw explicit revocation for its exact saved authority, then retired it without dispatch. |
| Application committed, seal interrupted, then revocation and expiry | A conflicting receipt digest failed closed and left the intent ready. An exact receipt sealed it as previously applied without dispatch despite the now-revoked key and expired lease. |

The exact normalized receipt uses the stock authenticated outcome
identity and compares the durable content digest. This read-only
reconciliation cannot authorize a new application. A newly received
unverified envelope cannot label a pending intent revoked. No
terminal failure refunds its booking or permits a second debit on
rebook. In the FIFO fixture, three charged roots yielded two applied
outcomes and one expiry. Posterior version moved by exactly two.

**Decision:** keep the bounded disposition/reconciliation contract
as a single-executor correctness component. Do not move the
serving baseline. The fixed retry pause and processing lease are
fixture policy, not a calibrated freshness SLA. In particular,
deliberately preserving order lets an unavailable older source
hold up younger work; a later scheduling change needs evidence
that it preserves the shared posterior and parent update order.

Next charge durable intent/envelope/seal writes, receipt reads, and
deferred-head time at the existing mixed load, with all offers in
the deadline denominators. Live key-registry rotation, multi-worker
arbitration and power-loss recovery remain outside this screen.
No production, provider, or baseline changes.

Run `bash run.sh FRESH_OUTPUT_DIR /path/to/eventframed`, then
`node score.mjs FRESH_OUTPUT_DIR`. The archived logs rescore directly.

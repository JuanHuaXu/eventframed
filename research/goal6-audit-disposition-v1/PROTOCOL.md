# Missing-audit disposition and receipt-first reconciliation

Extend the finite single-executor handoff. A booked intent has an
immutable processing lease, distinct from the 20 ms freshness SLA.
An unavailable source defers it durably to the earlier of lease expiry
or two seconds. A verified saved envelope can be retired as revoked
only with an explicit enrollment revocation for its exact issuer,
key, tenant and source. An absent or differently scoped registry
entry is a blocked retry, not proof of revocation. Unverified
source data cannot authoritatively revoke a booked intent. Terminal
spent units are not refunded or silently rebooked.

An exact durable application receipt takes precedence over expiry,
revocation, and backoff. Receipt lookup is read-only and compares
the stock authenticated identity and exact normalized request digest
with the persisted outcome. It can mark already-applied work done,
but cannot dispatch it. Conflicting durable receipt bytes fail closed.
Apply only the ready prefix: younger outcomes cannot bypass deferred
older work. This is intentional ordering protection, not a claim
that strict FIFO will meet freshness objectives under source outages.

Test missing source through reopen and hard expiration with a
younger ready intent waiting; verify no rebook charge, no out-of-order
dispatch, and later progress. Test previously verified ready bytes
under a wrong-scope registry and then under exact revocation. Model
the tested committed-before-seal boundary by committing through
the service and suppressing seal, reopening both stores, and then
changing the executor registry and lease state. A mismatched receipt
digest must remain unresolved and the exact match must reconcile
without any dispatch or second posterior increment.

Run the three disposition cases and the prior handoff cut matrix
in ordinary and race builds. Single executor, synthetic clock inputs
and evidence, no remote calls. This is not an audit-load measurement
or a production registry hot-reload test. Future work must charge
receipt lookup and deferred-head latency in a loaded comparison.

# Durable booking boundary for local lineage manifests

Add a lab-only SQLite ledger for one enrolled scope. Commit
the admitted generation and its authenticated body digest.
On booking, check the exact generation, digest, expiry,
offer-to-root lookup and purchase budget. Insert new root
ownership and the debit in the same transaction. A retry of
the same eligible root consumes no additional budget.
Missing or empty recovery state fails closed. Do not accept a
new signed body at an existing generation or reopen an old
generation merely because its signature is valid.

Use SQLite WAL and FULL sync. Kill subprocesses after staging,
after commit but before acknowledgment, and after acknowledgment.
Test batch sizes one and eight and exact retries against both
reopened ownership and spent count. Include wrong-scope, expired,
rollback, and conflicting generation cases. This is process
death evidence, not power-loss certification or exactly-once
execution by an external verifier.

Measure ready booking groups of one and eight in ordinary local
Go. The benchmark excludes time to collect a group, fetch keys,
call a verifier, or serve agent requests. No production path
or actual source credentials are involved. Confirm the direction
on a second timing block with the two group sizes run in reverse order.

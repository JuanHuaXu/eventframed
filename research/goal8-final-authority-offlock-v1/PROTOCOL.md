# Final journal authority sync outside the receipt mutex

Use the existing fair corpus gate and blocking proof staging for both
generation arms. Compare no backup, single-sidecar timer, locked final
publication, and off-lock final publication under the same six-second
two-seed steady/clustered handler and audit schedule, three rotations,
and six backup offers per profile. Use the same ordinary joint gates
and clustered race subset. Instrument initial critical section,
initial durable publication, predecessor validation, final critical
section, final durable publication, and whole rotation.

The new mode takes a deep copy of the final frozen descriptor list
under the receipt lock. The rotation/close mutex and exclusive
process owner remain held across publication. Active writes don't
modify the authority or move its active name. In-memory authority
continues to identify the predecessor as pending until the disk
publication is durable. Reacquire the receipt lock to check and
reconcile that transition. Never publish an archive from preliminary
proof. Initial handoff publication is unchanged.

Hold final publication in a directed test while the successor
acknowledges a receipt and backup publication refuses. Repeat
process cuts before final disk publication and after durable
publication but before the memory swap. Check exact old and new
receipts after restart, and all offered archive boundaries under
load. Runtime and production remain untouched.

# Adopt a frozen append generation while its successor keeps writing

Use the pinned EventFramed Store and SQLite WAL with FULL sync. This
isolated component has four preopened generation files, eight rows per
generation, at most one active/frozen pair, at most two archived
generations, and at most one spare when no frozen file is pending.
It bounds logical payloads to 16 KiB per event. It does not measure
native file or WAL byte growth and does not recycle an archived file.

Rotate a full active generation to frozen and its reserved spare to
active in one transaction. Verify the frozen file's full row inventory
and fingerprints outside the admission lock. Commit the frozen-to-archive
transition and the next idle-to-spare transition together without copying
event rows, changing receipt routes or closing a live view. Only one
worker may adopt at a time. Immutable archive identity is the existing
native generation, not a release of that file's physical capacity.

Park the worker after verification and prove that a successor write and
a pinned historical read finish before the archive commit. Test limits,
cutoff/revision visibility, exact receipt replay, refusal to close with
a pending lease, release of the lease, and a clean reopen of all four
generations. Continue to the first deliberate capacity refusal.
Kill and reap separate processes after proof, during the manifest
transaction, and after commit; verify old versus new role state, exact
history, original receipts and the next available handoff. Run ordinary
and race builds, recover only after the old process has exited.
Tamper a synthetic frozen receipt in a separate root; bad proof must
preserve the frozen role, block the next rotation, and refuse reopen.

Record observe-only timings for successor ACK while parked, second
adoption, and checked reopen. This is a lifecycle and concurrency test,
not a rate-controlled vector Recall experiment, a fair restart comparison,
an infinite archive, or power-loss qualification.

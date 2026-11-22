# Screen the archived async overlay under audited open-loop load

Take the application, backend and driver from the
[transaction-subphase experiment](../goal8-two-slot-tx-subphase-v1/PROTOCOL.md).
Copy the following pinned
archive files; strip the `.txt` extension and put the Go files in
the isolated backend's `internal/index`:

- `../async-overlay-v1/final-research_overlay.go.txt`
- `../async-overlay-v1/final-research_async.go.txt`
- `../async-overlay-v1/final-research_async_test.go.txt`

Also copy `../index-overlay-v6/compiled-internal-index-research_overlay_test.go.txt`
as `internal/index/research_overlay_test.go`. These are model and
mechanism tests, not host-level serving evidence. Apply `backend.patch`
after copying the sources, and `driver.patch` to the driver. Run tests under the
race detector with `EVENTFRAMED_RESEARCH_ASYNC_HNSW=1`, since the
archived factory test assumes explicitly enabled activation.

Archive sources are pinned in commits `b6b75128` (the first three
files) and `7c101a63` (the fourth file); use the bytes from those
commits if the directories are not present in the worktree.

Repeat the [named-writer probe](../goal8-named-writer-v1/PROTOCOL.md)
with `EVENTFRAMED_LAB_ASYNC_HNSW=1` added to its scrubbed lab
environment and only the probe-on arm. The driver passes this flag
to the isolated daemon only; the switch is absent from production
builds. Preserve the archived 64-ID bounds, HNSW search contract,
durability, 180-second workload, two slots and background audits.
No provider or production calls. The preceding no-overlay run is
a descriptive reference, not a new randomized or paired arm.

Do not promote without full-served recall parity, restart and
retirement checks, 100 ms serving, accepted-audit freshness and
64 MiB sampled storage gates. A lower rebuild count on its own
is only component evidence. Preserve early harness failures; the
absence of a completed trace cannot establish any timing outcome.

## Capacity rescue

After the original port stopped during fixture creation, keep that
failed arm and test one additional arm with
`EVENTFRAMED_LAB_ASYNC_DEFER_FULL=1`. Permit an overlay already at
its bound to publish without reserving a merge when the global queue
is full. The next growth past that cap must take the existing
cancellable synchronous path. Do not increase either bound, change
commit/receipt handling, or treat capacity as a reason to acknowledge
any undurable write. Check the original rejection guard and the new
fallback (including a canceled build with no visible extra entry)
under the race detector before the new replay.

# Native search reuse cleared the isolated component gates

EventFramed's pinned embedded LibraVDB Search ran on two fresh
synthetic stores per size, with two tenants and either 96 or
768 records per tenant. Every timed batch contained 48 projections.
All 4,032 ordinary and 1,008 race-checked paired projections
matched the separate-read baseline. The tested race fixture
reproduced the ordinary projection digests after reopen.

| Exact projections per read | Separate / grouped Search calls | Ordinary grouped speedup |
| --- | ---: | ---: |
| 1 | 48 / 48 | 0.99-1.02x |
| 2 | 48 / 24 | 1.95-2.04x |
| 4 | 48 / 12 | 3.87-4.00x |

Across the two larger fixtures, four-projection batch medians fell
from 27.80-29.00 ms to 6.95-7.39 ms. All eight duplicate cells met
the predeclared 10% improvement threshold, and all four unique
cells stayed within the 5% overhead cap. These are sequential
offline 48-request batch timings, including projection and
snapshot checks, not per-Recall latency under load. The race
subset is a correctness stress check, not release timing evidence.

The backend was populated and reopened through the actual pinned
Go implementation, not simulated with an artificial delay. The
scope tests kept tenant, cutoff, exact float bits and search limit
distinct; bad scope, unexpected result rows, cancellation, a backend
error and observed snapshot motion all failed without a partial
batch result. The experiment did not establish a stable snapshot
under arbitrary concurrent mutations or show that live jobs
actually share exact requests at these rates.

**Decision:** retain as a candidate for an isolated batch of
read-only audit requests bound to a genuine pinned view. Do not
add cross-batch state or move the serving baseline. The next
gate is native-view lifetime and result parity under mixed load,
with measured exact-request overlap and full freshness accounting.
This is a cost reduction for already-scoped evidence, not an
independent confirmation or proof of faster valid split decisions.

Rescore with `node score.mjs | diff -u summary.json -`.
To reproduce, use `sh run.sh FRESH_OUTPUT_DIR EVENTFRAMED_REPO`.
It uses a pinned checkout, local cached modules with network
resolution disabled and a disposable build cache. Timings vary.

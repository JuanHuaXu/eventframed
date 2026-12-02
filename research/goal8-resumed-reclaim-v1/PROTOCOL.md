# Goal 8: Attribute reclaim after load resumes

Repeat the two-wave experiment at checkpoint `2a2146c5`; no placement,
admission, or durability policy changes. At the existing worker reclaim
point time the outer phase, router sweep, reclaim attempt and pin
backoff separately. Within pair/four attempts time owner lock, manifest
preflight, sealed/append digest verification, native delete and marker
commit, with the storage-commit subspan attached to the existing native
transaction probe. Log after releasing the owner mutex.

For each wave, select trace starts in the first 2,475 ms from readiness
or resumed offer time. Normalize worker time by rows placed because
the number and width of batches can differ. Report pinned attempts
separately; marker-only and no-op attempts are not included in native
delete summaries. Compare capacity-wait outcomes by distinct wave
IDs and score serving/replay with the original checks. Phase totals
describe worker occupancy, not a counterfactual latency reduction.
Perturbation from this diagnostic instrumentation is possible.

Run `bash run.sh /existing/output` with pinned cached dependencies.
The runner reconstructs the previous isolated fixture and overlays
timing probes. Production and the baseline are unchanged.

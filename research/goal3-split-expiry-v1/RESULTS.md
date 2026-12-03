# Forecast expiry limits stale split harm but loses persistent gain

Both runs over 6,144 matched trajectories were byte-identical.
Later scoring worlds and expiry choices shared the same split
authorizations, released verifier receipts, and pooling midpoint.
The exploratory near-reversal readout left every original
scenario result unchanged.

| Authorizer / forecast | Persistent full-window gain | Persistent cells clearing .001 | Expected excess after reversal at 272 | Expected excess after reversal at 320 |
| --- | ---: | ---: | ---: | ---: |
| Incumbent, hold | .001045 | 8/24 | .005044 | .005044 |
| Incumbent, 64-tick lease | .000310 | 1/24 | .000774 | 0 |
| Incumbent, 128-tick lease | .000541 | 5/24 | .002118 | .001387 |
| Funded, hold | .000716 | 7/24 | .004006 | .004006 |
| Funded, 64-tick lease | .000189 | 0/24 | .000627 | 0 |
| Funded, 128-tick lease | .000355 | 4/24 | .001695 | .001117 |

Numbers are expected Brier differences versus shared midpoint;
realized scores are also archived. Under convergence the held
contrasts were harmful, with post-shift excess .001703 and
.001411. In the restored regime after issue 416 the held split
was useful again (.001637 and .001184 gain); both leases were
already inactive and regained no contrast benefit.

The shorter lease had expired by issue 320 because verification
after origin 252 was not allowed. Near reversal distinguishes
safety from detection: the lease still incurred excess Brier,
though about 84-85% less than holding the split forecast.
No lease can identify the change without new observations.

**Decision:** retain expiry as a bounded forecasting safeguard,
not a rollout default or evidence that the groups should merge.
Neither fixed lease preserves the persistent gain and restores
useful contrast when the original regime returns. Future work
needs fresh verification after expiry or a defensible condition
for reuse; do not tune another global lease on these seeds.

Run `node --test expiry.test.mjs` and `node run.mjs`.
The complete results, exact-repeat checksums and tests are archived.

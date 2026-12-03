# Local manifest refresh needs reuse to amortize publication

The race-enabled tests passed scope, expiry, signature and
length rejection, concurrent refresh/read visibility, old-ticket
refusal, and duplicate-root refusal across snapshots. A newer
view rejects bookings from the prior view even while the prior
signature is valid. An old or malformed file does not replace
the admitted current view. Booking state is in-process only.

| Operation | Median of three Go runs |
| --- | ---: |
| Encode and sign 96 entries | 14.83 microseconds |
| Atomically replace a source file, without sync | 110.61 microseconds |
| Read, bound, authenticate and materialize | 38.88 microseconds |
| Prepare a scope- and time-checked ticket | 8.78 nanoseconds |

Summing the measured component medians gives a local combined
cost of about 164.31 microseconds per refresh. This is not
measured end-to-end wall time. It amortizes to about 20.55
microseconds per offer at eight uses, 5.14 at 32, and 1.72
at 96. Charging only reader work gives 4.87, 1.22, and .414
microseconds per offer at those reuse levels. Warm timing
does not include booking or contention.

**Decision:** retain the exact generation fence and measured
local refresh cost. Do not assume cheap per-offer lookup implies
cheap sourcing: short-lived scopes pay publication repeatedly.
Actual source coverage, concurrent serving cost, durable ownership
across restart and remote latency remain unmeasured. This is not
evidence of verifier independence or an authority/baseline change.

Run `bash run.sh EXISTING_OUTPUT_DIRECTORY` and
`node score.mjs EXISTING_OUTPUT_DIRECTORY/bench.txt`.

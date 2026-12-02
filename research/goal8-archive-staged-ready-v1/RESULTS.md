# Goal 8: One-slot readiness clears the two-wave native harness

Both policies checked all 104 receipts after the same post-commit
SIGKILL. Eager startup recycled both source paths before ready; staged
startup exposed one spare while leaving the second path retiring,
unroutable and unwritable. The first fresh ACK preceded starting that
second cleanup, which completed during the resumed wave.

| Policy | Ordinary exit to first fresh ACK | Race exit to first fresh ACK | Resumed race Capture / Recall | Race Recall p99 |
| --- | ---: | ---: | ---: | ---: |
| Eager | 50.58--55.11 ms | 127.17--130.87 ms | 160/160, 400/400 in both | 38.96--39.64 ms |
| One slot first | 21.65--22.02 ms | 95.18--95.48 ms | 160/160, 400/400 in both | 39.67--42.68 ms |

All eight blocks met both waves' original-offer deadlines,
with neither Capture nor Recall refused. Staged race readiness
occurred at 85.12--85.85 ms. The deferred slot required another
39.54--47.43 ms after the ACK; this work moved off readiness, not
out of the system. All 50 audits per wave completed; resumed race
audit age p95 was 18.96--19.63 ms in staged versus 16.90--17.00 ms
in eager. Both policies peaked at 20 paths and preserved all 264
receipts on final exact reopen. Final checked reopen of the larger
race roots remained 178--179 ms across arms.

Both arms used cached, verified availability for admission-pinned
visibility. The independent JSON membership oracle still checked
every completed Recall, after the wave. It took 248--253 ms total
per resumed ordinary wave and 6.66--6.73 s under race instrumentation.
These are offline totals, not per-query service or per-query savings.
The new harness serves the contract separately from validating it;
this comparison does not isolate the causal effect of any one Recall
change against the earlier integrated-oracle run.

Both Go suites passed without race reports. These are two mirrored
blocks per arm and build and a single named cut, not restart or
tail-latency bounds. The staged harness deliberately waits for an
ACK before releasing deferred cleanup; an actual service must also
give retirement a bounded no-traffic and failure policy.

**Decision: staged readiness is the leading native harness candidate.
Do not promote the shipping baseline.** The remaining promotion
comparison must exercise the full daemon contract and restart, add
restart-during-deferred-cleanup cuts and idle progress, and preserve
serving and audit bounds on larger histories. These results do not
establish power-loss behavior, production readiness, or ranking
equivalence beyond exact native eligibility.

# Proof staging restored all offers but did not qualify serving tails

All sixteen ordinary six-second waves met the absolute 100 ms
serving and 20 ms historical-audit deadlines. The handler verified
every sealed corpus prefix and its exact receipts, including all
acknowledged pre-offer receipts. Directed tests confirmed no
manifest before proof, no later receipt in a held snapshot, cleanup
after a proof deadline, bounded import, tamper refusal and no
replacement of an existing restore destination.

| Backup mode | Ordinary offers restored on time | Relative serving passes | Joint passes | Restore range |
| --- | ---: | ---: | ---: | ---: |
| Single sidecar, fixed timer | 24/24 | 1/4 | 1/4 | 31.27-61.43 ms |
| Generation, refuse pending | 15/24 | 0/4 | 0/4 | 54.95-153.28 ms |
| Generation, stage and wait for proof | 24/24 | 0/4 | 0/4 | 47.57-133.99 ms |

The refusal arm rejected nine pending offers; the proof arm did
not refuse or expire any. Its completed offers took 73.39-93.84 ms
from offer versus 83.68-89.97 ms on the refusal arm's admitted subset.
These are different admission cohorts, not proof of faster seals.
The proof arm's steady Capture p99 was 12.28-13.15 ms versus
9.33-11.29 ms without backup. It did not meet the 5% joint
relative guard in either steady or either clustered profile.

Both generation arms used the same atomic bulk restore. The
generation refusal arm's previous per-row rebuild took
65.93-216.63 ms; the new observations are lower, but that is
a historical comparison, not a same-run restore ablation.
The rebuilt store is checked in a sibling directory and
published by no-replace rename. These tests did not qualify
power loss, crash cleanup of a whole private stage, or pruning.

The clustered race test reported no data race. Proof staging
and single-sidecar each restored 6/6 on time versus 5/6 with
pending refusal. Its no-backup control missed 137 Capture
and 484 Recall deadlines, so race-build tail timings are
not serving evidence.

**Decision:** keep proof-pinned staging and verified bounded
restore as correctness components, not a serving baseline.
The maximum measured outer capture fence reached 7.58 ms
in the proof arm versus 1.09 ms in the single-sidecar arm.
Trace time waiting on the inner journal mutex separately from
the physical clones. The outer fence currently spans that
acquisition, while durable rotation publication can occupy
the inner mutex. This is a concrete contention hypothesis,
not attribution established by these traces. No production
or release change.

Rescore with `node score.mjs | diff -u summary.json -`.
Replay on Darwin/APFS with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`.

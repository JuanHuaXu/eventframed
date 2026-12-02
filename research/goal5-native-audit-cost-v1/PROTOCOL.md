# Attribute audit stage cost under loaded native serving

Compare full two-slot audit operation with two diagnostic cuts.
Nomination-only preserves the ordinary eligibility, candidate copy,
perturbation setup, and job construction but drops before queue
admission, deduplication or execution. Off preserves the eligibility
check but returns before job construction. Therefore full versus
nomination-only measures queue plus execution together; nomination-only
versus off measures preparation. This is not a direct CPU profile.

Keep exact Recall, as-of checks, persistence, startup, 12 ms pacing,
and 25 ms expiry fixed. Change only the resumed wave. Rotate arm
order on fresh schedules 2609, 2621, 2657, ordinary and race builds.
Use 160 resumed Captures at 40/s and 800 Recalls at 200/s, half live.
Keep unchanged 100 ms serving and first-ACK deadlines, exact
recovery and journal/receipt checks. Show Recall classes separately
and count all offers, not only replies. Assert the stage counters
and full terminal accounting, including zero queue work for either
cut. Neither diagnostic can qualify as a production policy.

If removing all audit work still misses the Recall gate on all
race schedules, do not treat another queue change as sufficient.
If only one cut repeatedly restores the gate, investigate the
stages removed by that cut before redesigning admission. Mixed
results justify attribution, not claims of an isolated bottleneck.
Audit eligibility is mostly retained in both cuts and is not
separately timed. No production, network, or agent utility test.

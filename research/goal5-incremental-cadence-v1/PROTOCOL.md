# Price rebuild cadence after faster packed construction

Keep the same digest-recorded incremental handler, mutation fold,
admission and memory ownership. Compare original immediate
builds, lean immediate builds, and lean cadence-controlled builds.
The cadence waits for 12 ms of quiet after the last accepted
mutation, or 20 ms since the oldest still-pending mutation,
whichever comes first. Recheck both under the same source lock
before copying. These are scheduling bounds only when builder
and index capacity are available, not publication deadlines.
End-of-stream does not waive the cadence.

Use four fresh layouts, 9,000/12,000 offers/s and the previous
six scheduled mutation batches, with 480 overlap and 320 post-
publication Recall offers. Compare every admitted generation
exactly. Track when each offered sequence first becomes visible;
a newer generation satisfies earlier sequences only because
all accepted mutations were folded in order.

The cadence arm must retain both ownership bounds and
exactness, leave final age at most 100 ms and every accepted
mutation visible within 120 ms. Against lean immediate it must
save at least 5% median total rebuild wall at both rates,
increase no paired sampled peak or terminal p99 by more than
10%, and lose at most one point of timely delivery in either
query class. Report original-builder comparisons as context.
No networking, durable-store claims, production or sealed tasks.

Repeat unchanged on layout base 32771. Keep the initial result
and report the full gate separately for each run.

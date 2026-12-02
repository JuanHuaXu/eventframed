# Retaining responses contributes to heap but does not explain the prior miss

Digest recording removed all retained JSON response capacity
at drain, versus 926,208-1,363,968 bytes in raw mode. It did not
produce the required 5% median reduction in every rate and policy:

| Run | Offers/s | Digest/raw heap, block | Digest/raw heap, hybrid |
| --- | ---: | ---: | ---: |
| Initial | 9,000 | 0.965x | 0.935x |
| Initial | 12,000 | 0.941x | 0.973x |
| Repeat | 9,000 | 0.944x | 0.950x |
| Repeat | 12,000 | 0.975x | 0.947x |

The unrounded 0.94952x repeat hybrid at 9,000/s passed the
per-cell screen; both full retention screens failed. Sampled
Go-object heap peaked during a build in 62/64 blocks. This
localizes the sampled peak but does not identify the allocator
or prove which objects were responsible. Both recorders pay
the same digest cost after recording terminal latency.

All hybrid/digest pairs met the relative heap and serving
guards in both runs, and the broad timely-gain screen passed.
At 12,000/s, broad timely totals were 1,370 / 1,561 for block
and hybrid in the initial digest run, and 1,316 / 1,602 in
the repeat, out of 2,132 per arm. Raw groups also passed
all paired guards and yield screens. The preceding 12.9%
heap excess did not reproduce in either mode; it remains
a genuine prior observation, not a diagnosed recorder artifact.

The digest check compares encoded scores, rank order and
route to each admitted revision's separately built oracle.
Directed race checks passed, including route/score/order
digest sensitivity and atomic folding with concurrent copies.
Every timed block retained the publisher and dense budget
limits. Sampled heap is not RSS or a hard memory cap; no
live storage, sealed tasks or production were used.

**Decision:** use digest-only recording for subsequent heap
diagnostics, but do not promote a runtime or lab scoring
baseline from this diagnostic. Shift the next investigation
to build-phase allocation and durable source semantics rather
than retuning the recorder or discarding the failed run.

Replay offline with `node run.mjs NEW_OUTPUT`, then
`node score.mjs NEW_OUTPUT/timings.jsonl`; set
`EF_REBUILD_REPEAT=1` for the second layout block.

# Audit reserve on new arrival phases

Keep the 7+1 reserve, one credit per 50 ms, held-out cutoff
checks, queue classification, durations, corpus and request
counts unchanged from the preceding matched experiment.
Neither checkpoint nor trace is on. Start with 320 or 960
prefilled records. Two fresh seeds reverse the order of all
four arms and the order of steady versus burst blocks.

In steady blocks, spread the 72 historical reads about 83 ms
apart with deterministic stagger. In burst blocks, retain the
72 reads in groups of three, but scatter the groups' phase
and stagger their members. Change Capture, live Recall, and
rotation offsets without crossing block boundaries. Score
all original deadlines including refusals. Same queries and
clean append-only corpus: new arrival phases are the only
confirmation axis, not untouched queries or mutable-content
falsification. Report foreground misses by block family.

Use the previous gates unchanged: at least 25% total timely
completion gain, at least 25 additional earlier completions,
95% or better ordinary timely retention, no additional
foreground misses, and no more than 5% foreground p99 growth.
Both repeats must pass for a size. Verify the previous
exactness/cutoff/replay controls, 100 ms Capture/Recall/restart
limits, 20 ms historical limit, and exact offered clocks.
Report actual start counts rather than assuming one start
per offered tick. No deployment or release decision follows
from a partial screen.

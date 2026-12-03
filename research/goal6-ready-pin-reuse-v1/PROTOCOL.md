# Ready-only retention-pin reuse under handler load

Replay pinned EventFramed Capture and Recall handlers with the
same 40 Capture/s, 100 Recall/s, and 12 ready audits/s. Cross
steady/clustered foreground with spaced audit arrivals or three
audits offered together. Use two fresh seeds per crossing and a
targeted race correctness run. Both arms use the same bounded
queues, same historical scan and two tenant projections per
successful audit; no scan reuse or changed audit deadline.

Compare a real retention pin per audit against one retention
pin for at most four FIFO-adjacent, already-ready audits
sharing the exact offered commit in one store. Do not wait for
more offers or bypass a different commit. The worker first
resolves/pins the captured LSN, keeps the real native pin for the
whole group and releases it before publishing results. No pin
cache beyond the group. Every audit owns its own ordered
projection result; shared retention is not independent evidence.
A failing scan or pin fails the entire group without publishing
partial outputs. Refused or late jobs count against the gate.

Qualify group parity and retention using a closed-loop FIFO
test, a non-wait test, and native lease-count checks. Reconstruct
all successful historical inventories at offer time from the
Capture acknowledgment ledger. Report pins, scan counts, lock
waits, occupancy, group sizes, and request-to-result delays.
Waiting behind the first job must show up in follower delay even
if the follower itself did not resolve the commit. Report absolute
20 ms audit/100 ms foreground deadlines and require foreground
p99 within 5% of the separate arm in every ordinary block.
A grouped timing win is not permission to alter production.

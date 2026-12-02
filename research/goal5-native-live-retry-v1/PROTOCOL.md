# Fixed-cutoff, witness-gated extra Recall retries

Use standard three repins as control. Allow at most two more
only after a stale journal verdict with exactly one witness
from the current attempt, a newly published eligible revision
later than the pin and any prior extension witness, and at least
22 ms of present caller/offer budget. Every attempt keeps the
original request cutoff and requires the same journal commit.
An extra attempt inherits the offer deadline; a synchronous
in-flight commit can still finish late and is scored as late.
Missing evidence, non-stale errors, exhaustion, and cancellation
do not extend the loop. Unit-check witness and deadline boundaries.

Use four new paired schedules (3001, 3011, 3019, 3037), alternating
order, ordinary and race, and the unchanged 160 Capture plus
800 Recall offers at 40/200 per second with half live. Hold six
sealed startup workers, four Recall workers, exact suffix and
batch journaling and full audits constant. Only resumed Recall
can extend attempts. Keep prior receipt, cutoff, 100 ms startup,
endpoint, p99, and audit gates. Track bonus-path completion and
late packets separately; the matched offer gate still counts
every conflict, refusal and deadline miss.

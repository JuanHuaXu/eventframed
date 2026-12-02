# Goal 8: Return admission credit before physical reclaim

Compare ordinary and race A/B/C/C/B/A at 40 Captures/sec plus 100 Recalls/sec.
All arms inherit the same sealed-memo, four-row opportunistic batching,
reclaim sequence, and warm handoff. A uses four admission/physical slots.
B uses eight admission/physical slots and waits for physical reclaim.
C uses four logical slots and eight physical slots, returning logical
credit after the verified sealed view successfully publishes.

Only the placement worker can advance its in-memory publication watermark.
An unpublished row or incomplete intent consumes both bounds. A published
`main` row still consumes a physical slot until the original deletion and
retirement sequence completes. The native tail retrieval bound follows
physical capacity in both wider arms. The watermark is volatile, so restart
readiness still requires ordinary physical recovery, not a stale credit.
Count intents using more than four occupied physical slots in C as evidence
that the intervention was exercised; this count is not an ACK count.

Require successful guard checks: no credit after durable seal alone or
failed publication, no ninth physical or fifth unpublished row, no
deletion of a pinned old view, identical old view despite newer captures,
and eight exact rows in a newer view. Rerun the six four-row SIGKILL cuts
with the feature enabled; these cuts exercise the inherited primitives
and do not inject a failure specifically between the in-memory credit
signal and the next Capture. Report timings and exact receipts for all
serving arms. No production configuration or durability change.

Run `bash run.sh /existing/output` with pinned cached Go dependencies.

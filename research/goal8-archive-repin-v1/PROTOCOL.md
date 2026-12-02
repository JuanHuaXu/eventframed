# Attribute live Recall and remove retries against an obsolete pin

Replay staged recovery at the same 104-receipt cut and the same
160 resumed Captures (40/s) and 400 Recalls (100/s, 75/25 history/live).
Both arms use the shared queue, late decode and bounded/as-of audits
after recovery; seed policy is unchanged. Use nested/repin/repin/nested
in ordinary and race builds with identical probes.

The control can retry up to five times against each of three pinned
views. The candidate runs one service attempt per pin, only when
the archive adapter explicitly assumes responsibility for repinning.
Do not change the fence, cutoff, three-pin bound, context cancellation,
response contract, worker capacity or journal durability. Force a
relevant write against a held pin: both policies must reject the old
pin; the candidate must try once, and a fresh pin must serve exactly.

Measure original-offer outcomes and separately sample attempts,
distinct pins, time in stale attempts, backoff, native search, and
journal mutex wait, motion check and insert. Nested spans overlap
their parent. Include conflict executions, not unlaunched requests.
Report historical controls separately. Keep the shipping baseline
unless ordinary pairs have no losses in either timely Recall class,
Capture or timely audit yield and no more than 10% regression in
first ACK or packet p99. A stress component pass requires improved
live timely Recall in both race pairs without harming historical
Recall or Capture. Tests are in-process; no production SLO follows.

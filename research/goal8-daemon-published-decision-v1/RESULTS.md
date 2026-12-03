# Combining decision publication and cut receipts helps shifted traffic

Sixteen 24-second waves crossed the two mechanisms on the same attested
view with 960 prefilled rows, 40 Captures/s, 100 live Recalls/s and 12
historical reads/s. Aligned and shifted clocks each used two new seeds of
the existing synthetic generator. Checkpoint publication, journal rotation,
and background audit reservation were fixed. Timed runs did not inject
faults; the hardened queued-fallback check is a separate race control.

| Clock | Seed | Historical misses: stock / receipt / decision / both | Historical p99 ms: stock / receipt / decision / both | Both passes relative? |
| --- | --- | --- | --- | --- |
| Aligned | 102317099 | 72 / 62 / 69 / 58 | 53.43 / 56.44 / 51.33 / 53.31 | No |
| Aligned | 38066219 | 73 / 69 / 70 / 58 | 51.56 / 41.18 / 50.70 / 54.10 | No |
| Shifted | 102317099 | 8 / 3 / 7 / 1 | 24.70 / 22.83 / 23.95 / 17.33 | No: live Recall p99 |
| Shifted | 38066219 | 11 / 2 / 2 / 1 | 26.56 / 19.53 / 19.64 / 15.99 | Yes |

Each arm offered 288 historical reads per wave. Combined misses fell from
164 to 118 over 1,152 offers: aligned 145 to 116, shifted 19 to 2. The
combined route met the historical p99 target under both shifted schedules,
but each still had an individual miss. Only one matched pair passed the
full relative guard, and no arm met the absolute all-offers historical
target. One-second audit completions were 430 stock versus 429 combined.
Every Capture, live Recall and restart met 100 ms. The four miss-count
interactions were -1, -8, -1, and +8; effects do not add consistently.

In all eight aligned waves, the first three historical offers were the
three slowest, hence the third set the nearest-rank p99. Omitting that
triplet descriptively leaves aligned stock p99 at 38.62--42.13 ms and
combined at 37.05--37.84 ms. This does not change any gate. It motivates
testing a charged prewarm, not attributing every late read to cold setup;
the remaining warm tail still misses 20 ms.

All 2,304 enabled decision bindings and all 2,304 enabled cut receipts
used their respective direct paths. All 15,360 acknowledged Captures
replayed, returned receipts reopened, and the 768 native and 384 additional
ordered pinned oracle comparisons passed, including exact epoch and
backfill/retirement controls. The ordinary race control proved fresh
binding with the global writer held and refusal after a genuine durable
commit with its acknowledgment withheld. The hardened race control also
proved that a queued fallback and the stock receipt route refused that
uncertain state. It did not measure the hardened variant's serving latency.

**Decision:** retain the components, not the combined serving policy as a
new baseline. See [next tests](NEXT.md), [authority limits](BOUNDARY.md),
and [setup and hardening history](SETUP.md). No production or release-default
changes. No paired archive or power-loss qualification.

Replay with `sh run.sh EMPTY_DIR REPO`; re-score each clock using
`node score.mjs aligned` and `node score.mjs shifted`, then `node matrix.mjs`
and `node cold.mjs`. The race control is `sh run.sh EMPTY_DIR REPO race-control`.

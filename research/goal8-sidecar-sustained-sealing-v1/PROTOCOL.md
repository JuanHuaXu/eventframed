# Repeated paired backups across a sustained foreground wave

Run the actual isolated handlers on APFS at 40 Capture/s,
100 Recall/s and 12 historical audits/s for six seconds.
Two fresh seeds (669241, 905417), steady and clustered arrivals,
four matched arms: no backup, fixed 65 ms seal timer, quiet-only,
and quiet with a force-seal cutoff at 280 ms from offer.
Quiet admission requires 24 ms without outstanding work. Offer
at 805, 1205, 2405, 2805, 4005 and 4405 ms, in independent
producer time. One reservation, with post-clone admission limited
to 64 MiB of logical snapshot bytes; a busy refusal has no staging
attempt. This rejects oversize stages before seal, not before clone.
Stop admission at 1,400 ms and charge a 1,500 ms completion
deadline from the original offer, including cleanup for failures.

Every accepted pair must preserve the verified corpus prefix and
pre-offer acknowledged receipts, and every rejected bundle must
be absent after cleanup. Count all six offers, even if they never
start. Record logical staged bytes, not physical APFS block
consumption. Keep all sealed bundles until verified, so this
does not measure long-term sealed-retention policy.

The ordinary joint gate is six on-time restored backups, no
100 ms serving or 20 ms audit misses, and at most 5% p99
regression versus matched no-backup for Capture and Recall.
Also report p99 for the union of the 400 ms starting at each
scheduled backup offer to expose regressions diluted by quiet
parts of the wave. The latter is a diagnostic, not a second
promotion threshold. Repeat one clustered seed under the race
detector. This measures sustained six-second local traffic, not
unbounded service, hardware-independent deadlines, or power loss.

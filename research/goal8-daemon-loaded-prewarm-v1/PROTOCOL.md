# Prewarm during an active Capture and live Recall block

Repeat the charged-plan experiment on two new seeds and both arrival
patterns. Use the same hardened decision and receipt routes and 960
prefilled rows. Move the whole 24-second Capture and live Recall lanes
950 ms earlier, to give the plan preceding and concurrent ordinary traffic.
This preserves the 40/s and 100/s offer shapes and totals, but the last
950 ms of historical demand is after those streams finish. Do not compare
this schedule as if it were identical to the quiet-lead experiment. Keep
historical offers at 12/s and rotation, checkpoint and audit settings fixed.

Both arms receive the same explicit plan at -45 ms with readiness due by
-5 ms. The lazy arm does not build from the plan. Require completed Capture
and live Recall work before the plan and record actual in-flight work over
its response window. Record local foreground misses and p99 for offers in
[-100 ms, 0), as well as entire-wave serving and worker gates. Local p99
uses few requests, so report it descriptively. Positive readiness evidence
under contention requires an actual overlap in the enabled arm.

Keep the inherited custody, exact replay/native parity, readiness and
deadline checks. No retiming, volume correction or dropped leading work.
The existing relative/absolute gates still apply; readiness, overlap and
no added local foreground misses are additional qualification checks.
A timed-out or unready plan remains a measured outcome; offers still run
on the declared clock. The directed race test remains separate.

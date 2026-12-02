# Audit start opportunities under exact Recall load

Keep the exact service paths, native audit hydration, persisted
packet journals, and recovery configuration fixed. Compare the
20 ms FIFO control with 12 ms FIFO and 12 ms plus expiry of jobs
that have already spent 25 ms queued. These are minimum spacings
between opportunistic starts, not CPU reservations or hard guarantees.
Only the resumed wave receives the scheduling treatment.

Use three new synthetic schedules (2411, 2441, 2473), rotating arm
order so each occurs once in each position, under ordinary and race
builds. Each resumed wave has 160 Capture offers at 40/s plus 800
Recall offers at 200/s, half live and half historical. Compare with
the same 20 ms control within each schedule/build, and report the
incremental effect of expiry against 12 ms FIFO.

Use the earlier exact receipt, packet, cutoff, and terminal-accounting
checks and the 100 ms absolute Capture/Recall/first-ACK deadlines.
Require no lost timely offers by class, at most +10% returned-packet
p99 and first ACK, and at least 5% (and one) more audit completions
within 25 ms of admission. Count expired work as accepted but not
completed; verify each discard age and terminal accounting. No
promotion from relative gains alone. This test does not estimate
production capacity, power-loss recovery, or agent utility.

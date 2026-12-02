# Recall queue reservation at equal capacity

Keep the 104-receipt process crash, staged reopen, original offer
deadlines, and 40 Capture/s plus 100 Recall/s in the resumed wave.
Hold late decode and bounded/as-of audit policy fixed in both resumed
arms; seed waves remain unchanged. Compare shared/lanes/lanes/shared
in ordinary and race builds. This is in-process handler dispatch.

Control: one FIFO with 16 pending slots and three workers. Candidate:
12 historical slots and two historical workers, four live slots and
one live worker. No borrowing, retry change, deadline expiry, extra
capacity, input reorder within a lane, or change to retrieval. This
tests strict isolation, including the cost of non-borrowable capacity;
it is not a priority claim for general workloads. The fixture labels
its historical/live offers before enqueue. No new runtime classifier.

Check isolated saturation both directions, FIFO and clean draining.
Report original-offer Recall totals and queue refusals separately for
300 historical and 100 live offers, admitted offer-to-start p95,
successful packet p99, Capture, first ACK, and audit freshness.
To advance, in both ordinary pairs require no drop in timely Capture,
either timely Recall class or timely audits, and no more than 10%
regression in first ACK or packet p99. Require improved timely
historical Recall under race stress in both pairs without harming
live timely Recall or Capture. A class tradeoff is feedstock only.

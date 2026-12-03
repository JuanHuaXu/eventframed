# First audit batch: stage timing versus foreground start phase

Use the all-ready 96-offer fixture, 60 ms head lease, foreground rates
40 Capture/s and 100 Recall/s, and the same FIFO and persistence path.
Move the first audit offer to -35 ms, 0 ms or +13 ms relative to the first
foreground offer and retain 80 ms audit spacing thereafter. Use four
counterbalanced triplets per build. No warm-up audit, dropped first batch,
or artificial application work. Count work from its own scheduled offer.

Time the sequential service preparation, writer-lock wait, and hold
including transaction/publication inside the application callback.
Keep callback elapsed time separately; its inner phases must not exceed
it. Booking, attachment, seal and dispatch are outside the application
callback. For the -35 ms arm, only first audit batches completed before
foreground start can isolate audit cost without overlapping foreground
work. Later positions are not comparable draw-for-draw across offsets.

Retain offering deadlines: 96/96 audits by 20 ms, 40/40 Capture and at
least 99/100 Recall by 100 ms. Expiry and refusal are misses. Exact count,
reopen, duplicate replay, authentication and disposition checks carry over.
Race is correctness and stress evidence, not release performance.

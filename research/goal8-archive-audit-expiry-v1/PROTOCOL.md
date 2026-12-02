# Retire audits that have already missed their freshness deadline

Compare FIFO versus retiring queued jobs older than 25 ms before an
eligible execution start. Retired jobs use no execution slot; inspect
at most the existing queue capacity per wake. Keep one worker, four
pending slots, the busy-start interval, and exact checks immediately
before and after real execution. Retired work is an explicit terminal
outcome and not a completion; its dedup key and resources are released.

Hold active receipt reads and detached native Capture fixed. Keep
four-worker verified recovery at 104 receipts and the existing fresh
retry strategy. Run FIFO/expiry/expiry/FIFO at 25% and 50% live, with
separate frozen schedule seeds 17, 31, 53, 79, one per pair in order.
Jitter Recall offers by up to 4 ms and Capture by up to 6 ms without
reordering offers within a stream. Preserve the original 40/100 rates,
per-class counts, timestamps and 100 ms deadline. Each pair shares
its schedule; seed crash waves have no jitter and remain FIFO.

Retain the policy only if, in both builds, at least three pairs gain
5% in timely audits and none loses more than 5%, without losing
timely Capture or either Recall class or exceeding the prior 10%
relative first-ACK or packet-p99 guards. Report strict startup and
serving targets and total accepted outcome accounting separately.
Validate expiry boundary and demonstrate that both audit arms use the
same evidence fence. No network or production use.

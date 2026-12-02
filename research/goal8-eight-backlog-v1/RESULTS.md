# Goal 8: Eight occupied slots recover, with longer startup

## Full-backlog process death

All eight SIGKILL cases passed (two each at four and eight occupied
slots in ordinary and race builds). The test admitted the exact
number through HTTP, verified fresh ACKs, append state and the live
read view, refused one over the cap, then killed and reaped the owner.
The replacement retired each row, returned the original duplicate
receipt, and agreed on current payloads and historical Recall.

| Build | Four rows: exit to HTTP ready | Eight rows: exit to HTTP ready | Four vs. eight: mandatory placement |
| --- | ---: | ---: | ---: |
| Ordinary | 60.2-67.8 ms | 79.6-86.1 ms | 28.3-31.7 ms vs. 52.0-52.4 ms |
| Race | 96.3-96.8 ms | 128.5-133.8 ms | 42.8-44.4 ms vs. 78.4-83.8 ms |

Measured bounds are two observed results per setting, not intervals.
Mandatory placement explains most of the difference. This compares
the actual full bound of each policy, not two budgets carrying the
same backlog. Exit-to-readiness is not total outage. The first draft of
the fixture produced intentionally correlated turns that packing
collapsed; those failed fixture checks were not process-death samples.
The final fixture uses distinct notes and sessions.

## Jittered 40 Captures/sec

All ordinary arms passed both gates, with 96/96 timely Captures and
398-399/400 timely exact Recalls. Race results:

| Policy | Timely Capture / 96 | Eventual ACK / 96 | Timely exact Recall / 400 | Both targets |
| --- | ---: | ---: | ---: | ---: |
| Four coupled slots | 81, 96 | 90, 96 | 397, 396 | 1/2 |
| Eight coupled slots | 96, 96 | 96, 96 | 395, 396 | 1/2 |

Every successful Recall was exact; retirement and original receipt
replay were verified for all ACKs. Catch-up stayed at eight images.
No race report. This is a second arrival pattern, not an independent
corpus. It preserves the evidence for better Capture coverage with
eight slots, but does not replicate the previous two joint passes.

**Decision: no baseline promotion.** Retain eight slots as a serving
candidate with a confirmed full-backlog startup penalty. Test a
readiness rule that does only the recovery needed to safely resume
both Recall and Capture, then drains the rest in the background.
This requires revalidating surviving committed append records before
publication, a real free admission slot, and exact old-cut Recall.
Test a real Capture immediately after readiness so the startup metric
cannot improve merely by moving an unavailable interval elsewhere.

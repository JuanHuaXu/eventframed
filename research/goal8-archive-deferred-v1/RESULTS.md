# Goal 8: Deferred retirement survives idle and a second crash

The staged owner now attempts deferred retirement after the first fresh
ACK or 25 ms of staged readiness. With no requests, the ordinary and
race builds reached unlink 1.27 and 0.35 ms, respectively, after that
eligibility time. Cleanup itself took 37.29 and 37.40 ms. These are
observations, not timer or I/O bounds.

| Second process cut | Recovered receipts | First new revision after second cut |
| --- | ---: | ---: |
| After unlink, before recreation | 24 | 25 |
| Verified spare, before manifest publish; another slot already ACKed | 25 | 26 |
| After manifest made the spare available | 24 | 25 |

All three cuts passed in each build. The previous process had already
been reaped before each checked reopen. Original and fresh receipts
replayed exactly, and pinned vector membership was verified. An
injected failure after unlink left the slot retiring, fenced new
admission and views, and recovered 24 original receipts after the old
owner closed. The failure was synthetic; no error recovery was
asserted for arbitrary live I/O faults or power loss.

| Two-wave load policy | Ordinary exit to first fresh ACK | Race exit to first fresh ACK | Resumed race Recall p99 |
| --- | ---: | ---: | ---: |
| Eager | 58.06--64.26 ms | 128.13--140.02 ms | 39.49--48.27 ms |
| Staged with idle fallback | 23.07--23.25 ms | 93.78--94.99 ms | 42.64--43.60 ms |

The replay used the earlier 104-receipt post-commit cut and 40
Capture/s, 100 Recall/s resumed workload. Every stage and control
passed 160/160 resumed Capture and 400/400 Recall. All audits
completed; staged resumed race audit age p95 was 16.82--20.08 ms
versus 19.35--20.47 ms in eager. Each loaded staged run used the
ACK trigger; the separate idle test supplies timer-trigger evidence.
Both targeted Go suites passed without race reports. These tests
do not establish a full service deadline or tail bound.

**Decision: use this policy as the leading storage-harness candidate;
do not change shipping defaults.** It closes the tested idle and
double-crash gaps without losing the prior staged result. The next
qualification needs the full daemon ownership and serving contract:
real process startup, Capture and Recall handlers, audit queue,
and observed supervision on failure. Keep the older public baseline
until that comparison. Power-loss behavior remains unverified.

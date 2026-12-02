# Two workers shorten exact archive verification before readiness

**Retain the startup component; keep the serial baseline.** First
ACK was faster in all four pairs without any weaker recovery check.
Only one of two pairs in each build passed the combined serving
screen, and race first ACK remained above 100 ms.

| Build / policy | Archived verification (ms) | Ready (ms) | First ACK (ms) | Timely live / 100 | Packet p99 (ms) | Timely audits |
| --- | --- | --- | --- | --- | --- | --- |
| Ordinary serial | 13.76, 13.06 | 34.55, 33.46 | 40.66, 38.89 | 100, 100 | 30.44, 33.40 | 236, 250 |
| Ordinary parallel | 8.88, 8.79 | 30.56, 30.11 | 37.97, 37.28 | 100, 100 | 38.86, 34.78 | 244, 242 |
| Race serial | 64.50, 64.79 | 136.83, 137.27 | 148.00, 145.72 | 84, 81 | 86.29, 74.46 | 151, 171 |
| Race parallel | 36.40, 36.09 | 108.95, 108.33 | 118.75, 119.82 | 85, 84 | 74.48, 85.84 | 157, 155 |

All blocks met all 160 Capture and 300 historical Recall
deadlines. Timely audit means completed within 25 ms of enqueue.
The failed ordinary pair exceeded the relative packet-p99 guard
even though every offer was timely. The failed race pair exceeded
that guard and fell below 95% of paired timely audits. Parallel work
joined before the service opened; the experiment does not attribute
post-ready variation to executing archive checks during serving.

## Pre-ready attribution

Serial race archive verification took 64.50--64.79 ms; two workers
cut its elapsed time to 36.09--36.40 ms. The improvement carried
through to first ACK (25.90 and 29.26 ms faster). Rebuilding row
availability still took 13.90--14.80 ms in the race candidate.
The first startup recycle took 3.50--3.83 ms, mutable checks about
8 ms, and handler metadata open plus construction 2.33--2.35 ms.
The parent observed a further 33.19--33.78 ms outside the four
top-level child probes in the candidate. This is an unassigned
remainder spanning launch, untimed child work, and observation,
not a direct measurement of process startup alone. Nested child
spans are not additive with their parent archive span.

The directed two-archive control reopened all 34 intact receipts
with either policy, then changed a sealed receipt digest. Both
policies refused the corrupted generation before opening the
handler. Worker results and handles are joined before transfer;
the failure path closes opened handles. Matched load runs retained
the 104-receipt cut and checked final acknowledged receipt replay,
visibility and journal durability. Both Go suites passed, with
no race report. This is lab evidence, not socket or power-loss
qualification.

Next reuse the availability obtained by exact native receipt
verification, rather than parsing the same sealed payload again.
Test that optimization against the two-worker trace, with distinct
durability and serving checks. No shipping changes.

Replay with `bash research/goal8-archive-start-parallel-v1/run.sh OUT`.
Rescore decompressed `ordinary.txt` and `race.txt` with
`node score.mjs OUT`. Apple M4, Go 1.27.4, disposable build
storage and module downloads disabled.

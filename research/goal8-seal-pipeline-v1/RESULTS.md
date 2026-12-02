# Goal 8: One-slot seal lookahead moves work but misses the serving gate

Both arms used eight-row staged restart, cutoff-aware leases, idle
fallback, and two jittered waves of 40 Captures/sec, 100 Recalls/sec
with 25% live cutoff and audits.

| Race policy | First-wave timely Capture / 96 | Resumed timely Capture / 96 | Resumed ACK / 96 | Resumed timed placements |
| --- | ---: | ---: | ---: | ---: |
| Serial control | 89, 91 | 62, 57 | 78, 80 | 72, 72 |
| One-slot pipeline | 95, 95 | 63, 58 | 85, 80 | 78, 74 |

Pipeline arms started 37-39 preparations and adopted 31-34 across
the two race waves. In the resumed 2,475 ms window, 14-15 adopted
images covered 54-58 rows. Adoption took 6.2-7.0 ms in total on the
worker; this does not include the producer's time or show how much
of it ran during reclaim versus subsequent placement work. In the
same window, serial worker seal time fell from 1.03-1.05 seconds
to 0.77-0.80 seconds, while seal publication rose from 241-250 to
325-353 ms and reclaim rose from 556-584 to 730-757 ms. These are
sums for completed steps with differing row counts, not isolated
causal or end-to-end costs. Seal/publication/reclaim together
were about 24-25 ms per sampled candidate row before other work.

Ordinary arms met both deadlines in both waves. Every resumed race
Recall (400 per arm) was on time and exact, and all ACKs retired and
replayed; no race arm met either Capture gate. Active images stayed
within 20. Candidate race exit-to-ready was 103-106 ms versus
105-106 ms for controls, not a restart non-inferiority finding.
All accepted audits completed; race candidate p95 audit age was
81-91 ms versus about 80 ms in controls.

The deterministic guard verified exact file adoption, mismatch
fallback, quarantine of an unreferenced completed image, and
reference-correct payloads. Existing serial crash and receipt
guards passed with no race reports. A true process-death cut
during private production, and power loss, were not tested.

**Decision: no baseline change.** The pipeline was exercised and
removed some serial seal work, but the resumed deadline gain was
only one per arm in this small sample. Preserve it as a component
result; next isolate the publication and reclaim costs in the
matched pipeline workload before combining further optimizations.

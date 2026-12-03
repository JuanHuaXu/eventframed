# Untraced fixed-schedule staged-serial confirmation

Freeze fresh ordinary seeds 3934265699 and 2552473779. They are
the first big-endian uint32 of SHA-256 of
`eventframed-fixed-staged-serial-untraced-confirmation-v1:0`
and the same label ending in `:1`, respectively. No design
seed is used in the ordinary confirmation.

Each seed runs a fixed-schedule no-backup control, interleaved
backup, and staged serial backup. Reverse order for the second
seed. Keep the 24-second mixed-cadence workload at 40 Capture/s,
100 Recall/s, 12 audits/s, 40 rotations and 24 backup offers in
each backup arm. All three arms have the same fixed journal
compaction. Turn off the seal trace and its file-level meters.
Do not change the backup or restore contract.

Require all candidate backups to seal on time and restore the
exact corpus/receipt cut, every Capture and Recall within 100 ms
and every audit within 20 ms, and candidate Capture/Recall p99
within 5% of each control on both seeds. A faster seal does not
substitute for foreground or recovery checks. The six-second
race replay on the earlier seed 414197 is a correctness control,
not an additional confirmation or a serving timing benchmark.

For separate timed restart, pair both backup policies before and
after seal publication for each fresh seed. Start the timer after
the predecessor is killed and reaped, and end on the first fresh
durable Capture issued to the reopened Store. Verify the original
256 Capture receipts and 16 audit receipts, the new acknowledgment,
and sealed or unsealed archive behavior as appropriate. Require each
candidate ACK within 100 ms and within 5% of the same seed and cut's
interleaved control. Process cuts are not host power-loss tests.
Report these results independently from graceful Open.

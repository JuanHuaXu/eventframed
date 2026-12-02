# Goal 8: One-slot unpublished seal lookahead

Compare the original serial seal and a one-slot preparation pipeline
in mirrored A/B/B/A order in ordinary and race builds. Use the same
eight-row SIGKILL fixture, staged startup, idle compaction, cutoff-aware
leases, 25% live Recall, and two waves of 40/sec jittered Capture with
100/sec Recall. Keep audit and deadline gates, and exact retirement and
replay. Do not add a startup task.

Once the current batch's verified image publishes, look ahead to at
most four already committed, contiguous append rows. Only widths two
and four qualify, with no wait for additional rows. Build one fully
closed unpublished image while ordinary placement proceeds, with a
250 ms preparation context. If the next seal selects the exact same
IDs, revisions and digests, acquire the final name without replacing
an existing file. The ordinary reopen, count, content and final
append/manifest fence still apply. Cancel and join incompatible
preparation; report cleanup errors instead of silently leaking files.
Foreign or unpublished names do not affect the read view.

Log prepared, adopted and discarded batches, including resumed-window
adopted rows. Compare full serving and early readiness, not only the
reported seal time, because building moved to another task. Test
mismatch fallback, exact adoption, payloads and unreferenced image
quarantine explicitly. The inherited crash cuts remain serial-path
tests; this run does not qualify process death during pipeline
preparation or power loss.

Run `bash run.sh /existing/output` with pinned cached dependencies.
Production and public Git remain unchanged.

# Separate mechanism timing from the queued-fallback fault proof

Initial runner setup omitted the predecessor's cut implementation from the
archive, and the first directed compile found an unused import. Neither
attempt offered any benchmark requests. Both were corrected before the
initial race control and timed matrix.

The initial race control proved revocation after a real native commit with
a deliberately discarded acknowledgment. During review we identified an
additional interleaving: a fallback can start waiting on the global writer
before the uncertainty notification. The hardened variant rechecks after
acquiring the writer fence, both at decision binding and at ordinary journal
admission. Its directed control queues a real fallback behind that writer
before losing the acknowledgment. Keep the distinction between timing and
fault evidence: the ordinary timed matrix uses the initial variant and does
not inject fault conditions; the hardened variant has a separate race
runner and can be timed with `sh run.sh EMPTY_DIR REPO hardened`.

Editing the outer runner while its ordinary matrix was active interrupted
the final shell read after both inner runners and both per-clock scorers
had completed. The resulting two complete eight-wave archives were kept
unchanged; the top-level matrix was regenerated from their summaries.
Do not edit a running shell driver in place.

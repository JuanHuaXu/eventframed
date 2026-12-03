# Distinguish startup noise from an actionable delay

Retain the absolute restart result and the failed 5% screen.
Do not infer a changed startup implementation from a different
seal policy: both replay arms reopen and Capture through the
same code. Use independent paired roots and include blinded
same-policy pairs with preassigned first/second labels to
measure how often a 5% miss occurs under an unchanged policy.
Compare with interleaved versus staged serial in the same
launch blocks and keep all original gates visible.

Separately time Open, capture queue initialization, enqueue to
worker pickup, writer-lock wait, native transaction, and durable
receipt publication for the first fresh Capture. A minimal
measurement should use monotonic clocks and no I/O in the timed
path. Include untraced controls so tracing does not qualify its
own latency. Keep old-owner death, reaping, archive proof, cut
boundaries, and exact replays unchanged. If delay concentrates
in worker startup, a bounded readiness handshake is a candidate;
if it is in Open or the transaction, investigate that phase
instead. Do not optimize either on phase overlap alone.

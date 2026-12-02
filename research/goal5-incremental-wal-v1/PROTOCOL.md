# Durable ordered source before rebuild coalescing

In a disposable single-writer file, bind the journal to its
ordered seed, version and cutoff. Append a length-delimited
batch with CRC and sync before acknowledging or mutating the
in-memory fold. Replay in sequence. Truncate only an incomplete
final frame; fail closed on a complete bad checksum, invalid
sequence or wrong seed. Identical committed retries return
the same receipt; conflicting retries fail. Cap record size
and do not interpret process death as power-loss validation.
Valid surviving frames before a response are resolved by retry.
Protect the length with its complement; a damaged full header
must not be silently treated as an incomplete payload.

Kill a child before append, after a partial frame, after sync
but before apply/ack, and after receipt. Check the recovered
latest generation, exact source contents and duplicate retry.
Test a bad complete checksum and wrong seed separately.

Compare memory-only and journaled acceptance under the same
synthetic incremental digest handler and budgeted scorer.
Use four fresh layouts at 9,000/12,000 offered Recall/s,
six mutations and 800 Recall offers per block. Verify final
on-disk replay outside timing, exact pinned-generation scores,
and every batch accounted as built or coalesced. Report
per-batch fsync-backed acceptance, latest age, serving and heap.
For a loaded component pass, require at most 10% p99 increase,
at most one point timely loss per class in every pair, and
final age at most 100 ms. Process-cut evidence is a separate gate.
Repeat on layout base 42751 without changing these gates. Keep
journal data out of outputs. No production or networking.

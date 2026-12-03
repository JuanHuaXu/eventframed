# Charge durable handoff and recovery under mixed foreground load

Compare four terminal paths: booking with volatile handoff,
durable handoff with normal source, durable with lost seal, and
durable with absent source. Keep the actual signed service path
and ordered ready batch. Use 40 Captures/s, 100 Recalls/s, one
Capture worker, four Recall workers, 16-slot foreground queues,
fixed historical cutoff, and the same 75/25 session mix. All
arms share the same burst-level audit dispatcher: 12 groups of
eight offers, 80 ms apart, with two group slots and one active
group (24 offers maximum). Rejecting a group rejects all eight.
This is not the previous independently offered audit queue.

All envelopes become available at offer +3 ms. Volatile records
the root charge then dispatches the locally available envelopes;
durable additionally stores intent and exact bytes and seals
after commit. The lost-seal arm injects a returned error after
successful application of every third burst, then immediately
runs receipt-first reconciliation. It is not a process restart
timing test. The missing arm withholds the first observation
of every third burst and gives that intent a 60 ms processing
lease. Younger observations cannot overtake it. Other intents
receive a 5 s lease; no freshness gate is relaxed.

Four counterbalanced rounds per build. Record transaction-side
time for booking, envelope attach, seal, and note, plus receipt
read count/time, apply time, actual deferred wait, and terminal
offer-to-success. Component spans may share a service boundary;
do not add p95s or infer exclusive I/O time. Compare all arms
at the same rates. Apply the existing audit freshness target
of 96/96 within 20 ms and foreground target of 40/40 Capture
and at least 99/100 Recall within 100 ms. Also report paired
foreground p95 against the volatile reference. Refusals, expired
work, and stale-snapshot errors are misses. Loss arms are stress
controls, not looser qualification targets.

Require exact charge, terminal-state, snapshot version and
duplicate replay accounting after reopen. No private data,
provider calls or production. This runner preserves the previous
disposition and process-kill controls as ordinary/race tests.

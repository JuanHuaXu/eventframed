# Replay audit notes

- The first new-seed run stopped at the verification gate. The
  independent oracle's squared-distance expression used Go
  `math.Pow(delta, 2)`; the implementation used `delta*delta`.
  The same query with both separate and owned reads produced
  0.23309885299738833 where the oracle expected
  0.2330988529973883. No policy or deadline was changed.
- The fresh run keeps the independently reconstructed storage
  ledger and separate top-k selection, but gives both sides the
  same float64 squaring expression and still compares exact
  output rows. The failed run's timings are not in the scorer.
- The publication monitor records committed positions under the
  same mutex used to sample offer-time scope. The independent
  scorer re-derives each offered LSN from the publication log;
  the Go oracle verifies results against that LSN. A delayed
  audit never switches to a more recent commit.
- The foreground counter is common to all arms. It indicates
  work observed in flight, not a native storage queue length.
  Becoming idle does not reserve a future interval. A native
  operation that cannot be interrupted on demand can still
  finish after the audit deadline; that offer must count.

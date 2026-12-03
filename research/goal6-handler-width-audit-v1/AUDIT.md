# Foreground trace boundaries

- Queues are created by the offline harness, not by EventFramed's
  public HTTP server. The actual handlers run in-process with
  normal request decoding and response encoding.
- The trace is carried only in the live request context. A
  Capture sample records acquisition of the Store writer and
  event locks, and its complete native transaction call.
  Recall journal samples record encoding, stripe acquisition,
  shared writer acquisition and the native insert call (if any).
  Store retries are recorded as successive spans on the same call.
- Insert time includes all work and waiting inside that lower
  API, not exclusively the engine mutex or the storage device.
  The queue clock does not distinguish OS runnable time from
  time waiting in the bounded service test queue.
- Each acknowledged Recall is first checked for tenant/as-of
  packet eligibility, then looked up after database reopen.
  Journal IDs, tenant, session, cutoff and durability flag must
  match. Each acknowledged Capture must also reopen with its
  original ID in its own tenant. Audit results are checked at
  the version sampled on offer, not after foreground motion.
- Trace overhead is present in all arms. Race runs are safety
  and overload diagnostics only. Relative latency gates are
  evaluated only in the ordinary build and are not production
  throughput qualification.

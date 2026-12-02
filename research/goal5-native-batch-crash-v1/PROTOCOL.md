# Active journal batch cuts and restart timing

Use four fresh isolated processes for each of three boundaries,
in both builds: after staging a real three-request transaction
but before commit, after commit but before worker results, and
after all three callers received success. Confirm SIGKILL, recover
two acknowledged Capture receipts, and require 0/3, 3/3 and 3/3
exact journal bodies respectively before retry. Exact retries
must leave exactly three rows and changed bodies must conflict.
This tests process death, not power loss.

Separately preserve the 104-receipt seeded process cut and loaded
restart path, with two previously unused paired schedules (2879
and 2897) in opposite order, ordinary and race. Keep the existing
Capture/Recall/audit gates. Record parent-observed elapsed time
to resumed child entry, parent-observed readiness and first ACK,
child-monotonic entry-to-ready duration, nested archive spans,
and the first successful Capture's offer-to-dispatch and handler
time and attempts. Distinguish process launch/runtime entry from
archive validation and from the first Capture after ready.
Cross-process marker deltas contain pipe/observer time; nested
subphases are not additive. No startup policy changes.

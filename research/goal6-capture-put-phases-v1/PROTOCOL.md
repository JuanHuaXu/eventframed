# Capture stages that overlap audit waits

Pair trace-off and trace-on for audit offsets 0, -34, +11, +17 ms.
No scheduling or durability intervention. Keep 40 Capture/s, 100
Recall/s, 96 ready audit offers, 20 ms audit and 100 ms serving
deadlines, exact FIFO and restart/replay verification. Retain the
prior trace-neutrality limits (3 ms paired p95 each route, one audit
burst, identical eventual application).

Partition exclusive Capture holds at event-lock acquisition, lookup
completion, event encoding, runtime-state encoding, native callback
entry and return, transaction return, and publication. Attribute
only the intersection of each stage with a measured audit wait.
Require stage sums to agree with the unsplit owner trace. Report
all-hold totals separately. Transaction tail may include native
commit, publication or service overhead; it does not establish
time spent in storage sync. Race results are stress diagnostics.

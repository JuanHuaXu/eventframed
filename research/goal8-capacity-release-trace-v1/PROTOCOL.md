# When does an append slot become usable?

Apply no serving-policy change. Use the two-wave staged recovery
fixture at 40 Captures/s, 100 Recalls/s, 25% live cutoffs, background
audits and matched post-lock view reuse. Use control/trace/trace/control
order in both ordinary and race builds; run the existing serving guards.

In traced children record the occupancy already read under the append
owner lock, each fresh offer's wait wakeups, the retirement marker
commit, and the capacity notification. Record all on the same child
monotonic clock and buffer for emission after shutdown. Never use a
notification as evidence that new credit actually exists. Score when
the first retirement occurred after an observed full check, when a
waiter next reached an occupancy check, and whether that check still
found the lane full. No extra queries or production access.

The configured physical and logical caps are coupled at eight rows.
Observe rather than infer their simultaneous saturation. Marker and
notification distances are associations in the sequential worker,
not evidence that a particular released slot was assigned to a waiter.
The delay after wake includes scheduling, owner lock acquisition and
manifest query. Bound marker timing relative to offers with the
previous conservative elapsed-time join; no wall-clock subtraction.

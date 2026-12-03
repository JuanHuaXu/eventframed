# Harness corrections after the interrupted first run

The first launch stopped before compilation on an ambiguous runner
anchor. After fixing the anchor, the unmodified short-fixture audit
probe refused scans beyond 192 rows per tenant. The two completed
long waves both reached that boundary at the same offer and recorded
186 audit refusals each. Several backup arms then stopped on sealed
archives that the bounded restore rejected. The invalid replay was
terminated and its partial logs retained; it is not mixed into the
corrected timings.

The corrected replay raises only the synthetic audit scan limit to 512:
this fixture can contain at most 504 rows per tenant (24 seed rows plus
480 offered Captures). It still checks every returned historical row
against the exact publication prefix. The audit schedule is an inherited
burst of three offers every quarter-second, not evenly spaced offers.

The restore row and byte limits are unchanged. The lab now distinguishes
this rejection from an unexpected restore failure, verifies no restore
destination was made visible, and records the first row/payload boundary
that exceeded the limit. A sealed but oversized backup is a failed offer
in the unchanged serving-and-recovery gate. No runtime capacity was raised.
The replay keeps the same two seeds, four arms, workload and deadlines.

The first corrected race invocation selected the top-level test and
directed controls but no handler waves. Its short log is retained.
The replacement run fixes the harness branch selection and requires
four tagged race waves. It reuses the corrected source and reruns
the race controls as well; ordinary evidence is unchanged.

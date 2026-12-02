# Separate test reply retention from incremental rebuild heap

Repeat the exact incremental rebuild experiment on four fresh
layouts at 9,000 and 12,000 offers/s. Cross block/hybrid with two
recorders: retaining JSON bodies through the window, or retaining
only their SHA-256 digest. Both modes compute the same digest
after the terminal timestamp and before releasing the request lease.
The only intended variable between recorders is the body lifetime.
Check each successful body against an independently encoded oracle
for its exact revision, query and route. Preserve directed original
equality tests. No production or network.

Keep the prior admission, snapshot ownership and serving gates.
Measure retained body capacity at drain and sampled Go object
heap during build and outside build. Benchmarking both recorders
with the same verification work does not freeze GC interleavings.
For the retention hypothesis, require at least 5% lower matched
median peak with the digest recorder in both policies at both
rates. Separately assess whether the hybrid meets its 110% versus
block heap gate in every digest pair. Do not reinterpret the prior
failed gate or claim RSS. No baseline changes from a recorder
diagnostic alone.

Repeat both recorder arms on layout base 10781, with all thresholds
and scheduling unchanged. Report the retention screen and hybrid
guards independently on the two runs.

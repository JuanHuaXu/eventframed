# Shorten recovery work, not the readiness contract

Keep reaped exit through a new durable Capture as the governing
clock. The light workload is a setup control, not a substitute
for the loaded cut. No progress credit for earlier readiness
if the actual first durable write is unchanged.

Split the measured native corpus open into log read/validation,
authoritative row application and derived index rebuilding.
The prior startup and WAL profiles provide instrumentation,
but this workload writes mainly to one collection. Prior
collection-parallel recovery helped balanced tenants and
barely helped the skewed fixture; do not assume another
recovery worker will accelerate this cut.

In parallel, instrument the first resumed grouped Capture at
queue admission, writer acquisition, native transaction and
durable receipt. Test a verified pre-crash checkpoint or
order-preserving hot-index replay only if the phase evidence
supports it. Any checkpoint arm must account for concurrent
serving harm and preserve exact recovered rows, ranking,
journal binding, cutoff inclusion/exclusion and crash cuts.
Validate with an independently prepared equal recovered set,
including a deliberately incomplete checkpoint, not a
provisional view that acknowledges while rebuilding.

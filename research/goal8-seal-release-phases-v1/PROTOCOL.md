# Resolve the seal phase before the first physical release

Extend the prior same-clock attribution replay. Keep all serving and recovery
policies identical. Compare two trace and two control blocks per build, with
96 then 160 Captures at 40/s, 400 Recalls at 100/s each wave, background
audits, and an eight-row full-backlog process kill and restart. Use only the
synthetic workload and a private build cache.

Partition each synchronous seal invocation into owner acquisition, source
gathering, adoption check/wait, private image creation, reopen and image
verification, final owner acquisition, source revalidation, manifest row
updates/commit and installation. Record time on the same monotonic clock
as each Capture and physical release. Record image width, not input data.
The adoption interval may include waiting for an existing async builder;
it does not measure all background execution. Treat elapsed lock-held
spans as elapsed time, not sampled CPU.

Measure overlaps for all traced initially-full Captures; score timely, late
and refused separately, with no-release intervals marked censored. Partition
seal overlap only, never sum these spans with their enclosing seal phase.
Reconcile each trace and marker and report unmatched seal time explicitly.
Compare traced and untraced deadlines without assuming probe equivalence.
No promotion from this diagnostic alone.

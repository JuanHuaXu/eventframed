# One-pass exact verification of sealed archive inventory

Compare the existing count-and-point-read verifier with a single
LibraVDB collection iteration matched to the sealed receipt set.
Both must validate every event, exact vector, cutoff and identity
before readiness. Reject missing, extra or duplicate records,
bad manifest digests, mismatched metadata and invalid vectors.
Mutable lanes and pending-intent recovery keep the old verifier.
No checks are deferred, and no certificate replaces verification.

Exercise both modes on intact disk archives and corrupted receipt
digests. Exercise missing and extra native rows, duplicate IDs,
altered raw/canonical fields, tenant/cutoff mismatches and altered
vectors in the candidate inventory checker. Run ordinary and race.

Use three fresh paired schedules (2903, 2917, 2927) and alternate
order at 40 Captures/s plus 200 Recalls/s (160/800 offers after
reopen, half live Recall). Keep four shared Recall workers, ready
batch journaling and two-slot full audits fixed. Keep the existing
startup/first-ACK, serving, audit and durability gates. Report the
nested sealed archive phase separately, plus child and external
timings. Interpret ordinary and race results independently;
no deployment, power-loss or utility claim.

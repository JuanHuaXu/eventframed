# Root counting rejects duplicated provenance, not shared factual error

Two controlled fixture families, 768 paired cases total. Case strata
are deliberately balanced fault controls, not estimates of event
prevalence or live accuracy.

| Packing authority | Hits / 768 | Recovered vs stock | Harmed vs stock |
| --- | ---: | ---: | ---: |
| Stock packet | 384 | 0 | 0 |
| Lexical representative alone | 384 | 384 | 384 |
| One signed supporter | 480 | 288 | 192 |
| Two signed issuer identities | 384 | 192 | 192 |
| Two registered roots | 480 | 192 | 96 |
| Two roots, visible conflict veto | 384 | 96 | 96 |

Root counting prevented all 96 harms in the same-root two-issuer
stratum, but not the 96 shared errors from separately registered
roots. The conflict veto stopped all 96 attempted swaps in the
visible-conflict stratum; those swaps would have been correct in
this fixture. It did not help when both roots agreed on the wrong
fact. None of the policies passed the zero-harm promotion screen.

Across offers the simulator supplied 1,632 report envelopes, including
late and wrong-scope records. Exactly 1,152 were signature-verified and
eligible by cutoff. Directed tests rejected late, stale, out-of-scope,
wrong-epoch, wrong-tenant, timestamp-inconsistent and tampered reports.
Repeated reports and different keys on one root did not add roots.
Ordinary and race builds agreed. A valid signature proves what the
configured issuer asserted, not factual accuracy or independence.

Selection and verification of two pre-acquired reports took a median
55.712 microseconds. With synthetic in-process creation and signing
included it took 82.307 microseconds. No external evidence retrieval
or its wall-clock cost was tested. Root labels and acquisition times
were trusted fixture inputs, not attributes learned from conversations.

**Keep the cutoff, scope, and root-deduplication guards.** Do not promote
the corroboration rule. A new test must use a separately obtained,
outcome-labeled source or a measured contrastive check that can
disagree with both reports. More signatures over the same underlying
information cannot serve as a substitute. No baseline or production
change.

Run `sh run.sh FRESH_OUTPUT_DIR` and `node score.mjs FRESH_OUTPUT_DIR`.

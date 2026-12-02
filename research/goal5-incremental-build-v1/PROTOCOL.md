# Reuse bounded packed build scratch and size known metadata

Keep the current packed builder as control. The candidate sizes
the document ID and length slices and document maps from known
counts, and reuses a term-frequency map between documents. Drop
the map after a document uses more than 1,024 unique terms so a
large document cannot leave oversized scratch for the entire build.
Keep the same validation, cutoff, sorting and posting arithmetic.

Measure five paired cold builds on each of three fresh synthetic
layouts at 2,048 and 8,192 documents. Compare elapsed time and
allocated bytes. Then apply the prior incremental digest harness:
same budgeted hybrid scoring arm in both cases, one actual builder,
six updates, four layouts, 9,000/12,000 offers/s, exact admit-view
parity and earlier deadline and ownership rules. Compare peak heap
under load, not RSS. No production, held-out tasks or networking.

Require exact index/score parity and the prior validity guards.
To keep the candidate as build comparator, require at least 15%
lower cold allocation and 10% lower sampled median loaded peak at
both rates, no more than 10% terminal p99 or latest-age increase
in any pair, and no more than 1% timely broad or sparse loss in
any pair. Report failed gates and negative fixtures.

Repeat the unchanged cold grid and use fresh loaded layout base
22619 for a second paired run. Preserve the original failed
guards regardless of the repeat.

# Can delayed prequential weighting recover more of the bounded correction?

Freeze a new 256-seed evaluation per cell of the existing four proxy
channels and eight worlds. Retain the primary proxy and the original
positive trigger, base forecast 0.4, correction limits +0.015 and
-0.005, and 32 paid outcomes across 512 ticks. Do not add a source
or treat missingness as negative evidence.

Sample one request slot uniformly within each 16-tick block,
independently of the generated world and as-of outcomes. This avoids
scoring only at block boundaries, where the previous latest receipt
is always expired. The same draws are used for four paired arms:
latest receipt with age <16, a signed dose from a weighted <48-tick
receipt window, a static 70:30 mixture, and an adaptive mixture.
Retain the previous block-start latest rule as a separate reference.
One request is charged even if its label is missing or delayed.

The weighted window starts with 0.75 pseudo-count at the 0.4 base.
An observed label has weight 1-age/48. Convert the resulting mean
minus 0.4 linearly to the allowed dose, saturating at signed
deviation 0.25. For adaptation, save each expert forecast at issue.
At release, score those exact saved forecasts against the returned
label with Brier loss, multiplying weights by exp(-24 times loss)
and mixing 12% back toward the 70:30 prior. A nonreturn updates
neither weight. A missing label overwrites latest's marker, but
carry may still use earlier valid unexpired evidence. Do not fit
these constants on evaluation outcomes.

Use clean two- and eight-tick release, the inherited independent
flip/missing two-tick cell, and an added outcome-selected eight-tick
nonreturn cell (retention 55% for positives, 90% for negatives, with
10% independent flips). The selector and mixture do not know the
channel. Report forward and alternate-up recovery versus the
existing mature reference, paired forward differences versus latest,
and the unchanged 0.0001 downside and stationary harm guard.
Use the existing 75% recovery targets; require the 95% upper harm
endpoints to pass. Intervals are descriptive, fixed-look, not a
multiplicity correction or confidence sequence.

Verify that future labels cannot affect past decisions, that issue
and release are distinct, that expiry and nonreturns are respected,
and exact request counts. Measure local policy computation but do
not equate simulated requests with external acquisition cost.
No production or baseline change unless the full screen passes.

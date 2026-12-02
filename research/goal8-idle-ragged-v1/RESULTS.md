# Goal 8: Idle fallback closes the eight-image gate

With eight acknowledged rows at process death, compare staged startup
with the existing compaction selector against the same staged startup
with the idle-only fallback. Both arms use jittered 40/sec Capture,
100/sec Recall, and enabled audits.

| Build / policy | Timely Capture / 96 | Timely exact Recall / 400 | Final images | Exit to first fresh ACK |
| --- | ---: | ---: | ---: | ---: |
| Ordinary control | 96, 96 | 400, 400 | 9, 9 | 74.7-76.0 ms |
| Ordinary fallback | 96, 96 | 400, 400 | 8, 8 | 71.3-81.5 ms |
| Race control | 96, 96 | 400, 400 | 9, 8 | 109.7-133.5 ms |
| Race fallback | 96, 96 | 400, 400 | 8, 8 | 116.6-119.0 ms |

Three controls ended at nine images: six 16-row images plus a 4-row
image, a frozen 2-row image, and the hot 2-row image. There was no
canonical pair excluding hot, but the frozen 2 and 4 fit the row
bound. Each candidate executed exactly this fallback once and ended
with sizes `16 x 6, 6, 2`, preserving all 104 retired rows. The other
race control reached eight canonically. This confirms selector
exclusion in the observed failures, not for arbitrary layouts.

All accepted audits completed: 238-242 ordinary and 214-220 race per
candidate arm. Candidate p95 age was 6.9-7.2 ms ordinary and 54.7-57.4
ms race. Exact receipt replay and historical cutoffs held. The
2+4 merge passed all six process-death cuts: before manifest switch,
after an uncommitted update, and after commit, in ordinary and race
builds. Each reopen preserved all payloads, vectors, original
receipts and the hot image. No race reports. This is not a power-loss
test, and the small sample does not establish latency non-inferiority.

**Decision: use this as the local reference for the isolated
full-backlog mixed-load fixture.** It met the joint gate in four of
four runs versus one of four for the control. Keep the public baseline
and production unchanged. Confirm on a separately frozen longer load
and larger retained corpus before broader promotion. The fallback
does not alter required compaction, and noncanonical images can exist
when a later load resumes. Measure active-cap exhaustion as well as
final fan-out; a finite image budget cannot store unbounded history.

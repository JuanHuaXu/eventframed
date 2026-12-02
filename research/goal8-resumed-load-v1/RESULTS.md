# Goal 8: A second load wave exposes Capture pressure

After an eight-row SIGKILL restart, each daemon served two waves of
96 jittered Captures at 40/sec and 400 Recalls at 100/sec. The second
wave reused the first wave's store and compacted layout.

| Build / policy | Wave 1 Capture / 96 | Wave 1 images | Wave 2 Capture / 96 | Wave 2 ACK / 96 | Final rows / images |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ordinary control | 96, 96 | 9, 9 | 96, 96 | 96, 96 | 200 / 15, 200 / 15 |
| Ordinary fallback | 96, 96 | 8, 8 | 96, 96 | 96, 96 | 200 / 14, 200 / 14 |
| Race control | 96, 96 | 9, 9 | 66, 63 | 80, 81 | 184 / 13, 185 / 13 |
| Race fallback | 96, 96 | 8, 8 | 64, 63 | 82, 80 | 186 / 13, 184 / 13 |

Every arm returned all 400 Recalls on time and exactly in both waves.
Every ACK was verified as retired and returned as a duplicate on
replay. The candidate formed the same six-row destination and retained
it across resumed traffic. All arms reached but did not exceed 20
active images in the post-placement count. The ordinary candidate
kept 200 rows in one fewer image; the race final counts are not a
fair packing comparison because different numbers of rows were
acknowledged. There were no race reports.

In the race arms' first 2,475 ms per wave, logs accounted for 94-98
placed rows in wave one (including some old backlog) versus 72-76
in wave two. Sampled reclaim time rose from 644-675 to 716-801 ms,
despite fewer placements. These are sums attributed to completed
worker steps by their log timestamp, not an isolated cause or a
critical-path measurement. Capacity and slower reclaim warrant
investigation; this did not hit a hard image-cap failure.

Every accepted audit completed. P95 enqueue-to-completion age across
the waves was 6.3-8.5 ms ordinary and 75.4-82.9 ms race; the largest
race observation was 861.0 ms. Crash, replay, pristine handoff and
reclaim-resume guards passed in both builds.

**Decision: keep the existing local reference scoped to one wave.**
The idle fallback did not rescue the second-wave race Capture gate.
Profile reclaim details and append admission under resumed load at
equal offered rate, then test a fix with both waves. The eight-second
fixture does not establish behavior near 320 retained rows or under
unbounded retention; no production or published baseline change.

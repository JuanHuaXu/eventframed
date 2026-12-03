# Deferred sealing: readiness versus a timer

Hold the APFS clone and exact restore checks fixed. Compare no backup,
immediate sync/hash/seal, a fixed 65 ms delay from offer, and sealing
after 24 ms with no outstanding foreground or audit work. The quiet
policy uses a live counter and a 2 ms sampling tick, not the future
schedule; quiet admission is advisory and does not hold serving work
back. Wait no later than 1,400 ms from the 805 ms offer. Completion
is due by 1,500 ms from offer, including any time after the measured
foreground window. Count every offered backup; a refused, unsealed,
or late backup fails even if the foreground timing looks good.

Use fresh seeds 415091 and 710933 under both steady and clustered
arrivals (40 Capture/s, 100 Recall/s, 24 audits per two-second wave).
One dedicated maintenance lane and slot per fixture; its reservation
lasts from before capture through finish. Do not queue behind it.
Run four ordinary waves per policy and one clustered race subset.
Rotate policy order across seeds and shapes. Require exact restoration,
all 100 ms/20 ms absolute deadlines, and both 5% foreground p99 guards
against matched no-backup. A timing benefit is useful only with all
admitted backup results accounted for. Record overlap at seal start,
wait, seal duration, total completion, and restored inventory. Neither
instrumented race timing nor one short screen proves production
stability. No release change on partial pass.

The waits operate on private immutable clones; a timeout leaves no
manifest. Do not reclaim the path before the lane finishes. As in the
prior screen, neither running Close/Vacuum concurrently nor independent
device or power-loss recovery is in scope.

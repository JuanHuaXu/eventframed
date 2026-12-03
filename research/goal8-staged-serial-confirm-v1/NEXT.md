# Isolate the remaining restart margin

For fixed-schedule synthetic serving, keep staged serial as the
preferred backup candidate. Preserve the confirmed serving result
and the failed combined gate separately. Do not retune the policy
on these two serving seeds.

Test restart variation in a separate lab study. Use independent
fresh roots, randomized matched launch order, and both seal cuts.
Predeclare repetitions, workload, and the paired uncertainty
procedure before collecting samples. Keep the 100 ms absolute
and 5% individual comparison visible, alongside achieved bounds
over launch blocks; a favorable aggregate is not grounds to
overwrite the earlier failed pair. Record elapsed time in Open
and from Open to durable ACK to locate the difference. If claiming
cold-cache behavior, verify and report that state rather than
assuming a process restart makes the host cache cold. Do not
flush caches on, restart, or change production.

After restart qualification, verify the complete actual configured
service path, including initial recovery, normal RPC serving,
worker/audit freshness, restarts, and data integrity. This replay
alone does not establish those deployment properties.

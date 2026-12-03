# Paired native corpus and generation journal under actual handlers

Compare single-sidecar and generation-journal backends, each
without backup and with a 65 ms timed seal. Use matched ordinary
six-second steady and clustered waves (40 Capture/s, 100 Recall/s,
12 historical audits/s), two frozen seeds 669241 and 905417,
four Recall workers and the previous six backup offer times.
The generation backend starts one off-lock rotation at each of
795, 2395, 3995 ms to deliberately expose overlap. Pending refusal
is a backup failure, never hidden. Use a clustered race subset.

Bind the generation owner to the corpus. Clone both active files
under the Store writer fence, copy the verified frozen descriptors,
and release the fence before hashing or synchronizing private
clones. A joint manifest names both components and one snapshot.
Verify every sealed corpus prefix and receipt on restore. Use
the no-backup singles as the serving reference; the no-backup
generation arms separate journal/rotation costs. Require the
existing absolute deadlines, joint 5% relative gate, and six
restored on-time backups. An active rotation never permits a
manifest referencing an unverified predecessor.

The restore rebuilds a local generation journal from verified
receipts; charge its cost. This is an isolated new-store path,
not migration, independent-device backup, retention, startup
cut qualification of generation binding, or production promotion.

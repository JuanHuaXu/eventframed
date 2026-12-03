# Restore invariants and remaining limits

- The failed soak crossed 64 MiB at receipt 1,942, before the row cap.
  This is a restore resource contract mismatch, not an indication that
  Capture acknowledged an uncommitted row. The map control stays unchanged.
- The candidate checks the captured SQLite files and planned physical
  copy size before sealing. This admission scan runs after release of
  the corpus fence but can still contend for I/O or CPU. It is separate
  from validating destination copies and deliberately not counted as a
  restore-time allocation.
- Installation validates every copied component against its sealed
  hash, then creates a new active generation. Opening the private
  destination enforces owner binding and rejects duplicate IDs across
  immutable parts. The corpus snapshot must match the seal. Only a
  validated, synced stage reaches the no-replace rename.
- The process-cut tests treat the rename as the publication boundary.
  A pre-publication cut can leave private staging files; they are not
  a valid installed destination. Automated reclamation of abandoned
  stages and power-loss ordering are not established by these tests.
- The private source and staging paths are assumed locally controlled.
  Checksums are integrity comparisons, not a signature over a hostile
  backup tree or authorization to follow arbitrary archive paths.
- These bounds are for this research restore policy. A live service
  still needs retention and generation compaction before its trusted
  state exceeds the part, row, or disk caps. A refused backup remains
  a failed availability offer even though it never claims to be sealed.
- Whole-restore allocation covers copying, opening and reopening up
  to the returned Store. The separate exact offline decoder still
  reads all archived receipts for the benchmark oracle; its memory is
  not included. Cumulative Go allocation is not peak heap or RSS.

# Compaction boundaries to preserve in integration

- A four-part cohort is built from checksum-verified immutable inputs.
  Bounded row streams and a transaction produce a candidate, and an
  independent witness check validates it before changing authority.
- The publication phase serializes with rotation. Receipt insertion
  uses the unchanged active file while the authority is written off
  the receipt mutex. Old source paths are kept until the replacement
  is published and synced, and a post-rename sync failure does not
  authorize reclaim.
- A captured archive holds a lease across copy, proof, and seal. New
  seals retain their own copy-on-write frozen files. Older seals still
  pin root files; reclaim checks these references and revalidates the
  archive activity epoch. Up to four unlink calls are attempted per
  reclaim invocation.
- COW isolates file contents; retained clones can still share physical
  blocks. A count of root paths or retained file names is not a claim
  about freed disk bytes. This research mode assumes an owned local
  directory and APFS, not hostile or remote filesystem semantics.
- The reclaimer's in-memory retired list is not yet reconstructed
  after restart. A crash can leave extra safely retained private files.
  Reclaim's scan of retained manifests and pending candidates grows
  with the inventory. It is not yet a sustained serving policy.
- Compaction neither expires nor discards any acknowledged receipt.
  Eventual row/byte limits, higher-tier compaction and an explicit
  archive-retention policy must be tested separately. These tests
  do not certify power-loss recovery or all possible I/O failures.

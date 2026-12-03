# Off-lock compaction rescued the generation-count limit

Both trials rotated the same journal policy 40 times with a live
append loop and offered five retained backups. The only difference
in the final comparison was whether every fourth rotation was
followed by a four-part compaction. Both arms used isolated APFS
archive clones and the original direct restore bounds.

| Ordinary journal trial | Backups restored | Frozen parts at end | Root SQLite names | Writer p99 |
| --- | ---: | ---: | ---: | ---: |
| Rotate only | 3/5 | 40 | 41 | 9.45 ms |
| Four-part compaction | 5/5 | 10 | 11 | 8.08 ms |

The unmerged journal hit the part cap at rotations 32 and 40;
neither rejected offer sealed. The compacting arm peaked at 13
frozen parts before a merge and reclaimed 40 retired root names
without losing an acknowledged receipt. It restored every retained
backup after reclaim, including earlier prefixes. Ten ordinary
builds took 14.36--20.60 ms, and catalog publications took
5.60--9.42 ms. The synthetic writer offered through a ticker and
completed 511 and 541 timed append operations, respectively.
Its p99 is descriptive, not a matched open-loop serving gate.
Root names and archive part names do not measure reclaimed bytes.

The full paired-Store check restored the pre-compaction corpus and
receipts after live reclaim, excluded a later receipt, and reopened
with a new receipt written to the restored pair. A held archive
blocked reclaim until its own clone and seal were complete. An
old-style seal continued to protect its required root path. A receipt
also completed while the compactor was paused before publication.
Process cuts recovered the old or new authority as appropriate;
both recovered all receipts and the retained pre-cut backup.
Both builds ran the directed checks. The race build reported no race
and also restored 3/5 versus 5/5, with writer p99 8.28 versus 7.97 ms.
Its different append counts (686 versus 796) preclude treating this
as a formal non-inferiority or production latency result.

The hard-link control demonstrated the defect in the early
prototype: writing the archive alias changed the source file.
Tampering with a real frozen APFS clone left the live receipt and
checksum unchanged, and restore rejected the modified copy. The
earlier hard-link qualification logs are retained but are not the
final comparison. Earlier setup attempts included an inherited
rotation-lock duplication that stalled a run; that run has no
usable timing sample. The final driver explicitly runs both the
journal and paired-Store tests.

**Decision:** keep clone-based four-part compaction as the component
candidate. Combine it with the sustained handler test before
advancing a serving baseline. Neither part compaction nor COW
defines a receipt expiry policy, bounds total retained disk space,
or reconstructs reclamation of abandoned paths after restart.
Production and shipping defaults are unchanged.

See [audit boundaries](AUDIT.md). Re-score with
`node score.mjs | diff -u summary.json -`; replay on Darwin/arm64
and APFS using `sh run.sh EXISTING_EMPTY_OUTPUT_DIRECTORY REPO`.

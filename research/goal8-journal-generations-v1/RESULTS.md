# Immutable generations cut seal work, but shifted costs to rotation and startup

Every archived receipt set in both serial screens matched its exact
prefix, including bytes and no later receipts. Each screen verified
110 restores across six arms. Five process cuts in the repeat
passed ordinary and race controls. Before authority publication the
old active file reopened and a fresh rotation still worked; after
publication the new authority reopened without losing prior receipts.
An unsealed archive was refused and a sealed archive restored.
Exclusive writer admission, equal retry, conflicting retry, frozen
corruption, and foreign-suffix checks also passed.

| Historical receipts + 16 active | Total bytes hashed, including rotation (single / segmented) | Final archive hash input (single / segmented) |
| --- | ---: | ---: |
| 64 + 16 | 5.81 / 2.76 MiB | 1.93 / 0.39 MiB |
| 256 + 16 | 58.92 / 9.86 MiB | 6.54 / 0.39 MiB |
| 512 + 16 | 215.70 / 19.33 MiB | 12.68 / 0.39 MiB |

Byte counts repeated exactly. The largest final archive verified
about 97% fewer bytes during sealing, but still verified all
segments at restore. Its seal completed in 12.84-17.73 ms with
segments versus 24.36-26.41 ms for a single journal. Charging
rotations changed the answer: cumulative maintenance was slower
at 64 and 256 in both runs, and mixed at 512 (740.15 versus
700.40 ms initially; 510.48 versus 690.15 ms on repeat).
Reopen at 512 grew from 0.56-0.59 ms to 7.57-11.80 ms
because frozen bytes were reverified and the ID index rebuilt.
Restore work was not shifted out of the denominator.

**Decision:** keep the generation protocol as an I/O-work component,
not a baseline. The next test must remove rotation hashing from the
writer fence without accepting an unverified prefix, and measure the
startup and retention costs alongside real paired corpus/Recall load.
These local references are not independent-device backups; retention
must keep every frozen file referenced by an accepted archive.
The prototype neither migrates an existing journal nor attaches the
generation authority to a native corpus restore. Those gates remain
open. Nothing changed in EventFramed's shipping runtime or production.

`node score.mjs | diff -u summary.json -` rescores the repeat;
`node score.mjs initial --initial | diff -u initial/summary.json -`
rescans the first screen. Replay with `sh run.sh FRESH_OUTPUT_DIRECTORY EVENTFRAMED_REPO`
on Darwin/APFS. The runner uses an isolated temporary Go build cache.

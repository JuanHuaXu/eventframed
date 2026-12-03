# Frozen replay separates receipt backend from Flat tie order

Each build verified equal authority journal, snapshots, and
posterior-state digests after 0, 4, and 12 signed outcomes.
No future records entered a measured frontier or packet. These
are controlled frozen-state runs, not timed serving replays.

| Stock dependency comparison, per build | Ordered frontier equal | Packed IDs equal | Complete packet and receipt equal |
| --- | ---: | ---: | ---: |
| Native vs SQLite, same insertion order | 96/96 | 96/96 | 96/96 |
| Forward vs reverse insertion, same backend | 0/96 | 0/96 | 0/96 |
| Forward vs reverse, whole-fixture reference ordering | 96/96 | 96/96 | 96/96 |

The changed insertion order did not change target inclusion on
these probes. Therefore it is a demonstrated cause of unstable
packet identities, not proof that it caused the earlier loaded
13 lost and 13 gained target hits. That comparison still needs
matched state or an explicit state-motion attribution.

The legacy Flat heap patch passed its own tests and did not
resolve service parity. The actual path uses borrowed Flat Core
top-K, then a public collection merge. The active candidate uses
stable ID ties in both, leaving non-Flat merge ordering alone.
It adds no heap pointers or full-corpus sort; selection still uses
bounded top-K memory. Dense boundary ties can require more heap
replacements than the stock first-seen rule.

The active candidate matched the untouched canonical reference on
192/192 probes per build at all four levels: frontier, packed IDs,
complete packet, and exact persisted receipt. Both builds recovered
forward/reverse insertion parity. The legacy-only candidate matched
only 24/192 canonical packed ID lists per build, and no complete
packet. Receipt ownership guards passed in all three replay modes.

The public collection microbenchmark searched 1,024 records at
K=40, excluding store construction. Median of three runs per arm:

| Score shape | Stock | Active tie policy |
| --- | ---: | ---: |
| Distinct | 22.447 microseconds/op | 24.169 microseconds/op |
| Dense ties | 21.181 microseconds/op | 27.255 microseconds/op |

All runs used 269 allocations/op. The sequential microbenchmark is
descriptive, not a confidence interval or a loaded serving comparison.

Retain the active tie policy as an isolated precision component,
not a deployment change. Follow with a loaded native/SQLite replay
and a separate state-motion control, keeping the same signed outcome
order, packed-target and serving gates. The whole-fixture reference
is not a production fallback.

Run `run.sh` with a fresh output directory in each mode:
default, `EF_STABLE_HEAP=1` (legacy negative control), and
`EF_STABLE_HEAP=2` (active Core and public merge). Rescore each with
`node score.mjs LOG_DIRECTORY`. Use `node compare-treatments.mjs .`
with the bundled stock, legacy and core archives.

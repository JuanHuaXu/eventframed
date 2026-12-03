# Repeated receipts can manufacture apparent split-renewal power

The same 24 receipts and 96 modeled verification units were
charged in every arm. Across 98,304 synthetic scenarios the
deterministic rerun matched byte for byte. Unit checks cover
complete-root timing, missing slots, duplicate rejection, and
exact independent-receipt control parity.

| Exact-copy receipts per root | Independent roots | Raw anytime null grants | Root-mean anytime null grants | Raw anytime strong power | Root-mean anytime strong power |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 24 | 0.00% | 0.00% | 17.11% | 17.11% |
| 2 | 12 | 0.20% | 0.00% | 32.79% | 0.42% |
| 4 | 6 | 3.52% | 0.00% | 46.17% | 0.00% |
| 8 | 3 | 13.77% | 0.00% | 59.79% | 0.00% |

Fresh independent flip errors on repeated roots did not repair
independence: at eight receipts per root, raw anytime and fixed
sign false grants were 6.57% and 6.98%. With 12 independent
roots, fresh-flip first-slot sign power was 1.93%, root-mean
anytime power .34%. Within-root averaging did not rescue power.

The zero at three or six roots is structural for these tests,
not low Monte Carlo power. With six unanimous favorable roots
the anytime mixture is at most 34.705, below 100; it first can
cross at eight (123.198). With six unanimous discordances the
fixed sign tail is still 1/64, above .01. These are bounds for
the frozen tests, not for all possible tests or extra evidence.

**Decision:** KEEP predeclared, auditable source lineage and
bounded root-level betting as standalone safeguards. RETIRE
counting repeat receipts toward renewal on this fixture. Check
whether there are enough independent roots to reach the frozen
threshold before buying repeat checks. Source lineage, conditional
null validity, and real verification cost still need evidence.
No baseline or authority change.

Run `node --test lineage.test.mjs` and `node run.mjs`.
The deterministic results and repeat checksums are archived.

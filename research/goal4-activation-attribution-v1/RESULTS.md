# Early activation alone did not rescue the balanced challenger

Two same-seed timing runs covered 2,560 matched synthetic streams
each. All results other than timings matched exactly. The guarded
replay matched its reference; adding the offline trace did not
change forecasts, and unreleased labels could not affect them.

| Forward cell | Guarded early Brier gain | Support-only admission gain | Perfect-feature diagnostic gain | Guarded / support late gain |
| --- | ---: | ---: | ---: | ---: |
| Independent, ordinary | .000884 | .000732 | .015395 | .024558 / .018999 |
| Independent, selected | .000798 | .000658 | .014699 | .020207 / .015219 |
| Persistent, ordinary | .001175 | .001009 | .015771 | .024114 / .018513 |
| Persistent, selected | .001085 | .000889 | .015215 | .019853 / .014720 |

Gains are relative to the matched pair predictor. Early means 96
issues after the hidden change. The true triple met the support
floor at all 96 issues but entered the guarded active set on only
24.57-27.16 issues on average. Removing the admission threshold
raised this to 96 without materially increasing proposals that
survived the recent-loss veto (about 48-49 to 50-52 issues).
Neither arm met the .003 early target; bypassing the veto for the
guarded proposal in offline scoring also missed it. The
perfect-feature diagnostic uses simulator truth and the same
as-of coefficient estimate at fixed .60 mixture share. It is
neither deployable nor a rigorous upper bound.

Both arms stayed within the .005 non-forward harm limit (worst
excess .004136 and .003223), used 8,705 nominal numeric bytes, and
stayed below 1.61x and 1.98x pair median replay time, respectively.
These are isolated replay costs, not loaded daemon latency.

**Decision:** reject the support-only admission rescue and retain
the guarded estimator as research feedstock, not a baseline.
The oracle gap shows recoverable signal in these generators;
known-relevant features are useful here, but broadly admitting
supported experts did not direct weight to them. Test prospective
feature attribution or shrinkage without oracle or extra labels.

Run `node --test trace.test.mjs` and `node run.mjs` from this directory.
The archived gzip files retain both timing runs.

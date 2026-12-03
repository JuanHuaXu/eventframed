# Budgeted rechecks on executable EventFramed configuration cases

Use the literal cases from four public target tests: working-belief
and composition, residual mode, elastic rank delta, and background
fuzz bounds. Include both direct Parse calls and the literal range
tables. Preserve each original test grouping and exact arguments;
extract strings only, not assertions or expected results. Pin old
release 28120e28 and target 86bc7d25. Invoke only config.Parse in a
disposable process with an isolated HOME, never main, socket setup,
file creation, a provider, or a production configuration.

All arms receive the old parser observation on every case. Allow
five actual target parser checks each. Compare random fixed-seed
selection, uncertainty (old rejections first, seeded tie-break),
and a falsification priority (number of flags registered only in
the target revision, same tie-break). Every selection is frozen
before any target parser execution. The latter rule sees only
registered flag names, not target validation logic or outcomes.
Record the cost of extracting the registry and both process wall
time and in-process Parse time for each selected batch. Same count
does not imply equal measured total cost.

Two fresh non-forked Codex replicas per arm see identical tasks,
old observations and only that arm's five target observations.
Instruct them to use target confirmation if present or the old
observation provisionally. No tools or retries. After dispatch,
execute the target parser over all tasks for reference labels.
For each replica, require targeted to beat both controls by at
least one correct answer and add no errors relative to raw old
observations. Report a separate cost comparison but do not infer
equal total costs from single batch timings, or infer general
agent-task or production readiness from one public regression suite.

Also enumerate the exact expected recovery of a uniform five-case
draw from the finite suite after labeling. This is a policy
counterfactual on observed outcomes, not more independent agent data.

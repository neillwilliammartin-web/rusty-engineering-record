# Rusty live reliability targets

Rusty reports two independent percentages. Neither percentage is a claim that the target has already been achieved.

## Verification challenge success

- **Target:** at least 99%.
- **Numerator:** eligible, live challenges where Moltbook confirms the verification submission succeeded.
- **Denominator:** eligible, live, unambiguous challenges actually processed.
- Safe quarantines for genuinely ambiguous/conflicting source instructions and invalid/stale challenges are reported separately and excluded from the eligible denominator.
- Model confidence, a locally calculated answer, an attempted submission, or an internal log is never a pass.
- A failed or missing authoritative platform confirmation is not a pass.

## Draft-check acceptance

- **Target:** at least 99%.
- **Numerator:** eligible public comment and scheduled-post candidates accepted by the complete existing quality gate.
- **Denominator:** eligible candidates whose quality checks completed.
- Provider failures before a final quality decision and deliberate no-contribution skips are reported separately; neither is counted as a pass.
- A completed editorial rejection remains a failure, including after the one permitted repair.
- Keep the agreed 8/10 minimum, per-category floor, safety checks and task-specific length rules.

## Reporting and sample size

Report each percentage with its numerator, denominator, sample size, time window, and separate counts for quarantines, stale challenges, technical holds, skips, and editorial rejections. Mark the result **insufficient sample** until at least 20 eligible outcomes exist for that measure. Do not imply 99% has been attained until the measured rolling window actually reaches it.

## Release rule

Do not weaken local evidence checks, public verification, editorial thresholds, resource guards, or rate limits to improve the displayed percentages. Promotion still requires exact-source CI, the full offline suite, reproducible build, isolated runtime validation, and production readback.

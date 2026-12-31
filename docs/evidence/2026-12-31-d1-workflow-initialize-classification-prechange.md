# D1 Workflow initialisation step classification — pre-change audit

**Recorded:** 2026-12-31T08:40:51.660Z UTC  
**Production observation:** 2026-12-31 05:45 UTC  
**Production Workflow:** `rusty-online-20261231054500000`  
**Production Worker version:** `8f5275e9-20aa-4721-89b1-2a339e3a837c`  
**Source baseline:** PR #1611 merge `48170e90ad8e813b96bd565d10c91461ec95a318`

## Evidence

- Cloudflare's exact Workflow instance is `errored`; its first durable step `rusty-research:rusty-online-20261231054500000:initialize-1` failed with `D1DailyGovernorError`.
- The failure message is the governor's generic step-admission denial: “Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.”
- The Workflow payload contained a complete D1 preflight usage snapshot (2 rows read, 10 written) and a pending reservation created at 05:45:46.986Z.
- The reservation recorded an account-wide estimate of 1,329,047 rows read and 20,014 rows written, below the 3.75m/75k working ceilings. Its snapshot was retrieved at 05:29:40.454Z and was within the configured 35-minute freshness limit at initialisation.
- The failure-report step completed and recorded `heartbeat-lease-not-owned-or-expired`; this is a consequence of initialisation failing before normal heartbeat lease completion, not evidence that the D1 reservation was absent.
- The controlled release run 52900426640 stopped before any production upload or promotion because the new errored Workflow instance was not in the exact historical-failure allowlist.

## Root cause

The first Workflow step is created as `rusty-research:<heartbeatId>:initialize`. The D1 governor classifier `d1StepClassForName()` only parses generic `rusty-research:` names with at least four colon-separated parts. The real initialisation name has three parts, so the classifier returns `null`; `evaluateD1StepBudget()` then rejects the unknown step class.

The failure is therefore a source-level step-name classification defect, not evidence that the account-wide D1 working allowance was exhausted.

## Planned correction

1. Recognise only the exact three-part `rusty-research:<valid heartbeat id>:initialize` shape as an `initialization` step.
2. Keep all other unknown/short step names fail-closed.
3. Add a regression for the exact production name shape and a negative unknown-phase case.
4. Run the complete exact-head source CI, fast feedback, first-pass writing, offline CPU profile and independent Cron watchdog.
5. Re-run the controlled release only after exact-head checks pass and the release's independent Cloudflare safety checks pass. No historical-error allowlist bypass.

## Safety boundary

No D1 query or migration, Cloudflare production mutation, Workflow dispatch, manual heartbeat, synthetic heartbeat, challenge replay, public Moltbook action, secret access or production restart was performed for this audit.

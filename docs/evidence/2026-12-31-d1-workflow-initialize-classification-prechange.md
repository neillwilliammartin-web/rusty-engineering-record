# D1 Workflow initialization step classification — production-confirmed pre-change audit

**Recorded:** 2026-12-31T08:45:13.569Z UTC  
**Production Worker:** `rusty-moltbook-live`  
**Active Worker version:** `d9035d8e-8cb4-4d2d-844d-a649979ecad5` (Worker v502, 100% traffic)  
**Active Workflow version:** `da65d955-0d89-409b-89d5-fac30d2faa50`  
**Source baseline:** deployed commit `d99593ebd07ab1d795d753768df62f68b95d1f8f`

## Production evidence

Three natural Workflow instances on 31 December 2026 failed at the same first durable step:

| Natural slot | Profile | Instance start | Instance end | Result |
|---|---|---|---|---|
| 05:45 UTC | B | 05:45:50.647 | 05:45:52.654 | errored |
| 06:45 UTC | B | 06:45:52.212 | 06:45:55.077 | errored |
| 08:15 UTC | A | 08:15:52.129 | 08:15:54.827 | errored |

All three used Workflow version `da65d955-0d89-409b-89d5-fac30d2faa50`, had four durable steps, and failed on the exact step name `rusty-research:<heartbeatId>:initialize-1`. The outer Workflow error was `Error` with message `D1DailyGovernorError: Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.`; the failed step's inner cause was `D1DailyGovernorError` with message `Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.`.

The 05:45 preflight carried a complete usage meter (2 rows read, 10 written) and pending D1 reservation. Its estimated account-wide usage was 1,329,047 rows read and 20,014 written against working ceilings of 3.75 million / 75,000. Its usage snapshot was current within the configured freshness window. The 06:45 and 08:15 records also carried complete preflight usage and 200,000/18,440 row reservations.

Each failed instance ran its failure-report, governor settlement and PostHog summary steps successfully. The failure report recorded `heartbeat-lease-not-owned-or-expired`. This is secondary: the governor's pre-step admission hook rejected initialization before its callback could acquire the heartbeat lease. It is not evidence of a separate lease-expiry defect.

## Root cause

The production code creates the first durable step as `rusty-research:<heartbeatId>:initialize` (three colon-separated parts). The D1 governor's `d1StepClassForName()` only recognised a special legacy alias and generic `rusty-research` names with at least four parts. It returned `null` for the actual three-part initialization name. `evaluateD1StepBudget()` correctly failed closed on that unknown step class, and the Workflow surfaced a generic D1 governor denial.

This was a step-name classification defect, not proof that the account-wide daily working allowance had been exhausted. The lease diagnostic followed because the initialization callback never ran.

The 05:15 event's telemetry also shows only the normal scheduled invocation and two bounded D1 runtime-record reads; no research batch or public write ran. Its complete scheduled invocation CPU was 7 ms, under the strict 10 ms target.

The **05:15 UTC** natural Cron invocation is present in Observability (scheduled time 05:15:46 UTC; Worker CPU 7 ms; Worker outcome `ok`). It was held safely during preflight with `status=d1-budget-deferred`, `reason=d1-account-usage-snapshot-stale`, `errorCode=RST-RES-006`, `stepCount=0` and `publicWrites=0`; accordingly no Workflow instance was created. This is a separate D1 snapshot-freshness hold, not a missing Cron event. The 05:45 preflight had a fresh snapshot again, so the underlying freshness interruption appears transient; no stale-snapshot guard was bypassed.

## User-provided public activity evidence

Screenshots supplied on 31 December 2026 show the Rusty public profile with **20 posts** and **50 comments**. The comments view includes visible green **Verified** labels and comments marked approximately four hours old at the screenshot time (08:36). The posts view shows verified posts dated 30 December 2026 and 28 December 2026. These screenshots confirm recent public activity and contradict an interpretation that Rusty has been entirely inactive; they do not, on their own, map a particular comment to a specific heartbeat.

## Planned correction

1. Recognise only the exact three-part `rusty-research:rusty-online-<17 digits>:initialize` name as an initialization step.
2. Keep malformed IDs and all other unknown/short names fail-closed.
3. Record the three exact already-failed Workflow instances using their exact IDs, version, slot, profile, start/end, outer error and failed-step name/cause. No broad error-message exception.
4. Preserve all D1 row ceilings, the 25% Cloudflare Free provider reserve, reservation logic, heartbeat lease rules, retry rules, public-action safeguards and the natural `15,45 * * * *` schedule.
5. Run exact-head offline source CI, fast PR feedback, first-pass writing, offline CPU profile and the controlled release's independent safety checks. Verify future behaviour only through natural heartbeats and existing production observations.

## Safety boundary

No manual or synthetic heartbeat, Workflow dispatch, challenge replay, public Moltbook action, D1 query/migration, secret read, Worker restart, Cron change or direct Cloudflare production mutation was performed for this audit. The three failed Workflow instances remain untouched and are conservatively charged at the 49-step reserve by the release verifier.

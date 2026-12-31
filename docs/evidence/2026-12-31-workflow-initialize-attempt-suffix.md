# Exact 09:15 D1 initialization failure — historical reconciliation

**Recorded:** 2026-12-31T09:25:30Z UTC  
**Affected natural slot:** 09:15 UTC, Profile A  
**Heartbeat:** `rusty-online-20261231091500000`  
**Worker:** `rusty-moltbook-live`  
**Worker version:** `d9035d8e-8cb4-4d2d-844d-a649979ecad5`  
**Worker deployment:** `e24e2c24-3acb-4c27-9d25-7e2dafcdeaf7`, created 2026-12-31T05:02:45.698264Z  
**Workflow version:** `da65d955-0d89-409b-89d5-fac30d2faa50`

## Production read-back

A direct read-only GET of the exact Workflow instance returned:

- Status: `errored`
- Started: `2026-12-31T09:15:50.965Z`
- Ended: `2026-12-31T09:15:52.712Z`
- Persisted first-step name: `rusty-research:rusty-online-20261231091500000:initialize-1`
- First step result: failed with `D1DailyGovernorError`
- Workflow error: `D1DailyGovernorError: Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.`
- Failure-report and settlement steps then ran successfully; no research work step or public action ran.

The preflight reservation was present and pending. It recorded estimated account-wide usage of 1,329,143 rows read and 18,513 rows written, below the configured 3,750,000 read and 75,000 write working ceilings. This does not by itself prove the refreshed account-wide values at the later step guard, so the release verifier remains fail-closed.

## Correct source-level interpretation

The live Worker version was deployed at 05:02:45Z. PR #1668, which adds recognition for the exact three-part unsuffixed application step name, merged at 08:58:08Z but had not yet been deployed. The 09:15 Workflow therefore ran on the older live Worker version.

The application source calls `step.do('rusty-research:' + heartbeatId + ':initialize', ...)`; the name passed into the D1 guard is the unsuffixed application name. Cloudflare's Workflow API displays the stored first attempt with a `-1` suffix. That persisted suffix is not the input used by the classifier and is not the cause of this failure.

On the old live code, the classifier did not recognise the exact three-part unsuffixed initialisation name and returned null. The Workflow guard then passed the unknown class to `evaluateD1StepBudget()`, which correctly failed closed. PR #1668 already contains the runtime correction. The earlier 05:45, 06:45 and 08:15 failures have the same old-live-version cause and the same Cloudflare persisted display suffix.

## Repair scope

This PR does not alter the runtime classifier. It adds only the exact 09:15 historical Workflow failure to the existing strict historical-error allowlist and extends its regression test. This is needed because the old failure remains in Cloudflare's retained errored-instance inventory after the runtime repair is merged.

- Exact ID, Worker/Workflow version, scheduled slot, profile, start/end times, outer error, inner failed-step name and inner error must all match.
- The safely held 05:15 preflight remains a separate pre-Workflow deferral and is not an errored Workflow.
- No other unknown or mismatched errored instance is exempted.
- All four historical D1 initialization failures remain conservatively charged at 49 Workflow steps each.
- No D1 limits, reservation sizes, snapshot freshness threshold, account reserve, lease rule, retry, Cron, binding, secret, model or public-action safeguard changes.
- No production D1 row read/write, migration, Worker/Workflow mutation, synthetic heartbeat, challenge replay or public Moltbook action was performed for this investigation.

## Release treatment

Controlled release run `52938411048` failed at its exact current-production evidence check because the 09:15 Workflow was not in the historical error allowlist. It stopped before any Worker upload, staging, traffic change or Workflow mutation. Cloudflare read-back confirms the original Worker version still serves 100% traffic and Cron remains `15,45 * * * *`.


## Audit correction — 2026-12-31T09:27:10Z UTC

The first full Source CI run on interim candidate `9c2f30edef01f0f8b346d7c594b0a7627127b7f2` found a JavaScript syntax error in the newly added historical resolution text: an unescaped apostrophe inside a single-quoted string. The seven import-dependent test modules failed to load; 2,663 other tests passed. The wording was corrected without changing runtime logic or allowlist semantics in commit `8ddb15e2dc2adc2f87b9aafb6d7f2730c1353f1b`. Validation must be rerun on that new exact head; the failed interim run is not a pass.

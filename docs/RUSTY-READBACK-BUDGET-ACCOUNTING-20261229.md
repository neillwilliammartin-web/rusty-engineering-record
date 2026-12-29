# Rusty readback recovery budget accounting — 2026-12-29

**Recorded:** 2026-12-29T01:21:15.238Z UTC  
**Production evidence:** natural heartbeat `rusty-online-20261229011500000`  
**Production Worker:** `rusty-moltbook-live` version `8670d0b1-3bd1-4166-9dad-43def9dc920f`, 100% traffic  
**Change branch:** `rusty-readback-not-sent-accounting-20261229`  
**Disposition:** Offline source and regression-test candidate only. No production deployment.

## Observed failure

The natural 01:15 UTC Cron invocation completed successfully at 5 ms CPU, below the owner-approved strict 11 ms measured acceptance threshold. Its durable Workflow later failed with:

`RangeError: Workflow request-budget lane is exhausted: readback-recovery`

The exact instance was `rusty-online-20261229011500000`. Its 01:17:15 UTC public-readback step returned a bounded, GET-only unavailable result. The step's budget snapshot showed the `readback-recovery` lane at exactly 8 used / 0 remaining. The following accounting code nevertheless charged one additional request because the heartbeat engine marked the readback as performed before calling the client, even when the protected fetch wrapper rejected it with `WORKER_SUBREQUEST_BUDGET_EXHAUSTED` and `notSent: true`.

## Root cause

`reconcileUncertainPublicAction` treated a rejected-before-send budget error as a performed readback. `runPublicActionReadbackStep` then charged the Workflow envelope for a request that the fetch wrapper had explicitly not sent. With the lane already at its hard limit of eight, `consumeWorkflowRequestLane` correctly failed closed, but the Workflow itself failed instead of completing the safe GET-only step and preserving the existing held state for uncertain content.

This is an accounting/classification defect. It is not evidence that Cloudflare sent a ninth request, and it does not justify increasing the lane limit.

## Candidate correction

- Keep the `readback-recovery` lane limit at exactly 8.
- When the protected fetch wrapper returns the exact `WORKER_SUBREQUEST_BUDGET_EXHAUSTED` error with `notSent: true`, mark the readback as not performed.
- Preserve existing handling for network errors after a request may have been sent and for D1 daily-resource-limit errors.
- Let the existing deferred/held GET-only recovery outcome persist normally; do not submit or retry the public action.
- Add a durable Workflow regression with the recovery lane already at 8/8. It must finish the step without increasing usage, throwing, or issuing a POST.

## Safety

- No production Worker, Workflow, Cron, D1, KV, secret, AI model, public-action cap or resource allowance was changed.
- No synthetic/manual heartbeat, public post/comment/reply, challenge replay, live restart or live experiment was performed.
- No retry allowance or Cloudflare quota was increased.
- All release gates remain unchanged, including the strict below-11-ms measured CPU acceptance and the separate configured Worker CPU override safeguard of 10 ms.
- This record does not claim that the candidate is tested, merged or deployed. Those states require exact-head CI and guarded release evidence.


## First exact-head validation — 2026-12-29T01:22:09Z UTC

The targeted research/editorial precheck passed. The full offline suite reached **2,558 passed / 1 failed**. The one failure was in the new regression fixture: the fixture exposed the submission marker but omitted the repository's required `completePublicActionSubmissionReadback` method. The source change was not implicated by this failure; the test stopped before it could assert the final envelope state. The other three exact-head checks were still running at the time of this record.

Correction: add the missing method to the in-memory repository fixture, preserving the exact 8/8 scenario and all production limits. This is a test-only correction. Do not merge or deploy until all exact-head checks pass again.


## Regression fixture cleanup — 2026-12-29T01:23Z UTC

Review of the revised test fixture found the marker-close capability declared twice on the in-memory repository object. JavaScript would overwrite the first property, but the duplicate is unnecessary and can trip static checks. Remove the duplicate repository property while retaining the separate storage mock used by the recovery routine. No production source or budget behaviour changes in this cleanup.


## Second exact-head validation — 2026-12-29T01:24:36Z UTC

The fast-feedback suite reached **2,422 passed / 1 failed**. The new regression now reaches the intended accounting assertions, but its expected job state was wrong: the existing state machine holds an uncertain record when it cannot establish verified submission evidence; it does not mark that record deferred in this fixture. Keeping the record held is the safer existing behaviour and must be preserved. Correction: change only the test expectation from `deferred` to `held`; keep the no-extra-charge and no-POST assertions. No production source change is indicated by this failure. The offline CPU profile and first-pass-writing checks passed on the current head; Source CI remains pending.


## Guarded-release gate impact — 2026-12-29T01:25Z UTC

Read the current release verifier before merge. It allowlists only exact retained historical Workflow failures. Cloudflare's live errored-instance list now contains eight records; the new 01:15 incident is the eighth and is not yet in the allowlist. Therefore a guarded release would correctly fail closed unless this exact incident is registered and tested.

Cloudflare independently confirmed the exact record:

- ID: `rusty-online-20261229011500000`
- Workflow version: `b8df2768-33d3-4208-ae8b-3579f28cc53b`
- Scheduled time: `2026-12-29T01:15:00.000Z`
- Profile: `a`
- Trigger: `binding`
- Created: `2026-12-29T01:15:49.237Z`
- Started: `2026-12-29T01:15:49.706Z`
- Ended: `2026-12-29T01:17:18.897Z`
- Error: `RangeError: Workflow request-budget lane is exhausted: readback-recovery`
- Workflow step count: 33
- Failed durable step list: empty; the exception occurred after the last durable readback step completed.

Only this exact ID/version/schedule/profile/trigger/timing/error/step-count tuple may be added. No wildcard, message-only exception or broader historical allowance is permitted. The instance actually executed 33 Workflow steps. For conservative account-wide Free-reserve accounting, the verifier charges the full 49-step allowance per errored instance; this record must not confuse observed steps with the reserve estimate. The candidate PR must add matching fixture coverage and verify that a changed field still fails closed.


## Exact incident registration and state-machine correction — 2026-12-29T01:26Z UTC

The candidate now registers only the exact 01:15 instance in the guarded D1/Workflow reserve verifier and adds a matching fixture. The record preserves its exact version, schedule, profile, start/end times, error and observed 33-step count. The account-wide reserve test conservatively charges 49 steps per errored instance; the observed 33 and the 49-step reserve estimate are distinct and must not be conflated. A mismatched error remains rejected by the fixture.

The fast-feedback run on commit `00a1c299` exposed one incorrect test expectation: the existing state machine correctly leaves uncertain public content `held` when a readback cannot be performed. The test was corrected to expect `held`; the source change remains limited to treating the explicit `notSent: true` budget rejection as not performed. No public POST, extra GET, retry or lane-limit increase is introduced. The next exact-head checks are required before merge.


## Exact release-gate reconciliation added — 2026-12-29T01:25Z UTC

The candidate now adds only the exact 01:15 Workflow incident to the existing historical-error allowlist and adds a matching fixture. The fixture verifies the exact Workflow version, heartbeat ID, scheduled time, Profile A, binding trigger, start/end timestamps, RangeError message and 33-step count. A changed error message must still fail closed. The error continues to consume the full conservative 49-step account reserve; no historical step charge is reduced. The other seven retained errored instances remain unchanged.

This release-gate addition is necessary because the live account-wide inventory contains eight retained errors, and an unregistered current failure would otherwise block the normal guarded release. It is not a general exception or a weakening of the gate.


## Validation log retrieval note — 2026-12-29T01:27:22Z UTC

A read-only attempt to fetch the still-running fast-feedback job log returned GitHub's temporary `BlobNotFound` response. The workflow itself remained in progress; no conclusion was inferred and no code or production state changed. Continue checking the workflow's published job/check status rather than retrying or treating the missing log blob as a test failure.


## Third exact-head validation — 2026-12-29T01:27:28Z UTC

Fast feedback reached **2,557 passed / 2 failed**. Both failures are test expectation mismatches; the production correction and core safety assertions were exercised:

1. The release-gate negative test expected an older error-message fragment. The current verifier correctly failed closed with `A current-day Workflow instance is failed, paused, terminated or otherwise unsafe; release reserve check fails closed.` Update only the expected regular expression so the test asserts the actual fail-closed behaviour.
2. The readback regression correctly observed `readbackPerformed === false`, the held job state, the 8/8 lane snapshot and no POST. It incorrectly expected outcome/marker persistence calls that this recovery branch does not make when the readback is rejected before send. The actual calls were the blocked readback attempt and the safe job-state update. Narrow the call assertion to those observed operations; do not add persistence calls to production code merely to satisfy the test.

No production code change is indicated by either failure. Re-run all exact-head checks after these test-only corrections.

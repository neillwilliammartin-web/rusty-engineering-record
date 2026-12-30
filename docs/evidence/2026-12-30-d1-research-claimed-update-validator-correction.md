# Claimed task update validator compatibility — pre-fix audit

**Recorded:** 2026-12-30T17:23:04.442Z UTC  
**Failed workflow:** [52801541419](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52801541419), job `163439589702`.

## Finding

The catalogue validator incorrectly required the *new* payload status to be `in_progress`. Existing behaviour deliberately updates a claimed task to a terminal status such as `completed`; the SQL compare-and-swap predicate checks that the *stored row* is still `in_progress`. The new validator therefore rejects a valid completion update before D1 preparation. The failure is confirmed by the existing cache-warm integration test at `tests/research/d1-repository.test.js:429`.

## Planned correction

Allow any non-empty string status in the new payload, while retaining the exact SQL predicate that requires the stored row to be `in_progress`. Keep ID, kind, updatedAt, claimToken and expiry timestamp checks. Extend the provider-boundary test to use a terminal `completed` payload, matching the existing integration case. Re-run the full five-workflow set on the exact resulting head.

## Safety

Source-only change; no live production or public activity.

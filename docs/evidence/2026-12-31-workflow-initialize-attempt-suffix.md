# Cloudflare Workflow initialisation step suffix — 2026-12-31

**Recorded:** 2026-12-31T09:22:30Z UTC  
**Affected natural slot:** 09:15 UTC, Profile A  
**Heartbeat:** `rusty-online-20261231091500000`  
**Worker:** `rusty-moltbook-live`  
**Worker version:** `d9035d8e-8cb4-4d2d-844d-a649979ecad5`  
**Workflow version:** `da65d955-0d89-409b-89d5-fac30d2faa50`

## Production read-back

A direct read-only GET of the exact Workflow instance returned:

- Status: `errored`
- Started: `2026-12-31T09:15:50.965Z`
- Ended: `2026-12-31T09:15:52.712Z`
- First step name: `rusty-research:rusty-online-20261231091500000:initialize-1`
- First step result: failed with `D1DailyGovernorError`
- Workflow error: `D1DailyGovernorError: Rusty deferred this Workflow step to protect the account-wide D1 Free allowance.`
- Failure-report and settlement steps then ran successfully; no research work step or public action ran.

The persisted preflight reservation was present and pending. It recorded estimated account-wide usage of 1,329,143 rows read and 18,513 rows written, below the configured 3,750,000 read and 75,000 write working ceilings. This does not by itself prove the refreshed account-wide values at the later step guard, so the release verifier remains fail-closed.

## Source-level cause

At the exact production source commit before this repair, `d1StepClassForName()` recognised only the three-part initialisation name whose final component was exactly `initialize`. It returned `null` for the exact persisted Cloudflare name ending in `initialize-1`.

The Workflow's `beforeStep` guard passes that result into `evaluateD1StepBudget()`. The evaluator deliberately rejects an unknown step class with `d1-governor-step-class-unknown`, which is wrapped in the observed `D1DailyGovernorError` message. The classifier therefore failed to assign the reviewed initialisation budget to Cloudflare's persisted first-attempt name. The three previously allowlisted 05:45, 06:45 and 08:15 failures have the same exact `initialize-1` step suffix, confirming that the earlier unsuffixed-only classifier repair did not match the actual persisted Workflow names.

This is distinct from the five earlier pre-Workflow stale-snapshot deferrals: the 09:15 Workflow was created, and its first step ran the D1 guard.

## Repair scope

- Recognise exactly the existing three-part initialisation name and Cloudflare's observed first-attempt form ending in `initialize-1`.
- Keep malformed heartbeat IDs, other suffixes and unknown step names rejected.
- Add regression tests using the exact production-persisted name.
- Do not change any D1 limit, reservation size, freshness threshold, account reserve, lease rule, retry, Cron, binding, secret, model or public-action safeguard.
- No production D1 row read/write, migration, Worker/Workflow mutation, synthetic heartbeat, challenge replay or public Moltbook action was performed for this investigation.

## Release treatment

The controlled release run `52938411048` failed at its exact current-production evidence check because the 09:15 Workflow was not in the historical error allowlist. It stopped before any Worker upload, staging, traffic change or Workflow mutation. Production remains on the previous 100%-traffic Worker version until a complete corrected candidate passes the normal controlled release.

# Workflow reserve-gate diagnostic — pre-change audit

**Recorded:** 2026-12-31T04:27:46Z UTC  
**Production release run:** [52900426640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52900426640)  
**Release job:** `validate-and-deploy` / job `163774049397`  
**Release candidate:** merge commit `48170e90ad8e813b96bd565d10c91461ec95a318`

## Observed failure

The controlled release passed exact owner/branch authorization, source CI and first-pass writing checks, artifact verification, isolated deployment dry-runs, D1 migration exclusion, and the explicit no-production-D1-write check. It stopped at step 14, **“Verify remaining non-D1 Cloudflare Free reserves and current-production-version CPU”**, before any upload, staging, Workflow mutation, Cron/binding change or traffic promotion.

The only surfaced error was:

`Cloudflare reports an unexplained errored Workflow instance; release reserve check fails closed.`

The current checker fetches the complete errored-instance list and validates each identity against the exact historical allowlist. Its rejection message omits the actual instance identity and the detail endpoint's error evidence. This prevents safe diagnosis; it does not prove that the error is harmless or historical.

## Decision

Improve diagnostics without weakening admission:

- For every errored instance not already on the exact historical allowlist, perform a bounded read-only detail GET.
- Report only safe identifying metadata (heartbeat ID, status, version, scheduled time, profile, error class, and a short sanitised error summary).
- Preserve fail-closed behavior for every unknown errored instance, incomplete list, malformed identity, duplicate identity, detail-read failure, and any mismatch.
- Do not add an allowlist exception, change resource limits, skip Workflow checks, or promote traffic on the basis of diagnostic output.

## Safety state

The failed release made no production change. Production remains on its previously verified 100%-traffic version. No direct Cloudflare call, D1 query/migration, manual Workflow dispatch, synthetic heartbeat, or public Moltbook action is authorised or performed by this repository-only diagnostic patch.


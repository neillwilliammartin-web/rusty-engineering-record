# Workflow release-gate error diagnostics — pre-change audit

**Recorded:** 2026-12-31T04:25:10Z UTC  
**Production release branch before change:** `rusty-production-release-20261211`  
**Exact branch head:** `48170e90ad8e813b96bd565d10c91461ec95a318`  
**Failed controlled release:** run [52900426640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52900426640), job `163774049397`, release run #790.

## Observed facts

- PR #1611 was merged as `48170e90ad8e813b96bd565d10c91461ec95a318`; its exact candidate checks passed.
- Merge-triggered source CI run 52900426626 passed; first-pass writing run 52900426638 passed; offline CPU profile passed.
- The controlled release passed owner/head authorization, exact artifact/proof verification, production/staging configuration dry-runs, no-D1-migration checks and no-production-D1-modification checks.
- At the non-D1 Free-reserve/current-Worker-CPU preflight, Cloudflare returned an errored Workflow inventory containing at least one instance not accepted by the exact historical allowlist. The checker stopped with: `Cloudflare reports an unexplained errored Workflow instance; release reserve check fails closed.`
- The check did not print the instance ID or detail. It therefore did not establish whether the cause was a newly failed natural heartbeat, a stale/incorrect allowlist, or an inconsistent provider response.
- The release job failed before artifact upload, staging Worker activation, Workflow creation, traffic promotion or any production mutation. No rollback occurred. Current production remains unchanged by this run.
- The current code intentionally requires a complete errored-instance list and exact historical ID/detail verification. Unknown or mismatched failures must continue to block promotion.

## Relevant implementation reviewed

- `scripts/verify-rusty-d1-free-reserve.mjs` enumerates current `status=errored` instances, checks every ID against `KNOWN_HISTORICAL_ERRORED_WORKFLOW_INSTANCES`, then fetches and verifies exact details for known IDs.
- The unknown-ID rejection currently occurs before the detail GET, and its generic error message omits the ID and failure metadata.
- `tests/scripts/verify-rusty-cloudflare-free-reserve.test.js` covers exact historical verification, incomplete-list retries, mismatched details and rejection of an additional unknown error.

## Planned narrow correction

- Keep the complete-list requirement, exact historical allowlist, detail verification and fail-closed release decision unchanged.
- Fetch read-only details for each syntactically valid current errored ID, including unrecognised IDs, before rejecting the release.
- Emit a bounded, sanitised diagnostic to stderr containing the exact instance ID, version, scheduled slot/profile, status, error name/message, step count and a small list of failed step names/errors. Do not emit credentials, request headers, raw payloads or arbitrary instance fields.
- Include the exact unknown IDs in the thrown error so the release log remains actionable if detail retrieval fails.
- Add offline tests for diagnostics, redaction, length bounds and continued fail-closed behaviour. Do not add any unknown failure to the historical allowlist without independently verified detail and a separately reviewed root-cause fix.

## Safety

This is a repository-only diagnostic correction. No direct Cloudflare query, D1 read/write/migration, Worker/Workflow/Cron mutation, manual heartbeat, challenge replay, public Moltbook action, paid service, secret/model/quota change or automatic rollback is authorised or planned by this change. The next read-only detail lookup will occur only inside the same owner-approved controlled release preflight.
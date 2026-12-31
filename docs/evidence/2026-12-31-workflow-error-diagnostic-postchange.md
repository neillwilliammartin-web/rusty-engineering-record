# Workflow release-gate error diagnostics — post-change audit

**Recorded:** 2026-12-31T04:29:13Z UTC  
**PR:** [#1641](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1641)  
**Tested code head before this evidence-only commit:** `9e68072a8c61cb11c70eeca9ff566c7c16806f9b`

## Change completed

- The reserve checker still requires a complete Cloudflare errored-instance list and exact matching against the existing immutable historical allowlist.
- It now fetches the read-only detail for every syntactically valid current errored ID, including unknown IDs, and reports a bounded diagnostic to stderr.
- Diagnostics include the instance ID, list/detail status, version, scheduled slot, work profile, trigger source, start/end, error name/message, step count and up to five failed steps with up to three failed attempts each.
- Bearer and token/secret/password/API-key-like values are redacted; each text field is length-bounded.
- Unknown, duplicate, malformed, detail-fetch-failed or exact-detail-mismatched errors still fail closed. No new ID was added to the allowlist and no release gate was weakened.

## Exact-head validation

All four workflows triggered for this release-gate-only PR passed on exact code head `9e68072a8c61cb11c70eeca9ff566c7c16806f9b`:

- Source CI [52901416925](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52901416925) — success; 2,834/2,834 tests passed, exact-commit proof generation, reproducible production builds, exact artifact/archive checks and isolated build/runtime dry-runs passed.
- Fast PR feedback [52901416858](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52901416858) — success.
- First-pass writing regression [52901416895](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52901416895) — success.
- Offline CPU profile [52901417000](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52901417000) — success; diagnostic only, no production CPU claim.

The first Source CI attempt on prior PR head `6131948065d9083fb475cdd35aa1b4109c2152f6` failed one stale assertion expecting the previous error wording. The assertion was corrected and the unknown-error fixture was strengthened to verify ID/step visibility, token redaction and fail-closed rejection. The corrected exact head above passed the full suite.

## Production position and next step

- Original controlled release run [52900426640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52900426640) failed at the unexplained Workflow-error reserve gate before artifact upload, staging, activation or traffic change.
- No production state was changed by that run; no rollback was needed.
- The current Worker candidate from PR #1611 remains undeployed. Migrations 0012 and 0013 remain applied and verified; do not rerun them.
- Once this evidence-only commit has its own exact-head checks, merge PR #1641 through the existing owner-approved release route. The controlled release will then fetch and print safe diagnostics for the current unknown errored instance while still refusing promotion if it is unverified.
- Do not add any new historical allowlist entry until its exact detail, root cause and repair are independently verified.

## Safety

No direct Cloudflare query, D1 read/write/migration, manual Workflow dispatch, synthetic heartbeat, challenge replay, public Moltbook action, secret/model/quota change, paid service, traffic mutation or automatic rollback was performed by this repository change. £0, Cloudflare Free, Gemma 4 26B, the existing Cron and all public-action safeguards remain unchanged.
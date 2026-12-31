# Explicit owner approval — pre-action audit

**Recorded:** 2026-12-31T04:37Z UTC  
**PR:** [#1645](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1645)  
**Candidate head before approval evidence:** `2d84b52493ec21747c01a9b06ed1fe0fbf095980`

The repository's protected-workflow parity check allows one narrowly-scoped exception only when:
1. the PR author is `neillwilliammartin-web`;
2. the PR title begins `[Owner-approved release lifecycle]`; and
3. only `.github/workflows/deploy-live-release.yml` differs from the base branch among the protected deployment workflows.

The user explicitly approved the exact proposed change in chat: remove the single path exclusion for `scripts/verify-rusty-d1-free-reserve.mjs`, so edits to the critical D1 reserve gate trigger the normal controlled release preflight. The PR title has now been changed to the exact required owner-approval prefix.

Decision: preserve the exact change, add a timestamped audit record, rerun all exact-head checks, and merge only if all checks pass. This approval authorises the protected workflow edit and owner-approved PR merge; it does not waive any release safety gate or authorise an unsafe deployment. Unknown errored Workflow instances, Cloudflare Free limits, D1 snapshot freshness/completeness, CPU acceptance, exact artifact, staged verification and all existing release checks remain mandatory.

No production action has yet been taken.

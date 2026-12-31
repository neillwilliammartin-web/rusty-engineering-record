# Release-gate diagnostic trigger — post-change audit

**Recorded:** 2026-12-31T04:35Z UTC  
**Branch:** `fix/rusty-release-gate-trigger-20261231`  
**Base:** `c1ef339be63fea521d6997b3f1ef6d6de61f2144`

## Change

- Removed the single path exclusion for `scripts/verify-rusty-d1-free-reserve.mjs` from the controlled release workflow.
- Added a workflow comment and source comment stating that this reserve checker is release-critical and changes to it must trigger the controlled release preflight.
- Kept exclusions for `scripts/verify-rusty-cloudflare-free-reserve.mjs` and `scripts/verify-rusty-release-approval.mjs` unchanged.
- Updated the decision log and resume checkpoint.

## Expected effect

When this PR is merged by the authorised owner into `rusty-production-release-20261211`, its push changes the reserve-check script and the workflow path filter includes that script. GitHub Actions should therefore run the existing controlled release workflow. It still verifies the exact merged PR and owner, performs all existing non-D1 reserve and CPU checks, and fails closed on any unapproved errored Workflow instance.

## Safety

No live Cloudflare request, D1 query/migration, Cloudflare Workflow dispatch, synthetic heartbeat, public Moltbook action, Worker upload or traffic change occurred. This patch changes only the release trigger and comments; it does not bypass any safety gate or alter the Worker bundle. No automatic rollback.

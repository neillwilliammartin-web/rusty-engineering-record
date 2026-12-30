# Default-branch D1 poller synchronization gate

**Recorded:** 2026-12-30T04:36:30Z  
**Scope:** Default-branch scheduled poller only. This PR is separate from Worker release PR #1611.

## Finding

The scheduled workflow lives on `main` and checks out the default branch. Before this synchronization, `main` still contained the old reconciler that marked a snapshot complete from an echoed query window, while PR #1611 contained the corrected reconciler that marks it unverified unless a provider completeness watermark covers the requested window.

Merging PR #1611 to the production-release branch alone would not update the code used by the default-branch scheduled workflow.

## Guarded synchronization

- Copy the corrected poller script and its offline regression tests to `main`.
- Pin `actions/checkout` to `${{ github.sha }}` so the scheduled run executes the exact triggering commit.
- Add an offline workflow regression test for the exact checkout ref.
- Do not manually dispatch the workflow.
- After merge, allow only the next natural :10/:40 schedule to run. It may write one snapshot record to Rusty's existing D1 database, but it must mark it unverified when Cloudflare supplies no completeness watermark.
- The Worker governor remains draft and unreleased. An unverified snapshot must be rejected by its preflight.

## Safety

This PR does not change Worker code, production D1 schema, Cron schedules, Moltbook activity, or any other project. No Cloudflare request or D1 write is performed by its tests. The natural scheduled poller run after merge is the only production-impacting action and will be observed without manual dispatch.

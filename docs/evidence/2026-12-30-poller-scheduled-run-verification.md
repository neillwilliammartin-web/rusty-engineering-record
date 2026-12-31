# Post-sync poller schedule verification

**Recorded:** 2026-12-30T05:57:27Z UTC  
**Scope:** Read-only GitHub workflow/run inspection. No manual dispatch and no direct Cloudflare API/D1 call.

## Verified configuration

The default-branch workflow `.github/workflows/rusty-d1-account-usage-reconciliation.yml` on `main` has:
- Cron: `10,40 * * * *`
- Checkout ref: `${{ github.sha }}`, so each scheduled execution uses the exact commit that triggered it.
- Read-only account-wide Insights query and one bounded snapshot write to Rusty's existing D1 record table.

The post-sync default-branch commit is `6901107ea04de741e75127130563d303c07b9ae2`, authored at 2026-12-30T04:53:47Z.

## Scheduled-run evidence

A read-only Actions run lookup for that exact main commit with event `schedule` returned only:
- Rusty public activity watchdog — success
- Rusty independent Cron wake watchdog — success

It returned no D1 account-usage reconciliation run. The merge commit `8c5db7ab46823895a3cf56f8ad4ad92b6f241d49` likewise showed no poller schedule event in the lookup.

The run referred to as poller run #2, started at 2026-12-30T04:56:54Z, does not align with either :10 or :40 and is not accepted as proof of a corrected natural scheduled run. Its exact event/triggering SHA was not established by the available run lookup. Do not relabel it as a scheduled success.

## Release decision

The first post-sync natural :10/:40 run is still unverified. Do not manually dispatch the poller to manufacture evidence. Observe the next natural scheduled run and verify its event type, triggering SHA, completion, and persisted snapshot.

Even a successful poller run does not establish account-wide completeness: the provider has not supplied a completeness watermark covering the query window. The governor must continue to reject unverified snapshots.

No production Worker deployment, migration, manual poller dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

## Correction — exact scheduled run verified

**Recorded:** 2026-12-30T05:58:51Z UTC

The earlier commit-level run lookup was incomplete. The exact workflow run was subsequently fetched by ID and confirms that run #2 **was** a natural scheduled execution:

- Run: [52682820430](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52682820430)
- Event: `schedule`
- Run number: 2
- Start: 2026-12-30T04:56:54Z (16 minutes 54 seconds after the nominal :40 slot)
- Triggering SHA: `6901107ea04de741e75127130563d303c07b9ae2` — the post-sync `main` commit.
- Result: success. The job log confirms checkout at that SHA and all 10 offline poller tests passed before the Cloudflare step.

The poller summary was:
- `snapshotStatus=unverified`
- `completenessStatus=unverified`
- `completenessWatermark=null`
- 575,411 account-wide rows read; 5,411 written
- one database with usage; zero rows attributed to other databases in the queried window
- `snapshotRegression=false`

**Revised decision:** the first post-sync natural scheduled poller execution is confirmed successful. The 16m54s scheduler delay reinforces the need to retain the 25-minute freshness check; it is not a guaranteed schedule SLA. Account-wide completeness remains unproven because the provider supplied no completeness watermark. The earlier statement in this file that no scheduled event was found is superseded by this exact-run evidence.

## Second natural scheduled run — 2026-12-30T05:59:41Z UTC

The next scheduled reconciliation is also confirmed:
- Run [52690249585](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52690249585), run number 3, event `schedule`, head SHA `6901107ea04de741e75127130563d303c07b9ae2`.
- Started at 05:53:44Z, 13m44s after the nominal :40 slot; completed successfully.
- All 10 offline poller tests passed before the Cloudflare step.
- Summary: 702,412 rows read; 6,400 written; one database with usage; zero other-database rows in the queried window; `pollerCallsToday=2`; `snapshotRegression=false`.
- Completeness remains `unverified`, with `completenessWatermark=null`.

Two consecutive natural scheduled runs now confirm the post-sync poller is executing and persisting bounded snapshots. The delay remains variable; retain the 25-minute freshness gate. Neither run establishes account-wide completeness.

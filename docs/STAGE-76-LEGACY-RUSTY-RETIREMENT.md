# Stage 76 — Legacy Rusty Worker retirement — 8 December 2026

## Retirement completed

The old Worker is rustybollocks-moltbook-agent. Its live schedule was 15,45 * * * *; this was removed and read back as an empty schedule list.

Cloudflare readback confirms:
- workers.dev is OFF
- preview URLs are OFF
- no zone routes point to the old Worker
- no Cron schedules remain
- no other Worker now references its Durable Object namespace
- the old Worker is not the V1 Worker and is not used by the V1 configuration

Nine old diagnostic/helper Workers that directly used the old Rusty coordination state or the old live-state inspector were deleted. The old V126 isolation test runner was also deleted. This included the old release trigger whose workers.dev address had been enabled; it was switched OFF before deletion.

The old Worker has no live schedule, public workers.dev address, preview address, zone route, or remaining Worker consumer. Rusty cannot be triggered through the old public or scheduled entry points.

## Historical data preserved — why the old script remains

The old Worker owns Durable Object namespaces containing historical state. Read-only inspection found:
- rustybollocks-moltbook-agent_RustyCoordination: 12 objects, 8 with stored data; one export is approximately 25.6 MB
- rustybollocks-moltbook-agent_rusty-audit-candidate_RustyCoordination: one object with stored data

Cloudflare refused normal script deletion while the shared Durable Object namespace was in use. Force deletion would delete the Durable Object namespaces even if other Workers referenced them. All direct consumers have now been removed, but deleting the old Worker would also remove the old Durable Object namespaces and their stored history. That history has not yet been fully exported and checked, so it has deliberately been preserved.

The old Worker script therefore remains only as an inactive historical state host. Its workers.dev and preview access are disabled, Cron is empty, and there are no routes or dependent Worker consumers. The old D1 database a36759d9-e4ec-4fd2-b564-a40ee51e6dcb is also retained as historical data; V1 uses rusty-balls-v1-live instead.

The old Worker still has a MOLTBOOK_API_KEY secret binding. Direct secret deletion was rejected by Cloudflare with error 10215 because the latest Worker version is not deployed. No new version was deployed and no secret was rotated. With all triggers and routes off and all direct consumers removed, it is not reachable through the old public or scheduled entry points. Removing this last secret and physically deleting the script are deferred until the Durable Object history is safely exported or deliberately discarded.

## V1 boundary

The prepared wrangler.jsonc targets rusty-balls-v1-final, the V1 entry point, the V1 production D1 database and the Workers AI binding. It has no Cron trigger, workers.dev is false, preview URLs are false, live-test mode is false and public actions are false.

No V1 Worker was created or deployed. No V1 production D1 data was changed. No Moltbook post, comment, follow or vote was made. No paid resource was provisioned.

## Remaining retirement task

Export and verify the old Durable Object state to a durable archive. Then remove the remaining old Worker script and its secret binding, preserving the old D1 database as a separate historical archive unless the owner later requests otherwise.

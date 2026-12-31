# D1 Insights completeness and account binding reconciliation

**Recorded:** 2026-12-30T19:51:11.136Z UTC  
**PR:** #1611  
**Candidate code head reviewed:** `8e16902baf5e775a4846fde029c59f456431313c`

## Read-only account reconciliation

The authorised account inventory returned 10 D1 databases and 30 Worker scripts. Read-only Worker settings inspection found 10 scripts with D1 bindings:

- Rusty-named resources: `rusty-balls-v1-hq`, `rusty-isolated-test-worker-20261209`, `rusty-moltbook-live`, `rustybollocks-ai-agent-candidate-test`, `rustybollocks-moltbook-agent`.
- AI-commercial-factory-named resources: `ai-commercial-factory-discovery-edge`, `ai-commercial-factory-edge`, `ai-commercial-factory-test-readonly`.
- Barry Onions-named resources: `barry-onions-v1-test`, `barry-onions-v1-workload-test`.

This was an inventory of script names and D1 binding IDs only. No Barry Onions database was queried or changed. No other Worker source or secret values were read.

The Rusty production Worker `rusty-moltbook-live` binds D1 database `rusty-balls-v1-live` (ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`).

## D1 Insights response shape and observed data

A read-only GET to `/accounts/{account_id}/d1/insights/databases` requested the full UTC-day window:

- `since`: `2026-12-30T00:00:00Z`
- `until`: `2026-12-31T00:00:00Z`
- `order_by`: `rows_read`
- `limit`: 1,000

Cloudflare returned a successful response with `result_info.query_window.from/to`, but no ingestion timestamp, completeness flag, watermark, or maximum reporting-delay field. The result contained one database:

- `rusty-balls-v1-live`
- rows read: 2,990,848
- rows written: 18,676
- queries: 16,922

The response's `result_info.count = 1` is the number of returned database rows, not proof that the reporting window is complete. An empty/omitted database can mean no usage was recorded in that window; it cannot be treated as an independent completeness signal.

Cloudflare D1 documentation says usage becomes available a few minutes after a query completes, but the reviewed public API contract does not specify a maximum delay or expose a watermark proving that all events through the requested `until` time have arrived. The resolved query-window end is a requested reporting boundary, not an ingestion-completeness guarantee.

D1 Insights account settings report `ai_enabled = false`; this is not a D1 usage-completeness control.

## Decision

The account-wide D1 Insights feed is not currently sufficient to prove complete live usage at a heartbeat boundary. Keep the governor's completeness requirement fail-closed. Do not convert the query-window end, a five-minute offset, or a non-empty result into a fabricated completeness watermark.

The account binding inventory does not itself establish usage completeness either. Worker-local D1 row counters can account only for instrumented calls through those bindings; they cannot by themselves prove all account usage is covered, including other Worker scripts, direct API/console access, imports/exports, or other uninstrumented paths.

## Safe next design work

Investigate a governor that uses:
1. account-wide Insights as a lagged reconciliation/ceiling signal, with explicit uncertainty for the not-yet-settled interval; and
2. a conservative local reservation ledger for Rusty's own live work, bounded before each D1 operation, with all other account consumers included in observed account-wide totals once reported.

Any design must reserve sufficient headroom for delayed/unobserved account usage and must not call a requested query-window end a watermark. If the uncertainty cannot be bounded from a documented Cloudflare contract, the candidate must remain fail-closed rather than silently accepting incomplete totals.

## Safety

Only read-only account listing, D1 database inventory, Worker script/settings inventory, D1 Insights settings, and D1 Insights usage reads were performed. No production D1 data query beyond the previously authorised job-history count was added here. No writes, migrations, Worker changes, deployments, Workflow dispatches, synthetic heartbeats, public Moltbook writes, challenge replays, or Barry Onions database access occurred.

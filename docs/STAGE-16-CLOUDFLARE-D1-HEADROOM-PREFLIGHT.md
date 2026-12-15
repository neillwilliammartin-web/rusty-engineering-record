# Stage 16 — Cloudflare D1 free-account headroom preflight

Date: 7 December 2026

## Scope

Read-only check of the connected Cloudflare account before any D1 provisioning or runtime connection. No database, migration, Worker, binding, key, setting or billing option was created or changed. No SQL was run against an existing D1 database.

## Account and existing databases

The connected account reports type `standard` (the owner's stated meaning for this account is the Free plan). The account currently has two D1 databases:

| Existing database | Tables | Current file size |
| --- | ---: | ---: |
| `ai-commercial-factory-test` | 0 | 12,288 bytes |
| `ai-commercial-factory` | 0 | 143,360 bytes |
| **Total** | **0** | **155,648 bytes** |

The Free account limit is 10 databases, so 8 database slots remain. Both existing databases are left untouched.

## Account-wide usage evidence

Cloudflare's D1 GraphQL Analytics API was queried read-only for the account:

- 7 December 2026: no D1 analytics groups were returned.
- 7 November–7 December 2026: one recorded daily group, with 10 read queries and 0 rows read / 0 rows written. The storage dataset shows the two databases at 143,360 bytes and 12,288 bytes.
- Current listed database sizes total 155,648 bytes, approximately **0.0031% of the 5 GB Free account storage limit**.

The analytics dataset retains 31 days. This check does not claim any usage outside that reporting window.

## Current published D1 Free limits

Cloudflare's current D1 documentation lists:

- 10 databases per account.
- 500 MB maximum size per database.
- 5 GB maximum storage across the account.
- 5 million rows read per day.
- 100,000 rows written per day.
- Daily read/write limits reset at 00:00 UTC.

The 25% safety rule means Rusty must stay below 75% of each applicable limit. Current database count and storage are far below that ceiling. The available analytics show no meaningful D1 row usage in the reporting window.

Official documentation checked:

- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/d1/observability/metrics-analytics/
- https://developers.cloudflare.com/d1/observability/billing/

## Decision

**D1 free-account headroom preflight: passed for the observed account state.** The account has eight free database slots remaining and uses approximately 0.0031% of the account storage allowance. The observed row-read/write usage is negligible.

This is not permission to create a database or deploy a Worker. Do not provision yet: the V1 persistent heartbeat repository and final runtime composition still need to be built and tested offline. When they are ready, re-check the live account usage immediately before the first D1 creation/migration and preserve the 25% reserve. Do not use the two existing AI Commercial Factory databases for Rusty.

No AI inference was run and no shared AI Neurons were spent. No live Moltbook reads or writes, RSS fetches, D1 query, provisioning, migration, Worker deployment or billing change occurred.

## Next work

Build the complete persistent heartbeat repository/runtime composition offline, using fake D1 bindings and SQLite proof. It must cover jobs, public-action intents/outcomes, heartbeat leases, resource reservations, post slots, notifications, idea history and community-action budgets. Only after the full adapter and recovery tests pass should the owner consider creating a separate Rusty D1 database under the verified Free limits.

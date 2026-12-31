# Joined-conversation selector index — pre-change audit

**Recorded:** 2026-12-31T03:27:00Z UTC  
**PR:** #1611  
**Reviewed source head:** `fc492abba67cb0dfda6b9a4d6e5ded33ede52ea9`

## Finding

Both joined-conversation selectors read an initial 2,000-row source window from `rusty_research_records`, filter by `kind='joined-conversation'`, and order by `created_at DESC,id DESC`. Migration 0007 supplies `idx_rusty_research_kind_created_id`, but neither query forced that index and neither had an exact plan regression for the actual repository method. A finite LIMIT does not by itself prove that SQLite uses the selective kind/created access path.

## Planned correction

Force both source CTEs through the existing composite index. Add a local SQLite regression that executes both repository methods, captures their actual SQL/bindings, requires the named index in each plan and rejects a full research-history scan. Keep the existing 2,000-row limits and their existing admission reservations.

## Safety

Repository-only source, test and evidence changes. No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action.

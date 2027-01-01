# Rusty production deployment readiness checklist

**Recorded:** 2027-01-01T15:42:25Z UTC  
**Single candidate:** PR [#1675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1675)  
**Branch:** `feat/d1-query-cost-observability-20261231`  
**Reviewed head:** `92b6ed6ce0021ec403eacdae7db5328ffd61f28d`  
**Release status:** 39% — blocked; no merge or deployment approved.

This file restores the deployment checklist that was absent from the current candidate tree. Not every item is a reason to delay deployment: post-deploy natural CPU and heartbeat validation must remain post-deploy checks, not pre-deploy gates.

## Gate status

| Gate | Before | After | Decision / evidence |
|---|---:|---:|---|
| D1 stale-snapshot fallback wiring | 0% | 100% source; CI pending | Natural-slot reservation now opts into a 90-minute fallback only for an originally provider-verified snapshot. Full-gap estimate and existing working/reserve ceilings remain in force. |
| D1 stale/status-only natural-path proof | 0% | 35% | Status-only Workflow/report-pool path exists in candidate; current production natural Cron events have not yet demonstrated the new candidate path. |
| D1 account-wide temporal completeness | 0% | 0% | Cloudflare Insights has no documented maximum reporting delay or completeness watermark. Snapshots remain estimates; never label them complete. |
| D1 per-query bounds / trigger billing | 50% | 85% | Exact blocked INSERT and DELETE each have observed 0/0; permitted evidence UPDATEs 2/2. Blocked readback-saved→started UPDATE fingerprint remains unavailable. |
| AI invocation hard ceiling | 0% | 100% source | `AI_DAILY_WORKLOAD` sums to 189 and `AI_DAILY_INVOCATION_LIMIT` is 189; monotonic counter increments atomically before provider invocation. |
| AI full one-day workload proof | 0% | 70% | Dedicated replay exists; Source CI now runs it. Exact-head result pending. Live provider Neuron usage remains separate. |
| Durable Object namespace/class inventory | 0% | 100% | Nine namespaces/classes inventoried; all are Rusty-related. No deletion is justified. |
| Durable Object account-wide headroom | 0% | 25% | Free limit is 100 classes, leaving 91 class slots. 129 listed objects are not a usage metric. Storage, request, compute and SQL usage remain unproven. |
| Old Workflow inventory / drain | 0% | 100% | 80 instances reconcile: 52 complete, 28 errored, zero queued/running. Separate diagnostics Workflow has zero instances. No restart/termination required or performed. |
| Dependency advisory triage | 0% | 100% triage | Exact lockfile has `undici@7.30.5` and `ws@8.23.4` overrides. Source CI `npm audit --audit-level=high` reported zero vulnerabilities on the same package/lockfile blobs; repeat on current head pending. |
| Production migration ledger | 0% | 0% current proof | Freshly verify production ledger for 0012/0013 before any migration-dependent deployment. No migration run in this work. |
| Account-wide production resource headroom | 0% | 20% | D1 usage snapshots and DO class count are known; remaining D1/DO/AI/Worker headroom is not fully demonstrated. |
| Exact-head required CI | 0% | 60% | First-pass, offline verification and CPU profile passed on earlier code head; current Source CI and fast feedback are pending after latest changes. |
| Production release | 39% | 39% | Blocked by the evidence gates above. |

## Required before merge / deployment

1. **Exact-head CI:** Source CI, fast PR feedback, offline verification regression, first-pass writing regression and offline CPU profile must finish on the final PR head. The new one-day AI replay must pass inside Source CI.
2. **Stale-D1 path:** prove exact 90-minute provider-verified fallback admission/denial through offline integration tests; keep unverified, regressed, malformed and over-age snapshots held. The candidate must retain status-only reporting when D1 work is denied.
3. **Production D1 activity lane:** obtain a complete current read-only account-wide usage snapshot and reconcile all Rusty databases, local metering, in-flight/unknown reservations and the 25% reserve. A provider watermark is not available, so any live estimate must remain explicitly estimated and conservatively bounded.
4. **AI:** prove the complete 189-call workload replay and all provider call sites are behind durable reservation. Obtain a current account-level Workers AI Neuron usage view without making test inference calls.
5. **Durable Objects:** obtain authoritative current account usage for the Free 5 GB storage, 100,000 requests/day, 13,000 GB-s/day, 5 million rows-read/day and 100,000 rows-written/day limits. Namespace/object counts alone do not prove headroom. Do not delete any of the nine Rusty-related namespaces.
6. **Workflows:** no old active Workflow needs draining: API inventory is 52 complete, 28 errored, zero queued and zero running. Preserve terminal history; do not restart, terminate or delete instances.
7. **D1 trigger cost:** retain direct observed evidence for blocked INSERT/DELETE and permitted evidence transitions; resolve the blocked readback-saved→started UPDATE provider attribution before claiming every trigger path has measured billing.
8. **Migrations:** read back the live production migration ledger for 0012/0013 and compare it to the candidate migration requirements. No migration is authorized by this checklist.
9. **Dependency check:** repeat `npm audit --audit-level=high` on the final exact lockfile and keep the patched overrides.
10. **Owner approval:** merge, schema migration, fence activation, Durable Object seed and Worker deployment are separate production actions; each requires the appropriate explicit approval and exact-source audit.

## Post-deployment checks (not pre-deployment blockers)

- Validate CPU using real deployed natural heartbeats; the Cron CPU acceptance threshold is strictly below 11 ms.
- Verify status-only and normal heartbeat reports in Worker Observability / Notion / Canva.
- Confirm public Moltbook activity only through natural scheduled activity and rendered readback. Never synthesize activity for tests.
- Continue repair-forward; automatic rollback remains disabled. Manual emergency rollback only.

## Safety boundary

No paid upgrade. No synthetic heartbeat, fake public activity, challenge replay, manual production Workflow dispatch, live AI inference, migration, fence activation, Durable Object seed, Worker deploy, or Barry Onions operation was performed as part of this checklist. All nine Durable Object namespaces are treated as Rusty-related and protected from deletion.

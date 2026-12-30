# Offline CPU profile review — Rusty candidate

**Reviewed:** 2026-12-30T22:42:38.752Z UTC  
**Exact candidate head:** `fd2ff69c43da4639f93a4501fdc7cceae842fac5`

The candidate CPU-profile workflow passed and produced 46 isolated profiles. Live credentials were absent; no heartbeat or public challenge was replayed. These Node/V8 offline timings are diagnostic only and cannot establish Cloudflare Worker CPU p95/max.

Largest sampled application self-times across the offline test areas:

| Function | Sampled self time | Interpretation |
|---|---:|---|
| `formatHeartbeatReport` | 189.9 ms | Large report fixture; investigate only with matched workload evidence |
| `editDistanceWithin` | 175.9 ms | Challenge-heavy fixture; implementation already uses prefix/suffix trimming and a bounded diagonal band |
| `normalizeEvidenceUncached` | 148.0 ms | Challenge-heavy fixture |
| `normalizeEvidence` | 135.1 ms | Cached evidence normalisation |
| D1 heartbeat record parse | 107.2 ms | Large offline D1 runtime fixture |
| `scoreMoltbookEditorialDraft` | 103.0 ms | Editorial-quality tests |

The one-candidate discussion work-unit profile sampled 3.3 ms in `runAutonomousResearchCycle`; this is not a Cloudflare CPU measurement. The new 72-hour history-window query adds timestamp validation work in the offline fixture, but the repository query remains index-backed and bounded.

No optimisation was made from these offline hotspots alone. Production acceptance remains strictly post-deployment: natural :15/:45 heartbeats, Cron CPU p95 and max each below 10 ms, and direct Workflow-step CPU p95 and max each below 10 ms. No automatic rollback.

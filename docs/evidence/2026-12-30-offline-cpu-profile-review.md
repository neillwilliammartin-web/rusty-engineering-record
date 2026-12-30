# Offline CPU profile review — Rusty candidate

**Reviewed:** 2026-12-30T22:56:39.469Z UTC  
**Exact candidate head:** `6b1b82954e414e8706acb01cf038ed2ca8c1fd92`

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


## Typed-row boundary test refinement — 2026-12-30T22:44:59.680Z UTC

The previous boundary cases used short strings, so they did not test distances that actually reach the typed-array saturation limits. Added exact comparisons against the independent full Levenshtein reference for actual distances immediately beyond the Uint8 and Uint16 thresholds and the Array fallback boundary. The one-character reference operand keeps the 65k cases linear rather than quadratic. Exact-head CI passed on `6b1b82954e414e8706acb01cf038ed2ca8c1fd92` at 2026-12-30T22:55 UTC.


## Edit-distance threshold boundary validation — 2026-12-30T22:48:23.468Z UTC

The test-only extension passed in the exact-head full suite. The independent reference comparison now covers actual edit distances immediately beyond the Uint8 threshold (255/256), Uint16 range boundary (65,534/65,535) and Array fallback boundary (65,536). The 65k-length comparisons use a one-character second operand so the reference algorithm remains linear in test time. Exact candidate CI passed all six workflows; full offline suite 2,788/2,788.

The candidate CPU profile remains observe-only. No production CPU acceptance is inferred.


## Latest exact-head profile and test result — 2026-12-30T22:56:39.469Z UTC

- Exact head `6b1b82954e414e8706acb01cf038ed2ca8c1fd92`: all six workflows passed.
- Full offline source suite: 2,789 passed, 0 failed.
- Candidate offline profile: 46 isolated Node/V8 profiles generated and uploaded. No live credentials or Cloudflare resource use; no natural heartbeat or challenge replay.
- The history-blocker correction and fake-D1 binding fix passed. The CPU data remains observe-only and is not a substitute for post-deployment Cloudflare Cron/Workflow p95 and max.

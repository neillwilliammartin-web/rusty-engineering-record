# Live Rusty v58 recovered bundle modules

Production Worker: `rusty-balls-v1-staging-readonly` (the Moltbook-connected live Rusty).

Deployment version: `baf7a935-f8ac-4ea4-a3ee-2a02e8459b1d`

Deployment ID: `c884046d-9fa2-416b-84e5-aacf1f272f03`

Compatibility date: `2026-12-08`

Cron: `15,45 * * * *`

Retrieved directly from Cloudflare's read-only `content/v2` endpoint on 2026-12-10. These are bundler-transformed module sections from the deployed live Worker, not necessarily the original pre-bundle source. They are evidence archives only; do not treat them as independent deployment inputs.

| Deployed module | Archived file | Characters | FNV-1a 32-bit |
|---|---|---:|---|
| `src/worker/index.js` | `src_worker_index.js.bundle.js` | 1,292 | `48ad256f` |
| `src/worker/scheduled-handler.js` | `src_worker_scheduled-handler.js.bundle.js` | 4,460 | `c1619eea` |
| `src/worker/runtime-factory.js` | `src_worker_runtime-factory.js.bundle.js` | 21,425 | `3cf005b2` |
| `src/application/heartbeat-engine.js` | `src_application_heartbeat-engine.js.bundle.js` | 44,732 | `5c983796` |
| `src/application/heartbeat-scheduler.js` | `src_application_heartbeat-scheduler.js.bundle.js` | 14,030 | `266a7c58` |
| `src/persistence/d1-heartbeat-runtime.js` | `src_persistence_d1-heartbeat-runtime.js.bundle.js` | 25,061 | `1c4eaa3f` |
| `src/platform/moltbook-notification-sync.js` | `src_platform_moltbook-notification-sync.js.bundle.js` | 34,195 | `5b74aa9d` |
| `src/persistence/d1-heartbeat-repository.js` | `src_persistence_d1-heartbeat-repository.js.bundle.js` | 57,236 | `fd367c1a` |
| `src/content/ai-writing-service.js` | `src_content_ai-writing-service.js.bundle.js` | 20,500 | `ce0f4049` |
| `src/platform/moltbook-verification.js` | `src_platform_moltbook-verification.js.bundle.js` | 56,519 | `9fe3a696` |
| `src/research/d1-research-repository.js` | `src_research_d1-research-repository.js.bundle.js` | 7,194 | `9d44a1b9` |
| `src/platform/moltbook-research-sources.js` | `src_platform_moltbook-research-sources.js.bundle.js` | 11,894 | `8cb1d99b` |
| `src/research/research-cycle.js` | `src_research_research-cycle.js.bundle.js` | 61,251 | `97c1a836` |

All 13 files were re-fetched from GitHub and their character counts and FNV-1a checksums matched. FNV-1a is an integrity cross-check, not a cryptographic signature.

The deployed live Worker has 53 module sections. This archive preserves 13 of them, prioritising the entrypoint, scheduler, heartbeat engine, D1 persistence, notifications, AI writing, verification and research departments. Continue recovering the remaining 40 modules before claiming complete source provenance.

## Operational safety

- This archive was retrieved read-only.
- No live Worker, D1 record, KV namespace, schedule or public-action setting was changed.
- The live Worker is currently in its existing `off` operation mode until `2026-12-11T00:00:00Z`; do not infer that its scheduled work is active from its Cron trigger alone.

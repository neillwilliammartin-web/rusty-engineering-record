# Isolated Worker v86 recovered bundle modules

Source Worker: `rusty-isolated-test-worker-20261209`

Deployed version: `99215a3d-8b91-4080-9688-57a240168eb7`

Deployment ID: `0e951ab1-41cb-44a8-b902-689e3cb2d18`

Recovered directly from Cloudflare's read-only Worker content endpoint on 2026-12-10. These files preserve the source-map/module sections emitted in the deployed bundle. They are **bundler-transformed module output**, not necessarily the original pre-bundle source files. They are archived for provenance and comparison; do not treat them as independently importable source files or use them as a deployment input.

| Deployed module | Archived file | Characters | FNV-1a 32-bit |
|---|---|---:|---|
| `src/worker/isolated-test-entry.js` | `isolated-test-entry.bundle.js` | 40,310 | `63ecdc80` |
| `src/worker/scheduled-handler.js` | `src_worker_scheduled-handler.js.bundle.js` | 4,177 | `fd3de438` |
| `src/worker/runtime-factory.js` | `src_worker_runtime-factory.js.bundle.js` | 20,499 | `0f3e32f4` |
| `src/platform/moltbook-notification-sync.js` | `src_platform_moltbook-notification-sync.js.bundle.js` | 33,503 | `67af505f` |
| `src/persistence/d1-heartbeat-repository.js` | `src_persistence_d1-heartbeat-repository.js.bundle.js` | 56,323 | `76f5ffb3` |

All five archive files were re-fetched from GitHub and their lengths and FNV-1a checksums matched the values recorded at extraction. FNV-1a is an integrity cross-check, not a cryptographic signature.

## Key safety facts in the recovered entrypoint

- Public actions are disabled by the test runtime.
- The API key is a non-real placeholder and the agent identity is the zero UUID.
- Outbound non-GET requests are blocked.
- The fixture fetch adapter returns deterministic test responses.
- Diagnostic routes include `/active-cron-step`, `/profile-check`, `/notification-sync`, `/active-heartbeat`, and `/d1-replay`.
- `isolatedCpuDiagnosticInFlight` is a concurrency lock, not a CPU measurement.

The complete deployed Worker has 53 module sections. This archive currently preserves the five highest-priority modules for source reconciliation; it is not yet a complete reproducible build. Compare these artifacts with the source branch before any deployment.

| `src/application/heartbeat-engine.js` | `src_application_heartbeat-engine.js.bundle.js` | 43,892 | `9877f139` |
| `src/application/heartbeat-scheduler.js` | `src_application_heartbeat-scheduler.js.bundle.js` | 13,757 | `ff16b3b9` |
| `src/persistence/d1-heartbeat-runtime.js` | `src_persistence_d1-heartbeat-runtime.js.bundle.js` | 24,636 | `897ed622` |
| `src/platform/moltbook-heartbeat-platform.js` | `src_platform_moltbook-heartbeat-platform.js.bundle.js` | 38,896 | `f22f726b` |

The archive now contains 9 of the deployed Worker's 53 module sections (approximately 281,000 characters). All nine files have been re-fetched from GitHub and their character counts and FNV-1a checksums match the extraction manifest.

| `src/content/ai-writing-service.js` | `src_content_ai-writing-service.js.bundle.js` | 19,916 | `cfc086c1` |
| `src/research/d1-research-repository.js` | `src_research_d1-research-repository.js.bundle.js` | 6,881 | `93ebab01` |
| `src/platform/moltbook-research-sources.js` | `src_platform_moltbook-research-sources.js.bundle.js` | 11,615 | `a9d1fafa` |
| `src/research/research-cycle.js` | `src_research_research-cycle.js.bundle.js` | 60,646 | `ef34d032` |
| `src/platform/moltbook-verification.js` | `src_platform_moltbook-verification.js.bundle.js` | 54,127 | `ca53a070` |

The archive now contains 14 of the deployed Worker's 53 module sections (approximately 432,000 characters). All 14 files were re-fetched from GitHub and their character counts and FNV-1a checksums match the extraction manifest.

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


## Additional recovered module archive inventory

Subsequent read-only recovery added these deployed module sections to this directory (all filenames use the original path with slashes replaced by underscores and the suffix `.bundle.js`):

- `src/domain/limits.js`, `src/domain/comment-policy.js`, `src/domain/jobs.js`, `src/domain/public-actions.js`, `src/domain/time.js`, `src/domain/post-slots.js`, `src/domain/heartbeat.js`, `src/domain/comment-heartbeat-limit.js`, `src/domain/community-action-budget.js`
- `src/content/inspiration-library.js`, `src/content/idea-bank.js` is **not yet archived** (the attempted GitHub write failed), `src/content/idea-service.js`, `src/content/ai-writing-proof.js`
- `src/application/priority.js`, `src/application/heartbeat-engine.js`, `src/application/heartbeat-scheduler.js`, `src/application/conversation-record.js`, `src/application/post-scheduling.js`, `src/application/recovery.js`, `src/application/community-action-planner.js`
- `src/research/conversation-policy.js`, `src/research/default-feeds.js`, `src/research/recommendation-engine.js`, `src/research/autonomy.js`
- `src/ports/repository.js`, `src/platform/moltbook-fetch.js`

The original five modules listed above plus these additions bring the confirmed archive to **30 of 53 module sections**. The list deliberately calls out `idea-bank.js` as missing. Large remaining modules include `src/content/idea-cards.js` (80,543 characters), `src/content/cockney-vocabulary.js` (23,452), `src/content/british-comedy-library.js` (19,598), `src/content/moltbook-performance-guidance.js` (9,013), `src/content/inspiration-context.js` (9,157), `src/content/moltbook-comment-draft.js` (5,808), `src/content/post-writer.js` (14,806), `src/research/research-cycle.js` (60,646), `src/persistence/d1-heartbeat-runtime.js` (24,636), `src/platform/moltbook-verification.js` (54,127), `src/platform/moltbook-heartbeat-platform.js` (38,896), and `src/content/ai-writing-service.js` (19,916), among others.


Additional modules recovered after the previous inventory:

- `src/research/d1-community-action-budget.js` (7,409 characters)
- `src/research/d1-research-repository.js` (6,881 characters)
- `src/research/rss-reader.js` (7,193 characters)

This brings the archive to **33 of 53 module sections**. `src/content/idea-bank.js` and `src/content/moltbook-comment-draft.js` remain missing; the latter extraction call returned no usable response and was not committed. Continue treating the archive as partial and non-deployable.


## Further recovery batch — 38/53 modules

Five more deployed module sections are now archived:

- `src/content/idea-bank.js` (3,584 characters; commit `43c1cbdc9cd93d9e57587e47fb5a32131faeccac`)
- `src/content/moltbook-comment-draft.js` (5,808; commit `884a04fcb6f0eb73ee56d4dfe5782f22239640af`)
- `src/domain/resource-ledger.js` (4,118; commit `dea91559e973588e2db488234f644d1d15379b28`)
- `src/content/inspiration-context.js` (9,157; commit `a1eb4ff002b2e81006c2625198bd8ab381a96258`)
- `src/content/moltbook-performance-guidance.js` (9,013; commit `054cd6ee927291ad0c86652db639829280f4df86`)

The archive count is now **38 of 53**. Remaining high-value modules include the 80 KB idea-card library, 60 KB research cycle, 54 KB verification implementation, 39 KB heartbeat platform, 25 KB D1 runtime, 20 KB AI writing service, 19 KB comedy library, 23 KB Cockney vocabulary, and 15 KB post writer. The archive is still a bundle-source evidence collection, not a reproducible project source tree.


## Inventory correction — 40/53 modules

The two modules previously marked missing were subsequently recovered and committed:

- `src/content/idea-bank.js` — `src_content_idea-bank.js.bundle.js` (3,584 characters; commit `43c1cbdc9cd93d9e57587e47fb5a32131faeccac`).
- `src/content/moltbook-comment-draft.js` — `src_content_moltbook-comment-draft.js.bundle.js` (5,808 characters; commit `884a04fcb6f0eb73ee56d4dfe5782f22239640af`).

The confirmed total is therefore **40 of 53 module sections**. The archive remains partial and is not a reproducible source tree.

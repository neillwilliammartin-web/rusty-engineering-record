# Rusty v98 source-recovery register

**Disposition: partial reconstruction evidence; production release remains blocked.**

This register distinguishes the exact production binary, recovered source snapshots, and the current reliability candidate. None of the recovered source snapshots is represented as the original editable source for v98.

## Exact live production reference

- Cloudflare Worker: `rusty-balls-v1-staging-readonly`
- Live version ID: `1db9729f-c919-42e4-96b5-a154e26d651b`
- Traffic: 100%
- Cron: `15,45 * * * *`
- Recovered production bundle artifact: GitHub Actions artifact `16584827726`
- Bundle size: 838,362 bytes
- SHA-256: `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`
- Cloudflare build annotation `workers/commit_sha`: `ee2262315d860d401932d92d9d2ab43258eaf85c`

The annotated commit `ee2262315d860d401932d92d9d2ab43258eaf85c` was not found as a Git commit object in the inspected repository. The recovered live artifact contains `index.js`, but Cloudflare's script-content response did not include the referenced `index.js.map`. The original v98 source map and original editable source remain unrecovered.

## Editable source snapshots recovered from build artifacts

| Snapshot | Artifact | Recorded source commit | Modules | Rebuilt bundle | SHA-256 |
|---|---:|---|---:|---:|---|
| Closest recovered source reference | `16583933024` | `e2c69d9d3864db865a5f8dda8686feeea921ee22` | 55 | 808,894 bytes | `c65a32541328b0db23322fb2d31a9fc4955c1dab476d1843c85b4323874be62e` |
| Earlier candidate reference | `16584837769` | `a3287a0e9fb22ccee398f54464fd91dcd73f81b6` | 55 | 836,401 bytes | `fbc16ffe5a924bc81d5eb4efabb8eb4e8bab76e028c58768ab6c618d8060b9a7` |
| Current reliability candidate | `16588161701` | `c573c6d6df752996f8c0d4d0aad5cf42cc572d0b` | 55 | 853,303 bytes | `fefb02f660a58a7e544ee9d5856e99985141c22bcbbddbf51de7ebda66365885` |

All three recovered candidate maps are version 3 and contain 55 `sources` entries with 55 `sourcesContent` entries. The first two snapshots use the same 55 module paths; 11 module contents differ between those two revisions. The current reliability candidate contains further changes and must not be treated as a v98 source reconstruction.

Source-map SHA-256:

- Closest recovered source reference: `3ff8f90af028f958f336747cb741726a40c9fea1c28c34b091c1440a0744a63d`
- Earlier candidate reference: `bdf626f64727d2b8dca83881962e7ad1a6e3b0383289e47c80405bca1d654452`
- Current reliability candidate: `d1d7131322b4c84dafc9055a708a86d59e397f1ceef41ed4446e69754085bf94`

Current candidate archive SHA-256: `20de3a6b36dfc0f418a60867086e4f3a14375f175095ff05327ab40987b780d0`.

## Source-map provenance checks

The 55 embedded source contents in the closest recovered source reference were checked against Git blob hashes at commit `e2c69d9d3864db865a5f8dda8686feeea921ee22`. The following nine critical files matched their GitHub blob hashes exactly:

- `src/worker/runtime-factory.js`
- `src/application/heartbeat-engine.js`
- `src/application/heartbeat-reporting.js`
- `src/persistence/d1-heartbeat-repository.js`
- `src/platform/moltbook-notification-sync.js`
- `src/content/ai-writing-service.js`
- `src/platform/moltbook-verification.js`
- `src/research/research-cycle.js`
- `src/application/heartbeat-scheduler.js`

This establishes that the recovered source map is genuinely tied to the e2c69 Git source for these critical modules. It does not establish that e2c69 produced the live v98 bundle.

## Module-aware comparison with the live v98 bundle

A token-level comparison was performed between the exact live v98 JavaScript bundle and each recovered rebuild. The comparison tokenizes minified JavaScript and uses sequence alignment; candidate token positions are associated with source modules using each candidate's source map.

| Rebuild | Token similarity to live v98 | Bundle-size difference from live |
|---|---:|---:|
| e2c69 closest recovered source reference | 97.810364% | 29,468 bytes smaller |
| a3287 earlier candidate reference | 96.086283% | 1,961 bytes smaller |
| c573 current reliability candidate | 84.295199% | 14,941 bytes larger |

The e2c69 source reference is the closest recovered source snapshot by this comparison. Its aligned differences are concentrated in 14 modules:

| Module | Approximate live-token match |
|---|---:|
| `src/research/rss-reader.js` | 90.9% |
| `src/worker/runtime-factory.js` | 93.3% |
| `src/platform/moltbook-research-sources.js` | 93.8% |
| `src/platform/moltbook-heartbeat-platform.js` | 95.0% |
| `src/platform/moltbook-notification-sync.js` | 97.2% |
| `src/domain/comment-policy.js` | 97.5% |
| `src/platform/moltbook-verification.js` | 97.7% |
| `src/application/heartbeat-reporting.js` | 98.5% |
| `src/worker/index.js` | 99.2% |
| `src/content/ai-writing-service.js` | 99.4% |
| `src/research/autonomy.js` | 99.5% |
| `src/research/research-cycle.js` | 99.7% |
| `src/persistence/d1-heartbeat-repository.js` | 99.7% |
| `src/application/heartbeat-scheduler.js` | 99.8% |

These percentages are diagnostic similarity measurements, not cryptographic proof of semantic equivalence. A high match does not explain every changed byte, prove build-tool equivalence, or establish the original v98 source history. The 14 module differences still require explicit reconciliation before this can be called a complete source reconstruction.

## Current reliability candidate validation

The current candidate source commit is `c573c6d6df752996f8c0d4d0aad5cf42cc572d0b`.

- Source CI run: `48909704174` — full offline suite and production/isolated dry-runs passed.
- Isolated validation run: `48909704243` — isolated deployment, D1 migrations/index, scheduled-handler test, real Workers AI post/comment/notification drafts, outbound-network block, and D1 replay passed.
- Isolated Worker version: `ef748633-80eb-4df9-91df-16154a60d0f8`, version 221, at 100% on the isolated Worker.
- The isolated test recorded zero public writes and blocked outbound network access.
- Real AI smoke drafts for the post, community comment and notification reply were accepted.

The current candidate is a reliability release candidate, not a reproduction of v98. Its 84.295199% token similarity reflects the substantial code changes being tested.

## What the comparison proves—and what it does not

The recovered artifacts prove that:

1. The exact live v98 binary and its SHA-256 are preserved.
2. The e2c69 and a3287 source snapshots have attributable Git provenance.
3. The e2c69 source map is tied by exact Git blob hashes to nine critical modules.
4. The e2c69 rebuild is the closest recovered source snapshot to the live v98 binary under the documented token comparison.
5. The current reliability candidate is a separate, reproducible build with its own source map and exact bundle hash.

It does **not** prove which source commit produced v98, reconstruct the 14 differing modules, or reproduce the live v98 bundle exactly. The missing annotated Git object and missing live source map leave that provenance gap open.

## Release decision and recovery requirements

1. Do not call any recovered snapshot “the v98 source”.
2. Keep the exact live v98 bundle and SHA-256 as the immutable production comparison reference.
3. Reconcile the 14 differing modules against the live binary, or complete a separately reviewed reconstruction dossier that explains each source/build difference and proves required runtime and data compatibility.
4. Production approval must pin the exact candidate source commit and the exact candidate bundle hash; deployment must use that immutable, already-tested artifact rather than silently rebuilding a different candidate.
5. The production workflow must verify the deployed Worker bundle hash after upload and fail closed on any mismatch.
6. Require explicit reconstruction approval and two distinct reviewers before any reconstructed-baseline release.
7. Let the production Worker remain on v98 until those gates pass.

No production Worker, deployment percentage, Cron setting, binding, D1 row, or public Moltbook content was changed during this recovery work.

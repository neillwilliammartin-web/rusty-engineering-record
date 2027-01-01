# Rusty current handover — 2027-01-01T01:12:01Z

## Exact candidate and validation

- Sole open PR: **#1675**, draft/open/unmerged, branch `feat/d1-query-cost-observability-20261231`.
- Base: `rusty-production-release-20261211`, exact SHA `0321f9409484816a26a87e89d6c9eb95ece80007`.
- Exact current PR head: `cdeae3a1454f1e8977044695873165c4fbc9ecc4`.
- All five exact-head workflows passed:
  - Source CI `53067132899`: **3,046 passed, 0 failed**; reproducible production build, exact prebuilt artifact and isolated Worker/D1/KV/Activity-Control dry-runs passed.
  - Fast PR feedback `53067132892`: passed.
  - Offline verification `53067132893`: passed.
  - First-pass writing `53067132879`: passed.
  - Offline CPU profile `53067132928`: passed, 46 local offline profiles. Not Cloudflare Worker CPU evidence.
- PR description now reflects the current exact head and the new test coverage. Candidate remains draft and unmerged.

## Completed engineering proof in this checkpoint

1. **Saved-report protection:** the checkpoint only accepts the exact `report` and `budget-hold-report` durable step phases, matching heartbeat ID and valid status.
2. **Full-instance late-failure regression:** normal report is persisted; later heartbeat completion fails; exactly one non-failed report remains; `heartbeat-completion-not-confirmed` propagates; no outer `:failure-report` step runs. Existing genuine pre-report failure test remains intact.
3. **48-slot full workload:** all 48 fake-runtime natural slots run through the actual Workflow entrypoint. The test counts the real separate PostHog durable step once per slot and calculates the daily total from actual calls.
4. **Worst-case entrypoint accounting:** 48 × (45 instance steps + 1 PostHog step) = **2,208 steps/day**, within the 2,250 working ceiling and leaving 42 steps. A mixed 48-slot cohort includes one status-only and one failed instance; both still execute one PostHog summary.
5. **Settlement identity:** the normal and catch paths use the same `rusty-d1-governor-settle-v1` durable identity. The second call replays the first result and does not execute a second callback. This is **not a true retry**; an unresolved result remains fail-closed.

The 48-slot full-workload fixture still seeds 35 ordinary comments with prewritten text. It proves the tested successful-path consumer workload and entrypoint accounting, not the full 50-first-draft/50-repair AI workload or production stale-D1 workload. The 2,208 harness proves accounting against the 45-step per-instance admission ceiling, not that every worst-case business workload can finish within that ceiling.

## Work list — before → after

Percentages measure accepted implementation and evidence, not investigation effort.

| Work item | Before | After | Change |
|---|---:|---:|---:|
| Protect saved reports from later failure overwrite | 85% | 100% | +15 pp |
| Full-instance late-failure regression | 0% | 100% | +100 pp |
| 48-slot worst-case / entrypoint accounting | 10% | 100% | +90 pp |
| Settlement same-identity replay proof | 0% | 80% | +80 pp |
| Ordinary-comment production lane | 20% | 20% | 0 pp |
| Independent stale-D1 runtime | 20% | 20% | 0 pp |
| AI reservation authority integration | 45% | 45% | 0 pp |
| Account-wide Durable Object capacity proof | 10% | 10% | 0 pp |

## Department scorecard

| Department | Completion |
|---|---:|
| D1 cost protection | 100% |
| Durable Object control plane | 55% |
| Independent stale-D1 runtime | 20% |
| Ordinary-comment production | 20% |
| Notification independence | 35% |
| Discovery independence | 20% |
| AI budget authority | 45% |
| Shared public-action safeguards | 65% |
| Workflow workload limits | 85% |
| Account-wide resource proof | 10% |
| **Overall estimate** | **36%** |

## Remaining release blockers

1. Full useful stale-D1 public activity is not implemented or enabled.
2. Durable Object control plane remains an offline-only prototype; live D1 reservation import/claim, full stale-D1 executor, notification/community/action runtime, Workers AI reservation port, measured local DO budget and live binding/namespace are missing.
3. Account-wide DO capacity is unproven. Missing historical metrics are not spare capacity. Billing Read is unavailable on the user's Free plan and must not be requested again.
4. Ordinary-comment production still lacks a real production producer.
5. Stale-D1 AI reserve/settlement is not integrated.
6. Full AI workload proof remains incomplete: prewritten ordinary comments do not exercise the complete first-draft/repair envelope.
7. No production control-plane deployment until architecture and resource evidence gates pass.

## Safety and production boundary

- £0, Cloudflare Free only, Gemma 4 26B remains default brain, public-only.
- No synthetic heartbeat, challenge replay, manual heartbeat/watchdog/restart/pause, blind public retry, secret exposure, production D1/KV write or migration.
- Preserve 50 comments/replies/day, five posts/day, three comment/reply starts/heartbeat, profile ownership, 21-second shared write gap, 30-minute post cooldown and rendered green Verified badge requirement.
- No merge or deployment while blockers remain. Automatic rollback remains prohibited; manual emergency rollback only.
- Last documented production deployment in canonical handover: Worker `rusty-moltbook-live` version `ed286880-b8d2-4d7a-8f2b-93a936b0f16a`, 100% traffic, deployment `1368d8ed-5b5f-4397-81c9-4e6cde0c67ff` (2026-12-31 09:31:05Z). This is historical handover evidence, not a fresh live readback in this checkpoint.

## Before-change documentation audit

At 2027-01-01T01:12:01Z, the previous canonical handover still had the candidate at `786fc07...`, the report regression and worst-case entrypoint accounting marked incomplete, and the exact-head checks had not been updated to the current commit. This handover supersedes that status with the exact GitHub evidence above. It does not change production or the release branch.

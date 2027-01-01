# Rusty current handover — 2027-01-01T01:05:27Z

## Exact candidate checkpoint

- The sole open PR is **#1675**, draft/open/unmerged, branch `feat/d1-query-cost-observability-20261231`, based on `rusty-production-release-20261211` at `0321f9409484816a26a87e89d6c9eb95ece80007`.
- Exact current PR head: `786fc07ebc9c221760aee174c8f568378184301a`.
- Exact-head checks: **5/5 passed** — Rusty Source CI, Rusty fast PR feedback, offline CPU profile, offline verification regression, and first-pass writing regression. These are source/offline checks, not production CPU or live Moltbook acceptance.
- The latest source change narrows the persisted-report checkpoint to the exact `report` and `budget-hold-report` step phases, matching heartbeat ID and a valid status. It is committed at the exact PR head above.
- Full-instance regression for “normal report saved, then later completion/settlement fails” is **not yet added**. The existing genuine pre-report failure test must remain intact.
- Current PR description's validated-source-head paragraph is stale relative to the later source change; refresh it only after the full regression and exact-head validation are complete.

## Work list — before → after

Percentages are estimates of accepted work, not investigation effort. Each update records percentage-point change.

| Work item | Before | After | Change |
|---|---:|---:|---:|
| Protect saved reports from later failure overwrite | 70% | 85% | +15 pp |
| Full-instance late-failure regression | 0% | 0% | 0 pp |
| 48-slot worst-case / entrypoint accounting | 0% | 10% | +10 pp |
| Settlement retry / same durable identity proof | 0% | 0% | 0 pp |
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
| Workflow workload limits | 75% |
| Account-wide resource proof | 10% |
| **Overall estimate** | **35%** |

## Confirmed workload-accounting gap

- PostHog summary is a separate durable `step.do` in the Workflow entrypoint, outside the instance metered-step observer.
- Existing 48-slot test adds one PostHog step arithmetically; it does not execute 48 entrypoint summaries or prove mixed success/status-only/failure cases.
- 2,064 steps/day is the tested successful-path bound (42 envelope + one summary × 48), not a worst-case proof.
- 2,208 steps/day is the current admission design ceiling (45 instance steps + one summary × 48), not yet proven by a 48-slot entrypoint integration test.

## Release blockers

1. Full useful stale-D1 public activity is not implemented or enabled.
2. Durable Object control plane remains an offline-only prototype; live D1 reservation import/claim, stale-D1 executor, notification/community/action runtime, Workers AI reservation port, measured local DO budget and live binding/namespace are missing.
3. Account-wide DO capacity is unproven; missing historical metrics are not evidence of spare capacity. Billing Read remains unavailable on the user's Free plan and must not be requested again.
4. Ordinary-comment production still lacks a real production producer.
5. Stale-D1 AI reserve/settlement is not integrated.
6. No production control-plane deployment until the architecture and full workload are proven.

## Safety and production boundary

- £0, Cloudflare Free only, Gemma 4 26B remains default brain, public-only.
- No synthetic heartbeat, challenge replay, manual heartbeat/watchdog/restart/pause, blind public retry, secret exposure, D1/KV production write or migration.
- Preserve the 50 comments/replies per day, five posts per day, three comment/reply starts per heartbeat, profile ownership, 21-second shared write gap, 30-minute post cooldown, and rendered green Verified badge requirement.
- No merge or deployment while the blockers above remain. Automatic rollback remains prohibited; manual emergency rollback only.
- Last documented production deployment in canonical handover: Worker `rusty-moltbook-live` version `ed286880-b8d2-4d7a-8f2b-93a936b0f16a`, 100% traffic, deployment `1368d8ed-5b5f-4397-81c9-4e6cde0c67ff` (2026-12-31 09:31:05Z). This is historical handover evidence, not a fresh live readback in this checkpoint.

## Before-change documentation audit

At 2027-01-01T01:05:27Z, canonical `main` documents still pointed to 2026-12-31 09:36Z, said there were zero open PRs, and identified PR #1668/#1669 as the candidate. Current GitHub readback instead shows exactly one open PR, #1675, and the exact head/check state above. This handover corrects that stale coordination snapshot; it does not change production or the release branch.

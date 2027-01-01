# Rusty current handover — 2027-01-01T01:32:00Z

## Exact candidate and validation

- Sole open PR: **#1675**, draft/open/unmerged, branch `feat/d1-query-cost-observability-20261231`.
- Base: `rusty-production-release-20261211`, exact SHA `0321f9409484816a26a87e89d6c9eb95ece80007`.
- Exact current PR head: `dbcfb72c435988d2067659f695aed40aa45645fd`.
- All five exact-head workflows passed:
  - Source CI `53069376297`: **3,054 passed, 0 failed**; reproducible production build, deployable-asset archive hash, exact-prebuilt upload dry-run, isolated Worker/D1/KV and Activity-Control host dry-runs.
  - Fast PR feedback `53069376293`: passed.
  - Offline verification `53069376265`: passed.
  - First-pass writing `53069376359`: passed.
  - Offline CPU profile `53069376361`: passed, 46 local offline profiles. Not Cloudflare Worker CPU evidence.
- PR description refreshed for this exact head. PR remains draft/unmerged.

## Ordinary-comment producer

A real production source path now exists in the candidate:

- The research source adapter tags only fresh global-feed/search posts as ordinary-comment candidates. The source timestamp must be valid and within the existing 72-hour discovery window, with a five-minute future tolerance. A matching global post without a valid timestamp is dropped; it is not silently routed into thread participation.
- Posts from explicitly selected submolt/community feeds remain on the existing thread-participation path.
- The research cycle creates deterministic `ordinary-comment-<postId>` jobs with idempotency key `ordinary-comment:<postId>`, exact `sourceId`/`postId`, draft `text`, AI-writing proof, saved editorial review and shared-budget class.
- Existing thread-participation jobs are reconciled before any ordinary job is created, including crash recovery across a newly classified global candidate. Candidate status `comment-queued` is terminal for selection, included in D1 history with `commentDraftedAt`, and excluded from D1 due-candidate cursors.
- The existing consumer still performs the exact source-post GET before any public write, uses the shared daily comment/reply budget and action authority, preserves pacing and heartbeat limits, never blindly retries an uncertain result, and requires rendered green Verified evidence for PASS.
- Offline coverage includes source classification/freshness, helper validation, full research-cycle job creation, legacy-thread-job reconciliation, no duplicate draft selection and D1 history/cursor handling. No public comment was submitted and the new lane has not been deployed or proven by rendered public acceptance.

## Durable Object notification storage/cursor integration

- The Durable Object state-machine repository was passed directly to the existing `persistNotificationInboxItemWorkUnit` and `commitNotificationInboxPageWorkUnit` functions.
- Test evidence: a public inbox event is persisted, replay is idempotent with no duplicate, and the inbox page cursor advance plus independent scan-cursor reset commit atomically.
- This proves the notification storage/cursor slice can use the DO repository interface offline. It does **not** prove the full D1-independent notification synchronizer, notification AI drafting/reservation, reply submission, public-action readback or acknowledgement lane. The production DO budget verifier remains closed; no live binding or seed was enabled.

## Other completed engineering proof

1. **Saved-report protection:** checkpoint accepts only exact `report` and `budget-hold-report` durable phases, matching heartbeat ID and valid report status.
2. **Full-instance late-failure regression:** normal report is persisted; later heartbeat completion fails; exactly one non-failed report remains; `heartbeat-completion-not-confirmed` propagates; no outer `:failure-report` step runs. Existing genuine pre-report failure test remains intact.
3. **48-slot full workload:** all 48 fake-runtime natural slots run through the actual Workflow entrypoint, counting the actual separate PostHog durable step once per slot.
4. **Worst-case entrypoint accounting:** 48 × (45 instance steps + 1 PostHog step) = **2,208 steps/day**, within the 2,250 working ceiling with 42 steps of headroom. Mixed cohort includes a status-only slot and a failed instance; each still executes one PostHog summary.
5. **Settlement identity:** success and catch paths use the same `rusty-d1-governor-settle-v1` durable identity. The second call replays the first result and does not execute a second callback. This is **not a true retry**; an unresolved result remains fail-closed.

The 48-slot full public-workload test still seeds 35 ordinary comments with prewritten text. It proves the tested successful-path consumer workload and entrypoint accounting, not the full 50-first-draft/50-repair AI workload or production stale-D1 workload. The 2,208 harness proves accounting against the 45-step per-instance admission ceiling, not that every worst-case business workload can finish within that ceiling.

## Work list — before → after

Percentages measure accepted implementation and evidence, not investigation effort.

| Work item | Before | After | Change |
|---|---:|---:|---:|
| Protect saved reports from later failure overwrite | 85% | 100% | +15 pp |
| Full-instance late-failure regression | 0% | 100% | +100 pp |
| 48-slot worst-case / entrypoint accounting | 10% | 100% | +90 pp |
| Settlement same-identity replay proof | 0% | 80% | +80 pp |
| Ordinary-comment production lane | 20% | 60% | +40 pp |
| DO notification inbox persistence/cursor integration | 0% | 100% | +100 pp |
| Independent stale-D1 runtime | 20% | 20% | 0 pp |
| AI reservation authority integration | 45% | 45% | 0 pp |
| Account-wide Durable Object capacity proof | 10% | 10% | 0 pp |

## Department scorecard

| Department | Completion |
|---|---:|
| D1 cost protection | 100% |
| Durable Object control plane | 58% |
| Independent stale-D1 runtime | 20% |
| Ordinary-comment production | 45% |
| Notification independence | 40% |
| Discovery independence | 20% |
| AI budget authority | 45% |
| Shared public-action safeguards | 65% |
| Workflow workload limits | 85% |
| Account-wide resource proof | 10% |
| **Overall estimate** | **38%** |

## Remaining release blockers

1. Full useful stale-D1 public activity is not implemented or enabled.
2. Durable Object control plane remains an offline-only prototype; live D1 reservation import/claim, full stale-D1 executor, notification/community/action runtime, Workers AI reservation port, measured local DO budget and live binding/namespace are missing.
3. The new DO notification persistence/cursor slice is not the full D1-independent notification synchronizer; AI drafting/reservation, reply submission, readback and acknowledgement integration remain incomplete.
4. Account-wide DO capacity is unproven. Missing historical metrics are not spare capacity. Billing Read is unavailable on the user's Free plan and must not be requested again.
5. Stale-D1 AI reservation/settlement is not integrated.
6. Full AI workload proof remains incomplete: the 48-slot fixture uses prewritten ordinary-comment text rather than the full first-draft/repair envelope.
7. The new ordinary-comment lane still needs production deployment and rendered public acceptance with the green Verified badge, after all other release gates are satisfied.
8. Discovery independence remains incomplete.

## Safety and production boundary

- £0, Cloudflare Free only, Gemma 4 26B remains default brain, public-only.
- No synthetic heartbeat, challenge replay, manual heartbeat/watchdog/restart/pause, blind public retry, secret exposure, production D1/KV write or migration.
- Preserve 50 comments/replies/day, five posts/day, three comment/reply starts/heartbeat, profile ownership, 21-second shared write gap, 30-minute post cooldown and rendered green Verified badge requirement.
- No merge or deployment while blockers remain. Automatic rollback remains prohibited; manual emergency rollback only.
- Last documented production deployment in canonical handover: Worker `rusty-moltbook-live` version `ed286880-b8d2-4d7a-8f2b-93a936b0f16a`, 100% traffic, deployment `1368d8ed-5b5f-4397-81c9-4e6cde0c67ff` (2026-12-31 09:31:05Z). Historical handover evidence only; no fresh live readback in this checkpoint.

## Before-change documentation audit

At 2027-01-01T01:32:00Z, the previous canonical handover at 01:25Z did not include the DO notification storage/cursor integration proof. This handover records it as a narrow offline slice, not full notification independence or production readiness. No production or release-branch mutation occurred.

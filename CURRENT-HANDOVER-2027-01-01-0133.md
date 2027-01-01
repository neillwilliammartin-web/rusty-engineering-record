# Rusty current handover — 2027-01-01T01:33:00Z

## Exact candidate and validation

- Sole open PR: **#1675**, draft/open/unmerged, branch `feat/d1-query-cost-observability-20261231`.
- Base: `rusty-production-release-20261211`, exact SHA `0321f9409484816a26a87e89d6c9eb95ece80007`.
- Exact current PR head: `dbcfb72c435988d2067659f695aed40aa45645fd`.
- Exactly one open PR was read back; no competing candidate.
- All five required exact-head workflows passed:
  - Rusty Source CI: **3,054 passed, 0 failed**; reproducible production build, deployable-asset archive hash, exact-prebuilt upload dry-run, isolated Worker/D1/KV and Activity-Control host dry-runs.
  - Rusty fast PR feedback: passed.
  - Offline verification regression: passed.
  - First-pass writing regression: passed.
  - Offline candidate CPU profile: passed, 46 local offline profiles. This is not Cloudflare Worker CPU evidence.
- PR description refreshed with exact-head checks, scope, work-list before/after percentages and department scorecard.
- No merge, deployment or production action.

## Ordinary-comment producer and AI budget lane

A normal-D1 production source path now exists in the candidate:

- The research source adapter marks only fresh global-feed/search posts as ordinary-comment candidates. The timestamp must be valid and within the existing 72-hour discovery window, allowing at most five minutes in the future. Global posts without valid timestamps are dropped rather than falling through into thread participation.
- Posts from explicitly selected submolt/community feeds remain on the existing thread-participation path.
- The research cycle creates deterministic `ordinary-comment-<postId>` jobs with idempotency key `ordinary-comment:<postId>`, exact source/post ID, text, AI-writing proof, saved editorial review and the shared-budget class.
- Global ordinary-comment drafts keep the specialised first-discussion prompt and Gemma 4 26B model, but their Neuron reservation is charged to `aiCommunityComments` (the 23-call ordinary community-comment workload lane). Community-source thread-participation drafts remain in `aiInitialDiscussionComments` (the 10-call initial-discussion lane). An integration test checks the split.
- Candidate provenance and job identity survive wake/replay. An existing thread-participation job is reconciled before any ordinary job is created; no second AI draft is needed. `comment-queued` is terminal for selection, retained in bounded D1 history with `commentDraftedAt`, and excluded from due-candidate cursors.
- The existing consumer performs the exact source-post GET only after shared 50/day budget and profile-pacing checks, but before intent persistence/submission. A full-cap test proves the blocked job spends zero source-post GETs and zero public writes.
- Offline coverage includes freshness/source classification, helper validation, full research-cycle job creation, AI budget bucket mapping, saved-job recovery, D1 history/cursor behavior, and public source-read ordering.
- No public comment was submitted; this producer is not deployed or proven by rendered public acceptance.

## D1-to-DO community reservation seed adapter

- A read-only adapter reads the bounded D1 community reservation window into the Activity-Control seed shape.
- It imports only settled reservations; pending and uncertain reservations are exposed separately so the existing seed gate rejects unresolved public actions.
- Duplicate idempotency keys, mismatched dates, invalid settlement timestamps and overflow are rejected.
- The UTC day validator was corrected to use the same single-escaped date regex as the existing D1 community-budget validator.
- This is an offline adapter proof only. It is not wired to a live Durable Object binding or Worker seed/claim path.

## Durable Object notification inbox/cursor proof

- The Durable Object state-machine repository was passed to the existing `persistNotificationInboxItemWorkUnit` and `commitNotificationInboxPageWorkUnit` functions.
- An inbox event persists, replay is idempotent without a duplicate, and page-cursor advance plus scan-cursor reset commit atomically.
- This is an offline storage/cursor slice only. It does not prove the full D1-independent notification synchronizer, AI drafting/reservation, reply submission, public-action readback or acknowledgement lane. No live binding/seed was enabled.

## Other completed engineering proof

1. **Saved-report protection:** checkpoint accepts only exact `report` and `budget-hold-report` durable phases, matching heartbeat ID and valid report status.
2. **Full-instance late-failure regression:** normal report persists; later heartbeat completion fails; exactly one non-failed report remains; original `heartbeat-completion-not-confirmed` propagates; outer `:failure-report` is not invoked. Existing genuine pre-report failure test remains intact.
3. **48-slot full workload:** all 48 fake-runtime natural slots run through the actual Workflow entrypoint, counting the actual separate PostHog durable step once per slot.
4. **Worst-case entrypoint accounting:** 48 × (45 instance durable steps + 1 PostHog step) = **2,208 steps/day**, within the 2,250 working ceiling with 42 steps of headroom. Mixed status-only and failed slots each still execute one PostHog summary.
5. **Settlement identity:** success and catch paths use the same `rusty-d1-governor-settle-v1` durable identity. The second call replays the first result and does not execute a second callback. This is **not a true retry**; a genuinely distinct second settlement attempt remains unimplemented, and unresolved results stay fail-closed.

The 48-slot full public-workload fixture still seeds 35 ordinary comments with prewritten text. It proves the tested successful-path consumer workload and entrypoint accounting, not the complete 50-first-draft/50-repair AI workload or production stale-D1 workload. The 2,208 harness proves accounting against the 45-step per-instance admission ceiling, not that every worst-case business workload can finish within that ceiling.

## Work list — before → after

Percentages measure accepted implementation and evidence for the named item, not investigation effort. No increase is claimed for investigation alone.

| Work item | Before | After | Change |
|---|---:|---:|---:|
| Protect saved reports from later failure overwrite | 85% | 100% | +15 pp |
| Full-instance late-failure regression | 0% | 100% | +100 pp |
| 48-slot worst-case / entrypoint accounting | 10% | 100% | +90 pp |
| Settlement same-identity replay / fail-closed proof | 0% | 100% | +100 pp |
| A genuinely distinct second settlement attempt | 0% | 0% | 0 pp |
| D1-backed ordinary-comment producer | 20% | 60% | +40 pp |
| Ordinary-comment AI budget-lane mapping | 0% | 100% | +100 pp |
| Read-only D1-to-DO community reservation seed adapter | 0% | 70% | +70 pp |
| Offline DO notification inbox/cursor integration proof | 0% | 100% | +100 pp |
| Independent stale-D1 public runtime | 20% | 20% | 0 pp |
| Stale-D1 AI reservation authority | 45% | 45% | 0 pp |
| Account-wide Durable Object headroom proof | 10% | 10% | 0 pp |

## Department scorecard

| Department | Completion |
|---|---:|
| D1 cost protection | 100% |
| Durable Object control plane | 60% |
| Independent stale-D1 runtime | 20% |
| Ordinary-comment production | 45% |
| Notification independence | 40% |
| Discovery independence | 20% |
| AI budget authority | 45% |
| Shared public-action safeguards | 65% |
| Workflow workload limits | 85% |
| Account-wide resource proof | 10% |
| **Overall estimate** | **38%** |

The overall estimate remains low because the new producer, seed adapter and notification storage/cursor proof are not yet integrated into a complete D1-independent runtime.

## Remaining release blockers

1. Full useful stale-D1 public activity is not implemented or enabled.
2. Durable Object control plane remains an offline-only prototype; live D1 reservation import/claim, complete stale-D1 executor, notification/community/action runtime, Workers AI reservation port, measured local DO budget and live binding/namespace are missing.
3. The notification storage/cursor proof is not the full D1-independent synchronizer; AI drafting/reservation, reply submission, readback and acknowledgement integration remain incomplete.
4. Account-wide DO capacity is unproven. Missing historical metrics are not spare capacity. Billing Read is unavailable on the user's Free plan and must not be requested again.
5. Stale-D1 AI reservation/settlement is not integrated.
6. Full AI workload proof remains incomplete: the 48-slot fixture uses prewritten ordinary-comment text rather than the full first-draft/repair envelope.
7. Ordinary-comment lane still needs deployment and rendered public acceptance with the green Verified badge, after all other release gates are satisfied.
8. Discovery independence remains incomplete.
9. A genuinely distinct settlement retry has not been implemented; current same-identity replay is fail-closed and is not misrepresented as a retry.

## Safety and production boundary

- £0, Cloudflare Free only. Gemma 4 26B remains Rusty's default writing brain; no model switch.
- Public-only; no DMs. Preserve 50 published comments/replies/day across both profiles, five original posts/day, three comment/reply starts per heartbeat, profile ownership, 21-second shared write gap and 30-minute post cooldown.
- Natural heartbeat schedule remains :15 and :45 UTC. No synthetic heartbeat, challenge replay, manual heartbeat/watchdog/restart/pause, blind public retry or manual live Worker experiment.
- Green rendered Moltbook Verified badge is required for PASS; API readback alone is insufficient. Uncertain replies remain quarantined.
- Firecrawl remains capped at 1,000 free credits/month; PostHog remains one content-free summary request per heartbeat with no retries.
- No production D1/KV write or migration, no secret exposure, no paid service, no merge or deployment while blockers remain. Automatic rollback remains prohibited; manual emergency rollback only.
- All nine inventoried Durable Object namespaces remain protected as Rusty-related or Rusty testing/recovery/preview. Do not delete any without conclusive ownership evidence.
- Barry Onions remains untouched.

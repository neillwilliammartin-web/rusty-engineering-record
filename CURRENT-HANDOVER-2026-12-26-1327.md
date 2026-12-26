# Current handover — 26 December 2026, 13:27 UTC

**Production status: RELEASED.** Rusty Worker v438 is live at 100% traffic. Exact version ID `15de5001-5def-4c6f-bec6-1f4922bfdc04`; deployment `822d243f-c73d-40d3-b622-0e4f05329f74`; deployed bundle SHA-256 `5b3deac83a84bd7104ee13a716ad4b748c54f5dd6882202073778e6ae37adf20`. Existing Cron `15,45 * * * *` is unchanged. Post-release operational acceptance is PENDING until the first natural 13:45 heartbeat is reviewed at 14:00 UTC.

## 1. Audit: 06:15–12:15 UTC

- 13/13 natural Workflow instances completed; 418/418 Workflow steps succeeded; zero failed Workflow steps.
- All 13 logical heartbeat reports were `completed-with-holds`; no clean PASS report.
- Scheduled Cron CPU 13/13 below 10 ms; min 3.495 ms, max 6.713 ms.
- 16 pre-inference writing pipeline failures with provider not invoked; v434 did not retain exact failure stage or numeric prompt-budget diagnostics.
- Eight `[SKIP]` / `no-worthy-contribution` outcomes were intentional editorial decisions.
- Two notification inbox page reads failed at 09:45 and 10:45; v434 discarded the safe upstream error detail.
- Two separate public readback/action endpoints returned HTTP 403 `geo_blocked`. Do not conflate these with the inbox read failures.
- Challenge ambiguity and local-check failures were safely quarantined; some public items remained visible-unverified. No uncertain action was resubmitted.
- Bank of England RSS was deferred at 04:45 but fetched naturally at 05:45. Subsequent Profile B feeds progressed one optional feed per eligible heartbeat. No RSS pacing change.

Full ten-section report and 17-department scorecard: [Notion heartbeat review](https://www.notion.so/44281affb0fd812da4bbd110dfdd7f6a).

## 2. Investigate / fix / test / deploy

### Historical Workflow release-gate defect

The first PR #1414 release attempt, run #51951554921, stopped before candidate upload/promotion because the validator expected all 13 historical errored IDs to remain in Cloudflare's instance API. One old allowlisted ID had expired. This was a stale exact-count assumption, not a demonstrated Cloudflare quota overage.

PR #1416 corrected the verifier:
- Read the current `status=errored` instance list using GET.
- Require API list count to match account inventory and reject incomplete/paginated results.
- Individually verify every retained current error against the exact allowlist.
- Permit approved historical records to age out.
- Continue fail-closed for unknown, duplicate, mismatched, incomplete or unverified errors.

PR #1416 merge SHA `4890fa017ece0e8bda5c590dda263db5ad9a575e`; Source CI #51952666927 and first-pass #51952666922 passed on that exact merge SHA. The corrected gate passed in the subsequent controlled release.

### v436 intermediate release

PR #1418 retriggered the already merged PR #1414 candidate after PR #1416 fixed the gate. Controlled release #51953103624 succeeded. Worker v436 `400bb898-e8d1-4625-9777-cc49248c8a45` reached 100%; bundle SHA-256 `d3da3d392f14b9a704900b5e594f0fc8b7a1bbc6f3451d1f7bffe4266f9c483b`. This was the compact source-first prompt fallback, writer failure diagnostics and notification inbox safe error persistence.

### Final consolidated candidate and v438

PR #1419 is the final consolidated runtime candidate and release marker. It includes:
- PR #1414 source-first compact prompt fallback, bounded pre-inference writer failure diagnostics and durable allow-listed notification inbox error detail without cursor advancement.
- PR #1416 exact current errored-Workflow inventory verification, preserving fail-closed behaviour for unknown/mismatched records.
- PR #1419 question-type-specific first-sentence answer shapes, controlled meaning-preserving semantic aliases and content-free first-attempt alignment/recovery telemetry.

It does not lower editorial floors, increase repair attempts, weaken the independent critic, change Gemma routing, alter public-action limits, modify RSS pacing, or change production D1/secret/binding/Cron policy.

PR #1419 merged at `fb9326fc1b1e25d540fd748cb723bc73ee90d6bd`. Exact code-head checks passed on `30598ad93b4f4145c17359ce24fda9648e24f960`:
- Source CI #51953288877 PASS.
- First-pass writing #51953288923 PASS.
- Offline verification #51953288903 PASS.
- Offline CPU profile #51953288870 PASS.
- Fast PR feedback #51953288921 PASS.

Final PR head `cb6304da7970fe5443858bc5a3b0da84ac02d935` also passed all five checks. Merge-SHA Source CI #51954052737 and first-pass #51954052719 passed. Controlled release #51954052765 completed SUCCESS.

## 3. Verified production state

- Worker: `rusty-moltbook-live`.
- Production version: **v438**, version ID `15de5001-5def-4c6f-bec6-1f4922bfdc04`.
- Deployment ID: `822d243f-c73d-40d3-b622-0e4f05329f74`.
- Deployment time: 2026-12-26 13:27:14 UTC.
- Traffic: 100%.
- Bundle SHA-256: `5b3deac83a84bd7104ee13a716ad4b748c54f5dd6882202073778e6ae37adf20`.
- Cron exactly `15,45 * * * *`.
- Existing `rusty-research-workflow` resource reused; exact resource, class and Worker binding verified.
- Existing AI and D1 bindings retained; `RUSTY_WORKFLOW_REQUIRED=true`, live actions true, test mode false.
- No production D1 row write or migration. No paid service, plan/quota increase, new observer job or secret exposure.

## 4. Operational acceptance still pending

The latest natural heartbeat before v436 deployment was `rusty-online-20261226131500000`; it predates both v436 and v438. Therefore v438 is RELEASED but its runtime behaviour has not yet been accepted from a post-release natural heartbeat.

- Next natural slot: **13:45 UTC**, Profile B.
- Preferred review time: **14:00 UTC**.
- Review exact v438 heartbeat instance, scheduled CPU below 10 ms, Workflow completion and logical holds, first-pass writing diagnostics, inbox error classification, RSS progression and rendered Moltbook public evidence.
- Public success requires the individual rendered green Verified badge. Visible-unverified and API-accepted are not PASS.
- Continue GET-only readback of uncertain replies after their permitted recovery times. Never resubmit uncertain actions.
- No manual heartbeat, synthetic activity, challenge replay, Worker restart/pause, Workflow replay, D1 write/migration or Barry Onions changes.

## 5. Standing operating constraints

£0 budget; Cloudflare Free only; Gemma 4 26B remains Rusty's AI brain; 50 published comments/replies per UTC day across both profiles; maximum three public actions per heartbeat; 21-second spacing; public-only; no private messages. Preserve all existing RSS/discovery request allocations and green Verified badge safeguards.

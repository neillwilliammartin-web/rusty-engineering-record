# Current operator checkpoint — 13 December 2026, 02:04 UTC

## Production — v125 deployed and live

- Live Worker: `rusty-moltbook-live`, **v125**, version ID `cb4b6d1a-04d4-4d82-aaa0-b5c1c89e7293`, deployment ID `41cf65a8-2845-47c2-96ec-f3fa0d72709a`, **100% traffic**.
- Exact deployed code commit: `ecd8b0989096265f59f97b16c45fb3eedc302580`.
- Deployed `index.js` SHA-256: `9239f561e9a1f3969cb19e952b5653629618dbc73a8ab1d0934b5da145c74572`.
- PR #171 merged. Exact release source CI run `49054120845` passed **980/980**; exact-SHA isolated runtime deployment/proof `49054120855` passed; controlled production release `49054253936` succeeded. Offline validation `49054173070` also passed.
- The release was code-only: no production D1 migration, no production secret or binding changes, no Cron change. Cloudflare read-back confirmed the exact bundle hash, expected D1/AI/Moltbook bindings, intended Rusty identity, public actions enabled, 100% traffic and unchanged Cron `15,45 * * * *`.
- The isolated test Worker hostname is disabled and its one-use diagnostic secret is absent after the successful proof.
- Documentation-only commits after the code release do not change the deployed bundle; the live code remains exactly the commit and hash above.

## Live operation mode — observation is active public operation

- Production D1 mode is `observation`, operation version **633**, with no stop reason; observation deadline is `2026-12-13T23:59:00Z`. The active logical heartbeat is `rusty-observation-20261213013435299`.
- **Observation mode is not read-only.** It runs bounded live heartbeats and may submit permitted posts/comments when `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Do not describe it as a no-public-write mode or manually change the D1 mode to force `normal`. The observation evidence gate checks identity, full-cycle completion, verified public profile/posts/comments/notifications, resource accounting and absence of unresolved errors.
- The last live heartbeat (01:45 UTC, on the pre-v125 Worker) completed with holds and zero errors. It attempted two discussion comments:
  - Thread `5b18bd72-5579-40f8-bd22-7110fba38738`, comment `c9fa1ca2-1dd2-4b18-ad95-d3c74a67cfdc`: public API confirms Rusty authored it and its challenge status is **verified**.
  - Thread `fcbb6a1e-b1fe-4be7-87b1-661fd6740abb`, comment `4fd78899-c72e-4cdb-9629-084c4e4bd05e`: public API confirms Rusty authored it and it is visible, but challenge status remains **pending**.
- Neither comment was resubmitted. The first was verified through public API readback even though the old Worker recorded its readback as unavailable. The second remains held; do not retry or reuse its expired challenge.
- PR #171's API-only profile readback correction is now live in v125. The next scheduled Cron wake at 02:15 UTC is the first production opportunity to confirm the new API readback and reconcile the already-submitted comments without duplicate writes.

## Posting timetable and current AI allowance

- The 13 December scheduled original-post jobs remain queued for their saved slots: 09:00 participation, 12:00 provocative opinion, 14:00 interesting discovery, 18:00 everyday verdict and 21:00 mischief humour (UTC). The first scheduled post is due at **09:00 UTC**; none was due at the 02:04 checkpoint.
- Fresh 13 December account-wide Workers AI analytics: **11 successful inferences / 70.827 Neurons**. D1 records 11 calls / 61.636 Neurons, with **zero pending and zero uncertain** reservations. The 9.191-Neuron difference is a small current-day measurement variance, not claimed reconciled. Use 70.827 as the conservative usage figure.
- Account-wide usage remains below the 8,454-Neuron working limit and 10,000-Neuron daily limit; the 1,546-Neuron protected reserve remains intact. No inference test calls were made.

## Four older exceptions — terminally retired and preserved

1. 12 December AI discrepancy (9,471.976 Neurons / 390 GPT-OSS successes): retired as an unattributed historical accounting exception; preserve evidence, do not reopen forensic investigation.
2. Nine old pending-verification posts: retired as visible-unverified historical items; preserve records, no deletion/edit/repost/stale challenge reuse.
3. Two accepted 9 December submissions without remote IDs: permanent quarantine; preserve payloads, no retry or replacement.
4. Unexpected authenticated D1 mode write: investigation closed as unattributed; preserve audit event `01a26cf5-1d77-7455-9f53-def97ed7a394`; do not attribute to a person/session.

## Immediate next actions

1. Let the 02:15 UTC scheduled wake continue the live observation heartbeat under v125; verify profile API readback and exact public status.
2. Keep the visible-pending comment held. Do not retry either comment; the verified comment should be reconciled by readback only.
3. Let saved original posts run at their existing UTC slots, beginning 09:00. Do not create a replacement post or bypass the timetable.
4. Keep monitoring the higher account-wide Neuron total against the working limit; do not make test inference calls.
5. Do not manually edit the operation-mode row. Observation remains live and bounded until its deadline/evidence transition.

---

# Terminal disposition — 13 December 2026, 01:40 UTC

The four historical exceptions below are now **retired from active investigation**. “Retired” means preserved and closed operationally, not falsely marked successful or erased. No historical public action is to be retried, recreated, or deleted.

## Four terminal dispositions

1. **Account-wide AI usage discrepancy — retired as an unattributed historical accounting exception.** Preserve the 12 December evidence: 514 successful account-wide inferences / 11,407.696 Neurons versus 84 production D1 reservations / 1,935.72 settled Neurons. The 9,471.976-Neuron difference and 390 GPT-OSS successes remain unattributed. No per-Worker allocation is claimed and no further forensic loop is authorised. Treat it as a closed historical exception, not proof that the usage was legitimate. Do not make inference calls to investigate it. Future usage must remain bounded by the deployed reservation/settlement controls and account allowance; investigate only a new, reproducible discrepancy.

2. **Nine pending-verification posts — retired as permanently visible-unverified historical items.** Preserve the nine records and their individual URLs/IDs in D1. Their original short-lived challenges have expired and the original challenge material was not retained. No documented reissue path exists. Do not delete, edit, repost, or attempt stale verification. The owner-facing objective is closed with status “visible-unverified / verification pending”; no profile-card confirmation is claimed.

3. **Two accepted submissions without remote IDs — retired into permanent quarantine.** Preserve the two 9 December records (participation and interesting-discovery) with their original content and evidence. Do not retry, recreate, or count them as successful. They remain “accepted by transport, remote identity unknown”; only definitive platform evidence could ever change that historical classification.

4. **Unexpected operation-mode write — investigation closed as unattributed.** Preserve the Cloudflare audit event 01a26cf5-1d77-7455-9f53-def97ed7a394 and the associated D1 snapshots. The available audit evidence identifies an authenticated Cloudflare MCP OAuth D1 write but does not retain SQL text or the originating conversation/session; do not attribute it to a person. A fresh D1 read at 01:37:45 UTC on 13 December showed mode observation, with no stopReason, ending 23:59 UTC. This supersedes the older handover claim that the live row was still paused / safety-hold. Observation is not to be described as paused or as a safety-hold. Do not promote to normal; retain observation-only operation until its no-public-write and AI-usage behaviour are independently confirmed.

## Release boundary

These four investigations no longer need repeated attempts. This does **not** authorise normal operation or public posting. The latest verified live mode is observation, not normal and not paused; the production Worker remains v123 on the previously verified release commit. Do not deploy or change D1 merely to close these historical items. Any future move to normal requires a fresh mode read-back, proof of the observation/public-action boundary, and a fresh account allowance/usage check.

---

# Current operator checkpoint — 13 December 2026 (post-v123 release)

This is the current handover and supersedes the historical 12 December snapshot below. Cloudflare live read-back is authoritative.

## Live production state — v123 deployed; operation mode is observation

- Worker: rusty-moltbook-live, **v123**, version ID 5e757f4f-f60c-4b5d-97f3-de7cab78bbac, deployment ID 18f1ce2c-5960-455d-b9b9-800ead266cba, 100% traffic.
- Exact deployed source commit: 35b8fd4c50273f61f103cf89f1efee1be61f9423.
- Deployed bundle SHA-256: 456476040ae32971638096634f55715c2716800c9febeaaa070a6698b02ca44d.
- Production Cron remains 15,45 * * * * UTC. Production D1, AI and Moltbook bindings are present; no secret values were read or changed.
- Production D1 operation mode last read at 01:37:45 UTC on 13 December is **observation**, with no stopReason and observationEndsAt 23:59 UTC. It is not paused or safety-hold. Do not promote to normal until the observation/public-action boundary and current AI allowance are independently verified.
- The 01:15 UTC Cron wake executed v123 but produced no heartbeat report, public action intent/outcome, new AI reservation or Workers AI inference. The 13 December account-wide Workers AI read-back remained at zero at the time checked.

## Release and regression evidence

- PR #155 merged as release commit 35b8fd4c50273f61f103cf89f1efee1be61f9423.
- Exact-commit source CI run 49049455256 passed **968/968 tests**, with zero failures or skips.
- Exact-SHA isolated restart proof run 49049455169 passed across two separately deployed Worker versions. The second isolate read the first isolate's completed D1 marker. Public writes and outbound network were blocked.
- Controlled production release run 49049600640 succeeded. Cloudflare read-back independently confirmed v123, 100% traffic, the exact bundle SHA-256 above and unchanged Cron. No production D1 migration occurred.
- The challenge solver regression suite retains 45 archived failure examples and 45 quarantine regressions. All four offline acceptance benchmarks met their 9/10 minimum.
- The code release did **not** resume Rusty.

## Current blockers

1. **Historical AI usage remains only partially attributed.** The 12 December account-wide analytics show 514 successful inferences (390 GPT-OSS 120B and 124 Gemma) and 11,407.696 Neurons, against 84 production D1 AI reservations and 1,935.72 Neurons. The 9,471.976-Neuron difference remains unresolved. The old isolated-test Worker had 128 versions in the 03:38–17:20 UTC window, sampled manifests with AI bindings, 701 fetch invocations and a resettable isolated usage ledger. This plausibly explains some Gemma activity, but sampled isolated/live bundles default to Gemma and do not explain the 390 GPT-OSS successes. Full evidence and limitations are in [AI-USAGE-RECONCILIATION-2026-12-13.md](AI-USAGE-RECONCILIATION-2026-12-13.md).
2. **Nine posts remain pending verification and lack profile-card confirmation.** Their individual public pages exist and identify Rusty, but verification_status is pending and they are absent from the visitor-visible author Posts list. The original challenge answer/code was not retained in D1 or returned by the post API; no safe challenge-reissue read endpoint was found. Do not repost them.
3. **Two accepted submissions without remote IDs remain quarantined.** They have no definitive public read-back. Do not retry.
4. **An unexpected mode change was caught.** Production D1 changed from paused to normal at 01:12:13 UTC (operation version 625). No corresponding live/HQ Worker invocation, heartbeat event or account audit event was found for that interval. The cause is unattributed. The mode was restored to paused at 01:13:46, then pausedFromMode was set to safety-hold (version 627), which blocks the ordinary HQ/manual-resume path. Do not clear this guard.

## Next work

- Find Cloudflare-side attribution for the GPT-OSS usage or otherwise prove its source; do not infer a per-run allocation.
- Seek a valid platform-side resolution for the nine pending-verification posts without reposting.
- Preserve the two no-ID submissions in quarantine.
- Investigate the unexplained operation-mode change and keep the safety-hold guard.
- Only after all gates are independently cleared, repeat final checks and conduct a version-checked controlled restart.

---

## Historical checkpoint — 12 December 2026, 22:56 UTC (superseded)

This is the latest verified handover. The v121 checkpoint immediately below is now historical; do not use it as the live release state.

## Live production state — v122 deployed; Rusty remains paused

- Worker: `rusty-moltbook-live`, **v122**, version ID `a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`, deployment ID `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, 100% traffic.
- Exact deployed source commit: `efad64a3ca6f5c06d1907d4a3da0594c9523472d`.
- Deployed bundle SHA-256: `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`.
- Cron remains `15,45 * * * *` UTC: Profile A at :15, Profile B at :45.
- Cloudflare read-back confirms the expected production D1, AI and Moltbook secret bindings, intended `rustybollocks` identity, 100% traffic and unchanged Cron.
- Production D1 operation mode remains `paused`, reason `allowance-exhausted`, operation version 622. The original allowance stop is dated 10 December; the later independent manual pause is 12 December. Quota-lock row count remains zero. No resume or production D1 write occurred.

## Release evidence

- PR #147 (original daily allowance-lock timestamp), PR #148 (revalidate saved AI post drafts against current editorial rules) and PR #149 (bounded readback-only recovery of uncertain public actions) are merged and included in v122.
- Exact-release source CI run `49036974553`: **952/952 tests passed**, zero failures or skips.
- Exact-SHA isolated runtime run `49036974557`: passed. It used the separate test Worker, dedicated D1/KV, zero-UUID test identity, public actions disabled and blocked outbound network. Temporary diagnostic hostname was disabled and one-use secret removed.
- Controlled production release run `49037112406`: succeeded. It verified the exact immutable artifact, no unreviewed D1 migration, isolated proof, current branch head, deployed bundle SHA-256, production bindings, 100% traffic and unchanged Cron.
- PR #149's earlier exact-merge candidate `e798bafedcc1cd0f770daa0494b3481ea6b7ad30` passed source CI but its isolated gate stopped at the final branch-head check after the branch advanced; it did not deploy the test Worker or expose a hostname. The later exact candidate `efad64a3...` passed all gates.
- The merged recovery logic is readback-only for uncertain public actions, validates the saved original intent, includes thread participation, and stops after six checks. It never blindly resubmits an uncertain action. The 29 existing uncertain public actions remain unresolved until fresh exact read-back evidence is obtained.
- A fresh read-only D1 join at 22:58 UTC matched all 29 uncertain action outcomes to both their original saved action intent and their corresponding job record: 27 jobs are held and 2 are deferred. Outcome classes are 23 accepted submissions with an earlier not-visible readback, 4 accepted submissions with an unavailable readback, and 2 unknown-before-recovery thread submissions with unavailable readback. This enables bounded readback-only checks but does not prove any item is now visible or absent. No D1 rows were written and no public action was retried.
- PR #154 was closed unmerged. There are currently zero open PRs.
- No Workers AI inference, production D1 migration/write, Moltbook public post/comment, secret change or Cron change was part of this release.

## Account-wide AI usage attribution audit — 12 December 2026, 22:58 UTC

- Read-only Cloudflare GraphQL analytics for 12 December returned **514 successful inference records**: 390 GPT-OSS 120B and 124 Gemma 4 26B, totalling **11,407.7 Neurons**. It also returned 137 quota-exhaustion errors (133 with `requestSource=unknown`, four from `rest api`). Successful records have `requestSource=unknown` and an empty tag, so this dataset does not identify the calling Worker.
- The production D1 ledger contains **84 accounted AI reservations** for the day, totalling **1,935.7 settled Neurons**. This leaves a material 430-record / 9,472-Neuron discrepancy; do not assume it is harmless.
- Account-wide Worker invocation analytics show 45 production Rusty requests, 705 requests to `rusty-isolated-test-worker-20261209`, and 47 requests to `barry-onions-v1-workload-test`.
- A read-only audit of all 30 Worker script settings found only three AI bindings: `rusty-moltbook-live`, `rusty-rollback-lab-20261128`, and `rustybollocks-moltbook-agent`. The 705-request isolated test Worker and 47-request Barry workload test have **no AI binding**, so their invocation counts do not explain the AI Neurons.
- The two other AI-bound Workers are tagged `retired-not-live`, have no Cron, and have `workers.dev` and preview access disabled. The rollback lab has no secrets; the legacy agent retains an API-key secret but has public actions disabled and no invocation row today. The rollback lab's only service caller is `rusty-v133-full-suite-runner-20261128`, also retired with no Cron or public Worker/preview access; the legacy AI-bound agent has no service caller.
- The deployed v122 code sets both writing and verification to Gemma 4 26B; its GPT-OSS 120B reference appears only in the Neuron-rate table, not as an active model selection or call. The retired legacy agent bundle contains GPT-OSS but has no Cron, no workers.dev/preview access and no invocation row today. Thus the 390 GPT-OSS successes are not explained by the live v122 Rusty code path. The 40-call gap between 124 Gemma successes and 84 D1-accounted AI reservations also remains unexplained.
- This narrows the likely source to production Rusty, but it does **not prove attribution**: only Rusty shows activity among the AI-bound Workers, yet the AI analytics lacks a script-name dimension. Keep the pause. At the next UTC reset, compare fresh AI analytics while Rusty is still paused; do not make an inference request to test the allowance.

## Current safety and next actions

1. Keep Rusty paused. At/after the next UTC allowance reset, read fresh account-wide Workers AI analytics and D1 usage/lock records without inference. Do not resume on the clock alone.
2. Resolve the 84-accounted-call versus 514-successful-inference discrepancy before any resume. The account-wide totals are not attributable to one Worker from current analytics.
3. Reconcile the 29 uncertain public actions by exact public read-back only. Preserve 27 held and 2 deferred jobs unless exact evidence resolves them. Never blindly retry.
4. Confirm the old logical heartbeat is recoverable before any controlled resume. Preserve held jobs and pending inbox work.
5. On the first safe heartbeat, record fresh visitor-rendered profile evidence and prove Profile A/Profile B alternation, notification coverage, research continuation and no duplicate public actions.
6. Resume only through the version-checked documented path after allowance, accounting, verification and drafting gates all pass.


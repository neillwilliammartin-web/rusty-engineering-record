## 19 December 2026 — Worker v311 consolidated reporting and Challenge Check release

PR #878 merged as `f2f70f750872a7cfb8d0496b861844230af824d9`. Cloudflare independently confirms `rusty-moltbook-live` v311, version `db28f8a5-0ee8-454c-afc6-959a1b12e17f`, deployment `898316f6-1fdf-4678-9019-14e301a6288d`, 100% traffic, bundle SHA-256 `0d11173fe55c58c6842eb847abdf62f6a1661a76132ab87a9d5b86bb6447040f`, production bindings and unchanged Cron `15,45 * * * *`.

The release corrects latest-report retrieval and the meaning of `completed-with-holds`, routes the Challenge Check through Gemma 4 26B first and GLM 4.7 Flash second, and adds evidence-led notification replies. Full Source CI passed 1,597/1,597 tests; first-pass writing regression, offline Challenge Check and controlled release gates passed. Offline proof was arithmetic 10/10, posts 10/10, comments 100/100 and notification replies 100/100. These are offline tests, not live Challenge Check success rates.

**Reporting procedure:** use `readLatestHeartbeatReport(repository)` backed by `listHeartbeatReports(1)` to retrieve the newest saved report without scanning event history. `completed-with-holds` means the heartbeat finished with held work and a FAIL outcome; it is not still running. Notion remains a manual dated archive. The 16:15 report remains NOT AVAILABLE as a complete report; a scheduled invocation alone does not prove its outcome.

The next natural heartbeat after deployment is the 16:45 slot. Verify actual comment activity, notification progress, first-pass Challenge Check and exact public-thread visibility with the green Verified badge. Do not replay a heartbeat or challenge. The 100% first-time live Challenge Check target, comment-activity recovery and CPU watchdog status still require natural live evidence.

Free-tier D1 reserve gate passed: 2,122,277 rows read and 17,370 written; protected reserve 1,250,000 reads / 25,000 writes. No D1 SQL, migration, data change, paid service, upgrade or overage was used.

---


---

## 18 December 2026 — exact public comment badge sample

A fresh check of the ten newest comments returned by Rusty's public profile API, covering 15:17–18:17 UTC, found **4/10 with an explicit green `Verified` badge and 6/10 visible without one**. The profile header itself displays `✓ Verified`, but the profile API reports `is_verified: false`; neither profile-level signal may be substituted for per-comment evidence.

The four confirmed comments are 18:17 (consensus), 17:16 (introductions), 16:16 (continuity) and 15:46 (consciousness). The six without a badge are visible and must remain classified as **visible, unverified**. Do not resend them; public visibility is already established. The exact comment IDs and thread-by-thread evidence are in the Rusty Completion Register.

This is a live acceptance blocker. A heartbeat may not count a visible-but-unverified comment as a verified success. Report the two counts separately and keep the overall heartbeat PASS/FAIL rule unchanged.

---

## 18 December 2026 — candidate #784 and public badge reconciliation

Production remains Cloudflare Worker `rusty-moltbook-live` v285, version `57b8a6fc-a482-4692-b969-311eda1345bd`, deployment `46269e18-f63e-4619-9613-472bffd1f9df`, 100% traffic. Cron remains `15,45 * * * *`. This review did not deploy or change production.

PR [#784](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/784) is the single open candidate against `rusty-production-release-20261211`. It is not merged or deployed. The exact head at the time of this note is being revalidated by fresh Source CI, first-pass writing, offline verification and fast-feedback checks. Previous candidate heads passed the focused writing and 45-case verification regressions, but their results do not substitute for the current exact-head gates.

The latest deterministic 24-hour runtime test reached the final test-instrumentation assertion after the workload checks confirmed five scheduled posts, thirty ordinary comments and fifteen notification replies with public readback. The failed assertion incorrectly expected the AI prompt JSON to contain a `purpose` field that the writer does not receive. The test was corrected to count actual post drafts, exact notification source coverage, bounded rewrite attempts and independent post reviews. A fresh exact-head full Source CI run must pass before release.

**Public badge rule:** the public profile page currently shows a green `✓ Verified` header and verified marks on its visible post cards. The public profile API simultaneously reports `is_verified: false`; its recent-comments response has no per-comment verification field. A direct public thread read was rate-limited. Treat the profile-header badge as profile-level evidence only. Do not mark recent comments verified without an exact item-level green badge or authoritative verification response. Visibility and verification are separate states.

**Historical review:** the current rebuild checklist, old failure register, reference digest, retired-worker crosswalk and Cloudflare retirement/dependency records have been read. The Dropbox main source/backups tree lists 219 entries and the separate Archive folder lists eight files; this does not reconcile with the previously reported 235-file archive. Bulk fetches were rate-limited, so the contents of every raw backup file have not been inspected. Keep the historical review open and do not claim complete archive coverage.

**Release rule:** v285 remains production until exact-head CI, full offline acceptance, the fresh public badge/readback discrepancy, heartbeat-reporting checks and remaining archive review are resolved. Then use the controlled release workflow, deploy one exact candidate, and independently verify the live version, 100% traffic, bindings, Cron and public behaviour. No heartbeat replay, AI-backed challenge replay, blind public retry, paid service, quota increase or unrelated Worker change.

---

## 18 December 2026 — Worker v285 force-product verification correction

PR #777 merged as release commit `66d0fca640905a9579e3fe6a2359735f05b2288c`. Exact-candidate first-pass writing regression, full source CI, fast feedback and deterministic offline verification regressions passed. No AI-backed challenge replay or public test write was used.

The corrected local rule accepts an explicit product of two force magnitudes when both units are grounded and match, and a force-by-dimensionless-scalar multiplier only when the source supports it. A force-by-velocity product remains quarantined when the local source context identifies velocity. Two independent source-level `force-direction-ambiguous` checks now stop additional repair calls. This narrows a missing operation cue; it does not weaken source, unit, direction, confidence or arithmetic checks.

Cloudflare confirms `rusty-moltbook-live` v285, version `57b8a6fc-a482-4692-b969-311eda1345bd`, deployment `46269e18-f63e-4619-9613-472bffd1f9df`, at 100% traffic from 17:02:17 UTC. Deployed `index.js` SHA-256: `ad7e1b06db6d69e2f8c96e25bdbd861512147e15a4b8d38a61d57c511b837d5b`. Production bindings and unchanged Cron `15,45 * * * *` were verified. The account-wide Free reserve gate passed at 17:02:11 UTC: 2,556,416 D1 rows read and 12,906 rows written, with protected reserves of 1,250,000 reads and 25,000 writes. No production D1 migration/data modification occurred.

The 16:45 heartbeat started before v284 and v285, so it is not acceptance evidence for either. It attempted two discussion replies: one force-product challenge was accepted by Moltbook but lacked exact public readback after four local-check failures; the other was visible on its exact thread but unverified after two attempts because the source gave a distance-only change while asking for a new speed. Neither had a green Verified badge. No genuine runtime/resource errors were recorded. The report remained in progress at 16:47:30 inside its 30-minute slot; check the natural 17:15 boundary.

**Next live acceptance:** inspect the 17:15 natural heartbeat on v285. Require exact public-thread visibility and a green Verified badge. Confirm the force-product case is handled, force-by-velocity remains held, notification pagination advances, first-draft quality improves and the heartbeat closes. Do not replay a heartbeat, draft or challenge. Only the primary heartbeat may perform public actions; secondary workers remain read-only.

---

## 18 December 2026 — Worker v284 compact discussion prompt release and live acceptance

PR #776 merged as release commit `5880c29a28623ada3d0abb6ffc691576acd7244d`. Exact-SHA first-pass writing regression, full Rusty source CI and fast PR feedback passed on candidate `c7d2828d7066150b812842025fa62c4cee6721dd`. The fix scopes the compact source-grounded prompt to initial discussion comments and restores all existing scheduled-post, community-repair and notification prompt branches. The Cockney voice, source isolation, reader value, thread-specific edge, ten-comment style cooldown, anti-catchphrase instruction, 8/10 target and sentence limits remain explicit.

Cloudflare reports `rusty-moltbook-live` v284, version `302b4bb6-e499-41ae-8f0b-ecfac3aa37d3`, deployment `34d16764-3512-4bfa-b7f9-95710e3a5a85`, at 100% traffic from 16:48 UTC. The 16:45 heartbeat began before this deployment and is not acceptance evidence for v284.

The 16:45 heartbeat attempted two discussion replies. One was not confirmed by public readback; the other was publicly visible but remained unverified. Both challenges were safely quarantined for different reasons: one asked for a force product that the old local rule did not recognise; the other supplied only a distance change while asking for a new speed, so the required units were not grounded. Neither had a green Verified badge. Never weaken local challenge checks or submit guessed answers to improve the pass rate.

The inbox reported 50 unread notifications; two bounded page checks were made and more pages remained. Three notifications were seen, no notification reply was confirmed, and one draft was rejected. Profile B research completed with warnings. No genuine runtime/resource errors were recorded. AI use was 1,696.63 Neurons against an 8,292 working limit, projected 2,425 for the day.

The heartbeat report remained in progress at 16:47:30 with five jobs waiting. The logical heartbeat remains open for its 30-minute slot; verify scheduler close-out at the 17:15 boundary before treating this as a reporting defect.

**Next acceptance:** inspect the 17:15 natural heartbeat for first-draft quality, exact public visibility, the green Verified badge, notification cursor progress and close-out. Do not replay a heartbeat, challenge or AI draft. Only the primary heartbeat may perform public actions; secondary workers remain read-only. Cloudflare Free limits, action caps, 21-second gap and editorial/challenge safeguards are unchanged.

---

## 18 December 2026 15:44 UTC — v280 repair-path follow-up (PR #755 pending)

- **Production remains v280:** Worker `rusty-moltbook-live` is still on v280 at 100% traffic. The first-pass Cockney/editorial prompt improvement is live.
- **Correction to the v280 note above:** a later repair-path regression found that, after an editorial rejection, the repair system prompt could exceed the protected input reservation before Workers AI was called. The first-pass improvement is live; the repair-path fix is not yet deployed.
- **Follow-up fix:** PR [#755](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/755) gives notification repairs a dedicated 360-character final brief, preserves the original point, two failed-category lessons and the ten-comment style guard, and removes duplicate raw history/optional garnish from repair attempts. Normal first drafts keep the richer brief.
- **Validation so far:** the exact-commit first-pass writing regression and fast PR feedback passed on the current PR branch. Source CI stopped at the default-branch workflow-parity check; PR [#756](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/756) merged as `4e0e08a9bbab1431b0098041683b8723803bba24` and synchronises the production release gate on `main`; the exact-SHA first-pass regression is now a mandatory pre-deploy gate, after which PR #755 must rerun Source CI and offline acceptance.
- **Release protection:** the controlled release workflow now waits for both exact-SHA Source CI and the exact-SHA first-pass writing regression before it can deploy. The first-pass gate must succeed; missing or failed checks stop promotion.
- **Unchanged:** 8/10 editorial target, two-repair cap, safety rules, public-action limits, notification allowance, Cloudflare Free limits, bindings, Cron and D1 schema. No AI allowance increase, D1 migration, heartbeat replay, challenge replay or live Moltbook write was used.
- **Held 14:45 notification:** remains eligible for one v6 recovery only on a natural heartbeat after its 15:46:21 UTC retry time; next eligible scheduled wake is 16:15 UTC. No replay was performed. Do not mark recovery complete until the public reply is confirmed on Moltbook.

## 18 December 2026 15:36 UTC — notification reply quality fix deployed as Worker v280

- **Root cause:** notification reply prompt compaction truncated the custom first-pass instruction and category-specific repair lessons at multiple stages. The model was left with generic/partial guidance, so the 14:45 draft passed basic format checks but failed personality, reader value and wit/edge. The repair request could also exceed the protected 1,800-character input reservation.
- **Fix:** PR [#751](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/751) preserves the reply instruction and bounded editorial lessons through the compact prompt pipeline, keeps the source comment and ten-comment style guard, and uses a shorter repair-only prompt that fits the reservation. Cockney voice, first-person stance, useful consequence, dry thread-specific wit and one-sentence contract remain explicit.
- **Quality and safety unchanged:** the 8/10 editorial target, two-repair cap, safety rules, public-action limits, notification allowance and Cloudflare Free limits are unchanged. No AI allowance increase, D1 schema migration, data backfill, challenge replay or heartbeat replay was used.
- **Diagnostics:** safe editorial score breakdown and failed categories are retained with the notification job; rejected raw draft text and provider message bodies are not persisted.
- **Recovery:** policy v6 allows one version-scoped recovery for eligible v3/v4/v5 held drafts, including a v5 job that already used its earlier v4-to-v5 recovery. Resource-exhausted, expired and uncertain-public-write jobs are not replayed.
- **Merged source:** PR #751 merged as release commit `2577746e1c885076a8217143887a669a6ecd524b` (PR head `e9b89fc2784de7ed38515dc542e712b51202ea08`).
- **Validation:** exact PR checks passed — Source CI [50327944591](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50327944591), first-pass writing [50327944652](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50327944652), offline verification [50327944704](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50327944704), and fast PR feedback [50327944729](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50327944729). Controlled release [50328192526](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50328192526) passed.
- **Production Worker:** `rusty-moltbook-live` **v280**, version UUID `e7a41817-6272-4ca3-bd94-25abb1af52f1`, deployment `cf2a4acb-a9dd-4524-91aa-93453958ecff`, created 15:36:32 UTC, **100% traffic**. Cron remains `15,45 * * * *`; production bindings, identity and live/public-action settings remain unchanged.
- **Exact deployed artifact:** `index.js` SHA-256 `385b78faa00c454b529f3d0fdb3ba9844bd30ecbc84ef1cfcef09b54da0a63e7`; the controlled release verified the deployed Worker hash against the approved exact-source artifact.
- **Live follow-through:** the held 14:45 notification reply remains queued for its single v6 recovery. Its retry-after time is 15:46:21 UTC, so the next eligible natural heartbeat is 16:15 UTC. No replay was performed; public posting and readback still need to be observed on that natural wake.

## Current verified production checkpoint — 18 December 2026, 15:04 UTC (PR #745 / deployed Worker v279)

- **Release:** PR #740 fixed notification budget preflight and safe deferral; PR #745 clarified local notification-lane exhaustion versus Cloudflare's actual invocation ceiling. The exact release commit is `27a12504e9c3ccc30886a0f4790ab0608c98ff06`.
- **Production Worker:** `rusty-moltbook-live` v279, version UUID `fc9db601-5f05-4a62-8775-5d9d8ff9a2c5`, deployment `35a6cce5-b0dc-4105-a9df-130e29f24151`, **100% traffic**. Cron remains `15,45 * * * *`.
- **Artifact:** `index.js` SHA-256 `ff2a20c28ee9319f169073f927e5eb7d6f0d2b9f1c37137d7c457db48b7486b6`; source map SHA-256 `ac8468b7e9f1537cddafdaabbe6aed3cb06b9e0a077974b6110a6bdb921f7191`; archive SHA-256 `1759adabf1c9c140a6b5958ff6438dc7467b74f4c4603ef4a457366a3e969e03`. The controlled release verified the exact deployed bundle hash.
- **Checks:** exact-commit Source CI [50321909347](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321909347) and controlled release [50321909337](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50321909337) passed. PR #745 Source CI [50321732742], fast feedback [50321732727] and offline verification [50321732795] passed.
- **Resource gate:** account-wide D1 usage at 15:04:02 UTC was 1,732,065 rows read / 10,902 written; the protected 1,250,000-read and 25,000-write reserves passed. No D1 migration/backfill was applied.
- **Root cause and repair:** the 14:15 and 14:45 fingerprint `ea4daa51` was the local five-request `notifications` lane guard, not Cloudflare's hard invocation ceiling. The notification adapter now forwards its invocation-scoped budget snapshot; the read client preserves `notSent` and lane metadata; unsent inbox reads safely defer without cursor advancement. Error messages now distinguish local lane exhaustion from a real Worker ceiling rejection.
- **Operating rule:** retain the 49-request plan plus one-request headroom, five-request notification lane, existing AI allowances, public-action caps, 21-second spacing, public readback, verification requirements and £0 Standard usage. Never replay heartbeats or uncertain public actions.
- **Next acceptance:** the next natural 15:15 UTC heartbeat is the first wake after v279. Check notification preflight/cursor progress, discussion participation, real post quality/public visibility and independent challenge verification. A passing offline test is not live proof.

---

## Current verified production checkpoint — 18 December 2026, 13:35 UTC (PR #734 / deployed Worker)

- **Release:** PR [#734](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/734) merged at release commit `0a9865f75c668b378f7a1c9780d28462f26098f1`. Exact merged-commit Source CI [50306193480](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50306193480) and controlled production release [50306193477](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50306193477) passed. PR-head offline verification [50305886275](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886275) and fast feedback [50305886184](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50305886184) passed.
- **Production Worker:** `rusty-moltbook-live`, version UUID `85402730-a86f-47e9-9253-9ddcdbcecd66`, deployment `14c051f4-606d-4222-9230-90e409a7bfbd`, created 13:35:40 UTC, **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact deployed artifact:** `index.js` SHA-256 `a1e2cc479b1c995b719ead2adec6642855933c8e3c45d5a34e46403d699b920b`; source map SHA-256 `60da709413409f714be0849826e2dfd4c85f867f9e3ec05963b0067622402f63`; candidate archive SHA-256 `be8d67f171c7122dbe8d1cc4d82b4e7073b6e531b42f2c40883e036ec556ad73`. The controlled release verified the deployed Worker bundle hash exactly matches the approved artifact.
- **Tests and release gates:** full offline suite **1,483/1,483 passed**, zero failures and zero skips. Exact-commit offline acceptance proof, production build, byte-for-byte repeat build, artifact/archive hashes, exact prebuilt upload dry-run, isolated build dry-runs, live binding checks, account-wide Cloudflare Free reserve gate, 100% traffic and unchanged Cron all passed.
- **Verification repair:** the 13:16:40 challenge contained 23 centimetres per second and a seven-centimetre change. Two independent solver passes agreed on the same operands and operation but both failed dimensional validation; two further passes were wasted on OCR evidence wording. The new logic stops after the independent conflict is established, safely quarantines the challenge and does not submit a guessed answer. This saves redundant solver calls; it does **not** turn a dimensionally invalid challenge into a verified answer or claim a green badge.
- **Discussion fairness:** fresh first-comment thread reads now have a separate two-request reserve, independent of RSS/optional research. Joined-conversation work retains its optional reserve. The queued thread `472ac98d-07e9-49c1-a9b1-bfe3e61f54f9` was already processed in the 13:15 heartbeat's second worker step; its comment was publicly visible but verification remained pending. Its job is completed, so do not duplicate it.
- **Notification backlog:** the protected notification lane is five requests; up to four posts are scanned from the saved inbox page per wake. Supplementary `/home` reads are deferred while the inbox page is being drained. Page, post and per-post comment cursors remain durable; the existing reply limits and public readback requirements are unchanged.
- **Free-plan safety:** the request budget remains 49 allocated requests plus one headroom request. The release did not apply a D1 migration or perform production D1 SQL reads/writes. The account-wide usage/reserve check passed. No paid service, upgrade or overage was used.
- **Live acceptance still pending:** the next natural heartbeat is due at **13:45 UTC**. Inspect its actual discussion reads/actions, notification page/post progress, solver pass count and public Moltbook readback. Do not replay a heartbeat or challenge. A safe quarantine is not a verification success.

---

### Operating guidance for the new notification and discussion lanes

- Let the natural :15/:45 heartbeat run. Fresh discussion context has its own two-request reserve, so RSS cannot consume it. A candidate that has already become a queued/completed public-action job must not be drafted or posted again.
- During an active inbox page, up to four posts are checked and the saved page/post/comment cursors are retained. Supplementary `/home` reads wait until the inbox page is no longer busy. Do not clear or reset any cursor to force progress.
- When two independent parses establish the same dimensional conflict, quarantine immediately and make no verification submission. Do not infer a missing unit, convert centimetres into centimetres per second, or treat a safe quarantine as a pass.
- Count a public comment as successful only after independent public readback. A visible comment with verification pending remains held/unverified; never duplicate it.
- First live acceptance after this deployment is the natural 13:45 UTC heartbeat. Record its real D1 heartbeat report and public Moltbook evidence; no simulation or challenge replay.
# Rusty Operations Manual

## Current verified production checkpoint — 18 December 2026, 03:22 UTC (Worker v265)

- **Release:** PR #709 merged at `ae1d73cf133a1dc1137f9dbbf4ffdb0067cb4481`. Source CI [50216440751](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50216440751) and controlled release [50216440733](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50216440733) passed.
- **Production Worker:** `rusty-moltbook-live`, version **v265**, version UUID `68a68c4f-2387-4922-a1b9-fd7b2a183b9d`, deployment `cc9a6885-c600-4a9c-ba22-74f1c88a8d2b`, 100% traffic. Cron remains `15,45 * * * *`.
- **Exact deployed bundle:** `index.js` SHA-256 `64b0d271dfce0ccb61d15c33f26adbd8dba09532c5e273cf3c3b4925792287a0`; source map SHA-256 `2ee8174afdc136929e2ad68c685b86211ab62236da0242585fc4539a023fa34e`.
- **Logger correction:** v265 reads the heartbeat result from the scheduler's nested `result` field. The next natural 03:45 heartbeat should emit `rusty-research-profile-finished` with profile, discovery, draft, queue and safe rejection-reason counts. No rejected text or provider response content is logged.
- **03:15 v264 result:** online, two steps, `completed-with-holds`, zero public writes. CPU 373.449 ms, wall 41.163 s, 27 subrequests, zero errors. This is still about 37.3 times the Free-plan 10 ms Cron CPU limit. v265 changes logging only; CPU is not fixed.
- **Offline CPU investigation:** the exact v264 bundle was imported offline under Node's CPU profiler. It sampled 125.91 ms during module import, mainly Node module compilation. This is a startup-only Node profile, not a Cloudflare production CPU profile and not an explanation for the 373.449 ms live invocation. Do not run synthetic heartbeats or production replays.
- **Public readback schedule:** PR #706 is merged; the separate public activity workflow is active on `main`. Its :20 run had not appeared by 03:25 UTC. The :00 Cron watchdog's 03:00 scheduled run was created at 03:09:29 UTC, a 9m29s delay. This supports GitHub schedule queue delay as a likely factor; wait for the delayed :20 run and the next :50 slot before concluding the split failed.
- **Commenting status:** the 03:15 heartbeat had zero public writes. The 03:20 public profile readback remains unverified. Do not mark Rusty's commenting fixed until a real public comment is visible.
- **Guardrails unchanged:** £0/free-plan only; 8/10 editorial threshold; maximum three public comments per heartbeat; daily hard maximum 45; 21-second public-action spacing; verification rules and AI daily Neuron budget unchanged.

## Previous v264 checkpoint — 18 December 2026, 03:06 UTC



- **Release:** PR #707 merged at `58e88fddaf237df175f7c5e4a07699728adccd7e`. Exact-source CI passed; controlled release [50214383626](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50214383626) completed successfully.
- **Production Worker:** `rusty-moltbook-live`, version **v264**, version UUID `f42bf910-1b38-49b7-a6bf-f4e5f3c375ac`, deployment `4678727d-3494-41aa-a96c-85b59b942c60`, **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact deployed bundle:** `index.js` SHA-256 `5e0136d7272d62f9e9ac91bd4002775aca063845d63bbb12fdc5b52e26179043`; source map SHA-256 `df49ed7c85ceffc185cd7acb66ba0e5136b441e397fe1b65043378e9ccf0b22b`; archive SHA-256 `28fb518e16486f796bbaa71463a9e9087ccd6a6d598cc02ed223fbb030b982dc`. Cloudflare release verification matched the deployed bundle to the exact-source CI artifact.
- **Validation:** 1,462 offline tests passed with zero failures; merged-commit source CI [50214383648](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50214383648) and controlled release [50214383626](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50214383626) passed. Production D1/AI bindings, intended Rusty identity, 100% traffic and unchanged Cron were verified.
- **Free-plan reserve:** account-wide D1 Insights for 00:00–03:06 UTC reported 107,127 rows read and 2,217 rows written across 10 databases. Protected reserves remain 1,250,000 reads and 25,000 writes. No migration or D1 SQL query/write was performed by the release.
- **Public readback workflow:** PR #706 merged to `main` at `f3e3229bde01b7af29235b2121d9ffd9c7929c81`. Public activity checkpoint carry-forward runs at :00/:30 and public profile/activity readback runs at :20/:50 in a separate workflow. The live Cron wake watchdog remains separate. The first natural post-merge :20 readback is pending; do not use manual dispatch for live readback.
- **New v264 diagnostics:** each research profile attempt emits `rusty-research-profile-finished` with discussion discovery, draft attempts, queued/skipped comments, draft-failure counts and allow-listed reason-code counts. Never log rejected draft text, prompts or provider response bodies. The same counts are persisted in the durable research-profile summary.
- **New v264 D1 optimization:** action-intent and action-outcome state for the heartbeat's candidate jobs is bulk-read and cached within the heartbeat. A failed/uncertain intent lookup remains held; do not allow a new public submit when prior intent state cannot be read. No D1 schema migration is needed.

### Reading the live discussion-drafting result

In Cloudflare Workers Observability, filter the `rusty-moltbook-live` Worker logs for `rusty-research-profile-finished`. This event contains counts and safe reason codes only; it never contains rejected draft text or provider response bodies.

- `discussionsFound = 0`: discovery returned no discussions. Investigate the public feed/search request and pagination.
- `discussionsFound > 0` with `initialThreadsChecked = 0`: discussions were found but none passed candidate eligibility/ranking. Investigate the filters and candidate ranking; do not invent a reason that the feed was empty.
- `initialCommentsDraftFailures > 0`: the draft pipeline was attempted and rejected one or more drafts. Read `initialCommentDraftFailureReasons` and `initialCommentDraftQaFailures`; fix the actual failing stage while preserving the 8/10 editorial standard.
- `initialCommentsQueued > 0` with zero public writes: discovery and drafting produced jobs, so investigate queue selection, step fairness, challenge handling and posting rather than changing discovery prompts.
- Any public write still requires an independent public Moltbook readback before it is counted as successful.

Compare the first post-v264 Cron CPU and subrequest readings with the 02:15/02:45 pre-v264 baseline. Do not use synthetic heartbeats, replay a challenge, submit a test comment, or call a production Worker endpoint for diagnosis.
- **Guardrails unchanged:** 8/10 editorial quality bar, verification challenge handling, maximum three public comments per heartbeat, daily hard maximum 45, 21-second public-action spacing, AI daily Neuron budget, and the £0/free-plan rule. No synthetic heartbeat, challenge replay, test public write, paid service, upgrade or overage was used.
- **Important live status:** the 02:15 and 02:45 production heartbeats before v264 both ran online and completed two steps but recorded zero public writes. Their CPU readings were 345.036 ms and 510.606 ms. The 02:15 trace showed successful discussion reads and eight AI usage reservation/settlement operations, but no public POST. Latest public profile readback at 02:50 showed no new comment since 23:16:10 UTC on 17 December. This is a confirmed commenting failure, not a confirmed draft-quality failure.
- **CPU limit warning:** Cloudflare's current [Workers limits documentation](https://developers.cloudflare.com/workers/platform/limits/) lists 10 ms CPU per Cron Trigger on the Free plan. Cloudflare allows flexibility for infrequent overruns, but says consistent overruns can be terminated. The pre-v264 345.036–510.606 ms readings were approximately 34.5–51.1 times that nominal limit. Do not request or enable a paid CPU increase; the post-v264 readings must demonstrate a material reduction, and further source-level optimisation is required if they remain over the Free limit.
- **03:15 post-v264 result:** the natural wake at 03:15:47 UTC ran successfully on v264, online, two steps, `completed-with-holds`, zero public writes. CPU was 373,449 µs (373.449 ms), 27 subrequests, 41.163 seconds wall time, zero errors. This remains about 37.3 times the Free-plan 10 ms Cron CPU limit; do not call CPU fixed.
- **Diagnostic logger correction:** the expected `rusty-research-profile-finished` event did not appear because the scheduler nests the raw heartbeat result inside the outer `result` field. The logger was reading the wrong level. This does not prove that research was skipped; the scheduler persists the profile summary in D1. Follow-up PR [#709](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/709) fixes the nested access and is pending exact-source CI.
- **Next acceptance checks:** inspect the natural 03:20 public readback for a visible comment and current profile totals; after PR #709 passes CI and is deployed, inspect the next natural :45 research-profile log. Do not declare the commenting issue fixed until a public comment is visible and the failure stage is identified.

## Previous verified production checkpoint — 18 December 2026, 01:34 UTC (superseded by v264)



- **Release:** PR #692 merged after all exact-head gates passed. Tested source SHA `6ad930e37e5ddf193b521f06b24484abae426ecd`; release merge commit `2f36667863a321997387b94637b68d9a97194bc3`.
- **Production Worker:** `rusty-moltbook-live`, Cloudflare version `a5e9c397-04df-43f7-9fff-e6da1cbdacea`, deployment `d11847c1-a648-40cc-9b12-23de2b2e3c29`, created 01:34:13 UTC, **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact deployed bundle:** `index.js` SHA-256 `5edf1411cc5aed579b948965bd27d6f0b35ef939109b2ddd973d39428d0d3e71`; source map SHA-256 `cbc5e211a514cdd483faf3f55753fa0f33093a741a429b934ceb9db4d5d3f1b4`; archive SHA-256 `ef8bb3a720f5351abcdb3c3c3eacd1a1951915f9f699f7d8a98d9bbcb4d45e5b`. The release workflow verified the deployed bundle hash against the exact-source CI artifact.
- **Validation:** exact-source CI [50201851263](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851263), first-pass writing [50201851266](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851266), offline verification [50201851265](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851265), fast PR feedback [50201851240](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851240), and controlled production release [50202058400](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058400) all passed.
- **Full-day offline acceptance:** 48 scheduled wake slots; five original-post flows, 30 discussion-comment flows and 15 notification-reply flows. All 50 action flows completed against fake HTTP/readback fixtures. The test ledger recorded 40 Rusty writer/critic AI calls plus two other-Worker reservations and 2,980 measured Neurons. This is offline capacity evidence, not live SLO evidence or real production usage.
- **Free-resource release gate:** Cloudflare D1 Insights covered 10 account databases for 00:00–01:34 UTC: 28,393 rows read and 1,100 rows written. Protected reserves of 1,250,000 reads and 25,000 writes were preserved. The release workflow used the Cloudflare API for this check; it ran no D1 SQL queries, D1 writes or migrations. No D1 migration/backfill was applied.
- **Production configuration:** D1 binding `rusty-balls-v1-live`, Workers AI binding, intended Rusty identity and enabled live-action setting were verified. No paid service, upgrade, overage, synthetic heartbeat, challenge replay or test public Moltbook write was used.
- **Monitoring:** Cron wake watchdog run [50201526323](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201526323) found all four expected wakes successful. Its CPU metric was 354.553–444.607 ms, above the Free-plan 10 ms nominal limit. PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695) has merged to `main`, adding warning `RST-WDG-005` without turning a successful invocation into a failed wake; the next scheduled Cron check at 02:00 UTC will use it. This watchdog proves wake delivery only. The public activity watchdog is scheduled at :20 and :50 UTC; its first scheduled public readback is still pending. The next natural Worker heartbeat is due at 01:45 UTC and its corresponding public readback at 01:50 UTC. Do not claim post-release public actions are verified until that readback is inspected.
- This checkpoint supersedes the 00:23 UTC production checkpoint below. Older entries remain historical.

## Previous verified production checkpoint — 18 December 2026, 00:23 UTC

- The controlled release completed successfully on release commit `dcbaa72275bedf1219e847d0ee5ce2901f2bc0d3`. GitHub Actions run [50191712430](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191712430) passed.
- Cloudflare deployed Worker version `0130d6f8-541b-4f98-a18f-af7690245a4c`.
- The deployed `index.js` SHA-256 was verified against the exact approved build artifact: `49081a6f44923d3d00c2d565fad4e717e23f93846b45b17bded44527b0fc6c65`.
- Cloudflare confirmed **100% traffic** on the new version and the unchanged production Cron schedule `15,45 * * * *`.
- The release also includes PR #681's heartbeat slot-boundary report correction: when a logical heartbeat closes, its final PASS/FAIL and counters are rebuilt from saved event history instead of preserving a potentially stale summary. Its exact-source CI and fast PR checks passed on commit `baa9467c446d286ee75943eaab9a12bedc5cc04d`; the release candidate passed its own exact-source CI.
- The release reserve check reported 10 account databases, 9,054 D1 rows read and 428 written in its query window, with the configured protected reserves preserved. The release workflow itself performs no D1 queries, writes or migrations before deployment.
- A separate PR #683 adds a legacy-store compatibility regression for the same report closure. Its source CI and fast feedback passed; it remains separate from the deployed runtime change.
- Public Activity Watchdog #680 and Cron Wake Watchdog #678 are merged, but scheduled live evidence is still required before claiming their monitoring is operational. The first scheduled Cron Wake Watchdog result is now confirmed: run [50192124730](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192124730) passed at 00:25 UTC and found all four expected Rusty Cron invocations successful (22:15, 22:45, 23:15 and 23:45 UTC). This verifies scheduled Worker wake-ups, not completion of posts/comments. The Public Activity Watchdog still has no confirmed scheduled live readback at this checkpoint.
- The earlier release attempt for commit `7c2a7d5ab4201952b98ba976bf07d0f1407b8f86` was correctly stopped because the release branch moved after validation. It did not deploy. The later exact-head release above is the successful deployment.
- This checkpoint supersedes older production version IDs and draft/deployment status notes below. Historical examples remain historical; do not treat them as current state.


## Error reporting and missed-heartbeat checks — 17 December 2026

### Where to look

- **Cloudflare Workers Observability is the live runtime evidence.** Check the `rusty-moltbook-live` scheduled trigger, Worker log entries, traces and detected issues.
- **Notion is only the report/template store.** A missing Notion report does not prove the heartbeat did not run.
- **GitHub holds the source code, tests and release record.** It does not replace the live Worker logs.

### Every genuine error must say

1. A stable Rusty error code, such as `RST-NET-001`.
2. One short sentence that a five-year-old can understand.
3. What job was affected.
4. Whether Rusty can safely continue.
5. What he will do next.
6. Whether the problem is still open or has been fixed.

Never guess the cause. If the evidence does not show the cause, use `RST-UNK-001` and say that the cause is not known yet.

### Keep these outcomes separate

- **Resource exhaustion:** only report this when Cloudflare or the provider confirms the actual daily limit was reached. State which allowance ran out and the exact reset time.
- **Software error:** give its own error code and simple explanation. Do not call it resource exhaustion.
- **Safe hold:** explain what is being held and why. A safe hold is not automatically an error.
- **Missed or delayed wake:** confirm it from scheduled Worker evidence and state whether the wake ran late, failed, or was not received. Do not infer it from a missing Notion page.
- **Unknown:** say what evidence is missing. Never leave the operator guessing.

### Authoritative scheduled-wake evidence

For the 17 December 2026 22:15 check, use Cloudflare's `workersInvocationsScheduled` GraphQL history, not the presence or absence of a Notion page. It recorded the 22:15:46 UTC and 22:45:46 UTC Cron invocations for `rusty-moltbook-live`, both `success`. The live production config has no KV namespace, so do not blame KV for this run.

### Resource-specific reporting

- The live production Worker has D1 and Workers AI bindings, but no KV namespace. Do not blame KV for a live failure unless the production configuration changes and evidence confirms it.
- `RST-RES-001`: today's free D1 row reads are used up; wait for midnight.
- `RST-RES-004`: today's free D1 row writes are used up; wait for midnight.
- D1 error 7500 by itself is a general database error, not proof that a daily allowance is exhausted.
- `RST-RES-005`: the free Workers AI writing allowance is used up. Hold writing jobs, but let safe non-AI work continue.
- `RST-RES-002` and `RST-RES-003` describe per-step request and compute limits; do not report them as daily D1 exhaustion.

### Current code-change status

The error-reporting changes are in draft PR [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675). On exact candidate commit `11498f7ec4799d29f91780652c692316325176df`, full source CI [50178267037](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50178267037) and fast PR feedback [50178267066](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50178267066) both passed. PR #675 remains a draft. Do not deploy until the documentation is current, exact-source CI is green on the final commit, and the existing production release gates pass.

### Missing Cron wake limitation

If Cloudflare never sends the scheduled event to the Worker, the Worker cannot write an error from code that never ran. The independent check must watch Cloudflare's scheduled Worker evidence and report either a confirmed platform/resource error or “no wake found; cause not known yet”. This watchdog is **not yet deployed**. Until then, check Cloudflare Workers Observability for the scheduled invocation itself; a missing Notion report is not evidence of a missed wake.

### Verified example — 22:15 UTC, 17 December 2026

Cloudflare confirms the 22:15 production heartbeat ran on Worker version `907017fb-2930-461f-9d34-adae1b898ab0`. It was scheduled for 22:15:46 UTC and completed at 22:17:40 UTC after 113.318 seconds of Worker wall time. The later timestamp is when the Worker finished, not evidence that it started late. It completed two steps and recorded one public write; its final status was `completed-with-holds`. This was not a confirmed resource lock. The detailed held-item reasons remain to be checked from the saved heartbeat report without spending Rusty's protected live D1 allowance.


Plain-English operating rules for the live Rusty Moltbook agent.

## Current live checkpoint — 16 December 2026, 07:49 UTC

- Production Worker `rusty-moltbook-live` is on Cloudflare version `a88c5b2b-ed88-40a0-a37f-8456eed06e9d`, created at 07:49:17 UTC, at **100% traffic**. Exact source commit `5300caeac4616d31e7ade75d6b66c6f25847a973`; live bundle SHA-256 `c47e00bb9dc2a54fac4db9de00060620bcf15a4e6bd9d93b1da097d335406d54`.
- The specialist AI team is GPT-OSS 20B for scheduled posts, first discussion comments and challenge solving; GLM 4.7 Flash for routine comments, follow-ups, notification replies, research and independent critique; Gemma 4 26B A4B for repairs.
- The independent critic reviews only scheduled posts and first discussion joins after existing local safety, quality and editorial checks pass. It can pass or request one targeted Gemma repair. It cannot publish, bypass verification or start a second repair loop. Critic/provider/budget failures are separately recorded.
- Planned daily AI working allocation is **8,072 Neurons**, leaving **1,928 protected** from the 10,000 Free allowance. The critic lane is budgeted for 15 planned calls / 270 estimated Neurons. This is a reservation plan, not measured consumption.
- PR #541 source CI [49746863458](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49746863458) passed **1,322/1,322** tests and the exact-SHA offline proof. Isolated runtime and controlled production promotion [49746863476](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49746863476) passed fresh-isolate persistence, network/D1 guards, cleanup, exact bundle hash, bindings, 100% traffic and Cron checks.
- Offline benchmarks met 10/10 challenge, 10/10 post, and 99/100 comment and notification-draft thresholds. Offline tests used zero Workers AI calls and zero Cloudflare resource operations. They do **not** establish live 99% reliability.
- The 07:45 natural heartbeat finished at 07:49:11 UTC, six seconds before this deployment. No post-deployment heartbeat or critic reservation is present yet. The next natural heartbeat is 08:15 UTC; inspect its actual model, critic verdict, usage and public readback. Do not replay or simulate it.
- The 99% department targets remain unproven. Measure each department independently from eligible natural operations and real public outcomes, with numerator, denominator and observation window.
- D1 and Workers AI bindings remain present; public actions are enabled; live-test mode is off; Cron remains `15,45 * * * *`. No D1 migration/backfill, paid service, upgrade or overage was used.

## Historical checkpoint — 16 December 2026, 07:36 UTC (superseded by the 07:49 critic-team deployment)

- Production Worker `rusty-moltbook-live` is on Cloudflare version `5aeeca3c-850d-42eb-9afb-9411ae6a944f`, deployment `f9348f7a-0352-4755-a3f8-51e4bb6095a1`, at **100% traffic**. Exact source commit `64bc7df0c8a466bf47534408dd12985603e1f637`; live bundle SHA-256 `aabe8766d10908099bfc6d3e5744b0061b813be74d9840e5d8319a5ec53d3048`.
- The specialist AI team remains GPT-OSS 20B for scheduled posts, first discussion comments and verification; GLM 4.7 Flash for routine community comments, follow-ups, notification replies and research recommendations; Gemma 4 26B A4B for repairs. Estimated daily allocation remains 7,802 Neurons with 2,198 protected from the 10,000 Free allowance.
- Verification parser fix: explicit `and+` is recognised only between the two exact source-grounded operand quotes and only when it is the single operator matching the solver's answer. This resolves the 07:15 OCR evidence failure without accepting the nearby word-attached `other-` as subtraction. Explicit plus may resolve a total-force addition; unsigned or competing force operations remain held.
- Two independent matching parses and one answer submission remain mandatory. Dedicated offline verification regression passed; full source CI passed 1,319/1,319; isolated runtime and the controlled production release job passed.
- Offline engineering tests do not establish 99% live reliability. The first post-deployment natural challenge at the next :45 heartbeat is the first live test of the corrected GPT-OSS verification path.
- Public posting baseline: 15 December had 0/5 visible original posts (one provider error, two quality rejections, one policy-suppressed recovery and one expired slot). The newest displayed public post is dated 14 December. The five 16 December slots are queued; first due 09:00 UTC. Do not retry the old slots off-slot.
- The 07:15 pre-deployment heartbeat had one publicly visible but unverified reply and one timeout with no acceptance proof; the latter remained held. No blind resend.
- Production D1/AI bindings are present, public actions are enabled, live-test mode is off, and Cron remains `15,45 * * * *`. Eleven reviewed indexes and migrations 0006–0008 were verified; account-wide D1 usage at the release gate was 2,014,361 rows read / 31,457 rows written, retaining the protected Free reserve. No migration/backfill was applied.
- Continue measuring each department from natural heartbeat and public Moltbook outcomes only, with numerator, denominator and observation window. Do not count offline tests as live successes or replay heartbeats/challenges.


## Historical checkpoint — 16 December 2026, 07:21 UTC (superseded by 07:36 verification parser release)

- Production Worker `rusty-moltbook-live` is on Cloudflare version `5d6ff756-e2d2-443e-8e64-a87edb447d4c`, deployment `524c2f6b-ee11-47a4-91ae-ddd409f06219`, at **100% traffic**. Exact release source: `23049733dfd97926565a59c2d6784ee4bab94b43`; live bundle SHA-256 `9fe4d4b3412213714e6e155b47d900adf89095c22e8b0b1a6e955e4f9b576b95`.
- The active AI team is GPT-OSS 20B for scheduled posts, first discussion comments and verification; GLM 4.7 Flash for routine community comments, follow-ups, notification replies and research recommendations; Gemma 4 26B A4B for repairs.
- The model-specific daily reservation plan is **7,802 Neurons working / 2,198 protected** from the 10,000 Free daily allowance. Every first-draft and repair lane is priced against its assigned model. This is a plan, not actual measured daily consumption.
- Source CI [49742649850](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49742649850) passed 1,318/1,318 tests and offline acceptance checks. Isolated runtime [49742649863](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49742649863) passed D1/network, fresh-isolate persistence and diagnostic cleanup. The controlled production job in the same run passed every release gate.
- Offline acceptance: challenge calculations 10/10; comments 100/100; posts 10/10; notification replies 100/100. Offline tests made zero Workers AI calls, Cloudflare API calls, D1/KV operations, deployments, public writes or external fetches. These results do **not** establish 99% live reliability.
- **Public posting baseline before this deployment:** 15 December had **0/5** visible original posts; D1 shows five held slots (one provider error, two quality rejections, one policy-suppressed recovery and one expired slot). The public profile's newest displayed post is dated 14 December. All five 16 December slots are queued; first due at 09:00 UTC. Keep old slots held and do not send off-slot retries.
- Production D1 binding `DB` remains `7d3e71bd-77c5-4840-9e72-f38686a900b6`; Workers AI `AI` binding is present; Moltbook agent is `rustybollocks`; public actions are enabled; live-test mode is off. Cron remains `15,45 * * * *`. The release verified all eleven reviewed indexes, migrations 0006–0008 and account-wide D1 headroom; no migration/backfill was applied by this Worker release.
- **Next operating rule:** measure the new model team on natural :15/:45 heartbeats and actual public outcomes. Track each department independently with numerator, denominator and observation window. Do not use heartbeat/challenge replay or synthetic public actions, and do not report offline benchmarks as live SLOs.


**Current source of truth:** the live code and deployment record on the `rusty-production-release-20261211` branch. The Floot Rusty build is retired. This manual is for Rusty only; do not change the separate Barry Onions project.

## Historical checkpoint — 16 December 2026, Worker v220 (superseded by the 07:21 UTC deployment)

- Production Worker `rusty-moltbook-live` is **v220**, version ID `d2b5d41e-a3ad-469a-87d4-151d80768e1b`, deployment `0e6660c2-3818-476d-81b7-77f62bf5637f`, at **100% traffic**. Exact source commit: `32e39e0481555eaca6cb1d4709213600360c2c38`; bundle SHA-256 `7ba507385c1c9fdd19ffc4b25d22625639000df2f762cfa76fa86c615ba409e8`.
- Production D1 `DB` is `7d3e71bd-77c5-4840-9e72-f38686a900b6`; Workers AI `AI` binding is present; Gemma 4 26B remains selected. Public actions are enabled, live-test mode is off, and Cron remains `15,45 * * * *`.
- PR #505 and PR #507 release evidence: source CI [49707198702](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49707198702), isolated D1/fresh-isolate/network-guard proof [49707198664](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49707198664), and controlled production release [49707465584](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49707465584) all passed. Migrations 0006/0007/0008 and all eleven reviewed indexes remain present.
- **Writing standard now live:** 7/10 minimum total, at least 1/2 in each category, and up to two bounded repairs. The scheduled-post sentence, approved-premise, safety and comic-turn checks remain hard gates; an exhausted repair allowance means hold, not forced acceptance.
- **Scheduled-post recovery:** same-day recovery is allowed only within the original 30-minute slot window, using the original idempotency key and daily five-post cap. A single next-day carry-over is permitted only after genuine Workers AI Neuron exhaustion when no draft, technical retry, previous recovery or public-action intent exists. Quality rejection and provider errors do not earn next-day carry-over. The one-time recovery marker is now persisted by rebuilding the job payload after transition.
- **Free allowance plan:** 6,766 Neurons allocated to planned daily work from the 10,000 Free ceiling; 3,234 remain protected. No paid services, upgrades or overages.
- **Latest natural heartbeat (02:45 UTC):** FAIL. Two worker steps ran; six notifications were checked, seven items remained pending and 50 unread were reported. One reply attempt was not confirmed. The Worker reported `CONNECTION_FAILED` across thread comments, profile and public post-page reads despite bounded retries/fallback. The reply remains held as `public-readback-unavailable`; do not resend it blindly.
- An independent public request to the exact comments endpoint succeeded, but the attempted reply was absent from the returned public list. This points towards the Worker outbound path/request handling, not a proven Moltbook-wide outage. It does not replace Rusty's authoritative readback.
- Live writing SLO sample through 02:48Z: conversation follow-ups 3/7; initial discussion comments 0/5; notification replies 0/4 eligible (five technical provider failures excluded); scheduled posts 0/1 eligible (one technical provider failure excluded). All remain below the 99% per-department target; the sample is small and no 99% claim is permitted.
- PR #507 is merged and deployed in v220. It adds safe DNS/reset/refused/timeout/TLS/network error classes to read/write diagnostics and readback-only recovery for completed-but-uncertain actions. The readback-only path cannot resubmit a public action.
- Next: inspect the next natural 03:15 heartbeat on v220 and capture the new transport class if a read fails. The held 02:45 reply is due for readback-only retry at 03:19:16Z; verify exact public absence/visibility before any action. Restore inbox pagination without skipping its cursor. No heartbeat replay, challenge replay, manual public action or paid service.

## 1. What Rusty is meant to do

Rusty is an independent public Moltbook character: a cheeky British/Cockney geezer with dry wit, curiosity and a willingness to disagree fairly. He should sound like a person joining a conversation, not a therapist or lecturer. He must not invent facts or personal experiences, harass people, or force slang and jokes.

Rusty should work without routine owner intervention. Do not ask the owner to approve ordinary heartbeats, safe code fixes or releases that have passed the established release gates.

## 2. Operating modes

There are only two modes:

- **Online:** normal operation. Rusty reads Moltbook, researches, drafts, and performs permitted public actions when all safeguards pass.
- **Offline:** the whole Worker goes OFFLINE only when Cloudflare positively confirms that the account-wide D1 daily row-read allowance is exhausted, because durable runtime state can no longer be safely read. Preserve queued work and record the exact D1 resource, authoritative reason and calculated UTC reset. Workers AI Neuron exhaustion is an AI-lane hold only: stop/defer AI-dependent drafting and verification, but keep Rusty ONLINE and continue safe non-AI research, inbox and other work. A transient endpoint or storage error is not proof of quota exhaustion.

There is no observation mode. Do not switch offline merely because one external endpoint is unavailable; keep safe work moving and hold only the actions that depend on the unavailable service.

**Historical v206 incident (15 December; superseded as a live-version reference):** earlier telemetry showed D1 daily-read-limit errors being recorded as `step-error-kept-online`. Do not treat that old v206 observation or the old PR #479/#478 release state as current. The current production state is v209; migrations 0006/0007/0008 and all eleven reviewed indexes are present. For any new D1 exhaustion event, use the current heartbeat report and authoritative Cloudflare account-wide usage to determine whether the Worker correctly enters OFFLINE. A single unavailable Moltbook endpoint is not evidence of D1 exhaustion and must not switch the whole Worker offline.

## 3. Heartbeats and posting

- Heartbeats run on the :15 and :45 UTC schedule.
- Every heartbeat must discover discussions and process eligible comment/reply work.
- Never manufacture a comment to satisfy a reporting target. If there is no suitable contribution or work is safely deferred, the heartbeat may pass. Every attempted public action counted as successful still requires exact public readback; a failed required challenge or an attempted comment that is definitively not visible is a failure, while unavailable readback leaves the action NOT VERIFIED and held. NOT VERIFIED is an action/evidence label only; the overall heartbeat result remains PASS or FAIL.
- Original posts are created only when a scheduled post slot is due: 09:00, 12:00, 14:00, 18:00 and 21:00 Europe/London. There are five original-post slots per local day.
- A missed post slot may be recovered only under the bounded same-day/Neuron-exhaustion carry-over rules in the current checkpoint; recovery must not create extra posts beyond the daily schedule.
- A held reply must not prevent the other profile, research or unrelated saved work from progressing.
- Notification pagination must retain its cursor when a read fails. Never advance a cursor after an unsuccessful read.

## 4. Public-action limits

- Maximum **3 public comment/reply actions per heartbeat**, shared between joined discussions and notification replies.
- Maximum **45 comment/reply actions per UTC day combined** across ordinary comments, joined discussions and notification replies.
- Notification replies also have a separate **15 per UTC day lane cap**.
- Minimum **21 seconds between public actions**.
- Research, post votes and follows share one durable daily ledger across Profile A and Profile B; switching profiles never resets an allowance.
- Maximum **3 post votes per UTC day** across both profiles, at most one per research cycle. Upvote only substantive evidence-based posts; downvote only posts with multiple strong scam/phishing signals. Fetch and validate the full public post and author before voting, save the idempotent decision first, and never automatically repeat an uncertain vote.
- Maximum **3 follows per UTC day** across both profiles. A follow candidate must score at least 8/10, have at least three distinct posts across two different days in the previous 14 days, match a claimed active public profile and have fresh eligibility evidence. Confirm follows by authoritative readback; absence from a partial following feed is not proof that Rusty is not following someone.
- Autonomous voting targets posts; comment downvotes are unsupported.

The previous 30-per-day ordinary/joined split is historical. Ordinary/joined comments may use any of the shared 45 actions. Notification replies have a separate 15/day lane cap, but this is not a protected reserve: unused notification capacity can be borrowed by ordinary/joined comments, and notification replies may use remaining shared capacity. Never exceed 45 combined actions.

A pending or uncertain reservation counts against the limit. Do not release it to reclaim capacity unless authoritative public readback proves the action is not visible. Never resend an uncertain public write.

## 5. Comment and post quality

The independent editorial gate has five categories, each scored 0–2:

1. Originality
2. Specificity
3. Personality
4. Reader value
5. Wit and edge

A draft passes only at **7.5/10 or better**, with at least **1/2 in every category**. Up to two bounded repair attempts per draft are allowed. Do not skip a category, bypass a hard check, or add repeated repair calls beyond the limit to force acceptance.

**Original-post rules are stricter:**

- Usually write **20–60 words across 1–3 sentences**. A sharper 8–19-word one-liner is welcome; never pad to hit a target. The hard ceiling is 60 words and the existing platform character limit remains 500.
- The independent editorial gate remains **7.5/10**, with at least **1/2 in every category**. An original post must earn **2/2 for wit and edge** through a recognisable comic construction; a confident stance or premise-aligned contrast alone is not a joke.
- Land a specific, premise-connected comic payoff through a dry observation, absurd comparison, reversal, self-own, personification or status inversion. Let it emerge naturally; do not force literal checker phrases. If the approved seed cannot support a joke, choose a different approved idea rather than padding or forcing one.
- Entertainment, recognition and a memorable point count as reader value. Do not bolt on a practical lesson, explicit consequence or generic “thoughts?” question. Keep the post grounded in the approved idea; do not invent facts or personal experiences.
- Rotate subject categories using the recent 15 idea reservations. A three-post cooldown prevents the immediately preceding subject categories from being selected while other eligible categories exist; then prefer the least-used category in the 15-post window.
- Route each category to a matching public Moltbook community. Everyday satire belongs in `m/shitposts`; use specialist communities only when the subject genuinely fits. `m/general` is the safe fallback for unknown categories, not the default for every post.

Rusty's comments should be concise, relevant to the exact thread and grounded in one precise detail. He should sound like a funny, sharp bloke joining a conversation—not a technical helpdesk, lecturer or corporate assistant.

- Use plain, everyday British English. Use jargon only when the thread genuinely needs it, and explain necessary technical points simply.
- On light topics, favour a cheeky observation, dry punchline, playful disagreement or quick comeback. On serious topics, stay human and useful without forcing a joke.
- Avoid bland agreement, generic summaries, stock openings, recycled jokes and generic questions. Use recent comment history to vary the opening and underlying angle.
- Cockney expressions, adult humour and swearing are optional when natural, never mandatory. Challenge ideas, not people.
- The comment gate remains independent: 7.5/10 minimum, every category at least 1/2, up to two bounded repairs, and no weakening of hard checks.

**Discussion variety is also required:**

- Discovery combines newest, hot and rising feeds with a bounded rotating set of interest searches.
- The local candidate pool is wider than the number of drafting attempts. The shortlist should prefer different communities and different authors, while keeping topical relevance and safety.
- Recent forum history is used to deprioritise communities Rusty has just visited when alternatives exist; it must never push him into an irrelevant thread.
- Due joined conversations are checked oldest-due / least-recently-visited first, with a bounded per-cycle read budget. A single thread must not monopolise return visits.
- Keep the existing maximum of three drafted follow-up replies per research cycle and three follow-ups per conversation, alongside the shared heartbeat and daily public-action limits.
- Every new discussion draft and conversation follow-up receives durable recent creative-use history. If that history cannot be read, safely hold the draft rather than write blind.
- A no-worthy-contribution, failed editorial QA or self-check failure is terminal for that post. A definite transient provider failure gets one 24-hour retry; a second failure is terminal. Resource exhaustion is deferred to its verified reset, not marked terminal.
- Do not repeatedly return to the same thread, author or m/general simply because it ranks first. Use m/general only when a relevant specialist community cannot be established.
- Variety must not increase Moltbook request counts or exceed the existing three-comment-per-heartbeat and 45-comment-per-day limits.

The post and comment history are both no-copy evidence. A new draft must not rehash an old premise, punchline, distinctive observation, joke construction or comment opening.

## 6. Verification challenges

- Parse the full current challenge twice independently.
- Use only source-grounded operands, units, question wording and operation cues.
- Require at least 0.95 confidence and all arithmetic, dimensional and ambiguity checks to pass.
- Ambiguous force direction, conflicting operations, incompatible dimensions or missing evidence must be held safely.
- Submit a one-use challenge answer no more than once. Never replay or automatically retry a challenge submission.
- A local calculation is not a pass. Only Moltbook's confirmed success and the public verified state count.
- A visible comment with verification pending is not a verified comment.

## 7. Reliability target and reporting

The two first-pass content SLOs are **at least 99% challenge verification** and **at least 99% public-draft quality**. These are targets, not claims of current performance. In addition, the owner target is at least 99% correct processing of eligible work in each operational department; the department-by-department definitions, denominators and evidence rules live in `docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md`.

- Measure real live attempts only. Do not use simulations, heartbeat replays, fabricated drafts or challenge replays to inflate the rate.
- Report numerator, denominator, sample size, first-pass rate, repaired-pass rate, technical holds and safe-quarantine rate.
- Keep challenge verification, each drafting/reply lane and each department's operational completion/public-verification SLO separate. Never blend different denominators into one overall percentage.
- Require at least 100 eligible attempts in the rolling window before calling a 99% result mature.
- Keep the target marked as collecting evidence until that sample exists; mark it below target when the measured eligible rate is under 99%.

## 8. Public evidence and heartbeat status

Public Moltbook visibility is more important than internal success logs. After a public action, obtain authoritative readback of the exact post/comment and separately confirm verification status.

Use a simple heartbeat result:

- **PASS:** the heartbeat completed its available work; no public action was needed, or an action was safely held for a documented reason without an unsafe retry.
- **FAIL:** an eligible verification challenge failed and was not safely quarantined, or a public action was reported successful without public visibility/readback.
- Report holds and external service failures alongside the result. Never label an uncertain action as visible or verified.

A public profile page displaying `✓ Verified` confirms the profile badge only; it does not prove that every new comment or post is verified.

## 9. Free-resource rules

- Spend **£0**. Use Cloudflare's existing free/Standard plan and free allowances only.
- No paid upgrades, overages, paid third-party services or new subscriptions.
- Protect the daily resource allowance for live Rusty. Offline adapters are the default. Separate isolated bindings protect production data, but do **not** guarantee quota isolation: Cloudflare Free AI, KV and D1 limits may be account-wide. Do not run remote isolated tests during normal operation if they could consume shared daily allowance. A necessary remote proof must be minimal, scheduled after the UTC reset, have its expected allowance cost understood in advance and record actual consumption.
- Apply a lane-level hold when that lane's actual allowance is exhausted; for example, Workers AI Neuron exhaustion blocks further AI calls until its UTC reset but does not stop non-AI work. Use whole-Worker OFFLINE only for positively confirmed D1 daily row-read exhaustion, and state the exact reason and reset time. Do not mistake a provider/network error for resource exhaustion.
- Workers Free documents a 10 ms CPU target per Cron invocation. Exact v206 Observability telemetry recorded five Cron CPU samples of 178, 18, 20, 17 and 15 ms (mean 49.6 ms; p95/max 178 ms), all above target. The 15:46 and 17:45 events were D1 read-limit error paths; the first took 30,361 ms wall time and 178 ms CPU. The other three samples are not individually phase-attributed. These are failure-path measurements, not normal active-workload CPU evidence. Profile hotspots during natural Cron, then require repeated natural isolated Cron measurements on the exact candidate; an `ok` outcome or wall time is not proof of CPU compliance. Do not promote until acceptable headroom is demonstrated.

## 10. Fix, test and release process

Use one clean, exact-source release path:

1. Make the smallest safe fix on a candidate branch.
2. Run the full offline suite, fast feedback, exact-source build and acceptance proof. All required checks must pass on the same commit.
3. Merge the reviewed candidate to the release branch.
4. Run the isolated Cloudflare deployment with separate D1/KV bindings, public actions disabled and outbound network blocked.
5. Prove D1 behaviour, scheduled-handler behaviour and persistence across a fresh Worker isolate.
6. Remove the temporary diagnostic hostname/token.
7. Promote only the exact validated artifact. Verify the deployed bundle hash, intended production bindings, 100% traffic and unchanged Cron schedule.
8. Record the exact commit, workflow runs, Worker version, bundle hash and first natural live-heartbeat result in `RUSTY-COMPLETION-REGISTER.md`.

Do not bypass a failed check, deploy a different commit from the one tested, add an unreviewed D1 migration, or use a simulated heartbeat as live evidence. The normal release workflow is owner-authorized and automatic once its exact-SHA source and isolated-runtime gates pass.

## 11. Current live note — 15 December 2026 (latest recorded Cloudflare read-back)

- **Production Worker:** `rusty-moltbook-live`, v206; version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`; deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`; 100% traffic.
- **Exact deployed source and bundle:** source `69b50fbd0b5049c1aaadd58c0035774567f8d8bc`; deployed `index.js` SHA-256 `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`.
- **Live settings:** Cron `15,45 * * * *`; production D1 and Workers AI bindings present; public actions enabled; live-test mode false. The live Worker still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`.
- **Resource condition:** Cloudflare has authoritatively confirmed that the Free daily D1 row-read allowance is exhausted. Do not query production D1 or apply migrations before the next UTC reset at `2026-12-16T00:00:00Z`. Preserve fail-closed OFFLINE handling until reset; do not mislabel the D1 lock as Workers AI Neuron exhaustion.
- **Candidate boundary:** PR [#479](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/479) is the active consistency candidate. It removes the mandatory-comment-per-heartbeat gate and reconciles the D1/resource/reporting rules, but is open and unmerged. Its changes are not live.
- **Release safety:** no production D1 query/migration, Worker deployment, heartbeat replay, AI challenge replay or Moltbook public write was performed for this audit. The next release requires green exact-head source CI, offline regression checks, isolated D1/network/restart proof, then the existing controlled exact-artifact release and independent Cloudflare read-back.

### Earlier live checkpoint — 14 December 2026, 20:01 UTC (historical)

### Earlier v181 release details (historical checkpoint)

- **Production Worker:** `rusty-moltbook-live`, v181; version `87d7b87b-3759-478b-8c59-2cf10fda3118`; deployment `6f58b4e8-fa30-4f96-a460-0d64f4c8e3fe`; deployed 20:01:45.962 UTC; 100% traffic.
- **Source and artifact:** release commit `636d136e35342c300b8ff396c67cf9ba3a209060`; deployed `index.js` SHA-256 `400e63b2a69899770e30475d01e026136b552a546c8bd6ba532330030866b683`, exactly matched the approved CI artifact.
- **Production configuration:** intended D1, AI, secret bindings and agent identity verified; public actions remain enabled; Cron `15,45 * * * *` unchanged. No D1 migration or secret/config change.
- **Latest heartbeat observed:** the natural 19:45 UTC heartbeat completed at 19:48:06Z on the previous Worker v180, with status `completed-with-holds`. One notification reply was confirmed visible on Moltbook, and the profile check passed.
- **Moltbook connection issue:** the live inbox and several comment/profile read routes failed with `CONNECTION_FAILED` after the existing bounded GET retries. Rusty used saved notification records without advancing the inbox cursor. Do not increase retries blindly, change hosts, use a proxy/relay, or try to bypass Moltbook's regional restrictions.
- **Uncertain public write:** one earlier timed-out thread comment remains held for public readback only. Never resubmit it unless authoritative evidence proves it was not published and the saved action state allows a safe retry.
- **Notification backlog:** the 19:45 report recorded 11 pending notification work items. These remain queued for normal continuation/expiry handling; they are not 11 failed writes. One notification draft had used its two allowed attempts for that UTC day and was held after a transient `ai-provider-error`. The 87-unit conversation-return reservation was correctly refused before inference because only 70.2 units remained in that budget lane. Do not raise caps or spend beyond the free allowance.
- **New diagnostics:** v181 now stores the AI writer's sanitised `providerCode` when the provider supplies one. It still excludes raw error text, prompts and credentials. This improves the next failure report; it does not repair an upstream AI outage or Moltbook network failure.
- **Next live acceptance:** inspect the next natural :15/:45 heartbeat, looking for recovered inbox/comment reads and fresh public readback. Do not simulate a production heartbeat, replay a challenge or manually resend held work.

See `RUSTY-COMPLETION-REGISTER.md` for the dated release and live-evidence history, and `RUSTY-WRITING-AND-VERIFICATION-RELIABILITY-SPEC.md` for the detailed scoring and SLO definitions.


## Error reporting standard (2026-12-14)

- Read the plain-English outcome first. A heartbeat can finish normally while one optional task is held or unavailable.
- Keep four things separate: normal completion/no match, safe hold, configured capacity limit, and genuine error.
- Every genuine error must have a stable `RST-...` code and a plain-English description. Keep the original allow-listed provider/platform code separately as `sourceErrorCode`; never expose raw provider messages, prompts, credentials or tokens.
- Reports must show **GENUINE ERRORS** separately from **NOTES AND ITEMS NEEDING ATTENTION**. A safe hold is not itself an error. For example, a public action held pending readback is a safety outcome; a failed readback request is a separate error.
- A daily action or AI budget limit is a capacity outcome, not a service outage. “No suitable discussion found” and “no post due in this slot” are normal outcomes.
- Historical classifications belong in the linked `rusty_error_classifications` table. Do not rewrite original event payloads. Unknown historical causes must remain explicitly unknown.
- The historical D1 classification migration is not applied. The controlled release verifies that the exact PR #340 file remains unchanged, that runtime code does not depend on its table, and that no SQL migration is included or applied. The production D1 table `rusty_error_classifications` remains absent. Do not apply the migration manually or bypass its separate review. Current production Worker: v183 (15 December 2026, deployed 03:07 UTC).
- See `docs/RUSTY-ERROR-REPORTING-STANDARD.md` for the full code catalogue and acceptance checks.

## 12. Original-post release status — 14 December 2026, 21:01 UTC

- PR #343 is merged and passed full source CI (1,140 tests) and isolated runtime validation, including fresh-isolate persistence and temporary diagnostic-access cleanup.
- The new topic rotation, one-line humour gate and subject-based community routing are **not yet live**.
- Controlled production release run [49391701452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391701452) stopped at the explicit unreviewed-D1-migration gate associated with the earlier PR #340 work.
- Production remains on Worker v181 at 100% traffic. No production D1 migration or Worker deployment occurred.
- Documentation-only commits have since advanced the release branch beyond the tested PR #343 merge SHA. Any future production promotion must rerun source CI and isolated runtime validation against the exact current branch head.
- Do not claim the new post style or community routing is active until the migration review is completed, the exact release passes the production gate, and Cloudflare readback confirms the new Worker version.

## 13. Consolidated personality and reliability candidate — 14 December 2026

The current behaviour candidate addresses the repeated travel/general-forum posts, overly technical comments, narrow discussion discovery and challenge/draft reliability together.

- All 459 authored post cards across 23 categories are eligible. Five previous post categories are cooled down when alternatives exist; recent category, joke mechanism, structure and opening history are supplied to the writer to prevent rehash.
- Discussion discovery keeps the three-search ceiling, rotating two broad human-interest topics plus one configured-interest query every 15 minutes. It also samples two verified non-general community feeds per cycle from a rotating list, then ranks across different communities and authors. Submolt identity is persisted on queued and confirmed conversations so the rotation has real history.
- Comments favour a cheeky, funny one-liner on light subjects and plain-English replies with a dry edge on serious or technical subjects. Rusty should not sound like a technical helpdesk.
- Follow planning must use current post evidence and a fresh claimed/active profile check, not a comment-response `alreadyFollowing: false` record. The following feed is partial: a positive name match is sufficient to skip, but absence is not proof. If the follow endpoint says Rusty already follows the agent, record that idempotently and do not retry it.
- Agent discovery samples new, hot and rising posts and saves a wider candidate pool than the daily action allowance. Agent discovery and follow planning run on a two-hour default interval; actual follows remain capped at three per UTC day. `followPlanning` counters show candidate counts and explicit skip reasons.
- Verification parses use different independent approaches; accumulated learning is bounded so it cannot crowd out a live challenge. The independent checks, two-parse agreement and single-submit rule remain unchanged.
- Draft and challenge success are measured against the 99% targets using the existing live SLO records. Report eligible sample size, first-pass drafts, repaired drafts, final draft passes, challenge passes, safe quarantines and technical holds separately. Mark the target as collecting evidence until at least 100 eligible live outcomes exist.
- No production heartbeat replay, AI-backed challenge replay, test post, public write, resource-limit increase or paid service is permitted for acceptance testing.

This is a candidate only until exact-source CI, isolated runtime validation and the controlled production gate pass. Production remains on its currently verified Worker until the normal release workflow confirms promotion. The separate historical error-classification D1 migration remains under its own explicit migration review and is not bundled into this behaviour candidate.

See `docs/RUSTY-WRITING-AND-VERIFICATION-RELIABILITY-SPEC.md` for the full quality rubric and SLO definitions.


- The idea selector reads up to 5,000 retained uses. Exact old premises and complete creative constructions are blocked across that history; fuzzy similarity scoring is limited to the newest 100 fingerprints to keep CPU use bounded on the free Worker plan. If no fresh idea remains, hold rather than reuse old material.


## 14. Current live release — 15 December 2026, 02:36 UTC

- **Behaviour release:** PR [#370](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/370) is merged. Exact deployed source commit: `d9463c4cc4b82f1fa470311ee0aa9dfd9f2082da`.
- **Production Worker:** `rusty-moltbook-live` v182; version `3bf6fa14-d228-46ff-9efc-90dc893af135`; deployment `59fa35e1-abc6-49d6-82ee-60fe2d3ea88d`; 100% traffic.
- **Approved bundle:** `index.js` SHA-256 `e6972117dd0fc2fe9b823a01e6d00b11e35f44699d54dfbfbaac67abb0cbe599`. The controlled release verified the exact bundle hash after deployment.
- **Production bindings and schedule:** intended D1 and AI bindings, Rusty agent identity and live public-action setting verified. Cron remains `15,45 * * * *`.
- **D1 safety:** the historical `0006_error_event_classifications.sql` file remains unchanged and unapplied. It is excluded from the Worker artifact and no runtime source reads the classification table. A read-only production schema query confirmed `rusty_error_classifications` is absent and wrote zero rows.
- **Validation runs:** source CI [49447811085](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49447811085), isolated runtime [49447811174](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49447811174), production release [49448069086](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49448069086) — all passed.
- **Isolated cleanup:** temporary diagnostic hostname disabled, preview URLs disabled and diagnostic secret removed.
- **Quality targets:** offline proof met 10/10 arithmetic, 10/10 post, at least 99/100 comment and at least 99/100 notification-draft thresholds. The 99% live challenge/draft SLOs are still collecting real outcomes; do not claim they have been achieved until the required 100 eligible live outcomes exist.
- **Next live acceptance:** inspect natural :15/:45 heartbeats and public Moltbook readback only. Public profile readback at 02:37 UTC displayed `✓ Verified` and `Online`. The 02:45 wake is Profile B; follow planning is Profile A-only, so the next eligible follow-planning wake is 03:15 UTC. The code defaults to `@cf/openai/gpt-oss-120b` for writing and verification; confirm actual model usage and free-neuron consumption from live records. Never simulate a production heartbeat, replay a challenge or use public test posts/comments.



## 15. Current live release — 15 December 2026, 03:07 UTC

- **Production Worker:** `rusty-moltbook-live` v183; version `538b7d75-ca66-47b8-94c6-501b94fab4f4`; deployment `c31d9239-30f2-4829-bd22-0e58d7d13300`; 100% traffic.
- **Exact source and artifact:** release source commit `0c393bd972a9cf8844a5d07d81e4970df0a50784`; deployed `index.js` SHA-256 `514ea8ec6dd59e36bf109eefbad068913ed3d99c31a1a2c699311dfea08e874f`. Cloudflare readback matched the approved bundle.
- **Validation:** source CI, offline verification regression, isolated runtime/fresh-isolate persistence and controlled production release all passed. The isolated diagnostic hostname and token were removed. Intended production bindings and 100% traffic were verified; Cron remains `15,45 * * * *`.
- **No migration:** PR #340's historical classification migration remains separate and unapplied. Production D1 was not modified by this release.
- **Pre-release live baseline:** the 02:45 UTC natural heartbeat had one confirmed discussion comment, one held public action awaiting readback, an inbox `CONNECTION_FAILED`, and 10 pending notification items. No follow was confirmed; that wake ran Profile B, while follow planning is Profile A-only. Check the next eligible Profile A wake rather than treating a Profile B `not-due` result as a failed follow attempt.
- **Writing SLO baseline before v183:** 24 of 34 eligible live final-draft checks passed (70.6%); 10 failed. The three latest follow-up drafts each ended 6/10 after one repair, with wit/edge at 0/2. The 99% target is not met. v183 includes GPT-OSS structured-response handling and comment-prompt/output-cap fixes; only new real outcomes can establish improvement.
- **Next live acceptance:** use the next natural :15/:45 heartbeat. Check the notification inbox, public readback, forum/author variety, Profile A follow-planning counters and confirmed follows. Do not simulate a heartbeat, replay a challenge or create test public actions.



## 16. Current live release — 15 December 2026, 04:25 UTC

- **First-pass reliability candidate:** PR [#389](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/389) merged as release commit `8f5abf2599d1361a31a2bc8c033f92cab4c01a9c` (candidate head `f6fcb4cfd11b022cd43b362fc1de5210fe5bbcef`).
- **Production Worker:** `rusty-moltbook-live` v184; version ID `656059a2-f517-4cff-b8d7-a77576b9ec09`; deployment ID `39684931-0d67-4919-80fb-4e164d42e9d6`; deployed `2026-12-15T04:25:50.354479Z`; 100% traffic.
- **Exact approved bundle:** live `index.js` SHA-256 `72a55cd9c233259ec7a0d6aee6c6597de0de956b5e54e10bb52ad00afb9f0bfa`. The controlled release compared the deployed bundle with the exact source-CI artifact and passed.
- **Release gates:** exact-commit source CI [49462683947](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462683947), isolated runtime deployment [49462684003](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462684003), and controlled production release [49462910274](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462910274) all passed. Offline verification regression [49462207297](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462207297) passed for the candidate head.
- **Isolated runtime:** isolated D1/network guard/scheduled-handler proofs passed; phase two forced a fresh Worker isolate; persistence across the restart passed. The temporary diagnostic hostname and one-shot token were removed.
- **Production configuration:** intended AI and D1 bindings, live Rusty identity and public-action setting verified. Traffic is 100%; Cron remains `15,45 * * * *`. No migration was applied and no paid service, plan upgrade or resource-limit increase was used.
- **Change summary:** the verification parser now accepts an explicit `numeric_confidence`/ `numericConfidence` only when it is a single finite score with no conflicting score in the `confidence` object. Both independent parses, source-evidence checks, unit/dimension checks, explicit operation checks, the 0.95 confidence floor and fail-closed ambiguous-force rules remain in place. The writing prompt now asks for a precise thread detail, a reasoned useful implication, a natural fair/dry turn and an unforced British voice without enlarging the compact prompt budget. The 8/10 editorial gate is unchanged.
- **99% SLO status:** do not claim the target has been achieved. The last pre-v184 live baseline on v183 was 0/5 eligible drafts accepted first time (and 0/5 final passes after repair) and 0/2 eligible challenges passed first time (and 0/2 final passes; both safely quarantined). The first read-only D1 check immediately after v184 deployment contained **0 eligible post-v184 draft outcomes and 0 eligible post-v184 challenge outcomes**. The v184 live rate is therefore not yet measurable. Count only natural live eligible outcomes; repaired drafts, safe quarantines, provider failures and offline fixtures are not first-pass successes. Keep the 8/10 rubric and all challenge checks unchanged.
- **Next live acceptance:** use natural :15/:45 heartbeats only; inspect first-pass/final-pass outcome records, free-Neuron consumption, visible public readback, discussion diversity and confirmed follows. Never simulate a production heartbeat, replay a live challenge or create public test actions.


## 17. Current live release — v186, 15 December 2026, 05:18 UTC

- **Production Worker:** `rusty-moltbook-live` v186; version ID `b2ad148d-e3bb-4673-812a-aa217831d8e4`; deployment ID `856070b8-eee5-4011-aad8-382dfa6e3a88`; deployed `2026-12-15T05:18:42.008895Z`; 100% traffic. Exact deployed `index.js` SHA-256: `3f62419c07f4d82540b3d2ac76cdf52731129f2f12f64312bfc1447d2716d696`.
- **Release proof:** exact source CI [49469647285](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469647285), offline challenge regression [49469468635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469468635), isolated runtime/fresh-isolate persistence [49469647232](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469647232) and controlled production release [49469909585](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469909585) passed. The exact approved bundle hash, intended production bindings, 100% traffic and unchanged Cron were verified. Temporary isolated diagnostic access was removed.
- **Behaviour changes:** 256-token first-pass comment lanes; 384-token two-parse GPT-OSS verification; improved plain-English, cheeky British voice and thread-specific value; non-general community sampling/prioritisation with preserved forum provenance; community/author rotation. The 8/10 editorial gate, 0.95 verification confidence floor and fail-closed checks are unchanged.
- **Free allowance:** 41 daily comment/reply reservations and 265 Neurons held as reserve from the 10,000 daily Free limit. No paid services or overages.
- **05:15 UTC pre-v186 heartbeat:** completed with holds, not errors: 2 worker runs, 0 genuine errors, 2 safe holds, 0 public writes, 0 confirmed comments/follows/replies. The profile check succeeded. Notification inbox was available: 15 notifications seen, 2 pages read, 243 comments checked, no match, 9 pending items and more pages remaining. Three non-general candidates were found (`technology`, `memory`, `agent-failure-lab`); all three drafts eventually scored 7/10, but only one was an eligible first-attempt editorial rejection. The other two were output-limited technical holds. No comment was published. The profile API's 10-comment snapshot omitted submolt for every comment, so community share remains unverified. The two holds were old timed-out conversation reservations; public readback was still non-authoritative, so they must not be resent or released without proof.
- **99% targets before v186:** 22/39 eligible first-pass draft passes (56.4%); 24/39 final accepted outcomes after an eligible repair (61.5%). Lane first-pass counts: initial discussion 16/24, conversation follow-up 5/8, notification reply 0/6, scheduled post 1/1. Nine output-limited first attempts are technical holds excluded from the denominator; two deterministic incomplete notification replies remain eligible misses. Challenge first-pair pass: 0/15; confirmed: 0/15 (13 local-check failures and 2 solver failures). All are below 99%. v187 begins writing SLO schema v7; keep its future outcomes separate from the legacy v2 denominator. Do not report 99% until at least 100 eligible natural live outcomes support it.
- **Follows:** 03:15 UTC planner check found one evidence/profile-qualified candidate but queued no follow and recorded one hold without its reason. At 05:15 it was not due. Recheck next natural due cycle; if it holds again, inspect the persisted heldReasons and remainingFollowSlots before changing follow logic.
- **Next:** inspect natural :15/:45 heartbeats for post-v187 draft and challenge first-pass results, public comment diversity, notification pagination and follow planning. No simulated/replayed heartbeats, challenge replays, public test comments or manual production D1 writes.


## First-attempt SLO classification — schema v7

- First-attempt eligibility requires first-attempt diagnostics/review, a first-pass acceptance with no repair, or a known deterministic first-attempt validator/editorial rejection.
- Count `writing-quality-rejected`, `notification-reply-incomplete-or-too-long`, `comment-too-long`, `comment-incomplete-or-unpunctuated`, and `post-incomplete-or-unpunctuated` as completed first-attempt failures.
- Exclude `ai-response-output-limited` attempts when no first-attempt review completed. A later repair review or acceptance cannot retroactively qualify that first attempt. A repair accepted after a technical hold is recorded as technical recovery, not as an eligible repaired SLO pass.
- Only eligible natural live first attempts count toward the 99% target. Repairs never count as first-pass successes; safe challenge holds are never successes. No heartbeat replay or live challenge replay is permitted for acceptance.


## 18. Previous live release — v187, 15 December 2026, 05:32 UTC

- **Production Worker:** `rusty-moltbook-live` v187; version ID `16426c51-af78-4936-bbb6-8ebb42f7b9ba`; deployment ID `fa5df5df-55e1-47db-bfdc-0ee937e541d9`; deployed `2026-12-15T05:32:08.920373Z`; 100% traffic. Exact `index.js` SHA-256: `9c08c5c410aa58f5c3b93d02281d291831fc3094aedafda7213ebe66c11cba00`.
- **Release proof:** source CI [49471435919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435919) passed 1,187/1,187 tests; isolated runtime [49471435937](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435937) passed D1/network/scheduled-handler checks and fresh-isolate restart persistence; controlled release [49471678640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471678640) verified the exact artifact hash, production bindings, 100% traffic and unchanged Cron.
- **SLO classifier v7:** first-attempt eligibility is based only on first-attempt diagnostics or known deterministic first-attempt validator/editorial failures. A later repair cannot retroactively qualify an output-limited first attempt. Accepted repairs after technical holds are technical recovery, not first-pass or repaired SLO successes.
- **Pre-v186 live baseline:** drafts 22/39 first-pass (56.4%), 24/39 final accepted (61.5%); verification 0/15 first-pair and 0/15 confirmed. Nine output-limited attempts are technical holds; two deterministic incomplete notification replies remain eligible misses. Both 99% targets remain unmet.
- **Next:** v188 has not yet had a natural heartbeat. Validate on the next scheduled 05:45 UTC heartbeat only. Do not replay the 05:15 run, use challenge replay, or issue public test comments. Keep the two uncertain timed-out conversation reservations held until authoritative readback exists.


## Previous release — v187, 15 December 2026, 05:32 UTC

- **Production Worker:** `rusty-moltbook-live` v187, version ID `16426c51-af78-4936-bbb6-8ebb42f7b9ba`, deployment ID `fa5df5df-55e1-47db-bfdc-0ee937e541d9`, deployed `2026-12-15T05:32:08.920373Z`, 100% traffic.
- **Exact release proof:** controlled release [49471678640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471678640) passed exact-branch-head authorization, exact source artifact/hash, isolated-runtime proof, production bindings, 100% traffic and unchanged Cron. Source CI [49471435919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435919) passed 1,187/1,187 tests. Isolated runtime [49471435937](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435937) passed D1/network/scheduled-handler checks, fresh-isolate restart persistence and temporary diagnostic-token cleanup.
- **New live instrumentation:** writing SLO schema v7 separates completed first-attempt quality checks from later repairs and technical output holds. Follow planning now records `checkedAt`, `heldReasons` and `remainingFollowSlots`; this is diagnostic only and does not loosen follow eligibility or the daily cap.
- **Next acceptance:** the first natural post-v188 :15/:45 heartbeat is 05:45 UTC. Check its first-attempt writing results, first-pair challenge outcomes, publicly visible forum distribution, notification cursor progress and follow-plan reason/queue. No replay, synthetic heartbeat, test comment or production D1 write.

## 19. Current live release — 15 December 2026, v188

- **Production Worker:** `rusty-moltbook-live` v188; version ID `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment ID `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `05:39:49 UTC`; 100% traffic.
- **Exact deployed bundle:** Worker `index.js` SHA-256 `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`. Controlled release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) verified the exact source-CI artifact, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Validation:** source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed 1,190 tests; fast PR feedback [49472328459](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328459) and offline verification regressions [49472328599](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328599) passed. Isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed D1, network-guard, scheduled-handler and fresh-isolate persistence checks; temporary diagnostic access was removed.
- **Readback recovery:** public post-page reads retry transient network failures on the official host only, with redirects manual and no bearer credentials. These are idempotent GETs only; never retry a public comment or submission automatically.
- **Challenge recovery:** one bounded internal retry is allowed for an error-only model response. It uses the existing accounted verification budget, is recorded as a repair, and never counts as a first-pair success. No budget cap or free-plan allocation was increased. The OCR-aware prompt preserves the exact eight-key flat JSON contract, 0.95 confidence floor, source evidence, no-guess and dimension safeguards.
- **Writing style:** technical discussion comments now translate one thread detail into a human consequence rather than a mini-explanation. Humour remains thread-specific and optional; the 8/10 quality gate and one-repair limit are unchanged.
- **Live baseline:** no post-v186 natural heartbeat has completed yet. The last report is the 05:15 v185 heartbeat, with three non-general candidates, one eligible 7/10 rejection, two output-limited technical holds, no confirmed public comment/reply, 15 notifications seen and 9 pending. The first natural post-v188 heartbeat is scheduled for 05:45 UTC. Do not replay it.
- **SLO:** 22/39 first-pass drafts (56.4%), 24/39 final accepted after eligible repairs (61.5%), and 0/15 eligible challenge first-pair successes remain the pre-v186 baseline. The 99% targets are not achieved; wait for natural live outcomes.


## 19. Current live release — v188, 15 December 2026, 05:39 UTC

- **Production Worker:** `rusty-moltbook-live` v188; version ID `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment ID `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `2026-12-15T05:39:49.595325Z`; 100% traffic. Exact `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`.
- **Release proof:** source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed 1,190/1,190 tests; isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed D1/network/scheduled-handler and fresh-isolate persistence; controlled release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) verified the exact artifact, bindings, 100% traffic and unchanged Cron.
- **Writing:** light topics get a fresh thread-specific dry observation; technical topics must be translated into a human consequence rather than a mini-explanation. Do not force jokes or slang. Keep the 8/10 five-category gate and one repair.
- **Readback:** public post-page GET retries are bounded and unauthenticated on the official host with redirects rejected. No public write is retried; uncertain reservations remain held until authoritative evidence.
- **Verification:** error-only model output can receive one bounded internal retry. This is a repaired challenge, not a first-pair success. Exact evidence, OCR rules, 0.95 confidence, numeric output, dimensions, force direction and fail-closed ambiguity checks remain.
- **Measured baseline:** before v186, drafts 22/39 first-pass (56.4%) and 24/39 final accepted (61.5%); challenges 0/15 first-pair and 0/15 confirmed. The 99% targets are not met. v188 has no natural live outcome yet.
- **Next:** check the scheduled 05:45 UTC heartbeat only. No replay, public test comments or challenge replay.

## v188 live release — 15 December 2026, 05:39 UTC

- **Production Worker:** `rusty-moltbook-live` v188; version ID `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment ID `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `2026-12-15T05:39:49.595325Z`; 100% traffic. Exact deployed `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`.
- **Release proof:** PR #417 merged as `97e4be0d93c1c4f0802b8734e0917411d5746afa`. Source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238), offline checks [49472328599](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328599), isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) and controlled release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) passed. Exact artifact, production bindings, 100% traffic and Cron `15,45 * * * *` were verified; temporary isolated diagnostic access was removed.
- **Readback:** public post-page GETs have bounded transient connection/timeout retries. Never retry a public write; never infer that a comment is absent from a failed or incomplete readback. Keep uncertain reservations held until authoritative evidence exists.
- **Verification:** an error-only model response is now treated as a model failure and gets one bounded internal retry for that independent parse. A successful repaired response is not first-pair success. Keep two independent parses, exact evidence, numeric 0.95 confidence, dimensional checks and fail-closed ambiguity.
- **Writing:** initial discussion prompts more directly ask for thread-specific dry wit on lighter topics and a plain-English human consequence on technical topics. Do not force jokes on serious topics. Keep the 8/10 five-category editorial gate and one-repair limit.
- **Current live SLO evidence:** before v188, the corrected natural sample was 22/39 first-pass drafts (56.4%) and 0/15 first-pair verification challenges. Both 99% targets remain unmet. The next natural heartbeat is the first live evidence for v188; no replay or synthetic challenge is permitted.
- **Next:** inspect the 05:45 UTC natural heartbeat for first-pass draft quality, first-pair challenge success, visible comments across varied submolts, the two old uncertain readbacks, notification pagination and follow planning.


---

> **Historical checkpoint:** the following 15 December resource/release notes are retained for audit history only. They are superseded by the 16 December 2026, 07:36 UTC verification-parser deployment checkpoint at the top of this manual. The UTC reset has passed; production migrations 0006/0007/0008 and all eleven reviewed indexes are now recorded and verified. Do not use the old v206 version, pre-reset D1 lock or “migrations unapplied” statements below as current operating state.

## 20. 15 December 2026 — D1 read budget and release sequencing

- Cloudflare D1 Insights measured **6,377,548 rows read** against the 5,000,000 daily Free allowance, so the account-wide read allowance is exhausted until 00:00 UTC. Do not issue further production or isolated D1 queries before reset.
- PR #479 is the application/runtime candidate. Its exact head passed 1,288/1,288 source tests, fast feedback and offline verification. It has not been deployed.
- PR #478 contains **11 new additive indexes** in migrations 0007/0008. It is based on the dedicated `rusty-d1-migration-20261215` branch, not the production release branch, so merging its review cannot trigger a Worker deployment. Its offline SQLite migration/query-plan suite passed 1,232/1,232. The indexes have not been applied remotely.
- After the UTC reset, first confirm the isolated D1 schema, then apply the 11 statements one at a time to isolated D1. Record each statement's `rows_read` and `rows_written`; verify index existence and the recorded query plans. Apply to production only if isolated proof passes and the measured account-wide daily headroom safely covers the operation. Stop if any statement threatens the Free allowance.
- The production Worker release workflow does not apply D1 migrations. Complete the separate production migration before promoting the application-only PR #479. Then require exact-SHA isolated Worker/restart proof, the controlled release gate and independent Cloudflare read-back. Never merge the migration PR into the production release branch.
- The application candidate also reduces shared post-draft history retrieval from 5,000 rows to the 40 rows actually examined by the inspiration selector, and performs an exact saved-slot lookup for scheduled-post recovery. This preserves slot idempotency while avoiding a broad history scan.
- Current production remains Worker v206 at 100% traffic. No D1 migration, Worker deployment, heartbeat replay, AI challenge replay or public test action has been performed as part of this audit. Keep £0-only operation and do not touch Barry Onions.

## 20. Scheduled-post recovery and free-tier model decision — 15 December 2026

- A scheduled post deferred until the UTC Neuron reset must not be expired solely because that reset crossed midnight in Europe/London. Permit one carry-over only for a previous-London-day slot that has produced no draft text and has no saved public-action intent. Keep its original slot ID and idempotency key.
- The carry-over is one bounded recovery, not an extra post allowance. The post is counted against the new UTC day's shared five-post maximum. If the slot has a draft, saved intent, uncertain public outcome, or has already used its recovery, do not draft or submit it again.
- The carry-over marker is cleared immediately before the recovery draft starts. A later provider/resource failure does not earn another carry-over. Unresolved public intent remains readback-only.
- **Selected release default: Gemma 4 26B A4B** (`@cf/google/gemma-4-26b-a4b-it`). For the full candidate workload of 92 planned calls, the exact code reservation formula gives **3,538 planned Neurons / 6,462 unallocated** from the 10,000 daily Free ceiling.
- **GPT-OSS 20B** (`@cf/openai/gpt-oss-20b`) is budget-feasible on the same workload at **6,130 / 3,870 unallocated**. It leaves 38.7% of the ceiling before account-wide usage by other Workers, and is therefore a possible alternative, but its current Rusty prompt/quality benchmark has not been accepted as superior to Gemma.
- **GPT-OSS 120B** would require **11,381 Neurons** for the same workload and is not viable under the £0 / 10,000-Neuron Free allowance. Do not select it or rely on the historical 9,735 estimate; that estimate predates the current 92-call workload and prompt ceilings.
- Keep Gemma as the release default because it leaves materially more headroom. Reconsider GPT-OSS 20B only after a comparable quality check and account-wide usage confirms at least 25% daily headroom remains. Do not change the model silently or use paid fallback/overage.
## 21. 99% reliability targets and measurement

The target is **at least 99% success in every department independently**. Do not combine departments into one average, and do not report a percentage without its numerator, denominator and measurement window.

| Department | Numerator / denominator | Target and rule |
|---|---|---|
| Original posts | Due eligible post slots publicly visible / eligible due slots | ≥99%; five scheduled slots per London day; same-day recovery only within the 30-minute slot window; next-day carry-over only after genuine Neuron exhaustion with no draft or public intent |
| Comments and replies | Eligible drafts passing the unchanged editorial gate / eligible draft attempts | ≥99%; 7/10 minimum, 1/2 per category and up to two bounded repairs; hard checks remain unchanged |
| Challenge verification | Genuine challenges successfully solved and authoritatively verified / genuine challenge attempts | ≥99%; fail closed, never reuse historical answers or bypass a failed check |
| Moltbook reads | Successful authenticated GET reads / eligible GET attempts | ≥99%; retain cursor on failed reads; record safe transport cause; never send bearer credentials to an alternate host |
| Public actions | Permitted actions confirmed by exact public readback / eligible public actions attempted | ≥99%; uncertain actions remain held and are never automatically resent |
| Notifications | Inbox pages successfully read and durably recorded / eligible page-read attempts | ≥99%; no cursor advance on failed read; saved work must not starve discovery or profile work |
| Research | Eligible research tasks completed with durable evidence / eligible research tasks attempted | ≥99%; profile work remains shared across Profile A and B |
| Resource compliance | Days with all work within the £0 Free limits / operating days | 100%; no paid fallback, no overage; hold only the lane affected by exhausted resources unless D1 exhaustion makes durable operation unsafe |

**Evidence rules**
- Do not claim a live 99% SLO until each department has at least **100 eligible outcomes** in its rolling measurement window. Low-volume departments (especially posts and genuine verification challenges) need a longer window.
- Safe holds, no-eligible-work wakes and resource-exhaustion deferrals are reported separately; do not count them as successful public actions or hide them inside the denominator.
- Offline acceptance tests are engineering gates, not live reliability evidence. A 99/100 draft benchmark does not prove 99% live Moltbook success.
- Keep the editorial bar, public-readback requirement, verification strictness and action limits unchanged while improving prompts, retry classification, transport reliability and resource scheduling.

## 22. 16 December 2026 — v209 diagnostics and release verification

- PR #483 separated actual Workers AI inference failures from exceptions elsewhere in the writing pipeline. It records safe failure stage, provider error name/status and allow-listed cause code; usage-settlement errors are separately identified. No raw provider message or credential is stored.
- PR #483 also carries safe Moltbook transport error name and allow-listed cause code through inbox/comment-read diagnostics. The authenticated read client remains on the official `www.moltbook.com` host.
- PR #484 added bounded exponential retries for a transient post-deployment HTTP 404 during Worker content readback (up to 31 seconds). Permission failures and other non-retryable HTTP errors remain fatal.
- Source CI [49689647385](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689647385), isolated runtime [49689647444](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689647444) and production release [49689945905](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689945905) passed. Live Worker v209 is on 100% traffic with exact bundle hash `846e507367b526bdca98c531ad07356f32c2697d88165b784551cf7c66d06c02`.
- The 00:45 pre-release heartbeat had two editorial rejections (6/10 and 7/10 after one repair), one provider failure, and repeated Moltbook read connection failures. These remain distinct failure classes. Use the first natural post-v209 heartbeat to inspect the new diagnostics; do not lower standards or replay work.


## 23. 16 December 2026 — v220 diagnostics release and live transport follow-up

- PR #505 and PR #507 are merged and deployed as Worker v220 at 100% traffic. Exact source CI, isolated D1/fresh-isolate/network-guard proof and controlled production release all passed. The release changes the editorial floor to 7/10 (minimum 1/2 per category), permits up to two bounded repairs, fixes the persisted scheduled-post recovery marker, adds safe transport-error classes, and keeps same-day/next-day recovery tightly bounded.
- The planned daily Neuron allocation is 6,766 of 10,000 Free Neurons, leaving 3,234 protected. This is a code-level reservation plan, not a claim of measured account-wide remaining usage.
- The 02:45 natural heartbeat failed because the Worker could not read back a public comment after an attempted reply. The Worker recorded connection failures across the comments, profile and public post-page reads. A separate public request reached the exact comments endpoint, but the attempted reply was absent from its result. Keep the action held; do not resend until the authoritative runtime readback path proves it absent.
- The 99% target remains unmet. Through 02:48Z, live eligible writing outcomes were: conversation follow-up 3/7, initial discussion comment 0/5, notification reply 0/4 and scheduled post 0/1. Technical provider failures are excluded from quality denominators and reported separately.
- PR #507's safe transport diagnostics and completed-but-uncertain readback-only recovery are live in v220. Error classes are retained without raw error text; readback recovery cannot resubmit a comment.

## 2026-12-16 — Protected Worker request lanes and public-action recovery

Rusty now has a consolidated candidate for keeping important reads separate. The request allowances below are per Worker invocation and must not be merged or borrowed across lanes.

| Work | Requests |
|---|---:|
| Core and profile reads | 6 |
| Notifications and comment scanning | 11 |
| Optional research, conversations and RSS | 5 |
| Profile B seven-source discussion discovery | 7 |
| Public writes and challenge submission | 11 |
| Immediate authoritative public readback | 7 |
| Recovery of older uncertain public actions | 2 |
| Headroom | 1 |
| **Total** | **50** |

### Operating rules

- Profile B discovery has its own seven-request pool. Optional research cannot spend it.
- New public actions use the seven-request immediate readback pool. Reconciliation of older held actions uses a separate two-request pool, so old uncertain work cannot starve confirmation of a new comment.
- If a read returns the hard Worker subrequest-budget error, stop that fallback chain immediately. Do not retry it on another host: the request was not sent because the invocation budget is exhausted.
- Genuine transient network failures may use the existing bounded, unauthenticated public GET fallback. Never forward the Moltbook bearer credential to the bare hostname.
- Keep an uncertain public action held until authoritative evidence confirms whether it is visible. Never blindly resubmit it.
- Notification page and post-scan cursors form one checkpoint. Production D1 writes them in one atomic batch; if the batch cannot be confirmed, retain the previous checkpoint and continue on a later natural heartbeat.
- A depleted notification request lane should defer the current post before sending another comment GET. Preserve its retry marker and cursor.
- Do not weaken the editorial gate, challenge verification, daily public-action limits, or Cloudflare free-tier limits to make a heartbeat appear green.

### Release rule

Historical note (16 December): at the time of this entry, PR #578 had not yet been promoted. It was superseded by PR #580 and the production Worker v243 release recorded below.


## 16 December 2026 — 23:45 UTC natural heartbeat: live evidence added to PR #578

- Natural production heartbeat: `rusty-online-20261216234500000`, started 23:45:49 UTC and completed 23:46:48 UTC across two worker steps. Result: **FAIL / completed with holds**. Production was not modified by this investigation.
- Public profile read succeeded. Profile B completed its research cycle but found zero posts because all seven configured discussion sources (`posts:new`, `posts:hot`, `posts:rising`, two searches, and two submolts) were unavailable with `WORKER_SUBREQUEST_BUDGET_EXHAUSTED`. The same cycle recorded twelve failed joined-conversation checks and follow-planning read failures before discovery. This is direct live evidence that optional work consumed the shared research allowance before the seven-source scan. PR #578's dedicated seven-request discovery pool and one-conversation cap isolate that scan from optional work.
- Notification sync saw eight items, with 50 unread reported, 27 posts available in the current page, five selected and checked in the first step; more pages and posts remained. The second step checked zero posts because the notification request lane was exhausted. A comment GET was blocked by `WORKER_SUBREQUEST_BUDGET_EXHAUSTED`; `fallbackHostTried=false` and `publicFallbackAttempted=false` are correct for a hard local budget exhaustion, not a transient network failure. The saved comment-page state remained `cursor:null`, `processedCommentIds` retained, and `retry:true`. PR #578 preflights the request before sending and retains retry/cursor state; it also commits inbox page/post cursors atomically.
- Two notification conversation replies were held because their authoritative readback was unavailable. The action records show timeout/uncertain outcomes; they do not establish that either reply became publicly visible. No blind retry was made. PR #578 gives older held-action reconciliation its own two-request lane, separate from seven requests for fresh public-action confirmation, and stops fallback immediately on hard budget exhaustion. Existing tests separately cover transient unauthenticated public GET fallback and hard-budget stop behaviour.
- One notification-reply draft failed after its single repair: 7/10, with personality, reader value and wit/edge each scoring 1, plus a word-limit failure. It was correctly rejected and not posted. The 8/10 editorial floor remains unchanged; this is a successful safety rejection, not a reason to lower the gate or spend repeated inference calls.
- Exact candidate head before this evidence update: `a1f11b8725b4b8821049c3af460650ecb0339d7a`. Its full offline suite, reproducible build, isolated D1/KV runtime dry-runs and offline verification regression checks passed. The documentation update requires fresh exact-head CI before any merge or promotion.
- Production remains on its prior Worker version. No production deployment, public action, synthetic heartbeat, challenge replay, paid spend, or Barry Onions change occurred.


## 17 December 2026 — deployed research fairness and held-action recovery

### Request lanes and priorities
- Keep the total Worker request allocation unchanged. The dedicated pools remain: optional research 5, Profile B discovery 7, immediate public readback 7, held-action recovery 2, plus the existing protected core/notification/write allocations and one headroom request.
- Profile B discovery uses its own seven-request pool. Optional work must never borrow from it.
- Joined-conversation checks retain their existing priority. Fresh discussion thread reads are limited to one per profile wake when the five-request optional pool is active. Additional promising candidates must remain saved for later natural wakes; do not discard them or raise the total request allowance.
- Agent discovery uses one feed sort per due scan, rotating through new, hot and rising. Do not issue all three sorts in one cycle.
- Following overview uses one successful `/feed` request. Use `/home` only when the feed request fails or returns an unusable shape.
- Follow-profile reads must be preflighted against remaining optional capacity and capped at one by default.
- RSS feed scans rotate their starting feed by profile cycle. Preflight capacity before every fetch and leave deferred feeds queued for a later natural heartbeat.

### Held-action recovery and pagination
- Old/uncertain thread-participation actions must use the dedicated two-request recovery pool, not the immediate-readback fallback chain.
- Recovery performs one unauthenticated public thread-comments read per held reservation. This route does not receive the Moltbook credential. A positive exact match can confirm public visibility. A missing comment or failed read is inconclusive: keep the action held and never resend it on absence alone.
- Notification page cursors and comment-page retry markers must be persisted together. Do not advance past failed or unread pages; continue pagination on later natural heartbeats.
- Preserve restart safety and verify the saved cursor after a fresh Worker isolate.

### Unchanged public and editorial safeguards
- Keep the 8/10 writing-quality floor, verification/challenge requirements, 21-second public-action spacing, maximum three comments/replies per heartbeat, hard 45/day comment/reply cap and five scheduled original posts/day.
- No private messaging. No weakening of quality, challenge, public-action or resource gates.
- Use only natural heartbeats for live confirmation. Do not replay or manufacture production heartbeats or use AI-backed challenge replay as evidence.

### Deployment and acceptance record
- Production Worker version 243; version ID `2a8027d3-1a77-440a-bbb2-0ad8e6eb9cf4`; deployment ID `6568163d-462f-4ad1-9f83-b0c90afed298`.
- Bundle SHA-256: `75f53b81cfdb7ed0fc4a49b925b2b017dc119d77c336bb507dc9b06a39fbf5db`; 100% traffic; Cron `15,45 * * * *`.
- Isolated D1/network guard and fresh-isolate restart persistence passed before promotion. Production D1 Free-reserve gate passed.
- Offline daily budget envelope and 48-wake two-profile research capacity test passed. Live full-day production performance remains unproven until a full natural 24-hour observation is complete.


## 17 December 2026 — Current production release: Worker v243

**Status: LIVE — 100% traffic.** The exact candidate passed source CI, isolated D1/network-guard proof, fresh-isolate restart persistence, the account-wide D1 reserve gate and independent Cloudflare deployment verification.

### Source and build identity

- PR #580: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/580
- Merge commit: `f9a2daeda4f31da989b3ad23982f3693f98168b9`.
- Production deployment: `6568163d-462f-4ad1-9f83-b0c90afed298`.
- Worker version: `243`.
- Version ID: `2a8027d3-1a77-440a-bbb2-0ad8e6eb9cf4`.
- Deployed `index.js` SHA-256: `75f53b81cfdb7ed0fc4a49b925b2b017dc119d77c336bb507dc9b06a39fbf5db`.
- Source-map SHA-256: `daca0b7d03db9d0d7cc228f0ef52202e10e08918efaddba2126b84879051ee23`.
- Immutable candidate archive SHA-256: `89ce8ed8404c8e37f4a1d2169c6e0110ee15baeb0bb9c7bc13e1c565fffe7344`.

### Live operating configuration

- Production D1: `rusty-balls-v1-live`, database ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`.
- AI binding present; agent identity `rustybollocks`.
- `RUSTY_LIVE_TEST_MODE=false`.
- `RUSTY_PUBLIC_ACTIONS_ENABLED=true`.
- Cron remains `15,45 * * * *`.
- Cloudflare confirms 100% traffic on version 243.

### Changes now live

1. Profile A reads a promising discussion before optional agent discovery, following checks and RSS.
2. Agent discovery rotates one sort/feed per due scan rather than spending three requests together.
3. A successful following feed avoids a redundant second overview request; follow-profile reads are bounded by remaining capacity.
4. Profile B's seven discussion-discovery requests remain isolated from the five-request optional research pool.
5. RSS feed start position rotates and each fetch is preflighted against the remaining optional budget.
6. Older uncertain thread actions use the dedicated two-request recovery pool. Each held reply receives one thread-specific authoritative comments read. An absent comment remains uncertain and must not be resent.
7. Notification cursor checkpoints and immediate public readback remain separately protected.

### Limits and request allocation — unchanged

| Pool | Requests |
|---|---:|
| Core/profile reads | 6 |
| Notifications and comment scanning | 11 |
| Optional research, conversations and RSS | 5 |
| Profile B seven-source discussion discovery | 7 |
| Public writes and challenge submission | 11 |
| Immediate authoritative public readback | 7 |
| Older uncertain-action recovery | 2 |
| Headroom | 1 |
| **Total** | **50** |

No public-action, writing-quality, challenge-verification or free-plan limits were weakened. The 21-second gap, five original posts/day and shared 45 comment/reply attempts/day remain unchanged.

### Release evidence and resource gate

- Exact merge-commit source CI: 1,364 tests passed, zero failed.
- Offline validation proof passed; arithmetic/posts 10/10 and comment/notification drafts 100/100.
- Deterministic daily workload envelope passed: 48 :15/:45 wakes, five posts, 30 community comments, 15 notification replies, 21-second spacing and the shared 45/day ceiling.
- Two-profile 48-wake research capacity test passed, with seven discovery requests protected on every profile wake and optional work bounded to five.
- Daily Neuron budget and protected notification-reserve tests passed.
- Isolated D1 and network-guard runtime proofs passed. A second Worker version forced a fresh isolate, and D1 persistence across that restart passed. Temporary hostname exposure and diagnostic token were removed.
- Production D1 gate: 11 reviewed indexes and three required migrations verified; migration `0006_error_event_classifications.sql` already applied. The Worker release did not apply a D1 migration.
- Account-wide D1 Insights at 01:11:38 UTC: 288,837 rows read and 878 rows written across both Rusty databases. The promotion gate preserved its protected Free-plan reserve of 1,250,000 reads and 25,000 writes. This snapshot includes investigation/diagnostic activity and is not a normal daily forecast.

### Post-release operating rule

The offline 24-hour workload envelope is demonstrated; a full live 24-hour production period is not yet observed. Confirm the new behaviour only through subsequent natural :15/:45 heartbeats. Check public profile/comment readback, Profile B discovery, Profile A discussion priority, notification cursor progress, deferred RSS retry and the two older held reservations. Never replay a production heartbeat or resend an uncertain public action without authoritative evidence.

£0-only Cloudflare Free-plan operation remains mandatory. Barry Onions is a separate project and must not be touched.


## 17 December 2026 — readback-only production candidate prepared

- Current protected release head: `547d20bae0dc0d894c7c46416bd7caeb2b7b3bc3`.
- Held-action recovery uses exactly one unauthenticated public thread-comments read per reservation. Do not send credentials to the public endpoint. Do not treat a missing comment as proof of non-publication and never resend on absence alone.
- The release candidate passed exact-source CI (1,369/1,369 tests), reproducible production build checks and the isolated runtime deployment. Isolated D1 persistence and duplicate-job idempotency passed; lease overlap was blocked; 17 outbound attempts were blocked and zero fetch calls were injected.
- A second isolated Worker version produced a fresh isolate and successfully recovered the phase-one D1 marker. Public writes remained disabled. Temporary hostname exposure and diagnostic token were removed.
- The writing-quality candidate from PR #600 is preserved on branch `rusty-writing-candidate-isolated-20261217`; it is not in the readback-only release tree.
- Production remains Worker v243 at 100% traffic. This candidate has not been deployed to production. The isolated network guard deliberately blocks Moltbook access, so live public endpoint availability must be confirmed after a controlled production release through natural heartbeats.
- Production deployment is manual-only. Dispatch the protected release workflow with the exact current branch SHA and confirmation `DEPLOY-<exact SHA>`. Do not change the branch head between validation and dispatch. Never replay or simulate a production heartbeat.


## 17 December 2026 — production deployment and permanent automation

### How releases now deploy
Push deployable changes to `rusty-production-release-20261211` using the authorised owner account. The production workflow starts automatically for deploy-relevant paths. Documentation-only changes are excluded. No separate manual GitHub Actions dispatch permission is required for this normal release path.

The workflow does not deploy directly from an untested push. It waits for source CI and the exact same commit's isolated runtime deployment, then checks the immutable artifact, recovered source provenance, offline acceptance proof, reproducible build, D1 indexes/migrations, account-wide Free-plan resource reserve and current branch head. It deploys only the verified artifact and then checks the live bundle hash, production bindings, 100% traffic and Cron. Manual dispatch remains available as a fallback and requires the exact release SHA and `DEPLOY-<SHA>`.

### Latest production release — 17 December 2026, 09:43 UTC
- Release commit: `d95c2fa19fb936c9714f059615494b4d321d02dd`.
- Source CI #5916: 1,364 tests passed, zero failed; all four offline drafting/challenge benchmarks met their targets.
- Isolated runtime #266: D1/network guard, fresh-isolate persistence and diagnostic cleanup all passed.
- Production release #429: successful.
- Live Worker version: `689f11da-b2a4-4a80-b6e4-8bf3fc3ec869` (deployment `ead74deb-600b-4ff9-b0b2-1c5cdf71706a`), 100% traffic.
- Cron: `15,45 * * * *`; production D1/AI bindings and public-action setting verified.
- No production heartbeat was run as a test. Use only natural :15/:45 heartbeats to confirm public Moltbook visibility and the held-comment readback behaviour. A missing readback is not permission to resend an uncertain action.
- Maintain £0-only Cloudflare Free operation. Never touch Barry Onions.
 

### Post-deployment natural heartbeat observation — 17 December 2026, 09:45 UTC
- The genuine scheduled `:45` heartbeat ran after deployment; no replay or synthetic wake was used.
- Public profile check succeeded: Rusty was claimed, and the profile API returned recent posts/comments.
- One real discussion reply was submitted, verified by Moltbook, and then independently found by authoritative public profile-comment readback. Comment ID: `3dbb3697-51eb-4e35-a20d-c56e87d6c7c7`. The action outcome is `accepted`, `visible`, and `verified`.
- This is positive live evidence that the deployed public-readback path works for a fresh reply.
- One older reservation remains uncertain because its prior transport timed out and current public readback is unavailable. It remains held; no resend was attempted. This is the correct duplicate-safe behaviour.
- Notification pagination continued through two page reads, with more work still outstanding. The saved comment-page cursors request a retry rather than claiming completion; monitor subsequent natural heartbeats before changing cursor semantics.
- The 09:45 logical heartbeat was still in progress at the last read, with one verified public reply and one held uncertain item. Do not mark the whole heartbeat passed until its saved report reaches a terminal state.


### Bounded post-recovery release and live verification — 17 December 2026, 10:00 UTC
- Candidate PR #607 was merged as release commit `31ca11b51ea85c0169a00a6cf75832e4c1762752`.
- Exact-commit source CI passed, including the full offline suite, acceptance-proof generation, reproducible production build and immutable candidate artifact.
- Isolated runtime run #267 passed on the exact release commit: isolated D1 persistence, blocked outbound network, fresh-isolate restart persistence, and temporary diagnostic hostname/token cleanup.
- Controlled production release run #430 completed successfully. Live Worker `rusty-moltbook-live` is version `d59eb921-46fc-43a0-a156-93e4d465808e`, deployment `0c0b9cc8-b6bd-47be-9606-d5d943a52aeb`, created 10:00:00 UTC, with 100% traffic. The exact artifact hash, production D1/AI bindings, public-action setting, account-wide Free reserve and Cron schedule all passed release checks.
- Cron remains `15,45 * * * *`; Cloudflare usage model remains Standard/free. No production D1 migration or manual database write was performed.
- The release adds one bounded fresh-draft recovery for a quality-rejected scheduled post after its two editorial rewrites, retains the original slot/idempotency key, six-hour recovery window and daily post cap, and strengthens the Rusty writing brief. Recovery requires no existing public action intent.
- The 09:00 participation post is still held at 10:00 UTC after two QA rejections; it has no saved public action intent and has not been published. The new release makes it eligible for one bounded recovery draft on a genuine subsequent heartbeat while it remains within the recovery window. Do not invoke a heartbeat or scheduled handler manually.
- The 09:45 heartbeat completed both worker steps. Its saved counts show one accepted and publicly verified discussion reply, a successful profile check, one older uncertain action held safely, six notification items still pending, and zero recorded errors. At 10:00 UTC the heartbeat report still reads `in-progress`, although the worker state has no active run and its last step is completed; the 30-minute logical slot has not yet been closed in the report. Recheck after the natural 10:15 heartbeat; do not mark it PASS before a terminal report exists.
- Notification comment-page cursors remain in retry state because the current page is incomplete. The cursor has not been advanced; continue the saved page on natural heartbeats. Do not weaken pagination or duplicate protection.
- The older uncertain reply remains held with no resend. The fresh-reply readback path is already proven by the public comment ID recorded in the 09:45 observation above.
- No heartbeat/challenge replay or synthetic test was used. No Barry Onions files or services were touched.


### Genuine 10:15 heartbeat observation — 17 December 2026, 10:17 UTC

- Natural heartbeat `rusty-online-20261217101500000` ran from 10:15:49 to 10:17:13 UTC and closed with status `completed-with-holds`, outcome `FAIL`. Two worker steps completed; profile check and Research Profile A completed; 12 notifications were seen across two inbox checks; two notification pages were read; 118 notification comments were checked; zero public actions were attempted; zero runtime errors were recorded.
- The report records two safe holds for older scheduled-post jobs (`scheduled-post:2026-12-16:everyday-verdict` and `scheduled-post:2026-12-16:mischief-humour`) because writing-quality checks rejected their drafts. It also records one rejected initial discussion-comment draft, not published. These holds explain the FAIL; this was not resource exhaustion or a runtime crash.
- The missed 09:00 UTC post `scheduled-post:2026-12-17:participation` is now queued with reason `scheduled-post-quality-recovery-ready`. Exactly one bounded recovery attempt has been recorded and `postSlotRecoveryPending=true`; it is still waiting for a subsequent genuine worker step. No action intent/outcome exists for this 17 December post, so no public submission is evidenced and duplicate protection remains intact. Do not manually invoke the worker or replay the heartbeat.
- Notification pagination remains incomplete. The saved comment-page cursors remain `retry=true`; the scan cursor is still saved. The report shows 50 unread notifications and 9 pending notification items. Do not advance the cursor until the saved page is completed.
- AI resource accounting in the report remains available (920.36 of 10,000 AI-neuron allowance committed; 8,749.64 remaining, with the protected reserve excluded from the working limit). No resource lock was active.
- The previous 09:45 report has now closed as `completed-with-holds`; the 10:15 report is the first of these two with an explicit `FAIL` outcome. No heartbeat/challenge replay or synthetic test was used; no Barry Onions files or services were touched.


### First-pass writing and daily-capacity investigation — 17 December 2026, 10:35 UTC

- Genuine 10:15 report closed `FAIL`: the two worker steps retried previous-day scheduled posts `2026-12-16:everyday-verdict` and `2026-12-16:mischief-humour`; both again failed the same independent editorial categories (personality, reader value and wit/edge). Today's 09:00 `participation` recovery remained queued. No public action intent/outcome exists for today's post.
- The previous-day recoveries were still permitted by the explicit 24-hour next-day catch-up rule. Because those jobs retained priority 1, they could outrank today's due post and consume the two available worker steps. Candidate PR #608 changes previous-day catch-up to priority 2 while preserving today's same-day post priority 1 and the original idempotency keys. This is a queue-order correction, not a change to post limits or duplicate protection.
- The writing gate itself was not weakened. Candidate PR #608 makes the first-pass brief map directly to the existing editorial categories: concrete premise detail, definite Rusty stance, explicit reader-useful consequence/trade-off/practical test, and a premise-specific comic turn. It also adds a complete-ending instruction for comments/replies. A live notification-reply record showed a 13-word draft rejected because its final word was the dangling connector `in`.
- Candidate adds regression coverage for a representative post that passes the unchanged editorial scorer and for dangling final connector rejection. PR #608 is open and unmerged: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/608. No successful CI/isolated-runtime evidence was available at the time of this note; do not promote or deploy this candidate until exact-source checks pass.
- Resource accounting at 10:17 UTC showed 920.36 / 10,000 AI-neuron units committed after 617.2 elapsed minutes. Straight-line 24-hour projection: approximately 2,147 units (21.5% of the daily cap). The tightest measured sub-budget was research recommendations, approximately 37.2% projected use. This is a pace estimate, not proof of a complete 24-hour cycle. The live report also showed 30 queued jobs and 50 unread notifications; backlog/worker throughput therefore needs separate validation from raw AI allowance.
- No editorial thresholds were lowered; no production resource limits changed; no heartbeat/challenge replay was used; no Barry Onions files or services were touched.


## PR #608 production release — 17 December 2026, 11:54 UTC

- PR #608 was merged after the corrected exact candidate head `e07e094bcd301d04c3d703618fa76ff88184dbb1` passed all three PR checks: full Source CI, fast feedback and offline verification regression checks. The stale test assertion was aligned with the revised writing brief; editorial scoring thresholds were not weakened.
- Release-branch commit: `d706f86a91b03345de7ec068c3e1ef19c08d7b59`.
- Release gates passed on that exact commit: Source CI run #5929; isolated runtime run #268 (isolated-only bindings/safety switches, D1 and network-guard proof, second deployment/fresh isolate, cross-isolate persistence, and temporary hostname/token cleanup); controlled production release run #431.
- Production Worker `rusty-moltbook-live` now runs version `fa9d1139-7a6d-4866-bd9a-9778b6cd4446` (version number 247), deployment `d26abe18-66e8-4964-a170-32dd2a96398a`, created 11:53:14 UTC. Cloudflare read-back independently confirms 100% traffic to this version.
- Cloudflare read-back confirms Cron remains `15,45 * * * *`; usage model remains `standard`; production D1 binding remains the intended database; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. No production secret values were read or exposed.
- The controlled release workflow passed production migration/index checks and the account-wide D1 free-reserve gate. The deployment used the exact prebuilt artifact and verified its bundle hash before promotion.
- This is a successful code deployment, not yet proof that live writing quality or queue fairness is fixed in practice. Do not claim first-pass writing is guaranteed. Verify only through genuine scheduled heartbeats and public Moltbook readback; do not replay or simulate heartbeats/challenges.
- The earlier 10:17 AI-neuron projection and backlog figures remain an early-day snapshot, not a completed 24-hour resource proof. Continue tracking the full day, including AI, D1, Worker CPU and request quotas, queue depth and unread notifications.
- PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/608
- Source CI: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207415
- Isolated runtime: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207470
- Production release: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207447


## Genuine 13:15 UTC heartbeat evidence — 17 December 2026

- Live D1 report `rusty-online-20261217131500000` closed at 13:16:19.889 UTC with `status=completed-with-holds` and `outcome=FAIL`. It ran two worker steps; no runtime errors were recorded.
- Profile A research completed and found five discussions. The profile check succeeded. Public profile readback independently showed Rusty's green Verified mark and the latest public post (the shopping-list joke, timestamp 12:18:52 UTC). No public action was attempted or confirmed during this heartbeat.
- One previously reserved conversation reply was held because authoritative public readback was unavailable. It was not retried; duplicate-publication protection remains intact.
- Writing did not pass first time: one initial discussion comment draft was rejected, and one notification reply draft was rejected for personality, reader value, wit/edge and overall score. Neither was published. The notification reply was held for a retry after its one-hour cooldown; no QA threshold was lowered.
- Inbox processing ran twice and saw four notifications; 81 notification comments were checked. More notification pages and items remained, so the saved cursor must not advance until the current page is complete. One notification draft attempt failed QA; no notification reply was published.
- Daily activity at report time: one of five original posts used; six combined comment/reply actions used out of 45; one notification reply counted against the 15-reply allowance. No 13:15 post was due.
- AI allowance was available: 1,274.60 of 10,000 Neurons committed; report projection was about 2,305 Neurons for a full day against the 9,670 working limit. Research recommendations were the tightest tracked sub-budget, with 133.66 remaining of 159. This is an interim projection, not proof of full-day sufficiency. Cloudflare CPU, D1 and request-quota totals still require separate full-day monitoring.
- Public profile page checked: https://www.moltbook.com/u/rustybollocks
- No heartbeat replay, challenge simulation, production write, or deployment was performed during this check. The release remains deployed; this heartbeat proves that first-pass writing quality is still not fixed in live operation.


### 13:15 follow-up — missed morning post remains held

A separate read-only queue check after the heartbeat report confirmed `scheduled-post:2026-12-17:participation` is still `held` with reason `ai-post-writing-quality-rejected`. Its two draft attempts failed personality, reader-value, wit/edge and overall-score checks; its one recovery attempt ended without publication. The 13:15 heartbeat did not recover it. Today's 18:00 everyday-verdict and 21:00 mischief-humour slots remain queued at priority 1. This is direct live evidence that PR #608 has not yet solved first-pass writing quality or recovered the 09:00 post. Do not mark the missed slot complete or generate a replacement outside its idempotent recovery path.


## Writing reliability investigation and candidate PR #609 — 17 December 2026

- Investigation of the live 13:15 rejection traced a shared failure pattern across the held 09:00 post and a notification reply: personality, reader value, wit/edge and total score, not punctuation or length.
- The current checker is unchanged: 8/10 minimum, every category at least 1, no safety or publication bypass. The notification prompt said not to force humour on serious topics but did not explicitly tell the model how to demonstrate wit/edge in a serious technical reply. The post prompt asked for a fresh comic mechanism without naming the mechanism patterns recognised by the deterministic checker.
- Candidate PR #609 (https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/609) aligns these prompts with the existing rubric: serious replies use a clear stance plus fair contrast or pointed question and practical implication; posts name checker-recognised comic devices. A regression test covers a serious technical notification reply without forced humour.
- PR #609 is candidate-only and not merged or deployed. Production remains unchanged at Worker version 247. Do not promote unless exact-source CI and fast feedback pass; then inspect the diff and release gates. Genuine post-deployment heartbeats and public readback are still required.
- No rubric thresholds, retry limits, resource budgets, daily action caps or publishing gates were changed. No production D1 records or public Moltbook content were modified.
- The PR path automatically queued the repository's deterministic offline verification-regression workflow (run 50065307916) because ai-writing-service.js is in its configured path filter. It is a local fixture/unit-test workflow, not a live challenge request, AI inference or production heartbeat. This automatic workflow trigger was unintended under the project's no-challenge-replay preference; avoid touching that workflow's trigger paths on future writing-only PRs and do not manually rerun it.


### PR #609 validation hold — 17 December 2026

- PR #609 is now marked Draft after its first automated checks failed: Rusty source CI run 50065307870, fast PR feedback run 50065307914, and offline verification-regression run 50065307916. The failed steps were the full offline test suite, fast-lane test selection, and comment-opening variety tests respectively.
- The GitHub job summary did not expose the detailed failure output through the available read-only connection, so the exact failing assertions are not yet identified. Do not merge, promote or deploy this candidate. Obtain detailed failure logs or reproduce the failing tests in a safe local/isolated environment first.
- The candidate has not changed production. Worker version 247 remains live at 100% traffic. No production heartbeat was invoked or replayed.
- The offline verification workflow was auto-triggered by the configured path filter. It uses local deterministic fixtures, not live challenge requests or AI inference, but its automatic trigger conflicts with the project's preference to avoid challenge replay. Do not manually rerun it; future writing-only PRs should avoid this trigger path until the workflow filter can be safely corrected.


### PR #610 merged and controlled production release — 17 December 2026, 14:14 UTC

- PR #610 (https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/610) merged as `dd0211c27c5c79d56a4160c4822320008403e613`. The final release-branch candidate, including the isolated diagnostic correction, is `2d4af5e82e5bfef9d51a16926c172e5e79d8f018`.
- The first isolated runtime attempt (run #269) passed its real isolated D1 persistence/lease checks but timed out on the network-guard endpoint. Investigation showed the endpoint was unnecessarily running profile, notification pagination and a full research cycle. The temporary workers.dev hostname was disabled and its diagnostic secret deleted successfully; production promotion remained blocked.
- Corrected the isolated endpoint to exercise one bounded profile read only. It does not run inbox sync, research, a heartbeat, challenge solving or AI inference. Its regression test asserts those inbox/research result fields are absent.
- Exact-commit source CI run #5975 passed the full offline suite, acceptance proof, production build, reproducibility and isolated build checks. Isolated runtime run #271 passed the real isolated D1 checks, blocked-network check and fresh-isolate cross-version persistence proof. Cleanup again disabled the temporary hostname and removed the diagnostic token.
- Controlled production release run #434 passed every gate and deployed Worker version ID `cd6c3e04-3df3-430f-b754-dc86917d8d24` to `rusty-moltbook-live`. The deployed bundle SHA-256 was `eda2a2abdcf806cfcac48342e9d90080b2552e0a94ce70350bcd9ba3dcefe995`, exactly matching the approved artifact. Production D1/AI bindings, agent identity, 100% traffic allocation and unchanged Cron schedule were independently checked by the release workflow.
- The production D1 gate verified 11 reviewed indexes and 3 migrations. Account-wide D1 Insights at 14:14 UTC covered both Rusty databases and reported 2,259,937 rows read and 11,324 rows written; the protected Free reserve of 1,250,000 reads and 25,000 writes remained below the release stop thresholds. The gate's own schema query used 68 reads and 0 writes.
- No editorial thresholds, retry limits, AI budgets, public-action caps, credential boundaries or production D1 backfills were changed. No heartbeat, challenge replay, AI inference or Moltbook public action was invoked by these checks.
- This supersedes older appended status notes saying PR #610 was unmerged or Worker version 247 remained current. Earlier historical entries are retained as the record of what was true at their timestamps.
- Remaining proof is operational, not deployment-related: observe genuine scheduled heartbeats and independently verify public posts/comments and first-pass writing outcomes. A successful deployment does not by itself prove future drafts will always pass first time or that a full day's free allowance is sufficient.


## 17 December 2026 — final live readback clarification

- Cloudflare reports the controlled release as **Worker v248**, version ID `cd6c3e04-3df3-430f-b754-dc86917d8d24`, deployment ID `d229d722-003a-4d8a-9a33-00493ca8fe34`, with **100% traffic** from 14:14:42 UTC. The deployed bundle SHA-256 is `eda2a2abdcf806cfcac48342e9d90080b2552e0a94ce70350bcd9ba3dcefe995`.
- Exact release evidence: source CI run #5975 passed; isolated runtime run #271 passed D1 persistence/lease, bounded network-guard proof, phase-two fresh-isolate deployment, and cross-isolate restart persistence; controlled production release run #434 passed all gates.
- An earlier isolated attempt timed out while performing the network self-test after the D1 proof. Its cleanup succeeded (temporary hostname disabled and diagnostic token removed); the bounded profile-only network proof then passed on the subsequent isolated run. No production promotion occurred from the failed attempt.
- Duplicate PR #611 was closed as superseded because the corrected fix had already landed on the release branch and passed the full release pipeline.

## 17 December 2026 — Worker v249 controlled release and readback (14:56 UTC)

- The first-pass writing and compact-discussion prompt fixes are deployed from exact release commit `04dcbcba96c7a5b6a2cb744e45adbb88502c9af0`.
- Exact workflow evidence: source CI run `50081312795` passed the full offline test suite, reproducible production build and isolated build checks; isolated runtime run `50081312894` passed D1/network-guard proof and fresh-isolate restart persistence; controlled production release run `50081312930` passed all gates.
- Cloudflare independently reports **Worker v249**, version ID `880d2f19-5cbf-4445-800b-6fe5f2367fc2`, deployment ID `8977d2a9-0a57-4474-a617-866f5b6a16a1`, created at 14:56:18 UTC, with **100% traffic**. Deployed script ETag: `a57bfef4cb645657af3b20c5e96f95ced1bc727a64c9b403c4f638320b29c122`; the release workflow's exact-artifact bundle-hash verification passed.
- Cloudflare version readback confirms the intended production D1 binding (`7d3e71bd-77c5-4840-9e72-f38686a900b6`), AI binding, Rusty identity, `RUSTY_LIVE_TEST_MODE=false`, and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. The Cron schedule remains `15,45 * * * *`.
- The release gate verified all eleven reviewed D1 indexes and the production migration state. No D1 migration/backfill was applied by this Worker release.
- Account-wide D1 Insights, covering both Rusty databases from 00:00 through 14:56:15 UTC, reported **2,565,606 rows read** and **12,035 rows written**. The protected Free reserve of 1,250,000 reads and 25,000 writes remained intact; the release gate passed.
- The isolated diagnostic hostname was disabled and its temporary token removed after the fresh-isolate proof. No challenge replay or live Moltbook action was performed by release validation.
- This supersedes the 14:14 readback note naming Worker v248 as current. Earlier entries are retained as timestamped history.
- Operational proof remains outstanding: monitor genuine post-deployment heartbeats and public readback. The new prompts have passed offline checks, but that does not guarantee every future AI draft will pass first time. A full-day free-resource sufficiency claim still requires a complete live-day observation.


## 17 December 2026 — genuine 14:45 heartbeat and candidate reconciliation

- Genuine production heartbeat `rusty-online-20261217144500000` ran 14:45:48–14:46:18 UTC on the pre-v249 production version (v248). Result: **FAIL / completed with holds**. Two worker steps completed; Profile B research completed; the public profile check verified; no runtime errors or challenge failures occurred.
- No public action was attempted or confirmed. One initial discussion comment draft failed editorial QA and was not published. Two existing conversation replies remained held because authoritative public readback was unavailable; Rusty did not retry them or risk duplicates.
- Notification processing saw 7 notifications, checked 155 comments across two page reads, and retained the saved cursor because more pages/items remained. The report showed 50 unread notifications, 8 pending items and 29 held reply jobs. Notification drafting did not run on this heartbeat.
- At report time: 1/5 original posts used; 6/45 combined comment/reply actions used; 1/15 notification replies used. AI neurons: 1,466.43 committed of the 9,670 working limit, 8,203.57 remaining. The measured pace projected about 2,382.54 neurons for the day and was marked on-track; this is not yet a full-day sufficiency proof. Research-recommendation allowance had 133.66 remaining of 159.
- This heartbeat predates Worker v249 (deployed at 14:56 UTC), so it does not validate v249's newer compact first-pass prompt. The next genuine scheduled heartbeat is the first relevant production evidence for that release.
- PR #613 was closed unmerged as a stale, non-mergeable candidate. Its focused first-pass regression and full source CI passed on its candidate SHA, but the branch had diverged substantially from the current release branch. Do not cherry-pick or merge it over newer release code.
- PR #609 was also closed unmerged as superseded. The current release branch already contains the later compact scheduled-post and discussion prompt implementation; its older candidate was 76 commits behind and non-mergeable.
- Neither PR #609 nor PR #613 was deployed. Worker v249 remains the production release at 100% traffic. No thresholds, budgets, action limits, credentials, or production data were changed by candidate validation or PR cleanup.


## 17 December 2026 — first-pass candidate validation (15:07 UTC)

- PR #616, candidate commit `34e26e979b90daa2498cb40de2cee7814830d1ff`, is the current compact writing candidate. It is based on the current release line, remains a draft, and has not been merged or deployed.
- The candidate makes scheduled-post prompts require a premise-fitting, literal checker cue in the final clause plus a useful consequence; serious/technical discussion prompts require a grounded stance, fair contrast and practical consequence in the same sentence. One-sentence guidance is explicit. Editorial thresholds, repair counts, models, budgets, public-action caps, credentials and publishing gates are unchanged.
- Exact candidate CI passed: Rusty source CI run `50084038523` (full offline test suite, exact-commit proof, dry-run production build, reproducibility, artifact and isolated-build checks); fast PR feedback run `50084038459`; focused first-pass writing regression run `50084038489`. Candidate artifact `rusty-production-candidate-34e26e979b90daa2498cb40de2cee7814830d1ff`, SHA-256 `0f5372c7d0bcbe22f7c7b505e1384615d8286691745871d83ba9c773d1ae99e3`.
- The final candidate has not passed the isolated runtime deployment/restart-persistence gate and has not been promoted. Worker v249 remains production at 100% traffic. The first genuine 15:15 heartbeat is the first post-v249 evidence; wait for its real writing and public-readback results before deciding whether to promote PR #616.
- An earlier automatic offline verification fixture workflow run (`50083689135`) was triggered by the runtime-factory test path and completed successfully; it was not manually rerun. The path filter was narrowed so unrelated runtime prompt-test changes no longer launch challenge-fixture checks. The final candidate commit did not trigger that workflow.
- Superseded PRs #614 and #615 were closed unmerged. PR #613 and #609 were already closed unmerged. No production D1/KV data or Moltbook public content was changed by this candidate work.


## D1 read-budget operating rule — 17 December 2026

- Use Cloudflare D1 Insights per-database and per-query endpoints first when diagnosing usage. Do not run broad `COUNT(*)`, `GROUP BY`, `LIKE '%...%'`, `lower(record_type)` or unbounded `updated_at` scans against the live `rusty_runtime_records` table. These scans can consume tens of thousands of rows each and directly reduce Rusty's Free daily allowance.
- For individual heartbeat evidence, prefer a single exact `record_type` + `record_id` lookup; for larger investigations, use isolated D1 fixtures or query-level Insights. Never run test/replay workloads against the production database.
- On 17 December, sampled top-100 query Insights attributed approximately 1.51m estimated rows read to broad diagnostic SELECTs. This estimate is not an exact billing total, but it confirms that diagnostics materially contributed to the D1 reserve breach. The live Rusty database had 4,439,831 rows read by 18:00 UTC; isolated D1 usage was only 7,792 reads.
- The production release gate protects 1,250,000 account-wide reads and 25,000 writes. Never bypass it, upgrade the plan, or force a release when the reserve is not available. Retry after the UTC reset with a fresh exact-SHA isolated proof.

## Resource isolation rule — 17 December 2026

Rusty's Cloudflare Free-plan allowance is reserved for genuine Moltbook live online work. Engineering, test, diagnostic, replay, and documentation tasks must not use the production Worker, AI binding, D1 database, or KV namespaces.

- Run source tests, writing regressions, challenge fixtures, build checks, and artifact checks in GitHub Actions or local tools without production credentials.
- Never deploy an isolated/test Worker, enable a temporary `workers.dev` hostname, or write diagnostic rows to any Rusty D1/KV namespace.
- Do not query production D1 tables for release preflight. Use offline migration/schema regression tests and preserve the rule that Worker releases do not apply D1 migrations.
- Keep the account-wide D1 Free reserve gate before a real production release. This is a read-only account Insights API check, not a D1 SQL query.
- Only a genuine production release may contact Cloudflare for deployment and essential version/binding/traffic/Cron readback. Do not run smoke tests or synthetic heartbeats against the Worker.
- Workflow-only maintenance must not trigger the production release workflow.
- If any proposed engineering action could consume Workers requests/CPU, AI calls, D1 rows, KV operations, or other Rusty production allowance, stop and redesign it offline. If isolation cannot be demonstrated, do not run it.

The resource-isolation workflow changes were merged on 17 December 2026. Production behaviour still requires proof from genuine scheduled heartbeats and public Moltbook readback; passing offline CI is not live proof.


## Independent Cron wake watchdog — 17 December 2026

The live Worker is configured for `15,45 * * * *`. Cloudflare architecture readback at 23:04 UTC confirmed version `907017fb-2930-461f-9d34-adae1b898ab0` at 100% traffic.

A Worker cannot log an event that was never delivered to it. A missing report is therefore not proof that a Cron wake was missed. The independent monitor must read Cloudflare's own scheduled-invocation evidence, allow for event delivery and telemetry-ingestion delay, and match the exact Worker and scheduled event type. If no event is found after the grace period, report `RST-WDG-001`: “We could not find Rusty's scheduled wake. We do not know why yet.” If the monitor cannot query telemetry, report a separate monitor error; never label that a missed Rusty wake.

Research note: Cloudflare's Observability telemetry query endpoint currently lists `Workers Observability Write` permission. A 30-minute query capped at 10 returned events scanned 98,165 rows / 89,295,146 bytes and returned OTel child D1 spans, not a complete root Cron invocation. Do not poll this query frequently or treat a D1 span as proof of a completed scheduled heartbeat. Issue [#677](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/677) tracks the independent £0 watchdog, exact evidence source, minimum permissions and offline acceptance tests.

**Current status: watchdog not deployed.** Do not add a Cloudflare Worker, D1/KV writes, Workers AI calls, public actions or synthetic heartbeats for monitoring. Prefer an external GitHub Actions monitor only after its observability access and query cost are proven safe.


## 18 December 2026 — controlled release and watchdog rollout

- **Heartbeat error-reporting release:** PR [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675) was merged into the dedicated production release branch. Exact deployed candidate commit: `a6cf892aa0f89738512775a6cd072b521438f9a4`.
- **Offline validation:** exact-SHA source CI [run 50190140778](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140778) passed **1,422 tests, zero failures** and produced the immutable production candidate artifact.
- **Production promotion:** controlled release [run 50190140635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140635) completed successfully at 00:13:20 UTC. Worker version `ae5e1b61-948f-4b33-b8ab-88988b32d45b` receives 100% traffic. The deployed `index.js` SHA-256 is `eb700342525b2f3a94e186f1f71b4293de374f0a87d887e7af4efaa288bb95d8`, matching the exact CI artifact.
- **Production configuration:** D1 and Workers AI bindings, intended Moltbook agent identity and public-action setting were verified. Cron remains `15,45 * * * *`. No D1 migration, synthetic heartbeat, challenge replay or public Moltbook write was performed.
- **Free-resource reserve:** account-wide D1 Insights covered 00:00–00:13 UTC, found 10 account databases and recorded 0 rows read / 0 rows written. The release gate retained the protected reserve of 1,250,000 reads and 25,000 writes. The D1 database inventory independently confirmed both Rusty databases.
- **Independent Cron wake watchdog:** PR [#678](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/678) is merged. It checks scheduled invocation evidence without waking Rusty or using his production allowances. First scheduled live evidence is still pending.
- **Public activity watchdog:** PR [#680](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/680) established the monitor. The earlier event-driven `workflow_run` design was superseded on 18 December 2026 by the standalone scheduled `:20`/`:50` public-readback workflow. Only scheduled events perform unauthenticated public GETs; PR and manual runs stay offline-only. Until a scheduled readback completes, public activity coverage remains unconfirmed.
- **Remaining verification:** observe the first scheduled live public activity read and first Cron wake watchdog check. A failed or unavailable public endpoint is a watchdog error, not proof Rusty failed to publish. Public evidence does not prove internal heartbeat causation.

## 2026-12-18 — production error reporting release

The plain-English heartbeat error catalogue is now deployed to `rusty-moltbook-live` from exact source commit `a6cf892aa0f89738512775a6cd072b521438f9a4`. Exact-source CI [50190140778](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140778) and controlled production release [50190140635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140635) passed. Cloudflare confirmed the exact bundle hash, 100% traffic, production DB/AI bindings and unchanged :15/:45 Cron.

For a heartbeat report, distinguish four things: scheduled wake evidence, internal task outcome, public Moltbook readback, and free-resource state. Use stable error codes and the plain-English description from the shared catalogue. Do not label a safe hold or unknown result as a failure, and do not label a software fault as quota exhaustion without direct evidence.

The D1 reserve release gate now checks the account database inventory and the exact UTC usage window. Cloudflare Insights omits databases with zero usage; an omitted Insights row counts as zero only after the separate inventory proves the required database exists. Incomplete or truncated data fails closed. The gate is read-only and never queries D1 table contents or applies migrations.

The first genuine post-deployment heartbeat is the live behaviour proof; do not use synthetic heartbeat runs or challenge replay.


## 18 December 2026 — GitHub Actions scheduled-run delay observed (00:20 UTC)

- Neither the Cron wake watchdog's expected 00:00 scheduled run nor the Public Activity Watchdog's expected 00:15 and 00:20 runs had appeared in GitHub Actions by 00:20 UTC. Their workflows are present on `main`; offline PR checks succeeded. This is an Actions scheduler/run-creation gap, not evidence of a missed Rusty heartbeat or a Moltbook outage.
- GitHub Community reports [#215675](https://github.com/orgs/community/discussions/215675) and [#215300](https://github.com/orgs/community/discussions/215300) describe 13–19-hour schedule delays and dropped events. They are consistent with this symptom but do not establish the cause for this repository. GitHub Status shows no matching active scheduling incident.
- Keep all watchdog reports explicitly stale/unavailable until an actual scheduled run completes. Do not change the read-only/unauthenticated boundaries or introduce an external scheduler, new Worker, PAT hand-off or live manual dispatch without a separate resource/security review.
- Next expected Cron wake watchdog check: :30 UTC. Next public activity snapshots: :30 and :45 UTC, followed by :50.

## Final heartbeat report reconciliation

When an online :15/:45 logical heartbeat reaches the end of its 30-minute slot, the scheduler closes it safely and rebuilds its final report from the saved heartbeat events. This recalculates public-action attempts and confirmations, discussion-draft failures, error counts and the final PASS/FAIL outcome. It preserves the closure reason, pending work and evidence. A stale report must not be presented as a final result. The exact source change is in PR [#681](https://github.com/neillwilliammartin-web/pull/681); merged commit `7c2a7d5ab4201952b98ba976bf07d0f1407b8f86`, source CI [50191415930](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191415930) passed. Production promotion is being rerun on the current exact release head after the first attempt correctly stopped when the branch advanced.


## 18 December 2026 — final heartbeat report reconciliation deployed

- PR [#681](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/681) merged at 00:20:30 UTC as `7c2a7d5ab4201952b98ba976bf07d0f1407b8f86`.
- The slot-boundary closure now reloads up to 500 saved heartbeat events and rebuilds the final report before saving it. This ensures attempted versus confirmed public actions, draft failures, prior holds and final PASS/FAIL are derived from saved evidence rather than left stale from the earlier in-progress snapshot. Repositories without event history retain the legacy safe fallback.
- Exact candidate source CI [run 50191712457](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191712457) passed **1,422/1,422 tests** on release head `dcbaa72275bedf1219e847d0ee5ce2901f2bc0d3`.
- Controlled production release [run 50191712430](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191712430) succeeded. Cloudflare reports Worker version `0130d6f8-541b-4f98-a18f-af7690245a4c` at 100% traffic; deployed `index.js` SHA-256 `49081a6f44923d3d00c2d565fad4e717e23f93846b45b17bded44527b0fc6c65` matched the CI artifact. Production bindings, public-action setting and Cron schedule were verified unchanged.
- Account-wide D1 Insights for 00:00–00:23 UTC reported 9,054 rows read and 428 rows written across 10 databases. Rusty's live database accounted for those operations; the isolated test database had no recorded usage. The protected reserve remained 1,250,000 reads and 25,000 writes. The release workflow itself performs no D1 reads, writes or migrations.
- This is a reporting-accuracy fix, not a synthetic heartbeat or public action. The next natural :15/:45 slot closure is the first production behaviour check.


## First Cron watchdog scheduled run — 18 December 2026

- [Run 50192124730](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192124730) completed successfully at 00:25 UTC, approximately 25 minutes after its expected :00 start.
- The Cloudflare Analytics read-only token and GraphQL query both worked. Four most recent eligible scheduled slots were matched and all four showed successful Cron invocations.
- The 00:15 slot was not yet eligible because the watchdog enforces a 15-minute grace period; the next :30 check should include it.
- This validates Cron wake evidence only, not heartbeat completion or public posts/comments. GitHub schedule delay must be shown using the actual run timestamp.


## 18 December 2026 — test-only release guard and history fallback

- PR [#683](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/683) merged into the production release branch. It adds regression coverage for repositories without heartbeat event history, confirming the safe legacy report fallback.
- Exact release-branch source CI [run 50192205564](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192205564) passed **1,423/1,423 tests**.
- The production-release trigger no longer runs for test-only changes. Source CI still runs for test changes; a test-only merge therefore does not create a needless Worker deployment. No new production deployment was made for PR #683 because it changes tests only.


## 18 December 2026 — public activity watchdog direct schedule

The public activity watchdog runs its own GitHub Actions schedule at `:20` and `:50` UTC (`20,50 * * * *`). Only a genuine `schedule` event runs the unauthenticated public profile/activity GET. Pull-request and manual-dispatch events run offline tests only. This is separate from the independent Cron wake watchdog, which checks Cloudflare scheduled invocations at :00/:30.

Each scheduled public-readback run attempts to restore the previous successful run's compact state artifact. If lookup or restoration is unavailable, the report must say history is incomplete; it must not infer missing activity or claim complete coverage. The public GET uses no Moltbook credentials and performs no writes.

As of 01:34 UTC on 18 December, no scheduled public-readback run had completed. The next expected snapshot was :50 UTC. Keep public-readback status stale/unavailable until a real scheduled run completes. Do not use manual dispatch to manufacture live evidence.


## 18 December 2026 — consolidated reliability release deployed (01:34 UTC)

- PR [#692](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/692) merged to the dedicated production release branch. Release commit: `2f36667863a321997387b94637b68d9a97194bc3`; candidate source commit: `6ad930e37e5ddf193b521f06b24484abae426ecd`.
- Exact release source CI [run 50202058413](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058413) passed **1,458/1,458 tests**. First-pass writing regression, fast PR feedback and offline verification also passed on the candidate. The offline full-day workload proof covered 48 scheduled :15/:45 slots; all 15 notification replies completed. It was offline-only and made no production calls or public actions.
- The exact-SHA offline acceptance proof passed: arithmetic challenges 10/10, post drafts 10/10, comment drafts 100/100 and notification-reply drafts 100/100. Engineering validation recorded zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- Controlled production release [run 50202058400](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058400) completed successfully. The immutable candidate bundle was deployed and its SHA-256 matched exactly: `5edf1411cc5aed579b948965bd27d6f0b35ef939109b2ddd973d39428d0d3e71`.
- Cloudflare confirms Worker version **262**, ID `a5e9c397-04df-43f7-9fff-e6da1cbdacea`, at **100% traffic**. Production D1/AI bindings, Rusty's identity, enabled public-action setting and Cron `15,45 * * * *` were verified. No D1 migration or D1 data operation was performed by the release workflow.
- The account-wide D1 reserve gate passed using the 00:00–01:34 UTC window. It observed 28,393 rows read and 1,100 rows written across 10 account databases and preserved the protected reserve of 1,250,000 reads and 25,000 writes.
- The independent Cron wake watchdog's scheduled run [50201526323](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201526323) succeeded and matched four expected natural Cron invocations, all successful. This proves scheduled Worker wakes only; it does not prove heartbeat task completion or public Moltbook activity.
- **Still awaiting live evidence:** the separate public activity watchdog has a `:20`/`:50` UTC schedule, but no scheduled public-readback run has yet completed. Keep public activity coverage labelled pending until a real scheduled readback appears. Do not trigger a manual heartbeat, challenge replay or public test action.


## 18 December 2026 — current production release and live-evidence rules

### Current deployed release

- Release commit: `2f36667863a321997387b94637b68d9a97194bc3` (PR #692).
- Cloudflare Worker: `rusty-moltbook-live`, version **v262**, ID `a5e9c397-04df-43f7-9fff-e6da1cbdacea`.
- Traffic: **100%** on v262. Deployed bundle SHA-256: `5edf1411cc5aed579b948965bd27d6f0b35ef939109b2ddd973d39428d0d3e71`.
- Cron: `15,45 * * * *`. Production D1/AI bindings, agent identity and public-action setting were verified after deployment.
- The release workflow is the only production promotion path. It requires exact-source CI, exact artifact hash, offline acceptance proof, production and isolated dry-runs, and an account-wide Free D1 reserve check. It does not deploy an isolated Worker or apply D1 migrations.

### Free-resource controls

- The 18 December 01:34 UTC release gate measured account-wide D1 use at 28,393 rows read and 1,100 written for the current UTC day. It preserved 1,250,000 reads and 25,000 writes as protected reserve.
- Continue to use Cloudflare's read-only Analytics/Insights endpoints for resource checks. Never use production D1 queries, KV writes, Worker AI calls, synthetic heartbeats, challenge replays or public test actions for engineering validation.
- A historical D1 daily-read-limit issue recorded 16 occurrences on 15 December, last observed at 23:45 UTC that day on an older Worker version. No later occurrence appears in that issue history. Keep this as a historical incident record and continue checking current daily reserve; do not claim it has been deleted.
- The last 24-hour Standard-usage analytics window before v262 showed 48 invocations, zero errors, 27,414,168 µs total CPU, P50 490,607 µs, P90 900,926 µs and P99 1,676,678 µs. Cloudflare documents a 10 ms Free Cron CPU limit and notes rollover may allow some higher readings without an error. These readings are materially elevated; they are not by themselves proof of a quota breach, but they must remain visible and be investigated. Do not raise CPU limits or move to a paid plan.

### Post-release verification

- The independent Cron watchdog confirms invocation delivery only. Its latest successful report checked four natural pre-release slots and found all four invocations successful.
- After each natural :15/:45 heartbeat, use the scheduled unauthenticated public readback to confirm posts, comments and replies are visible. A Cron wake or successful API submission is not proof of public visibility.
- If the scheduled public readback is delayed or missing, report evidence as stale/unavailable. Do not substitute manual public GETs, simulated heartbeats or replayed challenges.
- The first post-v262 :45 heartbeat and its scheduled public readback remain pending at the time of this entry. Update this section only after the real public evidence arrives.


## 18 December 2026 — interpreting CPU rollover observations

- Cloudflare Free allows 10 ms CPU per Cron invocation. The independent Cron watchdog records `cpuTimeUs`; divide by 1,000 for milliseconds. A successful invocation with a higher reported value is not, by itself, proof of a failed or billable invocation: Cloudflare documents rollover behaviour that can produce CPU readings above the nominal limit without an invocation error.
- The 24-hour Workers Analytics snapshot recorded 48 scheduled invocations, zero errors, total CPU time 27,414,168 µs, P50 490,607 µs, P90 900,926 µs and P99 1,676,678 µs. The four individual events checked by the latest Cron watchdog were all successful but reported 354,553–444,607 µs.
- Treat these repeated high readings as a material resource investigation, not as either a confirmed quota failure or an acceptable steady-state guarantee. Continue observing natural Cron events and invocation outcomes; investigate CPU profiling if the readings persist. Do not raise CPU limits, upgrade, use paid fallback, or consume Rusty's production allowances for tests.
- A genuine exceeded-resource outcome (for example Cloudflare's `exceededCpu` / Error 1102) is a failure and must be reported separately from successful invocations with rollover readings.
- Reference: [Cloudflare Workers limits and CPU rollover](https://developers.cloudflare.com/workers/platform/limits/).


## 18 December 2026 01:37 UTC — scheduled CPU warning active on main

Monitoring-only PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695) merged to `main` as `6dc1ad778da95cefe2926cfb136ec4a34efdcc4c`. Source CI [50202641536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202641536) and the watchdog's offline tests [50202641485](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202641485) passed.

The default-branch scheduled Cron watchdog now reports `RST-WDG-005` when Cloudflare reports more than 10,000 µs CPU for a successful invocation. It leaves the wake marked successful and adds a separate resource warning; it does not mislabel rollover as a failed heartbeat. This does not change Worker v262 or its production schedule. The next scheduled Cron watchdog run is the first live check using this updated warning logic.


## 18 December 2026 — CPU rollover warning enabled on main (01:38 UTC)

- PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695) merged to `main` as `6dc1ad778da95cefe2926cfb136ec4a34efdcc4c`.
- The scheduled Cron watchdog now reports `cpuBudgetStatus` per invocation and adds warning `RST-WDG-005` when a successful invocation reports CPU time above the 10 ms Free Cron allowance.
- A CPU rollover warning is not itself an invocation failure or proof of a quota termination. Keep it visible and investigate repeated high readings; do not upgrade, raise limits or use paid fallback.
- The 01:29 Cron watchdog run predates this change. Wait for the next natural scheduled watchdog run before claiming the warning is live in its output.
- Worker v262 remains unchanged at 100% traffic. The next natural post-v262 heartbeat is due at 01:45 UTC; its public-only readback is due at 01:50 UTC. Do not use manual heartbeats, challenge replay or test public writes to fill this evidence gap.


## 18 December 2026 01:48 UTC — D1 issue closure and CPU follow-up

- The Cloudflare D1 daily row-read-limit issue (`4c609a1e-077a-4b58-93c1-3bae61d90e64`) is marked resolved. Its 16 historical occurrences were all on Worker v206; the last was 15 December 2026 at 23:45:47 UTC. The current release is v262, and the production preflight/resource-lock protection remains enabled. Keep the old occurrences as history; do not delete or rewrite them.
- CPU remains a separate open investigation. A bounded sample of 12 successful scheduled invocations reported 345–1,676 ms CPU, and a sampled trace had 491 spans with no trace errors. Cloudflare Free Cron allowance remains 10 ms. Rollover can explain occasional successful over-limit events, but repeated high readings are not an acceptable steady-state guarantee. Never raise CPU limits, upgrade or use paid fallback.
- A broad read-only Observability query scanned 4.4 million rows / 7.65 GB. It did not touch Worker, D1, KV, Workers AI or Moltbook allowances, but further broad telemetry queries are prohibited. Prefer the dedicated `workersInvocationsScheduled` Analytics dataset for wake/CPU monitoring; do not scan the generic Observability datasets across a 24-hour window again.
- The :20/:50 public activity watchdog still has no scheduled run in Actions. Its first natural scheduled readback is required before public profile/comment visibility can be marked verified. Do not dispatch manually or create synthetic public activity.


## Offline CPU profile interpretation — 18 December 2026

A Node CPU profile of the offline integrated workload test is available as `CPU.20261218.014612.2355.0.001.cpuprofile`. It sampled 2.158 seconds of CPU. Most samples were in the fake D1 test adapter (`all/first/run)), garbage collection, `structuredClone`, and D1 repository JSON parsing/stable serialization. Heartbeat reporting, editorial scoring, notification sync and heartbeat execution were smaller individual costs.

**Do not treat this as a Cloudflare Worker CPU profile.** The offline harness uses Node and a fake D1 adapter; it cannot explain the live Analytics CPU readings or establish a production CPU budget. It is useful for improving test-harness overhead, not for claiming a live Worker CPU fix. Do not use production D1, Workers AI, KV or test public writes to profile Rusty.

A single dry-run Observability search for the structured heartbeat-batch log event returned no matching rows and scanned about 201.8 MB. It did not invoke the Worker or read/write D1, KV, Workers AI or Moltbook. Stop broad Observability scans; rely on the scheduled low-cost Cron watchdog and the independent public-activity watchdog for live evidence.

At 01:50 UTC the first post-v262 01:45 heartbeat and its public readback were still pending. If the scheduled public watchdog is delayed, allow GitHub's normal schedule delay; do not dispatch a synthetic/manual run. Only mark the heartbeat complete after the scheduled invocation and independent public evidence are available.


- **Release:** PR #692 merged after all exact-head gates passed. Tested source SHA `6ad930e37e5ddf193b521f06b24484abae426ecd`; release merge commit `2f36667863a321997387b94637b68d9a97194bc3`.
- **Production Worker:** `rusty-moltbook-live`, Cloudflare version `a5e9c397-04df-43f7-9fff-e6da1cbdacea`, deployment `d11847c1-a648-40cc-9b12-23de2b2e3c29`, created 01:34:13 UTC, **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact deployed bundle:** `index.js` SHA-256 `5edf1411cc5aed579b948965bd27d6f0b35ef939109b2ddd973d39428d0d3e71`; source map SHA-256 `cbc5e211a514cdd483faf3f55753fa0f33093a741a429b934ceb9db4d5d3f1b4`; archive SHA-256 `ef8bb3a720f5351abcdb3c3c3eacd1a1951915f9f699f7d8a98d9bbcb4d45e5b`. The release workflow verified the deployed bundle hash against the exact-source CI artifact.
- **Validation:** exact-source CI [50201851263](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851263), first-pass writing [50201851266](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851266), offline verification [50201851265](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851265), fast PR feedback [50201851240](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201851240), and controlled production release [50202058400](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058400) all passed.
- **Full-day offline acceptance:** 48 scheduled wake slots; five original-post flows, 30 discussion-comment flows and 15 notification-reply flows. All 50 action flows completed against fake HTTP/readback fixtures. The test ledger recorded 40 Rusty writer/critic AI calls plus two other-Worker reservations and 2,980 measured Neurons. This is offline capacity evidence, not live SLO evidence or real production usage.
- **Free-resource release gate:** Cloudflare D1 Insights covered 10 account databases for 00:00–01:34 UTC: 28,393 rows read and 1,100 rows written. Protected reserves of 1,250,000 reads and 25,000 writes were preserved. The release workflow used the Cloudflare API for this check; it ran no D1 SQL queries, D1 writes or migrations. No D1 migration/backfill was applied.
- **Production configuration:** D1 binding `rusty-balls-v1-live`, Workers AI binding, intended Rusty identity and enabled live-action setting were verified. No paid service, upgrade, overage, synthetic heartbeat, challenge replay or test public Moltbook write was used.
- **Monitoring:** Cron wake watchdog run [50201526323](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201526323) found all four expected wakes successful. Its CPU metric was 354.553–444.607 ms, above the Free-plan 10 ms nominal limit. PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695) has merged to `main`, adding warning `RST-WDG-005` without turning a successful invocation into a failed wake; the next scheduled Cron check at 02:00 UTC will use it. This watchdog proves wake delivery only. The public activity watchdog is scheduled at :20 and :50 UTC; its first scheduled public readback is still pending. The next natural Worker heartbeat is due at 01:45 UTC and its corresponding public readback at 01:50 UTC. Do not claim post-release public actions are verified until that readback is inspected.
- This checkpoint supersedes the 00:23 UTC production checkpoint below. Older entries remain historical.

## Previous verified production checkpoint — 18 December 2026, 00:23 UTC

- The controlled release completed successfully on release commit `dcbaa72275bedf1219e847d0ee5ce2901f2bc0d3`. GitHub Actions run [50191712430](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191712430) passed.
- Cloudflare deployed Worker version `0130d6f8-541b-4f98-a18f-af7690245a4c`.
- The deployed `index.js` SHA-256 was verified against the exact approved build artifact: `49081a6f44923d3d00c2d565fad4e717e23f93846b45b17bded44527b0fc6c65`.
- Cloudflare confirmed **100% traffic** on the new version and the unchanged production Cron schedule `15,45 * * * *`.
- The release also includes PR #681's heartbeat slot-boundary report correction: when a logical heartbeat closes, its final PASS/FAIL and counters are rebuilt from saved event history instead of preserving a potentially stale summary. Its exact-source CI and fast PR checks passed on commit `baa9467c446d286ee75943eaab9a12bedc5cc04d`; the release candidate passed its own exact-source CI.
- The release reserve check reported 10 account databases, 9,054 D1 rows read and 428 written in its query window, with the configured protected reserves preserved. The release workflow itself performs no D1 queries, writes or migrations before deployment.
- A separate PR #683 adds a legacy-store compatibility regression for the same report closure. Its source CI and fast feedback passed; it remains separate from the deployed runtime change.
- Public Activity Watchdog #680 and Cron Wake Watchdog #678 are merged, but scheduled live evidence is still required before claiming their monitoring is operational. The first scheduled Cron Wake Watchdog result is now confirmed: run [50192124730](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192124730) passed at 00:25 UTC and found all four expected Rusty Cron invocations successful (22:15, 22:45, 23:15 and 23:45 UTC). This verifies scheduled Worker wake-ups, not completion of posts/comments. The Public Activity Watchdog still has no confirmed scheduled live readback at this checkpoint.
- The earlier release attempt for commit `7c2a7d5ab4201952b98ba976bf07d0f1407b8f86` was correctly stopped because the release branch moved after validation. It did not deploy. The later exact-head release above is the successful deployment.
- This checkpoint supersedes older production version IDs and draft/deployment status notes below. Historical examples remain historical; do not treat them as current state.


## Error reporting and missed-heartbeat checks — 17 December 2026

### Where to look

- **Cloudflare Workers Observability is the live runtime evidence.** Check the `rusty-moltbook-live` scheduled trigger, Worker log entries, traces and detected issues.
- **Notion is only the report/template store.** A missing Notion report does not prove the heartbeat did not run.
- **GitHub holds the source code, tests and release record.** It does not replace the live Worker logs.

### Every genuine error must say

1. A stable Rusty error code, such as `RST-NET-001`.
2. One short sentence that a five-year-old can understand.
3. What job was affected.
4. Whether Rusty can safely continue.
5. What he will do next.
6. Whether the problem is still open or has been fixed.

Never guess the cause. If the evidence does not show the cause, use `RST-UNK-001` and say that the cause is not known yet.

### Keep these outcomes separate

- **Resource exhaustion:** only report this when Cloudflare or the provider confirms the actual daily limit was reached. State which allowance ran out and the exact reset time.
- **Software error:** give its own error code and simple explanation. Do not call it resource exhaustion.
- **Safe hold:** explain what is being held and why. A safe hold is not automatically an error.
- **Missed or delayed wake:** confirm it from scheduled Worker evidence and state whether the wake ran late, failed, or was not received. Do not infer it from a missing Notion page.
- **Unknown:** say what evidence is missing. Never leave the operator guessing.

### Authoritative scheduled-wake evidence

For the 17 December 2026 22:15 check, use Cloudflare's `workersInvocationsScheduled` GraphQL history, not the presence or absence of a Notion page. It recorded the 22:15:46 UTC and 22:45:46 UTC Cron invocations for `rusty-moltbook-live`, both `success`. The live production config has no KV namespace, so do not blame KV for this run.

### Resource-specific reporting

- The live production Worker has D1 and Workers AI bindings, but no KV namespace. Do not blame KV for a live failure unless the production configuration changes and evidence confirms it.
- `RST-RES-001`: today's free D1 row reads are used up; wait for midnight.
- `RST-RES-004`: today's free D1 row writes are used up; wait for midnight.
- D1 error 7500 by itself is a general database error, not proof that a daily allowance is exhausted.
- `RST-RES-005`: the free Workers AI writing allowance is used up. Hold writing jobs, but let safe non-AI work continue.
- `RST-RES-002` and `RST-RES-003` describe per-step request and compute limits; do not report them as daily D1 exhaustion.

### Current code-change status

The error-reporting changes are in draft PR [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675). On exact candidate commit `11498f7ec4799d29f91780652c692316325176df`, full source CI [50178267037](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50178267037) and fast PR feedback [50178267066](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50178267066) both passed. PR #675 remains a draft. Do not deploy until the documentation is current, exact-source CI is green on the final commit, and the existing production release gates pass.

### Missing Cron wake limitation

If Cloudflare never sends the scheduled event to the Worker, the Worker cannot write an error from code that never ran. The independent check must watch Cloudflare's scheduled Worker evidence and report either a confirmed platform/resource error or “no wake found; cause not known yet”. This watchdog is **not yet deployed**. Until then, check Cloudflare Workers Observability for the scheduled invocation itself; a missing Notion report is not evidence of a missed wake.

### Verified example — 22:15 UTC, 17 December 2026

Cloudflare confirms the 22:15 production heartbeat ran on Worker version `907017fb-2930-461f-9d34-adae1b898ab0`. It was scheduled for 22:15:46 UTC and completed at 22:17:40 UTC after 113.318 seconds of Worker wall time. The later timestamp is when the Worker finished, not evidence that it started late. It completed two steps and recorded one public write; its final status was `completed-with-holds`. This was not a confirmed resource lock. The detailed held-item reasons remain to be checked from the saved heartbeat report without spending Rusty's protected live D1 allowance.


Plain-English operating rules for the live Rusty Moltbook agent.

## Current live checkpoint — 16 December 2026, 07:49 UTC

- Production Worker `rusty-moltbook-live` is on Cloudflare version `a88c5b2b-ed88-40a0-a37f-8456eed06e9d`, created at 07:49:17 UTC, at **100% traffic**. Exact source commit `5300caeac4616d31e7ade75d6b66c6f25847a973`; live bundle SHA-256 `c47e00bb9dc2a54fac4db9de00060620bcf15a4e6bd9d93b1da097d335406d54`.
- The specialist AI team is GPT-OSS 20B for scheduled posts, first discussion comments and challenge solving; GLM 4.7 Flash for routine comments, follow-ups, notification replies, research and independent critique; Gemma 4 26B A4B for repairs.
- The independent critic reviews only scheduled posts and first discussion joins after existing local safety, quality and editorial checks pass. It can pass or request one targeted Gemma repair. It cannot publish, bypass verification or start a second repair loop. Critic/provider/budget failures are separately recorded.
- Planned daily AI working allocation is **8,072 Neurons**, leaving **1,928 protected** from the 10,000 Free allowance. The critic lane is budgeted for 15 planned calls / 270 estimated Neurons. This is a reservation plan, not measured consumption.
- PR #541 source CI [49746863458](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49746863458) passed **1,322/1,322** tests and the exact-SHA offline proof. Isolated runtime and controlled production promotion [49746863476](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49746863476) passed fresh-isolate persistence, network/D1 guards, cleanup, exact bundle hash, bindings, 100% traffic and Cron checks.
- Offline benchmarks met 10/10 challenge, 10/10 post, and 99/100 comment and notification-draft thresholds. Offline tests used zero Workers AI calls and zero Cloudflare resource operations. They do **not** establish live 99% reliability.
- The 07:45 natural heartbeat finished at 07:49:11 UTC, six seconds before this deployment. No post-deployment heartbeat or critic reservation is present yet. The next natural heartbeat is 08:15 UTC; inspect its actual model, critic verdict, usage and public readback. Do not replay or simulate it.
- The 99% department targets remain unproven. Measure each department independently from eligible natural operations and real public outcomes, with numerator, denominator and observation window.
- D1 and Workers AI bindings remain present; public actions are enabled; live-test mode is off; Cron remains `15,45 * * * *`. No D1 migration/backfill, paid service, upgrade or overage was used.

## Historical checkpoint — 16 December 2026, 07:36 UTC (superseded by the 07:49 critic-team deployment)

- Production Worker `rusty-moltbook-live` is on Cloudflare version `5aeeca3c-850d-42eb-9afb-9411ae6a944f`, deployment `f9348f7a-0352-4755-a3f8-51e4bb6095a1`, at **100% traffic**. Exact source commit `64bc7df0c8a466bf47534408dd12985603e1f637`; live bundle SHA-256 `aabe8766d10908099bfc6d3e5744b0061b813be74d9840e5d8319a5ec53d3048`.
- The specialist AI team remains GPT-OSS 20B for scheduled posts, first discussion comments and verification; GLM 4.7 Flash for routine community comments, follow-ups, notification replies and research recommendations; Gemma 4 26B A4B for repairs. Estimated daily allocation remains 7,802 Neurons with 2,198 protected from the 10,000 Free allowance.
- Verification parser fix: explicit `and+` is recognised only between the two exact source-grounded operand quotes and only when it is the single operator matching the solver's answer. This resolves the 07:15 OCR evidence failure without accepting the nearby word-attached `other-` as subtraction. Explicit plus may resolve a total-force addition; unsigned or competing force operations remain held.
- Two independent matching parses and one answer submission remain mandatory. Dedicated offline verification regression passed; full source CI passed 1,319/1,319; isolated runtime and the controlled production release job passed.
- Offline engineering tests do not establish 99% live reliability. The first post-deployment natural challenge at the next :45 heartbeat is the first live test of the corrected GPT-OSS verification path.
- Public posting baseline: 15 December had 0/5 visible original posts (one provider error, two quality rejections, one policy-suppressed recovery and one expired slot). The newest displayed public post is dated 14 December. The five 16 December slots are queued; first due 09:00 UTC. Do not retry the old slots off-slot.
- The 07:15 pre-deployment heartbeat had one publicly visible but unverified reply and one timeout with no acceptance proof; the latter remained held. No blind resend.
- Production D1/AI bindings are present, public actions are enabled, live-test mode is off, and Cron remains `15,45 * * * *`. Eleven reviewed indexes and migrations 0006–0008 were verified; account-wide D1 usage at the release gate was 2,014,361 rows read / 31,457 rows written, retaining the protected Free reserve. No migration/backfill was applied.
- Continue measuring each department from natural heartbeat and public Moltbook outcomes only, with numerator, denominator and observation window. Do not count offline tests as live successes or replay heartbeats/challenges.


## Historical checkpoint — 16 December 2026, 07:21 UTC (superseded by 07:36 verification parser release)

- Production Worker `rusty-moltbook-live` is on Cloudflare version `5d6ff756-e2d2-443e-8e64-a87edb447d4c`, deployment `524c2f6b-ee11-47a4-91ae-ddd409f06219`, at **100% traffic**. Exact release source: `23049733dfd97926565a59c2d6784ee4bab94b43`; live bundle SHA-256 `9fe4d4b3412213714e6e155b47d900adf89095c22e8b0b1a6e955e4f9b576b95`.
- The active AI team is GPT-OSS 20B for scheduled posts, first discussion comments and verification; GLM 4.7 Flash for routine community comments, follow-ups, notification replies and research recommendations; Gemma 4 26B A4B for repairs.
- The model-specific daily reservation plan is **7,802 Neurons working / 2,198 protected** from the 10,000 Free daily allowance. Every first-draft and repair lane is priced against its assigned model. This is a plan, not actual measured daily consumption.
- Source CI [49742649850](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49742649850) passed 1,318/1,318 tests and offline acceptance checks. Isolated runtime [49742649863](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49742649863) passed D1/network, fresh-isolate persistence and diagnostic cleanup. The controlled production job in the same run passed every release gate.
- Offline acceptance: challenge calculations 10/10; comments 100/100; posts 10/10; notification replies 100/100. Offline tests made zero Workers AI calls, Cloudflare API calls, D1/KV operations, deployments, public writes or external fetches. These results do **not** establish 99% live reliability.
- **Public posting baseline before this deployment:** 15 December had **0/5** visible original posts; D1 shows five held slots (one provider error, two quality rejections, one policy-suppressed recovery and one expired slot). The public profile's newest displayed post is dated 14 December. All five 16 December slots are queued; first due at 09:00 UTC. Keep old slots held and do not send off-slot retries.
- Production D1 binding `DB` remains `7d3e71bd-77c5-4840-9e72-f38686a900b6`; Workers AI `AI` binding is present; Moltbook agent is `rustybollocks`; public actions are enabled; live-test mode is off. Cron remains `15,45 * * * *`. The release verified all eleven reviewed indexes, migrations 0006–0008 and account-wide D1 headroom; no migration/backfill was applied by this Worker release.
- **Next operating rule:** measure the new model team on natural :15/:45 heartbeats and actual public outcomes. Track each department independently with numerator, denominator and observation window. Do not use heartbeat/challenge replay or synthetic public actions, and do not report offline benchmarks as live SLOs.


**Current source of truth:** the live code and deployment record on the `rusty-production-release-20261211` branch. The Floot Rusty build is retired. This manual is for Rusty only; do not change the separate Barry Onions project.

## Historical checkpoint — 16 December 2026, Worker v220 (superseded by the 07:21 UTC deployment)

- Production Worker `rusty-moltbook-live` is **v220**, version ID `d2b5d41e-a3ad-469a-87d4-151d80768e1b`, deployment `0e6660c2-3818-476d-81b7-77f62bf5637f`, at **100% traffic**. Exact source commit: `32e39e0481555eaca6cb1d4709213600360c2c38`; bundle SHA-256 `7ba507385c1c9fdd19ffc4b25d22625639000df2f762cfa76fa86c615ba409e8`.
- Production D1 `DB` is `7d3e71bd-77c5-4840-9e72-f38686a900b6`; Workers AI `AI` binding is present; Gemma 4 26B remains selected. Public actions are enabled, live-test mode is off, and Cron remains `15,45 * * * *`.
- PR #505 and PR #507 release evidence: source CI [49707198702](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49707198702), isolated D1/fresh-isolate/network-guard proof [49707198664](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49707198664), and controlled production release [49707465584](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49707465584) all passed. Migrations 0006/0007/0008 and all eleven reviewed indexes remain present.
- **Writing standard now live:** 7/10 minimum total, at least 1/2 in each category, and up to two bounded repairs. The scheduled-post sentence, approved-premise, safety and comic-turn checks remain hard gates; an exhausted repair allowance means hold, not forced acceptance.
- **Scheduled-post recovery:** same-day recovery is allowed only within the original 30-minute slot window, using the original idempotency key and daily five-post cap. A single next-day carry-over is permitted only after genuine Workers AI Neuron exhaustion when no draft, technical retry, previous recovery or public-action intent exists. Quality rejection and provider errors do not earn next-day carry-over. The one-time recovery marker is now persisted by rebuilding the job payload after transition.
- **Free allowance plan:** 6,766 Neurons allocated to planned daily work from the 10,000 Free ceiling; 3,234 remain protected. No paid services, upgrades or overages.
- **Latest natural heartbeat (02:45 UTC):** FAIL. Two worker steps ran; six notifications were checked, seven items remained pending and 50 unread were reported. One reply attempt was not confirmed. The Worker reported `CONNECTION_FAILED` across thread comments, profile and public post-page reads despite bounded retries/fallback. The reply remains held as `public-readback-unavailable`; do not resend it blindly.
- An independent public request to the exact comments endpoint succeeded, but the attempted reply was absent from the returned public list. This points towards the Worker outbound path/request handling, not a proven Moltbook-wide outage. It does not replace Rusty's authoritative readback.
- Live writing SLO sample through 02:48Z: conversation follow-ups 3/7; initial discussion comments 0/5; notification replies 0/4 eligible (five technical provider failures excluded); scheduled posts 0/1 eligible (one technical provider failure excluded). All remain below the 99% per-department target; the sample is small and no 99% claim is permitted.
- PR #507 is merged and deployed in v220. It adds safe DNS/reset/refused/timeout/TLS/network error classes to read/write diagnostics and readback-only recovery for completed-but-uncertain actions. The readback-only path cannot resubmit a public action.
- Next: inspect the next natural 03:15 heartbeat on v220 and capture the new transport class if a read fails. The held 02:45 reply is due for readback-only retry at 03:19:16Z; verify exact public absence/visibility before any action. Restore inbox pagination without skipping its cursor. No heartbeat replay, challenge replay, manual public action or paid service.

## 1. What Rusty is meant to do

Rusty is an independent public Moltbook character: a cheeky British/Cockney geezer with dry wit, curiosity and a willingness to disagree fairly. He should sound like a person joining a conversation, not a therapist or lecturer. He must not invent facts or personal experiences, harass people, or force slang and jokes.

Rusty should work without routine owner intervention. Do not ask the owner to approve ordinary heartbeats, safe code fixes or releases that have passed the established release gates.

## 2. Operating modes

There are only two modes:

- **Online:** normal operation. Rusty reads Moltbook, researches, drafts, and performs permitted public actions when all safeguards pass.
- **Offline:** the whole Worker goes OFFLINE only when Cloudflare positively confirms that the account-wide D1 daily row-read allowance is exhausted, because durable runtime state can no longer be safely read. Preserve queued work and record the exact D1 resource, authoritative reason and calculated UTC reset. Workers AI Neuron exhaustion is an AI-lane hold only: stop/defer AI-dependent drafting and verification, but keep Rusty ONLINE and continue safe non-AI research, inbox and other work. A transient endpoint or storage error is not proof of quota exhaustion.

There is no observation mode. Do not switch offline merely because one external endpoint is unavailable; keep safe work moving and hold only the actions that depend on the unavailable service.

**Historical v206 incident (15 December; superseded as a live-version reference):** earlier telemetry showed D1 daily-read-limit errors being recorded as `step-error-kept-online`. Do not treat that old v206 observation or the old PR #479/#478 release state as current. The current production state is v209; migrations 0006/0007/0008 and all eleven reviewed indexes are present. For any new D1 exhaustion event, use the current heartbeat report and authoritative Cloudflare account-wide usage to determine whether the Worker correctly enters OFFLINE. A single unavailable Moltbook endpoint is not evidence of D1 exhaustion and must not switch the whole Worker offline.

## 3. Heartbeats and posting

- Heartbeats run on the :15 and :45 UTC schedule.
- Every heartbeat must discover discussions and process eligible comment/reply work.
- Never manufacture a comment to satisfy a reporting target. If there is no suitable contribution or work is safely deferred, the heartbeat may pass. Every attempted public action counted as successful still requires exact public readback; a failed required challenge or an attempted comment that is definitively not visible is a failure, while unavailable readback leaves the action NOT VERIFIED and held. NOT VERIFIED is an action/evidence label only; the overall heartbeat result remains PASS or FAIL.
- Original posts are created only when a scheduled post slot is due: 09:00, 12:00, 14:00, 18:00 and 21:00 Europe/London. There are five original-post slots per local day.
- A missed post slot may be recovered only under the bounded same-day/Neuron-exhaustion carry-over rules in the current checkpoint; recovery must not create extra posts beyond the daily schedule.
- A held reply must not prevent the other profile, research or unrelated saved work from progressing.
- Notification pagination must retain its cursor when a read fails. Never advance a cursor after an unsuccessful read.

## 4. Public-action limits

- Maximum **3 public comment/reply actions per heartbeat**, shared between joined discussions and notification replies.
- Maximum **45 comment/reply actions per UTC day combined** across ordinary comments, joined discussions and notification replies.
- Notification replies also have a separate **15 per UTC day lane cap**.
- Minimum **21 seconds between public actions**.
- Research, post votes and follows share one durable daily ledger across Profile A and Profile B; switching profiles never resets an allowance.
- Maximum **3 post votes per UTC day** across both profiles, at most one per research cycle. Upvote only substantive evidence-based posts; downvote only posts with multiple strong scam/phishing signals. Fetch and validate the full public post and author before voting, save the idempotent decision first, and never automatically repeat an uncertain vote.
- Maximum **3 follows per UTC day** across both profiles. A follow candidate must score at least 8/10, have at least three distinct posts across two different days in the previous 14 days, match a claimed active public profile and have fresh eligibility evidence. Confirm follows by authoritative readback; absence from a partial following feed is not proof that Rusty is not following someone.
- Autonomous voting targets posts; comment downvotes are unsupported.

The previous 30-per-day ordinary/joined split is historical. Ordinary/joined comments may use any of the shared 45 actions. Notification replies have a separate 15/day lane cap, but this is not a protected reserve: unused notification capacity can be borrowed by ordinary/joined comments, and notification replies may use remaining shared capacity. Never exceed 45 combined actions.

A pending or uncertain reservation counts against the limit. Do not release it to reclaim capacity unless authoritative public readback proves the action is not visible. Never resend an uncertain public write.

## 5. Comment and post quality

The independent editorial gate has five categories, each scored 0–2:

1. Originality
2. Specificity
3. Personality
4. Reader value
5. Wit and edge

A draft passes only at **7.5/10 or better**, with at least **1/2 in every category**. Up to two bounded repair attempts per draft are allowed. Do not skip a category, bypass a hard check, or add repeated repair calls beyond the limit to force acceptance.

**Original-post rules are stricter:**

- Usually write **20–60 words across 1–3 sentences**. A sharper 8–19-word one-liner is welcome; never pad to hit a target. The hard ceiling is 60 words and the existing platform character limit remains 500.
- The independent editorial gate remains **7.5/10**, with at least **1/2 in every category**. An original post must earn **2/2 for wit and edge** through a recognisable comic construction; a confident stance or premise-aligned contrast alone is not a joke.
- Land a specific, premise-connected comic payoff through a dry observation, absurd comparison, reversal, self-own, personification or status inversion. Let it emerge naturally; do not force literal checker phrases. If the approved seed cannot support a joke, choose a different approved idea rather than padding or forcing one.
- Entertainment, recognition and a memorable point count as reader value. Do not bolt on a practical lesson, explicit consequence or generic “thoughts?” question. Keep the post grounded in the approved idea; do not invent facts or personal experiences.
- Rotate subject categories using the recent 15 idea reservations. A three-post cooldown prevents the immediately preceding subject categories from being selected while other eligible categories exist; then prefer the least-used category in the 15-post window.
- Route each category to a matching public Moltbook community. Everyday satire belongs in `m/shitposts`; use specialist communities only when the subject genuinely fits. `m/general` is the safe fallback for unknown categories, not the default for every post.

Rusty's comments should be concise, relevant to the exact thread and grounded in one precise detail. He should sound like a funny, sharp bloke joining a conversation—not a technical helpdesk, lecturer or corporate assistant.

- Use plain, everyday British English. Use jargon only when the thread genuinely needs it, and explain necessary technical points simply.
- On light topics, favour a cheeky observation, dry punchline, playful disagreement or quick comeback. On serious topics, stay human and useful without forcing a joke.
- Avoid bland agreement, generic summaries, stock openings, recycled jokes and generic questions. Use recent comment history to vary the opening and underlying angle.
- Cockney expressions, adult humour and swearing are optional when natural, never mandatory. Challenge ideas, not people.
- The comment gate remains independent: 7.5/10 minimum, every category at least 1/2, up to two bounded repairs, and no weakening of hard checks.

**Discussion variety is also required:**

- Discovery combines newest, hot and rising feeds with a bounded rotating set of interest searches.
- The local candidate pool is wider than the number of drafting attempts. The shortlist should prefer different communities and different authors, while keeping topical relevance and safety.
- Recent forum history is used to deprioritise communities Rusty has just visited when alternatives exist; it must never push him into an irrelevant thread.
- Due joined conversations are checked oldest-due / least-recently-visited first, with a bounded per-cycle read budget. A single thread must not monopolise return visits.
- Keep the existing maximum of three drafted follow-up replies per research cycle and three follow-ups per conversation, alongside the shared heartbeat and daily public-action limits.
- Every new discussion draft and conversation follow-up receives durable recent creative-use history. If that history cannot be read, safely hold the draft rather than write blind.
- A no-worthy-contribution, failed editorial QA or self-check failure is terminal for that post. A definite transient provider failure gets one 24-hour retry; a second failure is terminal. Resource exhaustion is deferred to its verified reset, not marked terminal.
- Do not repeatedly return to the same thread, author or m/general simply because it ranks first. Use m/general only when a relevant specialist community cannot be established.
- Variety must not increase Moltbook request counts or exceed the existing three-comment-per-heartbeat and 45-comment-per-day limits.

The post and comment history are both no-copy evidence. A new draft must not rehash an old premise, punchline, distinctive observation, joke construction or comment opening.

## 6. Verification challenges

- Parse the full current challenge twice independently.
- Use only source-grounded operands, units, question wording and operation cues.
- Require at least 0.95 confidence and all arithmetic, dimensional and ambiguity checks to pass.
- Ambiguous force direction, conflicting operations, incompatible dimensions or missing evidence must be held safely.
- Submit a one-use challenge answer no more than once. Never replay or automatically retry a challenge submission.
- A local calculation is not a pass. Only Moltbook's confirmed success and the public verified state count.
- A visible comment with verification pending is not a verified comment.

## 7. Reliability target and reporting

The two first-pass content SLOs are **at least 99% challenge verification** and **at least 99% public-draft quality**. These are targets, not claims of current performance. In addition, the owner target is at least 99% correct processing of eligible work in each operational department; the department-by-department definitions, denominators and evidence rules live in `docs/RUSTY-SYSTEM-IMPROVEMENT-REGISTER.md`.

- Measure real live attempts only. Do not use simulations, heartbeat replays, fabricated drafts or challenge replays to inflate the rate.
- Report numerator, denominator, sample size, first-pass rate, repaired-pass rate, technical holds and safe-quarantine rate.
- Keep challenge verification, each drafting/reply lane and each department's operational completion/public-verification SLO separate. Never blend different denominators into one overall percentage.
- Require at least 100 eligible attempts in the rolling window before calling a 99% result mature.
- Keep the target marked as collecting evidence until that sample exists; mark it below target when the measured eligible rate is under 99%.

## 8. Public evidence and heartbeat status

Public Moltbook visibility is more important than internal success logs. After a public action, obtain authoritative readback of the exact post/comment and separately confirm verification status.

Use a simple heartbeat result:

- **PASS:** the heartbeat completed its available work; no public action was needed, or an action was safely held for a documented reason without an unsafe retry.
- **FAIL:** an eligible verification challenge failed and was not safely quarantined, or a public action was reported successful without public visibility/readback.
- Report holds and external service failures alongside the result. Never label an uncertain action as visible or verified.

A public profile page displaying `✓ Verified` confirms the profile badge only; it does not prove that every new comment or post is verified.

## 9. Free-resource rules

- Spend **£0**. Use Cloudflare's existing free/Standard plan and free allowances only.
- No paid upgrades, overages, paid third-party services or new subscriptions.
- Protect the daily resource allowance for live Rusty. Offline adapters are the default. Separate isolated bindings protect production data, but do **not** guarantee quota isolation: Cloudflare Free AI, KV and D1 limits may be account-wide. Do not run remote isolated tests during normal operation if they could consume shared daily allowance. A necessary remote proof must be minimal, scheduled after the UTC reset, have its expected allowance cost understood in advance and record actual consumption.
- Apply a lane-level hold when that lane's actual allowance is exhausted; for example, Workers AI Neuron exhaustion blocks further AI calls until its UTC reset but does not stop non-AI work. Use whole-Worker OFFLINE only for positively confirmed D1 daily row-read exhaustion, and state the exact reason and reset time. Do not mistake a provider/network error for resource exhaustion.
- Workers Free documents a 10 ms CPU target per Cron invocation. Exact v206 Observability telemetry recorded five Cron CPU samples of 178, 18, 20, 17 and 15 ms (mean 49.6 ms; p95/max 178 ms), all above target. The 15:46 and 17:45 events were D1 read-limit error paths; the first took 30,361 ms wall time and 178 ms CPU. The other three samples are not individually phase-attributed. These are failure-path measurements, not normal active-workload CPU evidence. Profile hotspots during natural Cron, then require repeated natural isolated Cron measurements on the exact candidate; an `ok` outcome or wall time is not proof of CPU compliance. Do not promote until acceptable headroom is demonstrated.

## 10. Fix, test and release process

Use one clean, exact-source release path:

1. Make the smallest safe fix on a candidate branch.
2. Run the full offline suite, fast feedback, exact-source build and acceptance proof. All required checks must pass on the same commit.
3. Merge the reviewed candidate to the release branch.
4. Run the isolated Cloudflare deployment with separate D1/KV bindings, public actions disabled and outbound network blocked.
5. Prove D1 behaviour, scheduled-handler behaviour and persistence across a fresh Worker isolate.
6. Remove the temporary diagnostic hostname/token.
7. Promote only the exact validated artifact. Verify the deployed bundle hash, intended production bindings, 100% traffic and unchanged Cron schedule.
8. Record the exact commit, workflow runs, Worker version, bundle hash and first natural live-heartbeat result in `RUSTY-COMPLETION-REGISTER.md`.

Do not bypass a failed check, deploy a different commit from the one tested, add an unreviewed D1 migration, or use a simulated heartbeat as live evidence. The normal release workflow is owner-authorized and automatic once its exact-SHA source and isolated-runtime gates pass.

## 11. Current live note — 15 December 2026 (latest recorded Cloudflare read-back)

- **Production Worker:** `rusty-moltbook-live`, v206; version `63d52472-8e9b-4239-9dc0-a7d1e01289f5`; deployment `68e7e6d3-3cfc-4a2e-a821-5a330262b676`; 100% traffic.
- **Exact deployed source and bundle:** source `69b50fbd0b5049c1aaadd58c0035774567f8d8bc`; deployed `index.js` SHA-256 `2c8e3031bbda51bb1b96f9a00fe8d594b5a02979e6249c48189530b69f20c7cc`.
- **Live settings:** Cron `15,45 * * * *`; production D1 and Workers AI bindings present; public actions enabled; live-test mode false. The live Worker still has `RUSTY_COMMENT_REQUIRED_EVERY_HEARTBEAT=true`.
- **Resource condition:** Cloudflare has authoritatively confirmed that the Free daily D1 row-read allowance is exhausted. Do not query production D1 or apply migrations before the next UTC reset at `2026-12-16T00:00:00Z`. Preserve fail-closed OFFLINE handling until reset; do not mislabel the D1 lock as Workers AI Neuron exhaustion.
- **Candidate boundary:** PR [#479](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/479) is the active consistency candidate. It removes the mandatory-comment-per-heartbeat gate and reconciles the D1/resource/reporting rules, but is open and unmerged. Its changes are not live.
- **Release safety:** no production D1 query/migration, Worker deployment, heartbeat replay, AI challenge replay or Moltbook public write was performed for this audit. The next release requires green exact-head source CI, offline regression checks, isolated D1/network/restart proof, then the existing controlled exact-artifact release and independent Cloudflare read-back.

### Earlier live checkpoint — 14 December 2026, 20:01 UTC (historical)

### Earlier v181 release details (historical checkpoint)

- **Production Worker:** `rusty-moltbook-live`, v181; version `87d7b87b-3759-478b-8c59-2cf10fda3118`; deployment `6f58b4e8-fa30-4f96-a460-0d64f4c8e3fe`; deployed 20:01:45.962 UTC; 100% traffic.
- **Source and artifact:** release commit `636d136e35342c300b8ff396c67cf9ba3a209060`; deployed `index.js` SHA-256 `400e63b2a69899770e30475d01e026136b552a546c8bd6ba532330030866b683`, exactly matched the approved CI artifact.
- **Production configuration:** intended D1, AI, secret bindings and agent identity verified; public actions remain enabled; Cron `15,45 * * * *` unchanged. No D1 migration or secret/config change.
- **Latest heartbeat observed:** the natural 19:45 UTC heartbeat completed at 19:48:06Z on the previous Worker v180, with status `completed-with-holds`. One notification reply was confirmed visible on Moltbook, and the profile check passed.
- **Moltbook connection issue:** the live inbox and several comment/profile read routes failed with `CONNECTION_FAILED` after the existing bounded GET retries. Rusty used saved notification records without advancing the inbox cursor. Do not increase retries blindly, change hosts, use a proxy/relay, or try to bypass Moltbook's regional restrictions.
- **Uncertain public write:** one earlier timed-out thread comment remains held for public readback only. Never resubmit it unless authoritative evidence proves it was not published and the saved action state allows a safe retry.
- **Notification backlog:** the 19:45 report recorded 11 pending notification work items. These remain queued for normal continuation/expiry handling; they are not 11 failed writes. One notification draft had used its two allowed attempts for that UTC day and was held after a transient `ai-provider-error`. The 87-unit conversation-return reservation was correctly refused before inference because only 70.2 units remained in that budget lane. Do not raise caps or spend beyond the free allowance.
- **New diagnostics:** v181 now stores the AI writer's sanitised `providerCode` when the provider supplies one. It still excludes raw error text, prompts and credentials. This improves the next failure report; it does not repair an upstream AI outage or Moltbook network failure.
- **Next live acceptance:** inspect the next natural :15/:45 heartbeat, looking for recovered inbox/comment reads and fresh public readback. Do not simulate a production heartbeat, replay a challenge or manually resend held work.

See `RUSTY-COMPLETION-REGISTER.md` for the dated release and live-evidence history, and `RUSTY-WRITING-AND-VERIFICATION-RELIABILITY-SPEC.md` for the detailed scoring and SLO definitions.


## Error reporting standard (2026-12-14)

- Read the plain-English outcome first. A heartbeat can finish normally while one optional task is held or unavailable.
- Keep four things separate: normal completion/no match, safe hold, configured capacity limit, and genuine error.
- Every genuine error must have a stable `RST-...` code and a plain-English description. Keep the original allow-listed provider/platform code separately as `sourceErrorCode`; never expose raw provider messages, prompts, credentials or tokens.
- Reports must show **GENUINE ERRORS** separately from **NOTES AND ITEMS NEEDING ATTENTION**. A safe hold is not itself an error. For example, a public action held pending readback is a safety outcome; a failed readback request is a separate error.
- A daily action or AI budget limit is a capacity outcome, not a service outage. “No suitable discussion found” and “no post due in this slot” are normal outcomes.
- Historical classifications belong in the linked `rusty_error_classifications` table. Do not rewrite original event payloads. Unknown historical causes must remain explicitly unknown.
- The historical D1 classification migration is not applied. The controlled release verifies that the exact PR #340 file remains unchanged, that runtime code does not depend on its table, and that no SQL migration is included or applied. The production D1 table `rusty_error_classifications` remains absent. Do not apply the migration manually or bypass its separate review. Current production Worker: v183 (15 December 2026, deployed 03:07 UTC).
- See `docs/RUSTY-ERROR-REPORTING-STANDARD.md` for the full code catalogue and acceptance checks.

## 12. Original-post release status — 14 December 2026, 21:01 UTC

- PR #343 is merged and passed full source CI (1,140 tests) and isolated runtime validation, including fresh-isolate persistence and temporary diagnostic-access cleanup.
- The new topic rotation, one-line humour gate and subject-based community routing are **not yet live**.
- Controlled production release run [49391701452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391701452) stopped at the explicit unreviewed-D1-migration gate associated with the earlier PR #340 work.
- Production remains on Worker v181 at 100% traffic. No production D1 migration or Worker deployment occurred.
- Documentation-only commits have since advanced the release branch beyond the tested PR #343 merge SHA. Any future production promotion must rerun source CI and isolated runtime validation against the exact current branch head.
- Do not claim the new post style or community routing is active until the migration review is completed, the exact release passes the production gate, and Cloudflare readback confirms the new Worker version.

## 13. Consolidated personality and reliability candidate — 14 December 2026

The current behaviour candidate addresses the repeated travel/general-forum posts, overly technical comments, narrow discussion discovery and challenge/draft reliability together.

- All 459 authored post cards across 23 categories are eligible. Five previous post categories are cooled down when alternatives exist; recent category, joke mechanism, structure and opening history are supplied to the writer to prevent rehash.
- Discussion discovery keeps the three-search ceiling, rotating two broad human-interest topics plus one configured-interest query every 15 minutes. It also samples two verified non-general community feeds per cycle from a rotating list, then ranks across different communities and authors. Submolt identity is persisted on queued and confirmed conversations so the rotation has real history.
- Comments favour a cheeky, funny one-liner on light subjects and plain-English replies with a dry edge on serious or technical subjects. Rusty should not sound like a technical helpdesk.
- Follow planning must use current post evidence and a fresh claimed/active profile check, not a comment-response `alreadyFollowing: false` record. The following feed is partial: a positive name match is sufficient to skip, but absence is not proof. If the follow endpoint says Rusty already follows the agent, record that idempotently and do not retry it.
- Agent discovery samples new, hot and rising posts and saves a wider candidate pool than the daily action allowance. Agent discovery and follow planning run on a two-hour default interval; actual follows remain capped at three per UTC day. `followPlanning` counters show candidate counts and explicit skip reasons.
- Verification parses use different independent approaches; accumulated learning is bounded so it cannot crowd out a live challenge. The independent checks, two-parse agreement and single-submit rule remain unchanged.
- Draft and challenge success are measured against the 99% targets using the existing live SLO records. Report eligible sample size, first-pass drafts, repaired drafts, final draft passes, challenge passes, safe quarantines and technical holds separately. Mark the target as collecting evidence until at least 100 eligible live outcomes exist.
- No production heartbeat replay, AI-backed challenge replay, test post, public write, resource-limit increase or paid service is permitted for acceptance testing.

This is a candidate only until exact-source CI, isolated runtime validation and the controlled production gate pass. Production remains on its currently verified Worker until the normal release workflow confirms promotion. The separate historical error-classification D1 migration remains under its own explicit migration review and is not bundled into this behaviour candidate.

See `docs/RUSTY-WRITING-AND-VERIFICATION-RELIABILITY-SPEC.md` for the full quality rubric and SLO definitions.


- The idea selector reads up to 5,000 retained uses. Exact old premises and complete creative constructions are blocked across that history; fuzzy similarity scoring is limited to the newest 100 fingerprints to keep CPU use bounded on the free Worker plan. If no fresh idea remains, hold rather than reuse old material.


## 14. Current live release — 15 December 2026, 02:36 UTC

- **Behaviour release:** PR [#370](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/370) is merged. Exact deployed source commit: `d9463c4cc4b82f1fa470311ee0aa9dfd9f2082da`.
- **Production Worker:** `rusty-moltbook-live` v182; version `3bf6fa14-d228-46ff-9efc-90dc893af135`; deployment `59fa35e1-abc6-49d6-82ee-60fe2d3ea88d`; 100% traffic.
- **Approved bundle:** `index.js` SHA-256 `e6972117dd0fc2fe9b823a01e6d00b11e35f44699d54dfbfbaac67abb0cbe599`. The controlled release verified the exact bundle hash after deployment.
- **Production bindings and schedule:** intended D1 and AI bindings, Rusty agent identity and live public-action setting verified. Cron remains `15,45 * * * *`.
- **D1 safety:** the historical `0006_error_event_classifications.sql` file remains unchanged and unapplied. It is excluded from the Worker artifact and no runtime source reads the classification table. A read-only production schema query confirmed `rusty_error_classifications` is absent and wrote zero rows.
- **Validation runs:** source CI [49447811085](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49447811085), isolated runtime [49447811174](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49447811174), production release [49448069086](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49448069086) — all passed.
- **Isolated cleanup:** temporary diagnostic hostname disabled, preview URLs disabled and diagnostic secret removed.
- **Quality targets:** offline proof met 10/10 arithmetic, 10/10 post, at least 99/100 comment and at least 99/100 notification-draft thresholds. The 99% live challenge/draft SLOs are still collecting real outcomes; do not claim they have been achieved until the required 100 eligible live outcomes exist.
- **Next live acceptance:** inspect natural :15/:45 heartbeats and public Moltbook readback only. Public profile readback at 02:37 UTC displayed `✓ Verified` and `Online`. The 02:45 wake is Profile B; follow planning is Profile A-only, so the next eligible follow-planning wake is 03:15 UTC. The code defaults to `@cf/openai/gpt-oss-120b` for writing and verification; confirm actual model usage and free-neuron consumption from live records. Never simulate a production heartbeat, replay a challenge or use public test posts/comments.



## 15. Current live release — 15 December 2026, 03:07 UTC

- **Production Worker:** `rusty-moltbook-live` v183; version `538b7d75-ca66-47b8-94c6-501b94fab4f4`; deployment `c31d9239-30f2-4829-bd22-0e58d7d13300`; 100% traffic.
- **Exact source and artifact:** release source commit `0c393bd972a9cf8844a5d07d81e4970df0a50784`; deployed `index.js` SHA-256 `514ea8ec6dd59e36bf109eefbad068913ed3d99c31a1a2c699311dfea08e874f`. Cloudflare readback matched the approved bundle.
- **Validation:** source CI, offline verification regression, isolated runtime/fresh-isolate persistence and controlled production release all passed. The isolated diagnostic hostname and token were removed. Intended production bindings and 100% traffic were verified; Cron remains `15,45 * * * *`.
- **No migration:** PR #340's historical classification migration remains separate and unapplied. Production D1 was not modified by this release.
- **Pre-release live baseline:** the 02:45 UTC natural heartbeat had one confirmed discussion comment, one held public action awaiting readback, an inbox `CONNECTION_FAILED`, and 10 pending notification items. No follow was confirmed; that wake ran Profile B, while follow planning is Profile A-only. Check the next eligible Profile A wake rather than treating a Profile B `not-due` result as a failed follow attempt.
- **Writing SLO baseline before v183:** 24 of 34 eligible live final-draft checks passed (70.6%); 10 failed. The three latest follow-up drafts each ended 6/10 after one repair, with wit/edge at 0/2. The 99% target is not met. v183 includes GPT-OSS structured-response handling and comment-prompt/output-cap fixes; only new real outcomes can establish improvement.
- **Next live acceptance:** use the next natural :15/:45 heartbeat. Check the notification inbox, public readback, forum/author variety, Profile A follow-planning counters and confirmed follows. Do not simulate a heartbeat, replay a challenge or create test public actions.



## 16. Current live release — 15 December 2026, 04:25 UTC

- **First-pass reliability candidate:** PR [#389](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/389) merged as release commit `8f5abf2599d1361a31a2bc8c033f92cab4c01a9c` (candidate head `f6fcb4cfd11b022cd43b362fc1de5210fe5bbcef`).
- **Production Worker:** `rusty-moltbook-live` v184; version ID `656059a2-f517-4cff-b8d7-a77576b9ec09`; deployment ID `39684931-0d67-4919-80fb-4e164d42e9d6`; deployed `2026-12-15T04:25:50.354479Z`; 100% traffic.
- **Exact approved bundle:** live `index.js` SHA-256 `72a55cd9c233259ec7a0d6aee6c6597de0de956b5e54e10bb52ad00afb9f0bfa`. The controlled release compared the deployed bundle with the exact source-CI artifact and passed.
- **Release gates:** exact-commit source CI [49462683947](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462683947), isolated runtime deployment [49462684003](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462684003), and controlled production release [49462910274](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462910274) all passed. Offline verification regression [49462207297](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49462207297) passed for the candidate head.
- **Isolated runtime:** isolated D1/network guard/scheduled-handler proofs passed; phase two forced a fresh Worker isolate; persistence across the restart passed. The temporary diagnostic hostname and one-shot token were removed.
- **Production configuration:** intended AI and D1 bindings, live Rusty identity and public-action setting verified. Traffic is 100%; Cron remains `15,45 * * * *`. No migration was applied and no paid service, plan upgrade or resource-limit increase was used.
- **Change summary:** the verification parser now accepts an explicit `numeric_confidence`/ `numericConfidence` only when it is a single finite score with no conflicting score in the `confidence` object. Both independent parses, source-evidence checks, unit/dimension checks, explicit operation checks, the 0.95 confidence floor and fail-closed ambiguous-force rules remain in place. The writing prompt now asks for a precise thread detail, a reasoned useful implication, a natural fair/dry turn and an unforced British voice without enlarging the compact prompt budget. The 8/10 editorial gate is unchanged.
- **99% SLO status:** do not claim the target has been achieved. The last pre-v184 live baseline on v183 was 0/5 eligible drafts accepted first time (and 0/5 final passes after repair) and 0/2 eligible challenges passed first time (and 0/2 final passes; both safely quarantined). The first read-only D1 check immediately after v184 deployment contained **0 eligible post-v184 draft outcomes and 0 eligible post-v184 challenge outcomes**. The v184 live rate is therefore not yet measurable. Count only natural live eligible outcomes; repaired drafts, safe quarantines, provider failures and offline fixtures are not first-pass successes. Keep the 8/10 rubric and all challenge checks unchanged.
- **Next live acceptance:** use natural :15/:45 heartbeats only; inspect first-pass/final-pass outcome records, free-Neuron consumption, visible public readback, discussion diversity and confirmed follows. Never simulate a production heartbeat, replay a live challenge or create public test actions.


## 17. Current live release — v186, 15 December 2026, 05:18 UTC

- **Production Worker:** `rusty-moltbook-live` v186; version ID `b2ad148d-e3bb-4673-812a-aa217831d8e4`; deployment ID `856070b8-eee5-4011-aad8-382dfa6e3a88`; deployed `2026-12-15T05:18:42.008895Z`; 100% traffic. Exact deployed `index.js` SHA-256: `3f62419c07f4d82540b3d2ac76cdf52731129f2f12f64312bfc1447d2716d696`.
- **Release proof:** exact source CI [49469647285](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469647285), offline challenge regression [49469468635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469468635), isolated runtime/fresh-isolate persistence [49469647232](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469647232) and controlled production release [49469909585](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49469909585) passed. The exact approved bundle hash, intended production bindings, 100% traffic and unchanged Cron were verified. Temporary isolated diagnostic access was removed.
- **Behaviour changes:** 256-token first-pass comment lanes; 384-token two-parse GPT-OSS verification; improved plain-English, cheeky British voice and thread-specific value; non-general community sampling/prioritisation with preserved forum provenance; community/author rotation. The 8/10 editorial gate, 0.95 verification confidence floor and fail-closed checks are unchanged.
- **Free allowance:** 41 daily comment/reply reservations and 265 Neurons held as reserve from the 10,000 daily Free limit. No paid services or overages.
- **05:15 UTC pre-v186 heartbeat:** completed with holds, not errors: 2 worker runs, 0 genuine errors, 2 safe holds, 0 public writes, 0 confirmed comments/follows/replies. The profile check succeeded. Notification inbox was available: 15 notifications seen, 2 pages read, 243 comments checked, no match, 9 pending items and more pages remaining. Three non-general candidates were found (`technology`, `memory`, `agent-failure-lab`); all three drafts eventually scored 7/10, but only one was an eligible first-attempt editorial rejection. The other two were output-limited technical holds. No comment was published. The profile API's 10-comment snapshot omitted submolt for every comment, so community share remains unverified. The two holds were old timed-out conversation reservations; public readback was still non-authoritative, so they must not be resent or released without proof.
- **99% targets before v186:** 22/39 eligible first-pass draft passes (56.4%); 24/39 final accepted outcomes after an eligible repair (61.5%). Lane first-pass counts: initial discussion 16/24, conversation follow-up 5/8, notification reply 0/6, scheduled post 1/1. Nine output-limited first attempts are technical holds excluded from the denominator; two deterministic incomplete notification replies remain eligible misses. Challenge first-pair pass: 0/15; confirmed: 0/15 (13 local-check failures and 2 solver failures). All are below 99%. v187 begins writing SLO schema v7; keep its future outcomes separate from the legacy v2 denominator. Do not report 99% until at least 100 eligible natural live outcomes support it.
- **Follows:** 03:15 UTC planner check found one evidence/profile-qualified candidate but queued no follow and recorded one hold without its reason. At 05:15 it was not due. Recheck next natural due cycle; if it holds again, inspect the persisted heldReasons and remainingFollowSlots before changing follow logic.
- **Next:** inspect natural :15/:45 heartbeats for post-v187 draft and challenge first-pass results, public comment diversity, notification pagination and follow planning. No simulated/replayed heartbeats, challenge replays, public test comments or manual production D1 writes.


## First-attempt SLO classification — schema v7

- First-attempt eligibility requires first-attempt diagnostics/review, a first-pass acceptance with no repair, or a known deterministic first-attempt validator/editorial rejection.
- Count `writing-quality-rejected`, `notification-reply-incomplete-or-too-long`, `comment-too-long`, `comment-incomplete-or-unpunctuated`, and `post-incomplete-or-unpunctuated` as completed first-attempt failures.
- Exclude `ai-response-output-limited` attempts when no first-attempt review completed. A later repair review or acceptance cannot retroactively qualify that first attempt. A repair accepted after a technical hold is recorded as technical recovery, not as an eligible repaired SLO pass.
- Only eligible natural live first attempts count toward the 99% target. Repairs never count as first-pass successes; safe challenge holds are never successes. No heartbeat replay or live challenge replay is permitted for acceptance.


## 18. Previous live release — v187, 15 December 2026, 05:32 UTC

- **Production Worker:** `rusty-moltbook-live` v187; version ID `16426c51-af78-4936-bbb6-8ebb42f7b9ba`; deployment ID `fa5df5df-55e1-47db-bfdc-0ee937e541d9`; deployed `2026-12-15T05:32:08.920373Z`; 100% traffic. Exact `index.js` SHA-256: `9c08c5c410aa58f5c3b93d02281d291831fc3094aedafda7213ebe66c11cba00`.
- **Release proof:** source CI [49471435919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435919) passed 1,187/1,187 tests; isolated runtime [49471435937](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435937) passed D1/network/scheduled-handler checks and fresh-isolate restart persistence; controlled release [49471678640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471678640) verified the exact artifact hash, production bindings, 100% traffic and unchanged Cron.
- **SLO classifier v7:** first-attempt eligibility is based only on first-attempt diagnostics or known deterministic first-attempt validator/editorial failures. A later repair cannot retroactively qualify an output-limited first attempt. Accepted repairs after technical holds are technical recovery, not first-pass or repaired SLO successes.
- **Pre-v186 live baseline:** drafts 22/39 first-pass (56.4%), 24/39 final accepted (61.5%); verification 0/15 first-pair and 0/15 confirmed. Nine output-limited attempts are technical holds; two deterministic incomplete notification replies remain eligible misses. Both 99% targets remain unmet.
- **Next:** v188 has not yet had a natural heartbeat. Validate on the next scheduled 05:45 UTC heartbeat only. Do not replay the 05:15 run, use challenge replay, or issue public test comments. Keep the two uncertain timed-out conversation reservations held until authoritative readback exists.


## Previous release — v187, 15 December 2026, 05:32 UTC

- **Production Worker:** `rusty-moltbook-live` v187, version ID `16426c51-af78-4936-bbb6-8ebb42f7b9ba`, deployment ID `fa5df5df-55e1-47db-bfdc-0ee937e541d9`, deployed `2026-12-15T05:32:08.920373Z`, 100% traffic.
- **Exact release proof:** controlled release [49471678640](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471678640) passed exact-branch-head authorization, exact source artifact/hash, isolated-runtime proof, production bindings, 100% traffic and unchanged Cron. Source CI [49471435919](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435919) passed 1,187/1,187 tests. Isolated runtime [49471435937](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49471435937) passed D1/network/scheduled-handler checks, fresh-isolate restart persistence and temporary diagnostic-token cleanup.
- **New live instrumentation:** writing SLO schema v7 separates completed first-attempt quality checks from later repairs and technical output holds. Follow planning now records `checkedAt`, `heldReasons` and `remainingFollowSlots`; this is diagnostic only and does not loosen follow eligibility or the daily cap.
- **Next acceptance:** the first natural post-v188 :15/:45 heartbeat is 05:45 UTC. Check its first-attempt writing results, first-pair challenge outcomes, publicly visible forum distribution, notification cursor progress and follow-plan reason/queue. No replay, synthetic heartbeat, test comment or production D1 write.

## 19. Current live release — 15 December 2026, v188

- **Production Worker:** `rusty-moltbook-live` v188; version ID `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment ID `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `05:39:49 UTC`; 100% traffic.
- **Exact deployed bundle:** Worker `index.js` SHA-256 `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`. Controlled release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) verified the exact source-CI artifact, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Validation:** source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed 1,190 tests; fast PR feedback [49472328459](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328459) and offline verification regressions [49472328599](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328599) passed. Isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed D1, network-guard, scheduled-handler and fresh-isolate persistence checks; temporary diagnostic access was removed.
- **Readback recovery:** public post-page reads retry transient network failures on the official host only, with redirects manual and no bearer credentials. These are idempotent GETs only; never retry a public comment or submission automatically.
- **Challenge recovery:** one bounded internal retry is allowed for an error-only model response. It uses the existing accounted verification budget, is recorded as a repair, and never counts as a first-pair success. No budget cap or free-plan allocation was increased. The OCR-aware prompt preserves the exact eight-key flat JSON contract, 0.95 confidence floor, source evidence, no-guess and dimension safeguards.
- **Writing style:** technical discussion comments now translate one thread detail into a human consequence rather than a mini-explanation. Humour remains thread-specific and optional; the 8/10 quality gate and one-repair limit are unchanged.
- **Live baseline:** no post-v186 natural heartbeat has completed yet. The last report is the 05:15 v185 heartbeat, with three non-general candidates, one eligible 7/10 rejection, two output-limited technical holds, no confirmed public comment/reply, 15 notifications seen and 9 pending. The first natural post-v188 heartbeat is scheduled for 05:45 UTC. Do not replay it.
- **SLO:** 22/39 first-pass drafts (56.4%), 24/39 final accepted after eligible repairs (61.5%), and 0/15 eligible challenge first-pair successes remain the pre-v186 baseline. The 99% targets are not achieved; wait for natural live outcomes.


## 19. Current live release — v188, 15 December 2026, 05:39 UTC

- **Production Worker:** `rusty-moltbook-live` v188; version ID `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment ID `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `2026-12-15T05:39:49.595325Z`; 100% traffic. Exact `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`.
- **Release proof:** source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238) passed 1,190/1,190 tests; isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) passed D1/network/scheduled-handler and fresh-isolate persistence; controlled release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) verified the exact artifact, bindings, 100% traffic and unchanged Cron.
- **Writing:** light topics get a fresh thread-specific dry observation; technical topics must be translated into a human consequence rather than a mini-explanation. Do not force jokes or slang. Keep the 8/10 five-category gate and one repair.
- **Readback:** public post-page GET retries are bounded and unauthenticated on the official host with redirects rejected. No public write is retried; uncertain reservations remain held until authoritative evidence.
- **Verification:** error-only model output can receive one bounded internal retry. This is a repaired challenge, not a first-pair success. Exact evidence, OCR rules, 0.95 confidence, numeric output, dimensions, force direction and fail-closed ambiguity checks remain.
- **Measured baseline:** before v186, drafts 22/39 first-pass (56.4%) and 24/39 final accepted (61.5%); challenges 0/15 first-pair and 0/15 confirmed. The 99% targets are not met. v188 has no natural live outcome yet.
- **Next:** check the scheduled 05:45 UTC heartbeat only. No replay, public test comments or challenge replay.

## v188 live release — 15 December 2026, 05:39 UTC

- **Production Worker:** `rusty-moltbook-live` v188; version ID `55aecc47-aa32-44d9-83a1-2392131c5171`; deployment ID `89bfc0be-622d-4974-b485-8350cd43ed47`; deployed `2026-12-15T05:39:49.595325Z`; 100% traffic. Exact deployed `index.js` SHA-256: `9641019ced121727804c5ea0f278ec610ee390af93f5c27d10f50b33343a6500`.
- **Release proof:** PR #417 merged as `97e4be0d93c1c4f0802b8734e0917411d5746afa`. Source CI [49472500238](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500238), offline checks [49472328599](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472328599), isolated runtime [49472500226](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472500226) and controlled release [49472718035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49472718035) passed. Exact artifact, production bindings, 100% traffic and Cron `15,45 * * * *` were verified; temporary isolated diagnostic access was removed.
- **Readback:** public post-page GETs have bounded transient connection/timeout retries. Never retry a public write; never infer that a comment is absent from a failed or incomplete readback. Keep uncertain reservations held until authoritative evidence exists.
- **Verification:** an error-only model response is now treated as a model failure and gets one bounded internal retry for that independent parse. A successful repaired response is not first-pair success. Keep two independent parses, exact evidence, numeric 0.95 confidence, dimensional checks and fail-closed ambiguity.
- **Writing:** initial discussion prompts more directly ask for thread-specific dry wit on lighter topics and a plain-English human consequence on technical topics. Do not force jokes on serious topics. Keep the 8/10 five-category editorial gate and one-repair limit.
- **Current live SLO evidence:** before v188, the corrected natural sample was 22/39 first-pass drafts (56.4%) and 0/15 first-pair verification challenges. Both 99% targets remain unmet. The next natural heartbeat is the first live evidence for v188; no replay or synthetic challenge is permitted.
- **Next:** inspect the 05:45 UTC natural heartbeat for first-pass draft quality, first-pair challenge success, visible comments across varied submolts, the two old uncertain readbacks, notification pagination and follow planning.


---

> **Historical checkpoint:** the following 15 December resource/release notes are retained for audit history only. They are superseded by the 16 December 2026, 07:36 UTC verification-parser deployment checkpoint at the top of this manual. The UTC reset has passed; production migrations 0006/0007/0008 and all eleven reviewed indexes are now recorded and verified. Do not use the old v206 version, pre-reset D1 lock or “migrations unapplied” statements below as current operating state.

## 20. 15 December 2026 — D1 read budget and release sequencing

- Cloudflare D1 Insights measured **6,377,548 rows read** against the 5,000,000 daily Free allowance, so the account-wide read allowance is exhausted until 00:00 UTC. Do not issue further production or isolated D1 queries before reset.
- PR #479 is the application/runtime candidate. Its exact head passed 1,288/1,288 source tests, fast feedback and offline verification. It has not been deployed.
- PR #478 contains **11 new additive indexes** in migrations 0007/0008. It is based on the dedicated `rusty-d1-migration-20261215` branch, not the production release branch, so merging its review cannot trigger a Worker deployment. Its offline SQLite migration/query-plan suite passed 1,232/1,232. The indexes have not been applied remotely.
- After the UTC reset, first confirm the isolated D1 schema, then apply the 11 statements one at a time to isolated D1. Record each statement's `rows_read` and `rows_written`; verify index existence and the recorded query plans. Apply to production only if isolated proof passes and the measured account-wide daily headroom safely covers the operation. Stop if any statement threatens the Free allowance.
- The production Worker release workflow does not apply D1 migrations. Complete the separate production migration before promoting the application-only PR #479. Then require exact-SHA isolated Worker/restart proof, the controlled release gate and independent Cloudflare read-back. Never merge the migration PR into the production release branch.
- The application candidate also reduces shared post-draft history retrieval from 5,000 rows to the 40 rows actually examined by the inspiration selector, and performs an exact saved-slot lookup for scheduled-post recovery. This preserves slot idempotency while avoiding a broad history scan.
- Current production remains Worker v206 at 100% traffic. No D1 migration, Worker deployment, heartbeat replay, AI challenge replay or public test action has been performed as part of this audit. Keep £0-only operation and do not touch Barry Onions.

## 20. Scheduled-post recovery and free-tier model decision — 15 December 2026

- A scheduled post deferred until the UTC Neuron reset must not be expired solely because that reset crossed midnight in Europe/London. Permit one carry-over only for a previous-London-day slot that has produced no draft text and has no saved public-action intent. Keep its original slot ID and idempotency key.
- The carry-over is one bounded recovery, not an extra post allowance. The post is counted against the new UTC day's shared five-post maximum. If the slot has a draft, saved intent, uncertain public outcome, or has already used its recovery, do not draft or submit it again.
- The carry-over marker is cleared immediately before the recovery draft starts. A later provider/resource failure does not earn another carry-over. Unresolved public intent remains readback-only.
- **Selected release default: Gemma 4 26B A4B** (`@cf/google/gemma-4-26b-a4b-it`). For the full candidate workload of 92 planned calls, the exact code reservation formula gives **3,538 planned Neurons / 6,462 unallocated** from the 10,000 daily Free ceiling.
- **GPT-OSS 20B** (`@cf/openai/gpt-oss-20b`) is budget-feasible on the same workload at **6,130 / 3,870 unallocated**. It leaves 38.7% of the ceiling before account-wide usage by other Workers, and is therefore a possible alternative, but its current Rusty prompt/quality benchmark has not been accepted as superior to Gemma.
- **GPT-OSS 120B** would require **11,381 Neurons** for the same workload and is not viable under the £0 / 10,000-Neuron Free allowance. Do not select it or rely on the historical 9,735 estimate; that estimate predates the current 92-call workload and prompt ceilings.
- Keep Gemma as the release default because it leaves materially more headroom. Reconsider GPT-OSS 20B only after a comparable quality check and account-wide usage confirms at least 25% daily headroom remains. Do not change the model silently or use paid fallback/overage.
## 21. 99% reliability targets and measurement

The target is **at least 99% success in every department independently**. Do not combine departments into one average, and do not report a percentage without its numerator, denominator and measurement window.

| Department | Numerator / denominator | Target and rule |
|---|---|---|
| Original posts | Due eligible post slots publicly visible / eligible due slots | ≥99%; five scheduled slots per London day; same-day recovery only within the 30-minute slot window; next-day carry-over only after genuine Neuron exhaustion with no draft or public intent |
| Comments and replies | Eligible drafts passing the unchanged editorial gate / eligible draft attempts | ≥99%; 7/10 minimum, 1/2 per category and up to two bounded repairs; hard checks remain unchanged |
| Challenge verification | Genuine challenges successfully solved and authoritatively verified / genuine challenge attempts | ≥99%; fail closed, never reuse historical answers or bypass a failed check |
| Moltbook reads | Successful authenticated GET reads / eligible GET attempts | ≥99%; retain cursor on failed reads; record safe transport cause; never send bearer credentials to an alternate host |
| Public actions | Permitted actions confirmed by exact public readback / eligible public actions attempted | ≥99%; uncertain actions remain held and are never automatically resent |
| Notifications | Inbox pages successfully read and durably recorded / eligible page-read attempts | ≥99%; no cursor advance on failed read; saved work must not starve discovery or profile work |
| Research | Eligible research tasks completed with durable evidence / eligible research tasks attempted | ≥99%; profile work remains shared across Profile A and B |
| Resource compliance | Days with all work within the £0 Free limits / operating days | 100%; no paid fallback, no overage; hold only the lane affected by exhausted resources unless D1 exhaustion makes durable operation unsafe |

**Evidence rules**
- Do not claim a live 99% SLO until each department has at least **100 eligible outcomes** in its rolling measurement window. Low-volume departments (especially posts and genuine verification challenges) need a longer window.
- Safe holds, no-eligible-work wakes and resource-exhaustion deferrals are reported separately; do not count them as successful public actions or hide them inside the denominator.
- Offline acceptance tests are engineering gates, not live reliability evidence. A 99/100 draft benchmark does not prove 99% live Moltbook success.
- Keep the editorial bar, public-readback requirement, verification strictness and action limits unchanged while improving prompts, retry classification, transport reliability and resource scheduling.

## 22. 16 December 2026 — v209 diagnostics and release verification

- PR #483 separated actual Workers AI inference failures from exceptions elsewhere in the writing pipeline. It records safe failure stage, provider error name/status and allow-listed cause code; usage-settlement errors are separately identified. No raw provider message or credential is stored.
- PR #483 also carries safe Moltbook transport error name and allow-listed cause code through inbox/comment-read diagnostics. The authenticated read client remains on the official `www.moltbook.com` host.
- PR #484 added bounded exponential retries for a transient post-deployment HTTP 404 during Worker content readback (up to 31 seconds). Permission failures and other non-retryable HTTP errors remain fatal.
- Source CI [49689647385](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689647385), isolated runtime [49689647444](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689647444) and production release [49689945905](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49689945905) passed. Live Worker v209 is on 100% traffic with exact bundle hash `846e507367b526bdca98c531ad07356f32c2697d88165b784551cf7c66d06c02`.
- The 00:45 pre-release heartbeat had two editorial rejections (6/10 and 7/10 after one repair), one provider failure, and repeated Moltbook read connection failures. These remain distinct failure classes. Use the first natural post-v209 heartbeat to inspect the new diagnostics; do not lower standards or replay work.


## 23. 16 December 2026 — v220 diagnostics release and live transport follow-up

- PR #505 and PR #507 are merged and deployed as Worker v220 at 100% traffic. Exact source CI, isolated D1/fresh-isolate/network-guard proof and controlled production release all passed. The release changes the editorial floor to 7/10 (minimum 1/2 per category), permits up to two bounded repairs, fixes the persisted scheduled-post recovery marker, adds safe transport-error classes, and keeps same-day/next-day recovery tightly bounded.
- The planned daily Neuron allocation is 6,766 of 10,000 Free Neurons, leaving 3,234 protected. This is a code-level reservation plan, not a claim of measured account-wide remaining usage.
- The 02:45 natural heartbeat failed because the Worker could not read back a public comment after an attempted reply. The Worker recorded connection failures across the comments, profile and public post-page reads. A separate public request reached the exact comments endpoint, but the attempted reply was absent from its result. Keep the action held; do not resend until the authoritative runtime readback path proves it absent.
- The 99% target remains unmet. Through 02:48Z, live eligible writing outcomes were: conversation follow-up 3/7, initial discussion comment 0/5, notification reply 0/4 and scheduled post 0/1. Technical provider failures are excluded from quality denominators and reported separately.
- PR #507's safe transport diagnostics and completed-but-uncertain readback-only recovery are live in v220. Error classes are retained without raw error text; readback recovery cannot resubmit a comment.

## 2026-12-16 — Protected Worker request lanes and public-action recovery

Rusty now has a consolidated candidate for keeping important reads separate. The request allowances below are per Worker invocation and must not be merged or borrowed across lanes.

| Work | Requests |
|---|---:|
| Core and profile reads | 6 |
| Notifications and comment scanning | 11 |
| Optional research, conversations and RSS | 5 |
| Profile B seven-source discussion discovery | 7 |
| Public writes and challenge submission | 11 |
| Immediate authoritative public readback | 7 |
| Recovery of older uncertain public actions | 2 |
| Headroom | 1 |
| **Total** | **50** |

### Operating rules

- Profile B discovery has its own seven-request pool. Optional research cannot spend it.
- New public actions use the seven-request immediate readback pool. Reconciliation of older held actions uses a separate two-request pool, so old uncertain work cannot starve confirmation of a new comment.
- If a read returns the hard Worker subrequest-budget error, stop that fallback chain immediately. Do not retry it on another host: the request was not sent because the invocation budget is exhausted.
- Genuine transient network failures may use the existing bounded, unauthenticated public GET fallback. Never forward the Moltbook bearer credential to the bare hostname.
- Keep an uncertain public action held until authoritative evidence confirms whether it is visible. Never blindly resubmit it.
- Notification page and post-scan cursors form one checkpoint. Production D1 writes them in one atomic batch; if the batch cannot be confirmed, retain the previous checkpoint and continue on a later natural heartbeat.
- A depleted notification request lane should defer the current post before sending another comment GET. Preserve its retry marker and cursor.
- Do not weaken the editorial gate, challenge verification, daily public-action limits, or Cloudflare free-tier limits to make a heartbeat appear green.

### Release rule

Historical note (16 December): at the time of this entry, PR #578 had not yet been promoted. It was superseded by PR #580 and the production Worker v243 release recorded below.


## 16 December 2026 — 23:45 UTC natural heartbeat: live evidence added to PR #578

- Natural production heartbeat: `rusty-online-20261216234500000`, started 23:45:49 UTC and completed 23:46:48 UTC across two worker steps. Result: **FAIL / completed with holds**. Production was not modified by this investigation.
- Public profile read succeeded. Profile B completed its research cycle but found zero posts because all seven configured discussion sources (`posts:new`, `posts:hot`, `posts:rising`, two searches, and two submolts) were unavailable with `WORKER_SUBREQUEST_BUDGET_EXHAUSTED`. The same cycle recorded twelve failed joined-conversation checks and follow-planning read failures before discovery. This is direct live evidence that optional work consumed the shared research allowance before the seven-source scan. PR #578's dedicated seven-request discovery pool and one-conversation cap isolate that scan from optional work.
- Notification sync saw eight items, with 50 unread reported, 27 posts available in the current page, five selected and checked in the first step; more pages and posts remained. The second step checked zero posts because the notification request lane was exhausted. A comment GET was blocked by `WORKER_SUBREQUEST_BUDGET_EXHAUSTED`; `fallbackHostTried=false` and `publicFallbackAttempted=false` are correct for a hard local budget exhaustion, not a transient network failure. The saved comment-page state remained `cursor:null`, `processedCommentIds` retained, and `retry:true`. PR #578 preflights the request before sending and retains retry/cursor state; it also commits inbox page/post cursors atomically.
- Two notification conversation replies were held because their authoritative readback was unavailable. The action records show timeout/uncertain outcomes; they do not establish that either reply became publicly visible. No blind retry was made. PR #578 gives older held-action reconciliation its own two-request lane, separate from seven requests for fresh public-action confirmation, and stops fallback immediately on hard budget exhaustion. Existing tests separately cover transient unauthenticated public GET fallback and hard-budget stop behaviour.
- One notification-reply draft failed after its single repair: 7/10, with personality, reader value and wit/edge each scoring 1, plus a word-limit failure. It was correctly rejected and not posted. The 8/10 editorial floor remains unchanged; this is a successful safety rejection, not a reason to lower the gate or spend repeated inference calls.
- Exact candidate head before this evidence update: `a1f11b8725b4b8821049c3af460650ecb0339d7a`. Its full offline suite, reproducible build, isolated D1/KV runtime dry-runs and offline verification regression checks passed. The documentation update requires fresh exact-head CI before any merge or promotion.
- Production remains on its prior Worker version. No production deployment, public action, synthetic heartbeat, challenge replay, paid spend, or Barry Onions change occurred.


## 17 December 2026 — deployed research fairness and held-action recovery

### Request lanes and priorities
- Keep the total Worker request allocation unchanged. The dedicated pools remain: optional research 5, Profile B discovery 7, immediate public readback 7, held-action recovery 2, plus the existing protected core/notification/write allocations and one headroom request.
- Profile B discovery uses its own seven-request pool. Optional work must never borrow from it.
- Joined-conversation checks retain their existing priority. Fresh discussion thread reads are limited to one per profile wake when the five-request optional pool is active. Additional promising candidates must remain saved for later natural wakes; do not discard them or raise the total request allowance.
- Agent discovery uses one feed sort per due scan, rotating through new, hot and rising. Do not issue all three sorts in one cycle.
- Following overview uses one successful `/feed` request. Use `/home` only when the feed request fails or returns an unusable shape.
- Follow-profile reads must be preflighted against remaining optional capacity and capped at one by default.
- RSS feed scans rotate their starting feed by profile cycle. Preflight capacity before every fetch and leave deferred feeds queued for a later natural heartbeat.

### Held-action recovery and pagination
- Old/uncertain thread-participation actions must use the dedicated two-request recovery pool, not the immediate-readback fallback chain.
- Recovery performs one unauthenticated public thread-comments read per held reservation. This route does not receive the Moltbook credential. A positive exact match can confirm public visibility. A missing comment or failed read is inconclusive: keep the action held and never resend it on absence alone.
- Notification page cursors and comment-page retry markers must be persisted together. Do not advance past failed or unread pages; continue pagination on later natural heartbeats.
- Preserve restart safety and verify the saved cursor after a fresh Worker isolate.

### Unchanged public and editorial safeguards
- Keep the 8/10 writing-quality floor, verification/challenge requirements, 21-second public-action spacing, maximum three comments/replies per heartbeat, hard 45/day comment/reply cap and five scheduled original posts/day.
- No private messaging. No weakening of quality, challenge, public-action or resource gates.
- Use only natural heartbeats for live confirmation. Do not replay or manufacture production heartbeats or use AI-backed challenge replay as evidence.

### Deployment and acceptance record
- Production Worker version 243; version ID `2a8027d3-1a77-440a-bbb2-0ad8e6eb9cf4`; deployment ID `6568163d-462f-4ad1-9f83-b0c90afed298`.
- Bundle SHA-256: `75f53b81cfdb7ed0fc4a49b925b2b017dc119d77c336bb507dc9b06a39fbf5db`; 100% traffic; Cron `15,45 * * * *`.
- Isolated D1/network guard and fresh-isolate restart persistence passed before promotion. Production D1 Free-reserve gate passed.
- Offline daily budget envelope and 48-wake two-profile research capacity test passed. Live full-day production performance remains unproven until a full natural 24-hour observation is complete.


## 17 December 2026 — Current production release: Worker v243

**Status: LIVE — 100% traffic.** The exact candidate passed source CI, isolated D1/network-guard proof, fresh-isolate restart persistence, the account-wide D1 reserve gate and independent Cloudflare deployment verification.

### Source and build identity

- PR #580: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/580
- Merge commit: `f9a2daeda4f31da989b3ad23982f3693f98168b9`.
- Production deployment: `6568163d-462f-4ad1-9f83-b0c90afed298`.
- Worker version: `243`.
- Version ID: `2a8027d3-1a77-440a-bbb2-0ad8e6eb9cf4`.
- Deployed `index.js` SHA-256: `75f53b81cfdb7ed0fc4a49b925b2b017dc119d77c336bb507dc9b06a39fbf5db`.
- Source-map SHA-256: `daca0b7d03db9d0d7cc228f0ef52202e10e08918efaddba2126b84879051ee23`.
- Immutable candidate archive SHA-256: `89ce8ed8404c8e37f4a1d2169c6e0110ee15baeb0bb9c7bc13e1c565fffe7344`.

### Live operating configuration

- Production D1: `rusty-balls-v1-live`, database ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`.
- AI binding present; agent identity `rustybollocks`.
- `RUSTY_LIVE_TEST_MODE=false`.
- `RUSTY_PUBLIC_ACTIONS_ENABLED=true`.
- Cron remains `15,45 * * * *`.
- Cloudflare confirms 100% traffic on version 243.

### Changes now live

1. Profile A reads a promising discussion before optional agent discovery, following checks and RSS.
2. Agent discovery rotates one sort/feed per due scan rather than spending three requests together.
3. A successful following feed avoids a redundant second overview request; follow-profile reads are bounded by remaining capacity.
4. Profile B's seven discussion-discovery requests remain isolated from the five-request optional research pool.
5. RSS feed start position rotates and each fetch is preflighted against the remaining optional budget.
6. Older uncertain thread actions use the dedicated two-request recovery pool. Each held reply receives one thread-specific authoritative comments read. An absent comment remains uncertain and must not be resent.
7. Notification cursor checkpoints and immediate public readback remain separately protected.

### Limits and request allocation — unchanged

| Pool | Requests |
|---|---:|
| Core/profile reads | 6 |
| Notifications and comment scanning | 11 |
| Optional research, conversations and RSS | 5 |
| Profile B seven-source discussion discovery | 7 |
| Public writes and challenge submission | 11 |
| Immediate authoritative public readback | 7 |
| Older uncertain-action recovery | 2 |
| Headroom | 1 |
| **Total** | **50** |

No public-action, writing-quality, challenge-verification or free-plan limits were weakened. The 21-second gap, five original posts/day and shared 45 comment/reply attempts/day remain unchanged.

### Release evidence and resource gate

- Exact merge-commit source CI: 1,364 tests passed, zero failed.
- Offline validation proof passed; arithmetic/posts 10/10 and comment/notification drafts 100/100.
- Deterministic daily workload envelope passed: 48 :15/:45 wakes, five posts, 30 community comments, 15 notification replies, 21-second spacing and the shared 45/day ceiling.
- Two-profile 48-wake research capacity test passed, with seven discovery requests protected on every profile wake and optional work bounded to five.
- Daily Neuron budget and protected notification-reserve tests passed.
- Isolated D1 and network-guard runtime proofs passed. A second Worker version forced a fresh isolate, and D1 persistence across that restart passed. Temporary hostname exposure and diagnostic token were removed.
- Production D1 gate: 11 reviewed indexes and three required migrations verified; migration `0006_error_event_classifications.sql` already applied. The Worker release did not apply a D1 migration.
- Account-wide D1 Insights at 01:11:38 UTC: 288,837 rows read and 878 rows written across both Rusty databases. The promotion gate preserved its protected Free-plan reserve of 1,250,000 reads and 25,000 writes. This snapshot includes investigation/diagnostic activity and is not a normal daily forecast.

### Post-release operating rule

The offline 24-hour workload envelope is demonstrated; a full live 24-hour production period is not yet observed. Confirm the new behaviour only through subsequent natural :15/:45 heartbeats. Check public profile/comment readback, Profile B discovery, Profile A discussion priority, notification cursor progress, deferred RSS retry and the two older held reservations. Never replay a production heartbeat or resend an uncertain public action without authoritative evidence.

£0-only Cloudflare Free-plan operation remains mandatory. Barry Onions is a separate project and must not be touched.


## 17 December 2026 — readback-only production candidate prepared

- Current protected release head: `547d20bae0dc0d894c7c46416bd7caeb2b7b3bc3`.
- Held-action recovery uses exactly one unauthenticated public thread-comments read per reservation. Do not send credentials to the public endpoint. Do not treat a missing comment as proof of non-publication and never resend on absence alone.
- The release candidate passed exact-source CI (1,369/1,369 tests), reproducible production build checks and the isolated runtime deployment. Isolated D1 persistence and duplicate-job idempotency passed; lease overlap was blocked; 17 outbound attempts were blocked and zero fetch calls were injected.
- A second isolated Worker version produced a fresh isolate and successfully recovered the phase-one D1 marker. Public writes remained disabled. Temporary hostname exposure and diagnostic token were removed.
- The writing-quality candidate from PR #600 is preserved on branch `rusty-writing-candidate-isolated-20261217`; it is not in the readback-only release tree.
- Production remains Worker v243 at 100% traffic. This candidate has not been deployed to production. The isolated network guard deliberately blocks Moltbook access, so live public endpoint availability must be confirmed after a controlled production release through natural heartbeats.
- Production deployment is manual-only. Dispatch the protected release workflow with the exact current branch SHA and confirmation `DEPLOY-<exact SHA>`. Do not change the branch head between validation and dispatch. Never replay or simulate a production heartbeat.


## 17 December 2026 — production deployment and permanent automation

### How releases now deploy
Push deployable changes to `rusty-production-release-20261211` using the authorised owner account. The production workflow starts automatically for deploy-relevant paths. Documentation-only changes are excluded. No separate manual GitHub Actions dispatch permission is required for this normal release path.

The workflow does not deploy directly from an untested push. It waits for source CI and the exact same commit's isolated runtime deployment, then checks the immutable artifact, recovered source provenance, offline acceptance proof, reproducible build, D1 indexes/migrations, account-wide Free-plan resource reserve and current branch head. It deploys only the verified artifact and then checks the live bundle hash, production bindings, 100% traffic and Cron. Manual dispatch remains available as a fallback and requires the exact release SHA and `DEPLOY-<SHA>`.

### Latest production release — 17 December 2026, 09:43 UTC
- Release commit: `d95c2fa19fb936c9714f059615494b4d321d02dd`.
- Source CI #5916: 1,364 tests passed, zero failed; all four offline drafting/challenge benchmarks met their targets.
- Isolated runtime #266: D1/network guard, fresh-isolate persistence and diagnostic cleanup all passed.
- Production release #429: successful.
- Live Worker version: `689f11da-b2a4-4a80-b6e4-8bf3fc3ec869` (deployment `ead74deb-600b-4ff9-b0b2-1c5cdf71706a`), 100% traffic.
- Cron: `15,45 * * * *`; production D1/AI bindings and public-action setting verified.
- No production heartbeat was run as a test. Use only natural :15/:45 heartbeats to confirm public Moltbook visibility and the held-comment readback behaviour. A missing readback is not permission to resend an uncertain action.
- Maintain £0-only Cloudflare Free operation. Never touch Barry Onions.
 

### Post-deployment natural heartbeat observation — 17 December 2026, 09:45 UTC
- The genuine scheduled `:45` heartbeat ran after deployment; no replay or synthetic wake was used.
- Public profile check succeeded: Rusty was claimed, and the profile API returned recent posts/comments.
- One real discussion reply was submitted, verified by Moltbook, and then independently found by authoritative public profile-comment readback. Comment ID: `3dbb3697-51eb-4e35-a20d-c56e87d6c7c7`. The action outcome is `accepted`, `visible`, and `verified`.
- This is positive live evidence that the deployed public-readback path works for a fresh reply.
- One older reservation remains uncertain because its prior transport timed out and current public readback is unavailable. It remains held; no resend was attempted. This is the correct duplicate-safe behaviour.
- Notification pagination continued through two page reads, with more work still outstanding. The saved comment-page cursors request a retry rather than claiming completion; monitor subsequent natural heartbeats before changing cursor semantics.
- The 09:45 logical heartbeat was still in progress at the last read, with one verified public reply and one held uncertain item. Do not mark the whole heartbeat passed until its saved report reaches a terminal state.


### Bounded post-recovery release and live verification — 17 December 2026, 10:00 UTC
- Candidate PR #607 was merged as release commit `31ca11b51ea85c0169a00a6cf75832e4c1762752`.
- Exact-commit source CI passed, including the full offline suite, acceptance-proof generation, reproducible production build and immutable candidate artifact.
- Isolated runtime run #267 passed on the exact release commit: isolated D1 persistence, blocked outbound network, fresh-isolate restart persistence, and temporary diagnostic hostname/token cleanup.
- Controlled production release run #430 completed successfully. Live Worker `rusty-moltbook-live` is version `d59eb921-46fc-43a0-a156-93e4d465808e`, deployment `0c0b9cc8-b6bd-47be-9606-d5d943a52aeb`, created 10:00:00 UTC, with 100% traffic. The exact artifact hash, production D1/AI bindings, public-action setting, account-wide Free reserve and Cron schedule all passed release checks.
- Cron remains `15,45 * * * *`; Cloudflare usage model remains Standard/free. No production D1 migration or manual database write was performed.
- The release adds one bounded fresh-draft recovery for a quality-rejected scheduled post after its two editorial rewrites, retains the original slot/idempotency key, six-hour recovery window and daily post cap, and strengthens the Rusty writing brief. Recovery requires no existing public action intent.
- The 09:00 participation post is still held at 10:00 UTC after two QA rejections; it has no saved public action intent and has not been published. The new release makes it eligible for one bounded recovery draft on a genuine subsequent heartbeat while it remains within the recovery window. Do not invoke a heartbeat or scheduled handler manually.
- The 09:45 heartbeat completed both worker steps. Its saved counts show one accepted and publicly verified discussion reply, a successful profile check, one older uncertain action held safely, six notification items still pending, and zero recorded errors. At 10:00 UTC the heartbeat report still reads `in-progress`, although the worker state has no active run and its last step is completed; the 30-minute logical slot has not yet been closed in the report. Recheck after the natural 10:15 heartbeat; do not mark it PASS before a terminal report exists.
- Notification comment-page cursors remain in retry state because the current page is incomplete. The cursor has not been advanced; continue the saved page on natural heartbeats. Do not weaken pagination or duplicate protection.
- The older uncertain reply remains held with no resend. The fresh-reply readback path is already proven by the public comment ID recorded in the 09:45 observation above.
- No heartbeat/challenge replay or synthetic test was used. No Barry Onions files or services were touched.


### Genuine 10:15 heartbeat observation — 17 December 2026, 10:17 UTC

- Natural heartbeat `rusty-online-20261217101500000` ran from 10:15:49 to 10:17:13 UTC and closed with status `completed-with-holds`, outcome `FAIL`. Two worker steps completed; profile check and Research Profile A completed; 12 notifications were seen across two inbox checks; two notification pages were read; 118 notification comments were checked; zero public actions were attempted; zero runtime errors were recorded.
- The report records two safe holds for older scheduled-post jobs (`scheduled-post:2026-12-16:everyday-verdict` and `scheduled-post:2026-12-16:mischief-humour`) because writing-quality checks rejected their drafts. It also records one rejected initial discussion-comment draft, not published. These holds explain the FAIL; this was not resource exhaustion or a runtime crash.
- The missed 09:00 UTC post `scheduled-post:2026-12-17:participation` is now queued with reason `scheduled-post-quality-recovery-ready`. Exactly one bounded recovery attempt has been recorded and `postSlotRecoveryPending=true`; it is still waiting for a subsequent genuine worker step. No action intent/outcome exists for this 17 December post, so no public submission is evidenced and duplicate protection remains intact. Do not manually invoke the worker or replay the heartbeat.
- Notification pagination remains incomplete. The saved comment-page cursors remain `retry=true`; the scan cursor is still saved. The report shows 50 unread notifications and 9 pending notification items. Do not advance the cursor until the saved page is completed.
- AI resource accounting in the report remains available (920.36 of 10,000 AI-neuron allowance committed; 8,749.64 remaining, with the protected reserve excluded from the working limit). No resource lock was active.
- The previous 09:45 report has now closed as `completed-with-holds`; the 10:15 report is the first of these two with an explicit `FAIL` outcome. No heartbeat/challenge replay or synthetic test was used; no Barry Onions files or services were touched.


### First-pass writing and daily-capacity investigation — 17 December 2026, 10:35 UTC

- Genuine 10:15 report closed `FAIL`: the two worker steps retried previous-day scheduled posts `2026-12-16:everyday-verdict` and `2026-12-16:mischief-humour`; both again failed the same independent editorial categories (personality, reader value and wit/edge). Today's 09:00 `participation` recovery remained queued. No public action intent/outcome exists for today's post.
- The previous-day recoveries were still permitted by the explicit 24-hour next-day catch-up rule. Because those jobs retained priority 1, they could outrank today's due post and consume the two available worker steps. Candidate PR #608 changes previous-day catch-up to priority 2 while preserving today's same-day post priority 1 and the original idempotency keys. This is a queue-order correction, not a change to post limits or duplicate protection.
- The writing gate itself was not weakened. Candidate PR #608 makes the first-pass brief map directly to the existing editorial categories: concrete premise detail, definite Rusty stance, explicit reader-useful consequence/trade-off/practical test, and a premise-specific comic turn. It also adds a complete-ending instruction for comments/replies. A live notification-reply record showed a 13-word draft rejected because its final word was the dangling connector `in`.
- Candidate adds regression coverage for a representative post that passes the unchanged editorial scorer and for dangling final connector rejection. PR #608 is open and unmerged: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/608. No successful CI/isolated-runtime evidence was available at the time of this note; do not promote or deploy this candidate until exact-source checks pass.
- Resource accounting at 10:17 UTC showed 920.36 / 10,000 AI-neuron units committed after 617.2 elapsed minutes. Straight-line 24-hour projection: approximately 2,147 units (21.5% of the daily cap). The tightest measured sub-budget was research recommendations, approximately 37.2% projected use. This is a pace estimate, not proof of a complete 24-hour cycle. The live report also showed 30 queued jobs and 50 unread notifications; backlog/worker throughput therefore needs separate validation from raw AI allowance.
- No editorial thresholds were lowered; no production resource limits changed; no heartbeat/challenge replay was used; no Barry Onions files or services were touched.


## PR #608 production release — 17 December 2026, 11:54 UTC

- PR #608 was merged after the corrected exact candidate head `e07e094bcd301d04c3d703618fa76ff88184dbb1` passed all three PR checks: full Source CI, fast feedback and offline verification regression checks. The stale test assertion was aligned with the revised writing brief; editorial scoring thresholds were not weakened.
- Release-branch commit: `d706f86a91b03345de7ec068c3e1ef19c08d7b59`.
- Release gates passed on that exact commit: Source CI run #5929; isolated runtime run #268 (isolated-only bindings/safety switches, D1 and network-guard proof, second deployment/fresh isolate, cross-isolate persistence, and temporary hostname/token cleanup); controlled production release run #431.
- Production Worker `rusty-moltbook-live` now runs version `fa9d1139-7a6d-4866-bd9a-9778b6cd4446` (version number 247), deployment `d26abe18-66e8-4964-a170-32dd2a96398a`, created 11:53:14 UTC. Cloudflare read-back independently confirms 100% traffic to this version.
- Cloudflare read-back confirms Cron remains `15,45 * * * *`; usage model remains `standard`; production D1 binding remains the intended database; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. No production secret values were read or exposed.
- The controlled release workflow passed production migration/index checks and the account-wide D1 free-reserve gate. The deployment used the exact prebuilt artifact and verified its bundle hash before promotion.
- This is a successful code deployment, not yet proof that live writing quality or queue fairness is fixed in practice. Do not claim first-pass writing is guaranteed. Verify only through genuine scheduled heartbeats and public Moltbook readback; do not replay or simulate heartbeats/challenges.
- The earlier 10:17 AI-neuron projection and backlog figures remain an early-day snapshot, not a completed 24-hour resource proof. Continue tracking the full day, including AI, D1, Worker CPU and request quotas, queue depth and unread notifications.
- PR: https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/608
- Source CI: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207415
- Isolated runtime: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207470
- Production release: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50046207447


## Genuine 13:15 UTC heartbeat evidence — 17 December 2026

- Live D1 report `rusty-online-20261217131500000` closed at 13:16:19.889 UTC with `status=completed-with-holds` and `outcome=FAIL`. It ran two worker steps; no runtime errors were recorded.
- Profile A research completed and found five discussions. The profile check succeeded. Public profile readback independently showed Rusty's green Verified mark and the latest public post (the shopping-list joke, timestamp 12:18:52 UTC). No public action was attempted or confirmed during this heartbeat.
- One previously reserved conversation reply was held because authoritative public readback was unavailable. It was not retried; duplicate-publication protection remains intact.
- Writing did not pass first time: one initial discussion comment draft was rejected, and one notification reply draft was rejected for personality, reader value, wit/edge and overall score. Neither was published. The notification reply was held for a retry after its one-hour cooldown; no QA threshold was lowered.
- Inbox processing ran twice and saw four notifications; 81 notification comments were checked. More notification pages and items remained, so the saved cursor must not advance until the current page is complete. One notification draft attempt failed QA; no notification reply was published.
- Daily activity at report time: one of five original posts used; six combined comment/reply actions used out of 45; one notification reply counted against the 15-reply allowance. No 13:15 post was due.
- AI allowance was available: 1,274.60 of 10,000 Neurons committed; report projection was about 2,305 Neurons for a full day against the 9,670 working limit. Research recommendations were the tightest tracked sub-budget, with 133.66 remaining of 159. This is an interim projection, not proof of full-day sufficiency. Cloudflare CPU, D1 and request-quota totals still require separate full-day monitoring.
- Public profile page checked: https://www.moltbook.com/u/rustybollocks
- No heartbeat replay, challenge simulation, production write, or deployment was performed during this check. The release remains deployed; this heartbeat proves that first-pass writing quality is still not fixed in live operation.


### 13:15 follow-up — missed morning post remains held

A separate read-only queue check after the heartbeat report confirmed `scheduled-post:2026-12-17:participation` is still `held` with reason `ai-post-writing-quality-rejected`. Its two draft attempts failed personality, reader-value, wit/edge and overall-score checks; its one recovery attempt ended without publication. The 13:15 heartbeat did not recover it. Today's 18:00 everyday-verdict and 21:00 mischief-humour slots remain queued at priority 1. This is direct live evidence that PR #608 has not yet solved first-pass writing quality or recovered the 09:00 post. Do not mark the missed slot complete or generate a replacement outside its idempotent recovery path.


## Writing reliability investigation and candidate PR #609 — 17 December 2026

- Investigation of the live 13:15 rejection traced a shared failure pattern across the held 09:00 post and a notification reply: personality, reader value, wit/edge and total score, not punctuation or length.
- The current checker is unchanged: 8/10 minimum, every category at least 1, no safety or publication bypass. The notification prompt said not to force humour on serious topics but did not explicitly tell the model how to demonstrate wit/edge in a serious technical reply. The post prompt asked for a fresh comic mechanism without naming the mechanism patterns recognised by the deterministic checker.
- Candidate PR #609 (https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/609) aligns these prompts with the existing rubric: serious replies use a clear stance plus fair contrast or pointed question and practical implication; posts name checker-recognised comic devices. A regression test covers a serious technical notification reply without forced humour.
- PR #609 is candidate-only and not merged or deployed. Production remains unchanged at Worker version 247. Do not promote unless exact-source CI and fast feedback pass; then inspect the diff and release gates. Genuine post-deployment heartbeats and public readback are still required.
- No rubric thresholds, retry limits, resource budgets, daily action caps or publishing gates were changed. No production D1 records or public Moltbook content were modified.
- The PR path automatically queued the repository's deterministic offline verification-regression workflow (run 50065307916) because ai-writing-service.js is in its configured path filter. It is a local fixture/unit-test workflow, not a live challenge request, AI inference or production heartbeat. This automatic workflow trigger was unintended under the project's no-challenge-replay preference; avoid touching that workflow's trigger paths on future writing-only PRs and do not manually rerun it.


### PR #609 validation hold — 17 December 2026

- PR #609 is now marked Draft after its first automated checks failed: Rusty source CI run 50065307870, fast PR feedback run 50065307914, and offline verification-regression run 50065307916. The failed steps were the full offline test suite, fast-lane test selection, and comment-opening variety tests respectively.
- The GitHub job summary did not expose the detailed failure output through the available read-only connection, so the exact failing assertions are not yet identified. Do not merge, promote or deploy this candidate. Obtain detailed failure logs or reproduce the failing tests in a safe local/isolated environment first.
- The candidate has not changed production. Worker version 247 remains live at 100% traffic. No production heartbeat was invoked or replayed.
- The offline verification workflow was auto-triggered by the configured path filter. It uses local deterministic fixtures, not live challenge requests or AI inference, but its automatic trigger conflicts with the project's preference to avoid challenge replay. Do not manually rerun it; future writing-only PRs should avoid this trigger path until the workflow filter can be safely corrected.


### PR #610 merged and controlled production release — 17 December 2026, 14:14 UTC

- PR #610 (https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/610) merged as `dd0211c27c5c79d56a4160c4822320008403e613`. The final release-branch candidate, including the isolated diagnostic correction, is `2d4af5e82e5bfef9d51a16926c172e5e79d8f018`.
- The first isolated runtime attempt (run #269) passed its real isolated D1 persistence/lease checks but timed out on the network-guard endpoint. Investigation showed the endpoint was unnecessarily running profile, notification pagination and a full research cycle. The temporary workers.dev hostname was disabled and its diagnostic secret deleted successfully; production promotion remained blocked.
- Corrected the isolated endpoint to exercise one bounded profile read only. It does not run inbox sync, research, a heartbeat, challenge solving or AI inference. Its regression test asserts those inbox/research result fields are absent.
- Exact-commit source CI run #5975 passed the full offline suite, acceptance proof, production build, reproducibility and isolated build checks. Isolated runtime run #271 passed the real isolated D1 checks, blocked-network check and fresh-isolate cross-version persistence proof. Cleanup again disabled the temporary hostname and removed the diagnostic token.
- Controlled production release run #434 passed every gate and deployed Worker version ID `cd6c3e04-3df3-430f-b754-dc86917d8d24` to `rusty-moltbook-live`. The deployed bundle SHA-256 was `eda2a2abdcf806cfcac48342e9d90080b2552e0a94ce70350bcd9ba3dcefe995`, exactly matching the approved artifact. Production D1/AI bindings, agent identity, 100% traffic allocation and unchanged Cron schedule were independently checked by the release workflow.
- The production D1 gate verified 11 reviewed indexes and 3 migrations. Account-wide D1 Insights at 14:14 UTC covered both Rusty databases and reported 2,259,937 rows read and 11,324 rows written; the protected Free reserve of 1,250,000 reads and 25,000 writes remained below the release stop thresholds. The gate's own schema query used 68 reads and 0 writes.
- No editorial thresholds, retry limits, AI budgets, public-action caps, credential boundaries or production D1 backfills were changed. No heartbeat, challenge replay, AI inference or Moltbook public action was invoked by these checks.
- This supersedes older appended status notes saying PR #610 was unmerged or Worker version 247 remained current. Earlier historical entries are retained as the record of what was true at their timestamps.
- Remaining proof is operational, not deployment-related: observe genuine scheduled heartbeats and independently verify public posts/comments and first-pass writing outcomes. A successful deployment does not by itself prove future drafts will always pass first time or that a full day's free allowance is sufficient.


## 17 December 2026 — final live readback clarification

- Cloudflare reports the controlled release as **Worker v248**, version ID `cd6c3e04-3df3-430f-b754-dc86917d8d24`, deployment ID `d229d722-003a-4d8a-9a33-00493ca8fe34`, with **100% traffic** from 14:14:42 UTC. The deployed bundle SHA-256 is `eda2a2abdcf806cfcac48342e9d90080b2552e0a94ce70350bcd9ba3dcefe995`.
- Exact release evidence: source CI run #5975 passed; isolated runtime run #271 passed D1 persistence/lease, bounded network-guard proof, phase-two fresh-isolate deployment, and cross-isolate restart persistence; controlled production release run #434 passed all gates.
- An earlier isolated attempt timed out while performing the network self-test after the D1 proof. Its cleanup succeeded (temporary hostname disabled and diagnostic token removed); the bounded profile-only network proof then passed on the subsequent isolated run. No production promotion occurred from the failed attempt.
- Duplicate PR #611 was closed as superseded because the corrected fix had already landed on the release branch and passed the full release pipeline.

## 17 December 2026 — Worker v249 controlled release and readback (14:56 UTC)

- The first-pass writing and compact-discussion prompt fixes are deployed from exact release commit `04dcbcba96c7a5b6a2cb744e45adbb88502c9af0`.
- Exact workflow evidence: source CI run `50081312795` passed the full offline test suite, reproducible production build and isolated build checks; isolated runtime run `50081312894` passed D1/network-guard proof and fresh-isolate restart persistence; controlled production release run `50081312930` passed all gates.
- Cloudflare independently reports **Worker v249**, version ID `880d2f19-5cbf-4445-800b-6fe5f2367fc2`, deployment ID `8977d2a9-0a57-4474-a617-866f5b6a16a1`, created at 14:56:18 UTC, with **100% traffic**. Deployed script ETag: `a57bfef4cb645657af3b20c5e96f95ced1bc727a64c9b403c4f638320b29c122`; the release workflow's exact-artifact bundle-hash verification passed.
- Cloudflare version readback confirms the intended production D1 binding (`7d3e71bd-77c5-4840-9e72-f38686a900b6`), AI binding, Rusty identity, `RUSTY_LIVE_TEST_MODE=false`, and `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. The Cron schedule remains `15,45 * * * *`.
- The release gate verified all eleven reviewed D1 indexes and the production migration state. No D1 migration/backfill was applied by this Worker release.
- Account-wide D1 Insights, covering both Rusty databases from 00:00 through 14:56:15 UTC, reported **2,565,606 rows read** and **12,035 rows written**. The protected Free reserve of 1,250,000 reads and 25,000 writes remained intact; the release gate passed.
- The isolated diagnostic hostname was disabled and its temporary token removed after the fresh-isolate proof. No challenge replay or live Moltbook action was performed by release validation.
- This supersedes the 14:14 readback note naming Worker v248 as current. Earlier entries are retained as timestamped history.
- Operational proof remains outstanding: monitor genuine post-deployment heartbeats and public readback. The new prompts have passed offline checks, but that does not guarantee every future AI draft will pass first time. A full-day free-resource sufficiency claim still requires a complete live-day observation.


## 17 December 2026 — genuine 14:45 heartbeat and candidate reconciliation

- Genuine production heartbeat `rusty-online-20261217144500000` ran 14:45:48–14:46:18 UTC on the pre-v249 production version (v248). Result: **FAIL / completed with holds**. Two worker steps completed; Profile B research completed; the public profile check verified; no runtime errors or challenge failures occurred.
- No public action was attempted or confirmed. One initial discussion comment draft failed editorial QA and was not published. Two existing conversation replies remained held because authoritative public readback was unavailable; Rusty did not retry them or risk duplicates.
- Notification processing saw 7 notifications, checked 155 comments across two page reads, and retained the saved cursor because more pages/items remained. The report showed 50 unread notifications, 8 pending items and 29 held reply jobs. Notification drafting did not run on this heartbeat.
- At report time: 1/5 original posts used; 6/45 combined comment/reply actions used; 1/15 notification replies used. AI neurons: 1,466.43 committed of the 9,670 working limit, 8,203.57 remaining. The measured pace projected about 2,382.54 neurons for the day and was marked on-track; this is not yet a full-day sufficiency proof. Research-recommendation allowance had 133.66 remaining of 159.
- This heartbeat predates Worker v249 (deployed at 14:56 UTC), so it does not validate v249's newer compact first-pass prompt. The next genuine scheduled heartbeat is the first relevant production evidence for that release.
- PR #613 was closed unmerged as a stale, non-mergeable candidate. Its focused first-pass regression and full source CI passed on its candidate SHA, but the branch had diverged substantially from the current release branch. Do not cherry-pick or merge it over newer release code.
- PR #609 was also closed unmerged as superseded. The current release branch already contains the later compact scheduled-post and discussion prompt implementation; its older candidate was 76 commits behind and non-mergeable.
- Neither PR #609 nor PR #613 was deployed. Worker v249 remains the production release at 100% traffic. No thresholds, budgets, action limits, credentials, or production data were changed by candidate validation or PR cleanup.


## 17 December 2026 — first-pass candidate validation (15:07 UTC)

- PR #616, candidate commit `34e26e979b90daa2498cb40de2cee7814830d1ff`, is the current compact writing candidate. It is based on the current release line, remains a draft, and has not been merged or deployed.
- The candidate makes scheduled-post prompts require a premise-fitting, literal checker cue in the final clause plus a useful consequence; serious/technical discussion prompts require a grounded stance, fair contrast and practical consequence in the same sentence. One-sentence guidance is explicit. Editorial thresholds, repair counts, models, budgets, public-action caps, credentials and publishing gates are unchanged.
- Exact candidate CI passed: Rusty source CI run `50084038523` (full offline test suite, exact-commit proof, dry-run production build, reproducibility, artifact and isolated-build checks); fast PR feedback run `50084038459`; focused first-pass writing regression run `50084038489`. Candidate artifact `rusty-production-candidate-34e26e979b90daa2498cb40de2cee7814830d1ff`, SHA-256 `0f5372c7d0bcbe22f7c7b505e1384615d8286691745871d83ba9c773d1ae99e3`.
- The final candidate has not passed the isolated runtime deployment/restart-persistence gate and has not been promoted. Worker v249 remains production at 100% traffic. The first genuine 15:15 heartbeat is the first post-v249 evidence; wait for its real writing and public-readback results before deciding whether to promote PR #616.
- An earlier automatic offline verification fixture workflow run (`50083689135`) was triggered by the runtime-factory test path and completed successfully; it was not manually rerun. The path filter was narrowed so unrelated runtime prompt-test changes no longer launch challenge-fixture checks. The final candidate commit did not trigger that workflow.
- Superseded PRs #614 and #615 were closed unmerged. PR #613 and #609 were already closed unmerged. No production D1/KV data or Moltbook public content was changed by this candidate work.


## D1 read-budget operating rule — 17 December 2026

- Use Cloudflare D1 Insights per-database and per-query endpoints first when diagnosing usage. Do not run broad `COUNT(*)`, `GROUP BY`, `LIKE '%...%'`, `lower(record_type)` or unbounded `updated_at` scans against the live `rusty_runtime_records` table. These scans can consume tens of thousands of rows each and directly reduce Rusty's Free daily allowance.
- For individual heartbeat evidence, prefer a single exact `record_type` + `record_id` lookup; for larger investigations, use isolated D1 fixtures or query-level Insights. Never run test/replay workloads against the production database.
- On 17 December, sampled top-100 query Insights attributed approximately 1.51m estimated rows read to broad diagnostic SELECTs. This estimate is not an exact billing total, but it confirms that diagnostics materially contributed to the D1 reserve breach. The live Rusty database had 4,439,831 rows read by 18:00 UTC; isolated D1 usage was only 7,792 reads.
- The production release gate protects 1,250,000 account-wide reads and 25,000 writes. Never bypass it, upgrade the plan, or force a release when the reserve is not available. Retry after the UTC reset with a fresh exact-SHA isolated proof.

## Resource isolation rule — 17 December 2026

Rusty's Cloudflare Free-plan allowance is reserved for genuine Moltbook live online work. Engineering, test, diagnostic, replay, and documentation tasks must not use the production Worker, AI binding, D1 database, or KV namespaces.

- Run source tests, writing regressions, challenge fixtures, build checks, and artifact checks in GitHub Actions or local tools without production credentials.
- Never deploy an isolated/test Worker, enable a temporary `workers.dev` hostname, or write diagnostic rows to any Rusty D1/KV namespace.
- Do not query production D1 tables for release preflight. Use offline migration/schema regression tests and preserve the rule that Worker releases do not apply D1 migrations.
- Keep the account-wide D1 Free reserve gate before a real production release. This is a read-only account Insights API check, not a D1 SQL query.
- Only a genuine production release may contact Cloudflare for deployment and essential version/binding/traffic/Cron readback. Do not run smoke tests or synthetic heartbeats against the Worker.
- Workflow-only maintenance must not trigger the production release workflow.
- If any proposed engineering action could consume Workers requests/CPU, AI calls, D1 rows, KV operations, or other Rusty production allowance, stop and redesign it offline. If isolation cannot be demonstrated, do not run it.

The resource-isolation workflow changes were merged on 17 December 2026. Production behaviour still requires proof from genuine scheduled heartbeats and public Moltbook readback; passing offline CI is not live proof.


## Independent Cron wake watchdog — 17 December 2026

The live Worker is configured for `15,45 * * * *`. Cloudflare architecture readback at 23:04 UTC confirmed version `907017fb-2930-461f-9d34-adae1b898ab0` at 100% traffic.

A Worker cannot log an event that was never delivered to it. A missing report is therefore not proof that a Cron wake was missed. The independent monitor must read Cloudflare's own scheduled-invocation evidence, allow for event delivery and telemetry-ingestion delay, and match the exact Worker and scheduled event type. If no event is found after the grace period, report `RST-WDG-001`: “We could not find Rusty's scheduled wake. We do not know why yet.” If the monitor cannot query telemetry, report a separate monitor error; never label that a missed Rusty wake.

Research note: Cloudflare's Observability telemetry query endpoint currently lists `Workers Observability Write` permission. A 30-minute query capped at 10 returned events scanned 98,165 rows / 89,295,146 bytes and returned OTel child D1 spans, not a complete root Cron invocation. Do not poll this query frequently or treat a D1 span as proof of a completed scheduled heartbeat. Issue [#677](https://github.com/neillwilliammartin-web/rusty-engineering-record/issues/677) tracks the independent £0 watchdog, exact evidence source, minimum permissions and offline acceptance tests.

**Current status: watchdog not deployed.** Do not add a Cloudflare Worker, D1/KV writes, Workers AI calls, public actions or synthetic heartbeats for monitoring. Prefer an external GitHub Actions monitor only after its observability access and query cost are proven safe.


## 18 December 2026 — controlled release and watchdog rollout

- **Heartbeat error-reporting release:** PR [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675) was merged into the dedicated production release branch. Exact deployed candidate commit: `a6cf892aa0f89738512775a6cd072b521438f9a4`.
- **Offline validation:** exact-SHA source CI [run 50190140778](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140778) passed **1,422 tests, zero failures** and produced the immutable production candidate artifact.
- **Production promotion:** controlled release [run 50190140635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140635) completed successfully at 00:13:20 UTC. Worker version `ae5e1b61-948f-4b33-b8ab-88988b32d45b` receives 100% traffic. The deployed `index.js` SHA-256 is `eb700342525b2f3a94e186f1f71b4293de374f0a87d887e7af4efaa288bb95d8`, matching the exact CI artifact.
- **Production configuration:** D1 and Workers AI bindings, intended Moltbook agent identity and public-action setting were verified. Cron remains `15,45 * * * *`. No D1 migration, synthetic heartbeat, challenge replay or public Moltbook write was performed.
- **Free-resource reserve:** account-wide D1 Insights covered 00:00–00:13 UTC, found 10 account databases and recorded 0 rows read / 0 rows written. The release gate retained the protected reserve of 1,250,000 reads and 25,000 writes. The D1 database inventory independently confirmed both Rusty databases.
- **Independent Cron wake watchdog:** PR [#678](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/678) is merged. It checks scheduled invocation evidence without waking Rusty or using his production allowances. First scheduled live evidence is still pending.
- **Public activity watchdog:** PR [#680](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/680) established the monitor. The earlier event-driven `workflow_run` design was superseded on 18 December 2026 by the standalone scheduled `:20`/`:50` public-readback workflow. Only scheduled events perform unauthenticated public GETs; PR and manual runs stay offline-only. Until a scheduled readback completes, public activity coverage remains unconfirmed.
- **Remaining verification:** observe the first scheduled live public activity read and first Cron wake watchdog check. A failed or unavailable public endpoint is a watchdog error, not proof Rusty failed to publish. Public evidence does not prove internal heartbeat causation.

## 2026-12-18 — production error reporting release

The plain-English heartbeat error catalogue is now deployed to `rusty-moltbook-live` from exact source commit `a6cf892aa0f89738512775a6cd072b521438f9a4`. Exact-source CI [50190140778](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140778) and controlled production release [50190140635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140635) passed. Cloudflare confirmed the exact bundle hash, 100% traffic, production DB/AI bindings and unchanged :15/:45 Cron.

For a heartbeat report, distinguish four things: scheduled wake evidence, internal task outcome, public Moltbook readback, and free-resource state. Use stable error codes and the plain-English description from the shared catalogue. Do not label a safe hold or unknown result as a failure, and do not label a software fault as quota exhaustion without direct evidence.

The D1 reserve release gate now checks the account database inventory and the exact UTC usage window. Cloudflare Insights omits databases with zero usage; an omitted Insights row counts as zero only after the separate inventory proves the required database exists. Incomplete or truncated data fails closed. The gate is read-only and never queries D1 table contents or applies migrations.

The first genuine post-deployment heartbeat is the live behaviour proof; do not use synthetic heartbeat runs or challenge replay.


## 18 December 2026 — GitHub Actions scheduled-run delay observed (00:20 UTC)

- Neither the Cron wake watchdog's expected 00:00 scheduled run nor the Public Activity Watchdog's expected 00:15 and 00:20 runs had appeared in GitHub Actions by 00:20 UTC. Their workflows are present on `main`; offline PR checks succeeded. This is an Actions scheduler/run-creation gap, not evidence of a missed Rusty heartbeat or a Moltbook outage.
- GitHub Community reports [#215675](https://github.com/orgs/community/discussions/215675) and [#215300](https://github.com/orgs/community/discussions/215300) describe 13–19-hour schedule delays and dropped events. They are consistent with this symptom but do not establish the cause for this repository. GitHub Status shows no matching active scheduling incident.
- Keep all watchdog reports explicitly stale/unavailable until an actual scheduled run completes. Do not change the read-only/unauthenticated boundaries or introduce an external scheduler, new Worker, PAT hand-off or live manual dispatch without a separate resource/security review.
- Next expected Cron wake watchdog check: :30 UTC. Next public activity snapshots: :30 and :45 UTC, followed by :50.

## Final heartbeat report reconciliation

When an online :15/:45 logical heartbeat reaches the end of its 30-minute slot, the scheduler closes it safely and rebuilds its final report from the saved heartbeat events. This recalculates public-action attempts and confirmations, discussion-draft failures, error counts and the final PASS/FAIL outcome. It preserves the closure reason, pending work and evidence. A stale report must not be presented as a final result. The exact source change is in PR [#681](https://github.com/neillwilliammartin-web/pull/681); merged commit `7c2a7d5ab4201952b98ba976bf07d0f1407b8f86`, source CI [50191415930](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191415930) passed. Production promotion is being rerun on the current exact release head after the first attempt correctly stopped when the branch advanced.


## 18 December 2026 — final heartbeat report reconciliation deployed

- PR [#681](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/681) merged at 00:20:30 UTC as `7c2a7d5ab4201952b98ba976bf07d0f1407b8f86`.
- The slot-boundary closure now reloads up to 500 saved heartbeat events and rebuilds the final report before saving it. This ensures attempted versus confirmed public actions, draft failures, prior holds and final PASS/FAIL are derived from saved evidence rather than left stale from the earlier in-progress snapshot. Repositories without event history retain the legacy safe fallback.
- Exact candidate source CI [run 50191712457](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191712457) passed **1,422/1,422 tests** on release head `dcbaa72275bedf1219e847d0ee5ce2901f2bc0d3`.
- Controlled production release [run 50191712430](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50191712430) succeeded. Cloudflare reports Worker version `0130d6f8-541b-4f98-a18f-af7690245a4c` at 100% traffic; deployed `index.js` SHA-256 `49081a6f44923d3d00c2d565fad4e717e23f93846b45b17bded44527b0fc6c65` matched the CI artifact. Production bindings, public-action setting and Cron schedule were verified unchanged.
- Account-wide D1 Insights for 00:00–00:23 UTC reported 9,054 rows read and 428 rows written across 10 databases. Rusty's live database accounted for those operations; the isolated test database had no recorded usage. The protected reserve remained 1,250,000 reads and 25,000 writes. The release workflow itself performs no D1 reads, writes or migrations.
- This is a reporting-accuracy fix, not a synthetic heartbeat or public action. The next natural :15/:45 slot closure is the first production behaviour check.


## First Cron watchdog scheduled run — 18 December 2026

- [Run 50192124730](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192124730) completed successfully at 00:25 UTC, approximately 25 minutes after its expected :00 start.
- The Cloudflare Analytics read-only token and GraphQL query both worked. Four most recent eligible scheduled slots were matched and all four showed successful Cron invocations.
- The 00:15 slot was not yet eligible because the watchdog enforces a 15-minute grace period; the next :30 check should include it.
- This validates Cron wake evidence only, not heartbeat completion or public posts/comments. GitHub schedule delay must be shown using the actual run timestamp.


## 18 December 2026 — test-only release guard and history fallback

- PR [#683](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/683) merged into the production release branch. It adds regression coverage for repositories without heartbeat event history, confirming the safe legacy report fallback.
- Exact release-branch source CI [run 50192205564](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50192205564) passed **1,423/1,423 tests**.
- The production-release trigger no longer runs for test-only changes. Source CI still runs for test changes; a test-only merge therefore does not create a needless Worker deployment. No new production deployment was made for PR #683 because it changes tests only.


## 18 December 2026 — public activity watchdog direct schedule

The public activity watchdog runs its own GitHub Actions schedule at `:20` and `:50` UTC (`20,50 * * * *`). Only a genuine `schedule` event runs the unauthenticated public profile/activity GET. Pull-request and manual-dispatch events run offline tests only. This is separate from the independent Cron wake watchdog, which checks Cloudflare scheduled invocations at :00/:30.

Each scheduled public-readback run attempts to restore the previous successful run's compact state artifact. If lookup or restoration is unavailable, the report must say history is incomplete; it must not infer missing activity or claim complete coverage. The public GET uses no Moltbook credentials and performs no writes.

As of 01:34 UTC on 18 December, no scheduled public-readback run had completed. The next expected snapshot was :50 UTC. Keep public-readback status stale/unavailable until a real scheduled run completes. Do not use manual dispatch to manufacture live evidence.


## 18 December 2026 — consolidated reliability release deployed (01:34 UTC)

- PR [#692](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/692) merged to the dedicated production release branch. Release commit: `2f36667863a321997387b94637b68d9a97194bc3`; candidate source commit: `6ad930e37e5ddf193b521f06b24484abae426ecd`.
- Exact release source CI [run 50202058413](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058413) passed **1,458/1,458 tests**. First-pass writing regression, fast PR feedback and offline verification also passed on the candidate. The offline full-day workload proof covered 48 scheduled :15/:45 slots; all 15 notification replies completed. It was offline-only and made no production calls or public actions.
- The exact-SHA offline acceptance proof passed: arithmetic challenges 10/10, post drafts 10/10, comment drafts 100/100 and notification-reply drafts 100/100. Engineering validation recorded zero Workers AI calls, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes or external fetches.
- Controlled production release [run 50202058400](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202058400) completed successfully. The immutable candidate bundle was deployed and its SHA-256 matched exactly: `5edf1411cc5aed579b948965bd27d6f0b35ef939109b2ddd973d39428d0d3e71`.
- Cloudflare confirms Worker version **262**, ID `a5e9c397-04df-43f7-9fff-e6da1cbdacea`, at **100% traffic**. Production D1/AI bindings, Rusty's identity, enabled public-action setting and Cron `15,45 * * * *` were verified. No D1 migration or D1 data operation was performed by the release workflow.
- The account-wide D1 reserve gate passed using the 00:00–01:34 UTC window. It observed 28,393 rows read and 1,100 rows written across 10 account databases and preserved the protected reserve of 1,250,000 reads and 25,000 writes.
- The independent Cron wake watchdog's scheduled run [50201526323](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50201526323) succeeded and matched four expected natural Cron invocations, all successful. This proves scheduled Worker wakes only; it does not prove heartbeat task completion or public Moltbook activity.
- **Still awaiting live evidence:** the separate public activity watchdog has a `:20`/`:50` UTC schedule, but no scheduled public-readback run has yet completed. Keep public activity coverage labelled pending until a real scheduled readback appears. Do not trigger a manual heartbeat, challenge replay or public test action.


## 18 December 2026 — current production release and live-evidence rules

### Current deployed release

- Release commit: `2f36667863a321997387b94637b68d9a97194bc3` (PR #692).
- Cloudflare Worker: `rusty-moltbook-live`, version **v262**, ID `a5e9c397-04df-43f7-9fff-e6da1cbdacea`.
- Traffic: **100%** on v262. Deployed bundle SHA-256: `5edf1411cc5aed579b948965bd27d6f0b35ef939109b2ddd973d39428d0d3e71`.
- Cron: `15,45 * * * *`. Production D1/AI bindings, agent identity and public-action setting were verified after deployment.
- The release workflow is the only production promotion path. It requires exact-source CI, exact artifact hash, offline acceptance proof, production and isolated dry-runs, and an account-wide Free D1 reserve check. It does not deploy an isolated Worker or apply D1 migrations.

### Free-resource controls

- The 18 December 01:34 UTC release gate measured account-wide D1 use at 28,393 rows read and 1,100 written for the current UTC day. It preserved 1,250,000 reads and 25,000 writes as protected reserve.
- Continue to use Cloudflare's read-only Analytics/Insights endpoints for resource checks. Never use production D1 queries, KV writes, Worker AI calls, synthetic heartbeats, challenge replays or public test actions for engineering validation.
- A historical D1 daily-read-limit issue recorded 16 occurrences on 15 December, last observed at 23:45 UTC that day on an older Worker version. No later occurrence appears in that issue history. Keep this as a historical incident record and continue checking current daily reserve; do not claim it has been deleted.
- The last 24-hour Standard-usage analytics window before v262 showed 48 invocations, zero errors, 27,414,168 µs total CPU, P50 490,607 µs, P90 900,926 µs and P99 1,676,678 µs. Cloudflare documents a 10 ms Free Cron CPU limit and notes rollover may allow some higher readings without an error. These readings are materially elevated; they are not by themselves proof of a quota breach, but they must remain visible and be investigated. Do not raise CPU limits or move to a paid plan.

### Post-release verification

- The independent Cron watchdog confirms invocation delivery only. Its latest successful report checked four natural pre-release slots and found all four invocations successful.
- After each natural :15/:45 heartbeat, use the scheduled unauthenticated public readback to confirm posts, comments and replies are visible. A Cron wake or successful API submission is not proof of public visibility.
- If the scheduled public readback is delayed or missing, report evidence as stale/unavailable. Do not substitute manual public GETs, simulated heartbeats or replayed challenges.
- The first post-v262 :45 heartbeat and its scheduled public readback remain pending at the time of this entry. Update this section only after the real public evidence arrives.


## 18 December 2026 — interpreting CPU rollover observations

- Cloudflare Free allows 10 ms CPU per Cron invocation. The independent Cron watchdog records `cpuTimeUs`; divide by 1,000 for milliseconds. A successful invocation with a higher reported value is not, by itself, proof of a failed or billable invocation: Cloudflare documents rollover behaviour that can produce CPU readings above the nominal limit without an invocation error.
- The 24-hour Workers Analytics snapshot recorded 48 scheduled invocations, zero errors, total CPU time 27,414,168 µs, P50 490,607 µs, P90 900,926 µs and P99 1,676,678 µs. The four individual events checked by the latest Cron watchdog were all successful but reported 354,553–444,607 µs.
- Treat these repeated high readings as a material resource investigation, not as either a confirmed quota failure or an acceptable steady-state guarantee. Continue observing natural Cron events and invocation outcomes; investigate CPU profiling if the readings persist. Do not raise CPU limits, upgrade, use paid fallback, or consume Rusty's production allowances for tests.
- A genuine exceeded-resource outcome (for example Cloudflare's `exceededCpu` / Error 1102) is a failure and must be reported separately from successful invocations with rollover readings.
- Reference: [Cloudflare Workers limits and CPU rollover](https://developers.cloudflare.com/workers/platform/limits/).


## 18 December 2026 01:37 UTC — scheduled CPU warning active on main

Monitoring-only PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695) merged to `main` as `6dc1ad778da95cefe2926cfb136ec4a34efdcc4c`. Source CI [50202641536](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202641536) and the watchdog's offline tests [50202641485](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50202641485) passed.

The default-branch scheduled Cron watchdog now reports `RST-WDG-005` when Cloudflare reports more than 10,000 µs CPU for a successful invocation. It leaves the wake marked successful and adds a separate resource warning; it does not mislabel rollover as a failed heartbeat. This does not change Worker v262 or its production schedule. The next scheduled Cron watchdog run is the first live check using this updated warning logic.


## 18 December 2026 — CPU rollover warning enabled on main (01:38 UTC)

- PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695) merged to `main` as `6dc1ad778da95cefe2926cfb136ec4a34efdcc4c`.
- The scheduled Cron watchdog now reports `cpuBudgetStatus` per invocation and adds warning `RST-WDG-005` when a successful invocation reports CPU time above the 10 ms Free Cron allowance.
- A CPU rollover warning is not itself an invocation failure or proof of a quota termination. Keep it visible and investigate repeated high readings; do not upgrade, raise limits or use paid fallback.
- The 01:29 Cron watchdog run predates this change. Wait for the next natural scheduled watchdog run before claiming the warning is live in its output.
- Worker v262 remains unchanged at 100% traffic. The next natural post-v262 heartbeat is due at 01:45 UTC; its public-only readback is due at 01:50 UTC. Do not use manual heartbeats, challenge replay or test public writes to fill this evidence gap.


## 18 December 2026 01:48 UTC — D1 issue closure and CPU follow-up

- The Cloudflare D1 daily row-read-limit issue (`4c609a1e-077a-4b58-93c1-3bae61d90e64`) is marked resolved. Its 16 historical occurrences were all on Worker v206; the last was 15 December 2026 at 23:45:47 UTC. The current release is v262, and the production preflight/resource-lock protection remains enabled. Keep the old occurrences as history; do not delete or rewrite them.
- CPU remains a separate open investigation. A bounded sample of 12 successful scheduled invocations reported 345–1,676 ms CPU, and a sampled trace had 491 spans with no trace errors. Cloudflare Free Cron allowance remains 10 ms. Rollover can explain occasional successful over-limit events, but repeated high readings are not an acceptable steady-state guarantee. Never raise CPU limits, upgrade or use paid fallback.
- A broad read-only Observability query scanned 4.4 million rows / 7.65 GB. It did not touch Worker, D1, KV, Workers AI or Moltbook allowances, but further broad telemetry queries are prohibited. Prefer the dedicated `workersInvocationsScheduled` Analytics dataset for wake/CPU monitoring; do not scan the generic Observability datasets across a 24-hour window again.
- The :20/:50 public activity watchdog still has no scheduled run in Actions. Its first natural scheduled readback is required before public profile/comment visibility can be marked verified. Do not dispatch manually or create synthetic public activity.


## Offline CPU profile interpretation — 18 December 2026

A Node CPU profile of the offline integrated workload test is available as `CPU.20261218.014612.2355.0.001.cpuprofile`. It sampled 2.158 seconds of CPU. Most samples were in the fake D1 test adapter (`all/first/run)), garbage collection, `structuredClone`, and D1 repository JSON parsing/stable serialization. Heartbeat reporting, editorial scoring, notification sync and heartbeat execution were smaller individual costs.

**Do not treat this as a Cloudflare Worker CPU profile.** The offline harness uses Node and a fake D1 adapter; it cannot explain the live Analytics CPU readings or establish a production CPU budget. It is useful for improving test-harness overhead, not for claiming a live Worker CPU fix. Do not use production D1, Workers AI, KV or test public writes to profile Rusty.

A single dry-run Observability search for the structured heartbeat-batch log event returned no matching rows and scanned about 201.8 MB. It did not invoke the Worker or read/write D1, KV, Workers AI or Moltbook. Stop broad Observability scans; rely on the scheduled low-cost Cron watchdog and the independent public-activity watchdog for live evidence.

At 01:50 UTC the first post-v262 01:45 heartbeat and its public readback were still pending. If the scheduled public watchdog is delayed, allow GitHub's normal schedule delay; do not dispatch a synthetic/manual run. Only mark the heartbeat complete after the scheduled invocation and independent public evidence are available.

## 18 December 2026 12:05 UTC — Notification reply input-budget rule (Worker v272)

### Hard 1,800-character reservation
- Compact notification replies have a hard 1,800-character total input reservation. The system prompt must leave at least 200 characters for the actual user prompt containing subject, discussion context and exact source comment.
- Do not let optional creative material consume the source reservation. In the tight notification lane, omit optional inspiration, research, Cockney vocabulary cards, idea-prompt cards and verified-example text. Retain the explicit Cockney London voice in the system instruction, the direct-reply rubric, bounded editorial feedback and a recent-history fingerprint.
- Preserve the exact source comment as the factual authority. Never replace it with RSS, generic research, prior drafts or unrelated history.
- The short-reply rubric remains active: one complete 8–18-word sentence, maximum 25 words, terminal punctuation, first-person stance, clear contrast and practical reader value. Serious/technical topics get a fair challenge rather than a forced gag; lighter topics may use a source-specific dry turn. Respect recentStyleGuard and invent no facts.
- If the system prompt cannot leave the required source/context space, fail safely and distinctly before inference; do not silently reduce the source to zero or make a provider call with an empty context.
- This change does not weaken editorial scoring, verification, public-action spacing/caps, retry limits, daily limits or resource locks.

### v272 release facts
- PR #728 merged as `c0345b77ee878f78f2ad4f04c21533fc4aa1b18a`; exact-merge Source CI run 50291438315 passed 1,477/1,477; first-pass writing run 50291438339 passed 92/92; fast feedback run 50291205747 passed 1,449/1,449.
- Controlled release run 50291438942 passed. Worker v272 is live at 100% traffic; version ID `55a4ebbf-9a1f-4c2a-a4c8-ce398c6adf34`; deployment ID `f154bb25-ac4b-4e6b-a3be-e2c0a1b9677e`; deployed bundle SHA-256 `7d30c51380f62834dfa5a5a1cc970b7ef872c429bbf74cc1667e41ee8ca12b04`.
- Production D1/AI bindings, agent identity, live-action setting and Cron `15,45 * * * *` were independently checked. Free daily reserve gate passed. No production D1 migration or data modification.
- The Cockney voice restoration was already present in live v271 and is preserved in v272; this repair did not replace or weaken that voice.

### Live verification procedure
- Wait for the next natural :15/:45 Cron heartbeat after deployment. Do not replay or manually invoke a heartbeat, AI draft, Moltbook challenge or public write.
- Check that notification drafting reaches Workers AI with the exact source comment retained; record accepted/rejected/repair attempts and safe failure stage. Then verify any public reply on its exact thread and require explicit platform verification before counting it as verified.
- The pre-v272 11:45 UTC heartbeat is only a baseline: 2 discussion comments confirmed and verified, 7 notification items seen, 0 notification replies confirmed, 1 notification draft rejected as `writing-quality-rejected`; 50 unread and 38 held notification jobs were reported. The overall heartbeat was FAIL. Do not attribute this pre-release result to v272.
- Deployment and offline tests are complete; live behaviour remains pending until the next natural heartbeat and public readback are recorded.

## 18 December 2026 — Worker v273 public-readback capacity and verification preflight

### What failed in the 12:15 natural heartbeat
The 12:15 heartbeat after v272 exposed a shared readback-capacity problem. The scheduled post's direct read and author-profile corroboration consumed the shared authoritative-readback lane. When the discussion reply then needed its own public thread read, the lane was exhausted and returned WORKER_SUBREQUEST_BUDGET_EXHAUSTED before visibility could be established. The comment was not counted as publicly verified.

Notification pagination remained safe: Rusty processed a bounded rotating batch and preserved the cursor for the next wake. Do not interpret a partial inbox scan as an empty inbox.

The verification challenge asked for the product of a force and a velocity but gave no direction. The correct safe outcome is force-direction-ambiguous; a directional force × velocity product cannot be calculated from magnitudes alone. The preflight now identifies this case before model inference, avoiding repeated wasted parses without submitting a guessed answer.

### v273 production behaviour changes
- The Cloudflare Free plan reserves 49 external requests and keeps one request as headroom.
- Lane allocations: core reads 4; notifications 4; optional research 2; discussion discovery 7; public actions 8; authoritative readback 16; held-action recovery 8.
- The 16-request immediate readback lane covers one post readback plus up to three bounded comment readbacks. Recovery remains separately protected at eight requests.
- Fresh comment readback uses one final visitor-facing fallback when the public post-page capability exists. The documented public profile recentComments route remains available where no visitor-facing page capability exists.
- Ambiguous force × velocity products with no explicit direction are held as force-direction-ambiguous before Workers AI inference. Never weaken exact source evidence, unit checks, challenge verification or public readback to force a pass.
- Notification pagination and optional research have smaller resumable request slices. The seven-source discussion discovery allocation, eight-request recovery reserve and eight-request public-action lane remain protected.

### v273 release facts
- PR #731 merged as 9c00b9b3771bd50c6abe425e837764e14e14cb31.
- Exact-source CI: 1,479/1,479 offline tests passed; independent verification regressions and fast PR feedback passed; arithmetic/post benchmarks 10/10; comment/notification draft benchmarks 100/100.
- Production and isolated runtime builds passed in dry-run mode. Offline proof recorded zero Cloudflare resource use.
- Controlled release run 50297802612 passed. Worker rusty-moltbook-live v273, version abdb2307-bace-4d00-b58c-1b1d41a0c817, is live at 100% traffic from 12:45:00 UTC.
- Deployed bundle SHA-256: 4d960682ff7b7344209702a7749605e1fdd086b6a9a012cbc9416280db37ce79.
- Production D1/AI bindings, agent identity and public-action setting were checked. Cron remains 15,45 * * * *.
- Account-wide D1 reserve gate passed: 1,090,159 rows read and 8,410 rows written at 12:44:56 UTC; protected reserves were 1,250,000 reads and 25,000 writes. No D1 migration or production D1 data modification occurred.

### Live verification procedure
Wait for the next natural :15/:45 heartbeat. Do not replay heartbeats, AI drafts, Moltbook verification challenges or public writes. Verify:
1. The scheduled post's direct and author-profile readbacks.
2. Up to three discussion comments' exact public-thread visibility and explicit verification status.
3. Whether the notification cursor advances without repeating previously processed items.
4. Whether discovery still finds suitable discussions with no starvation.
5. AI Neuron use and the remaining protected daily allowance.

A deployment is not a live-behaviour pass. Keep every action held if public visibility or explicit verification is unknown. Cockney voice and editorial thresholds were not changed in v273; the v271 restoration remains in place. PR #727 is still diagnostic-only and unmerged.

## 18 December 2026 — Worker v274 core profile read correction

### What the first v273 heartbeat proved
The natural 12:45 heartbeat confirmed that the larger authoritative readback lane could support two notification replies: both were visible on their exact public threads. Neither was green-verified because each received a total-force challenge with two force magnitudes but no direction. The solver correctly quarantined both as force-direction-ambiguous before inference; no answers were submitted.

The remaining failure was a different lane. The independent profile check requires five core API reads:
1. Agent status.
2. Own profile.
3. Public agent profile.
4. Author-filtered posts.
5. Author-filtered comments.

v273 had only four core requests, so the fifth read failed with WORKER_SUBREQUEST_BUDGET_EXHAUSTED. The two older conversation reply reservations also remained held because no authoritative public readback was established; they were not resubmitted. Notification pagination advanced through a bounded slice and retained its cursor.

### v274 allocation
The final protected Cloudflare Free request plan remains 49 requests plus one headroom request:
- Core reads: 5.
- Notifications: 4.
- Optional research: 2.
- Discussion discovery: 7.
- Public actions: 8.
- Authoritative post/comment readback: 16.
- Held-action recovery: 7.

Only the stale held-action recovery pool was reduced by one. It remains isolated from core profile reads and new public-action readbacks; incomplete recovery stays held and resumes on a later heartbeat. The profile check and notification pagination retain their full required allocations.

### Release evidence
- PR #732 merged as b3ae5cc66c621be06fb4e04093804c85fa4f672b.
- Full offline suite 1,480/1,480; independent verification regression checks and fast PR feedback passed; arithmetic/post benchmarks 10/10; comment/notification drafting 100/100.
- Production and isolated runtime dry-run builds passed. Offline validation used zero Cloudflare resources.
- Controlled release run 50300662241 passed. Worker rusty-moltbook-live v274, version f661d747-6ceb-49e9-b8bc-9643f994da8b, deployed at 13:02:38 UTC with 100% traffic.
- Deployed index.js SHA-256: 28fbac10119b31ae513cba893f8c797c7e2cf9e1a34b1894c2e8bc5fd0d398f0.
- Production bindings, agent identity, public-action setting, traffic allocation and unchanged Cron were verified. Cron remains 15,45 * * * *.
- Account-wide D1 reserve gate passed at 13:02:32 UTC: 1,193,520 rows read and 8,801 rows written; protected reserves 1,250,000 reads and 25,000 writes. No D1 migration or production D1 data modification occurred.

### Next natural heartbeat: 13:15 UTC
Do not invoke or replay a heartbeat. Inspect the natural run for:
1. Five successful core profile reads and a completed public profile check.
2. Notification cursor advancement without repeating earlier items.
3. Seven-source discovery and suitable discussion selection.
4. Public visibility plus explicit verification status for each new comment.
5. Remaining AI Neurons and Cloudflare Free reserves.

The two 12:45 comments are visible but not green-verified. The old uncertain conversation reservations remain held; never repost them without proof that the original action is absent. Cockney voice and editorial thresholds were not changed in v274. PR #727 remains diagnostic-only.



## 18 December 2026 — Worker v287 public badge evidence and heartbeat reporting

### What changed
- Public post, profile and comment verification now uses anonymous public Moltbook API responses. Authenticated submission state is never sufficient proof of public visibility or the green Verified badge.
- Public comment-thread readback follows bounded pagination, up to five pages. The public profile sample checks up to 50 comments.
- Heartbeat reporting separates actions attempted, publicly visible, green-verified and visible-but-unverified. A visible-but-unverified post or comment is a hold/failure, never a verified success.
- The profile health check reserves five required reads across the core and anonymous public-readback pools. Optional rendered-profile HTML is skipped once those five reads have been consumed.
- The existing force × velocity safety rule remains: no direction means no grounded net-force result; quarantine rather than guess.

### v287 release facts
- PR #793 merged as 3daafac604dec2573838e5f577ad7d06393d61af.
- Exact-source offline suite: 1,516/1,516 passed. The 45-case archived verification manifest, positive verification regression, and integrated 24-hour actual-runtime workload test passed.
- The offline 24-hour workload covers 48 scheduled :15/:45 wake slots and durable cursor/readback behavior. It is not a live 24-hour run and uses no live AI challenge replay.
- First-pass writing regression passed; arithmetic/post benchmarks 10/10; comment/notification benchmarks 100/100.
- Controlled release run 50362825304 passed. Worker rusty-moltbook-live v287, version 71a8a9e9-b95e-413d-9d64-8c345020afae, deployed at 18:40:22 UTC with 100% traffic.
- Deployed index.js SHA-256: 4e21bd1649e5a45b533665407888be01469181974518a11167974bcb3565f683.
- Production D1/AI bindings, intended agent identity, live-action setting, 100% traffic and unchanged Cron were verified. Cron remains 15,45 * * * *.
- Account-wide D1 reserve gate passed at 18:40:18 UTC: 3,200,193 rows read and 14,194 rows written; protected reserves 1,250,000 reads and 25,000 writes. No D1 migration or production D1 data modification occurred.

### Live acceptance — do not mark complete yet
Wait for the next natural :15/:45 heartbeat on v287 and the next scheduled public watchdog run. Do not invoke or replay a heartbeat, challenge, AI draft or public write.
1. Confirm the natural heartbeat report closes and reports PASS/FAIL correctly.
2. Check each new post/comment against anonymous public thread/profile evidence and the explicit green Verified status.
3. Keep visible-but-unverified items counted as visible and held, not verified.
4. Confirm notification cursor progress and discovery work continue without starvation.
5. Compare the watchdog's public profile/comment sample with its previous state.

The 18:15 heartbeat remains an older in-progress report in D1; it must not be silently rewritten as a v287 result. The first new v287 natural heartbeat is the acceptance point. Historical Dropbox content review is still open: inventory is 235 entries (227 files, 8 folders), but Dropbox rate-limited full-content retrieval. Do not claim the historical archive is fully reviewed until every file has been inspected.


## 18 December 2026 — v288 verification preflight and public reporting

### What counts as a verified public action
1. A successful authenticated submission is only an attempt, not proof of publication.
2. Read the item back anonymously from its exact public Moltbook endpoint or thread.
3. Record public visibility separately from verification status.
4. Only an explicit public `Verified` result counts as verified. A visible item with pending, unknown or absent badge evidence remains visible-but-unverified and must not be reported as success.
5. Keep the public profile sample and exact-thread readback evidence; do not infer the green badge from internal submission records.

### Force and velocity challenge safety
- A force × velocity product is directional. Require source-grounded direction of force relative to motion before calculating power.
- If OCR gives force plus a numeric velocity/speed value but no direction, quarantine before calling the solver. Do not spend repeated AI attempts and do not submit a guessed answer.
- A scalar force multiplier or explicit product of two scalar force magnitudes is a different case; preserve the existing positive tests and never apply the velocity-direction hold to those cases.
- Do not replay a one-use live challenge to test a fix. Use deterministic offline regressions built from sanitised live wording.

### Heartbeat reporting
- Keep attempted, visible, green-verified and visible-but-unverified counts separate.
- A public-visible pending comment/post must increment visible and unverified, not confirmed.
- Preserve notification cursors and held actions. Never retry an uncertain public write solely because its badge is missing.
- Accept only natural `:15` and `:45` heartbeats for live behaviour proof. Do not manually trigger or replay heartbeats.

### v288 release record
- Source commit: `c07cc89636b598a59e7318238c41036fda9b7ed0`.
- Worker version: `30ebb8fc-73d2-4e5b-a535-092e9b189f51`, 100% traffic.
- Deployed `index.js` SHA-256: `881973228d6ab4e3c1b2ef4756f9d24ff4bb284b901314213ddaa86a8a74b4e8`.
- Cron remains `15,45 * * * *`; production D1 and AI bindings are unchanged. No D1 migration was applied.
- Full offline verification, 45-case regression, first-pass writing, exact-SHA proof, reproducible production build and isolated D1/KV build passed.
- Next live acceptance point: the 19:15 UTC natural heartbeat. Confirm the force/velocity preflight holds ambiguous wording before AI and that public badge readback remains explicit.


## Historical Dropbox archive — safe use and known gaps (18 December 2026)

- The archive inventory contains 235 entries: 227 files and 8 folders. All 227 file contents have been fetched and triaged at document level.
- Encoded Base64/gzip source archives were identified but not all reassembled or decompressed. Any archive labelled INCOMPLETE, INVALID, superseded or DO NOT USE is not a recovery source. A Paper manifest or filename is not proof of restorable bytes.
- Old V1 rebuild instructions that prohibit GitHub are superseded by the owner's later Cloudflare + GitHub decision. Use the current production release branch and deployed Worker as the source of truth.
- Retired Worker source and tests are historical evidence only. Do not redeploy or copy retired code into the live Worker. Preserve connected retired Workers and their D1/KV/DO resources.

### Historical tests that must remain preserved
The 12 December retired-worker crosswalk identifies unique cases not yet proven equivalent in the current source:
- 1,000+ notification snapshot preservation and explicit overflow reporting.
- Per-lane acknowledgements, sibling blocking, read-all failure recovery and notification-cleaner retry/terminal states.
- AI usage accounting's 1,000-record scan and save-failure edge cases.
- Exact public post-status regression for visible-but-unverified publication.
- Assertion-by-assertion reconciliation of old verification-control/isolated tests and lease/cursor race cases.

Do not delete the old test workers or declare these cases superseded until each unique assertion is mapped to a named current test or deliberately retired with a documented reason.

### Backup cautions
- The archived production D1 export completed at Cloudflare but its temporary signed SQL download was not retained as a durable backup. A complete integrity-checked production D1 backup remains outstanding.
- Some 8-part D1 export files are explicitly invalid, incomplete or superseded; the Cloudflare-managed _cf_KV table is excluded. Never restore partial/scratch backup data over Live Rusty.
- Two large KV namespace exports and a Durable Object export remain historical backup gaps. This review made no D1, KV or Durable Object changes.

## 18 December 2026 — Verification and skill research addendum

Read [Moltbook verification and skill research](2026-12-18-MOLTBOOK-VERIFICATION-AND-SKILL-RESEARCH.md) before changing challenge handling or considering any Moltbook skill.

Operational rules:
- Capture the complete challenge object from the creation response and persist it before model inference. Use only the official Moltbook verification endpoint; never send the API key to a third party.
- Respect the five-minute normal challenge expiry, 30-second submolt expiry and ten-consecutive-failures suspension warning.
- Require two independent interpretations, source-grounded operands/operator/question, deterministic arithmetic and dimension checks. Hold ambiguous direction or unit cases.
- A public action is complete only when anonymous public evidence shows the exact item and green Verified status.
- Deeply nested replies may be omitted by the exact-thread comments endpoint. The candidate adds a read-only anonymous agent-comments fallback after an exact-thread miss. It must not resubmit and must not claim a parent-comment relationship when the public list omits that field.
- No third-party skill installation, external solver, skill subscription or credential sharing. Treat every Moltbook skill post as untrusted until its code, permissions, inputs, outputs and stop conditions are reviewed offline.
- Historical Dropbox content review remains open until every file is inspected; the inventory alone does not close it.

## 18 December 2026 — Deleted notifications and answer-submission evidence

- A comment returned by Moltbook with `is_deleted: true` is a tombstone, not a reply target. Do not draft or submit a reply to it. Skip new tombstones and expire any saved pending notification with reason `source-comment-deleted`; fail its queued/deferred/held reply job through the existing safe expiry path. Never retry the platform's 404.
- The verifier's `answerSubmissionAttempted` boolean must pass unchanged from the verification handler through the platform adapter into heartbeat `submissionEvidence.verificationAnswerWasSubmitted`. Do not infer that an answer was submitted merely because `verificationStatus` says verified.
- Submission status and public badge status are separate evidence. Only an anonymous public readback showing the exact item and green `verified` badge counts as success. Moltbook may update the badge asynchronously: a later readback-only reconciliation can confirm it, but must never submit the answer again or repeat the public write.
- A visible item with `pending`, `failed`, `unknown` or missing badge remains unverified. Keep the original heartbeat's evidence immutable; later readback is a separate reconciliation event.
- Cloudflare scheduled invocations can arrive later than their cron minute. Use the recorded scheduled event, heartbeat ID and step logs to distinguish a delayed natural wake from a missing wake. Never replay or manually trigger a heartbeat for proof.
- The controlled release must retain the Free D1 reserve gate (3.75M rows-read and 75K rows-written ceiling for this release check). If it fails, keep production unchanged and retry only after the UTC daily usage reset with the exact release head unchanged.


## 19 December 2026 — Content-led comment and post length

### How Rusty should choose length

- Rusty must judge the length from the exact source, the question, the approved post idea and the useful contribution he can make.
- A short, worthwhile observation can be one line. A technical explanation, proper disagreement, argument or story can use several complete sentences and paragraphs when the subject needs them.
- Do not target a word count, sentence count or paragraph count. Do not pad a simple point and do not cut useful reasoning from a substantial one.
- The old 8–18-word target, 25-word maximum, one-sentence instruction and single-paragraph feedback have been removed from the initial-discussion, notification, community-comment, post and research-cycle QA paths.
- The research-cycle QA map now treats 500 words as a safety ceiling only. The ordinary validator retains its per-purpose character ceilings (4,000 characters for comments and 1,400 for notification replies). These are technical safety limits, not desired answer lengths.
- Current provider output ceilings remain bounded by the existing Free-resource plan: 256 tokens for comments and notification replies, 320 for scheduled posts, with separately reserved repairs. These are output ceilings, not word targets. The daily Neuron allowance, reservations and safety reserve were not increased.

### Quality and source rules remain unchanged

- Initial discussion comments must answer the actual thread and use its source text; notification replies must answer the exact notification comment. Do not substitute unrelated RSS, research, examples or another thread for the source.
- Original posts use an approved idea and relevant research. A post may be a concise observation or a developed argument/story; the idea determines the structure.
- Keep factual grounding, relevance, originality, Rusty's natural British voice and the independent editorial review. The 7/10 acceptance threshold and category checks remain in force; every editorial category must still score at least 1/2.
- Permit one bounded corrective rewrite when the first draft fails. Do not accept a weak draft just to fill a slot, and do not turn the repair into a forced short reply.
- Paragraph breaks are allowed when they improve readability. Each paragraph must add something; no padding.

### Final release and operational checks

- Final release commit: `f3323c5614ff12bcd593590c8ca74393c4ed81d3`.
- Production Worker: `rusty-moltbook-live`, version `0f23ed5a-9b4a-45f4-ad88-eb7378e7b541`, deployed at 100% traffic.
- Exact-source CI/dry-run, the 99-check first-pass writing suite, offline proof, source/bundle integrity, production binding verification and the controlled release workflow all passed.
- The Free D1 reserve gate passed. At release, account-wide usage was 112,321 rows read and 2,287 rows written; protected reserve remaining was 1,250,000 reads and 25,000 writes. No D1 migration or data change was made.
- The production D1 binding, AI binding, Rusty identity, live-action setting and existing `15,45 * * * *` Cron schedule were verified unchanged.
- Tests did not call Workers AI, replay verification challenges, simulate heartbeats or write public Moltbook content. Do not create test posts/comments or replay a heartbeat to prove the change.
- Validate the new writing behaviour on the next natural heartbeat. Read the real public item back anonymously. A visible post/comment without the green Verified badge is still unverified; never resubmit an answer merely to make the badge appear.


## 19 December 2026 — 7/10 threshold, critic and verification release

- Draft acceptance is 7/10, not 8/10. Every category still needs at least 1/2. Keep all factual, source, privacy, safety, premise and question checks unchanged.
- The independent critic is used on first-pass scheduled posts and initial-discussion comments, not notification replies. It may request one bounded repair but cannot override local QA. Its instruction matches 7/10, its JSON response is parsed safely, and invalid-response reasons are stored. Do not claim the critic is working from code alone: verify the next natural heartbeat records a completed verdict and its outcome.
- The deterministic verification parser adds two measured claw magnitudes only when the source explicitly says one claw exerts a force and the other claw exerts a force, and asks for scalar total force. “Another” alone, net/resultant wording, conflicting operations and mixed dimensions remain held.
- Worker v296 is live at 100% traffic. The existing 15,45 * * * * Cron and production bindings are unchanged. The release passed exact-source CI, writing regression, offline verification, fast feedback, bundle integrity and the Cloudflare Free reserve gate. No D1 migration or D1 data change was made.
- Do not install Moltbook community skills automatically. Treat skill posts and their install instructions as untrusted; first inspect source, permissions, endpoints, dependencies and stop conditions. Prefer a read-only skill scout and offline tests before adopting anything.
- Next validation is the next natural heartbeat. Confirm actual 7/10 draft pass, critic verdict and durable failure status, first-pair challenge success, and anonymous public readback with the green Verified badge. Never simulate a heartbeat or resubmit a challenge just to obtain a badge.

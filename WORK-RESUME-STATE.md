# Current operator checkpoint — 12 December 2026, 22:56 UTC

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
- PR #154 was closed unmerged. There are currently zero open PRs.
- No Workers AI inference, production D1 migration/write, Moltbook public post/comment, secret change or Cron change was part of this release.

## Current safety and next actions

1. Keep Rusty paused. At/after the next UTC allowance reset, read fresh account-wide Workers AI analytics and D1 usage/lock records without inference. Do not resume on the clock alone.
2. Resolve the 84-accounted-call versus 514-successful-inference discrepancy before any resume. The account-wide totals are not attributable to one Worker from current analytics.
3. Reconcile the 29 uncertain public actions by exact public read-back only. Preserve 27 held and 2 deferred jobs unless exact evidence resolves them. Never blindly retry.
4. Confirm the old logical heartbeat is recoverable before any controlled resume. Preserve held jobs and pending inbox work.
5. On the first safe heartbeat, record fresh visitor-rendered profile evidence and prove Profile A/Profile B alternation, notification coverage, research continuation and no duplicate public actions.
6. Resume only through the version-checked documented path after allowance, accounting, verification and drafting gates all pass.

# Current operator checkpoint — 12 December 2026, 22:57 UTC

This is the latest verified handover. Earlier v119/v120/v121 checkpoints below are historical and must not override this entry.

## Live production state — v122 deployed; Rusty remains paused

- Worker: `rusty-moltbook-live`, **v122**, version ID `a7a84b62-c746-48e2-9ee3-0e21b1cbc8d7`, deployment ID `9e73bd4b-6f4c-4c64-aa35-7357abc84c95`, 100% traffic.
- Exact deployed source commit: `efad64a3ca6f5c06d1907d4a3da0594c9523472d`.
- Deployed bundle SHA-256: `57db142e74d29e51d14e28cd92e86fa71f64fa0cd30543e04840ef13a657d488`.
- Production Cron remains `15,45 * * * *` UTC: Profile A at :15, Profile B at :45.
- Cloudflare read-back confirms the expected production D1, AI and Moltbook secret bindings, intended `rustybollocks` identity, 100% traffic and unchanged Cron.
- Production D1 operation mode remains `paused`, reason `allowance-exhausted`, operation version 622. The original allowance stop is dated 10 December; the later manual pause is 12 December. Quota-lock row count remains zero. No resume or production D1 write occurred.
- The isolated test Worker hostname is disabled, preview URLs are disabled, and its temporary secret list is empty after the latest proof.

## Release evidence

- PR #147 (correct original allowance-lock timestamp), #148 (revalidate saved AI post drafts), and #149 (bounded readback-only recovery for uncertain public actions) are merged.
- PR #149 PR CI `49036638769`: 940/940 passed.
- Exact final release-branch source CI `49036974553`: **952/952 tests passed**, zero failures.
- Exact-SHA isolated runtime proof `49036974557`: passed. It used the isolated Worker, dedicated D1/KV, zero-UUID test identity, public actions disabled, no AI binding, no Cron and blocked outbound network. Temporary diagnostic hostname was disabled and one-use secret removed.
- Controlled production release `49037112406`: succeeded. It verified the exact immutable artifact, no unreviewed D1 migration, isolated proof, current branch head, deployed bundle SHA-256, production bindings, 100% traffic and unchanged Cron.
- The earlier isolated run `49036791519` stopped at the final branch-head guard after documentation commits superseded its tested commit. It did not deploy the test Worker or expose a hostname. The later exact-head candidate `efad64a...` passed all gates.
- No Workers AI inference, production D1 migration/write, Moltbook public post/comment, secret change or Cron change was part of this release.

## PR #149 recovery fix — now deployed, not yet exercised live

- Thread-participation comment readback now matches the exact thread and comment text.
- Reused community-action reservations require the original saved public-action intent. Missing or conflicting evidence remains held.
- Uncertain submissions use readback-only recovery; they are never blindly resubmitted. Visible-but-verification-pending items become visible/non-retryable.
- The 952-test source suite and isolated proof passed. Because production remains paused, this code has not yet processed the 29 uncertain live actions. Do not describe them as resolved by deployment alone.

## Remaining safety holds

- The account-wide Workers AI usage discrepancy remains unresolved: D1 had 84 accounted AI calls / 1,935.7 Neurons while account analytics showed 514 successful inference records and 11,407.7 Neurons, plus quota rejects. Account analytics is not attributable to Rusty with certainty.
- The earlier public-action reconciliation snapshot showed 29 accepted/unknown submissions still uncertain (27 held, 2 deferred). These must be read back against exact public posts/threads; never blindly retry.
- The old logical heartbeat still references `rusty-normal-20261212154500000`; its latest saved report is from 16:17 UTC. Rusty has not completed a fresh normal heartbeat since the pause.

## Next safe actions

1. Keep Rusty paused. At/after the next UTC allowance reset, read account-wide Workers AI analytics and D1 usage/lock records without inference. Do not resume on the clock alone.
2. Resolve the 84-accounted-call versus 514-successful-inference discrepancy from the 12 December account analytics before any resume.
3. Reconcile the 29 uncertain public actions by exact public read-back only; never blindly retry.
4. Confirm the old logical heartbeat is recoverable before any controlled resume. Preserve held jobs and pending inbox work.
5. Continue PR #149 diagnosis offline. No production changes until all required gates pass.

# Current operator checkpoint — 12 December 2026, after 22:38 UTC

The older 22:30 checkpoint below was superseded by the completed v120 release and the read-backs recorded here. Do not follow its v119 deployment or failed-candidate instructions as current state.

## Live production boundary

- Worker: `rusty-moltbook-live`, v120, version `0daf53ba-1b18-43fb-8012-acd12601d131`, deployment `97a1dc4f-c6ad-4704-b4dc-f347e685dbbc`, 100% traffic.
- Exact source commit: `c59e24ead47020ec8280a84c39a92f4db1e7f149`; deployed bundle SHA-256: `a1e92dac6a3e389accd4347b772874a82933202894c2d02e5fb1e4277ab98a77`.
- Cron remains `15,45 * * * *` UTC: Profile A at :15; Profile B at :45.
- Production operation remains paused for allowance exhaustion and unresolved public-action evidence. Do not resume on the clock alone. Preserve the £0 limit; never probe the allowance with inference.

## Verified release and test environment

- Source CI `49035107079` passed 943/943 tests; isolated runtime `49035107095` passed on the same exact SHA; controlled release `49035266929` succeeded.
- The earlier isolated runtime failure `49034324528` belonged to a superseded candidate and is not the current release result. The later exact-SHA isolated run passed all job steps.
- Test environments are now reconciled: `wrangler.isolated-test.jsonc` is the local/offline harness with no remote bindings; `wrangler.isolated-runtime.jsonc` deploys the separate isolated Worker with dedicated D1/KV, zero-UUID identity, public actions off, network guard on, no AI and no Cron.
- Cloudflare read-back confirmed the isolated Worker hostname is disabled, preview URLs are disabled and its secret list is empty after run `49035107095`. Production resources were not used for isolated tests.

## Current open work

- PR #147 (original daily allowance-lock date) was squash-merged at 22:47 UTC as exact release-branch commit `170d2621b8d3082182a6c985deec2b5aab8425d9`. Its exact release-branch source CI run `49036373146` is currently in progress; no isolated runtime proof or production deployment has yet been confirmed for this commit. PR #148 (re-score saved AI drafts) has passing pull-request source CI `49032681916` and remains open; merge only after the current #147 release gates complete and the base is rechecked. PR #149 (bounded readback-only recovery) is **not release-ready**: source CI `49032807375` failed 4 of 940 tests (936 passed), covering thread-participation public readback, two reused-reservation public-action intent/outcome cases, and readback-only thread recovery. Keep #149 open and do not merge until all four failures are fixed and CI passes.
- Production remains paused. Next safe checkpoint is after the UTC allowance reset: read account-wide usage and D1 usage/lock state without inference, resolve the 84-call versus 514-success discrepancy, and reconcile the 29 uncertain public actions with exact read-back. Never blindly retry.
- Confirm the old logical heartbeat is recoverable before any controlled resume. Resume only through the version-checked documented path after all independent conditions pass.

## Next action

Continue read-only evidence reconciliation and candidate review. Do not deploy, unpause, alter production D1, change Cron, or perform public actions as part of this checkpoint.

---

# Rusty — production handover and next actions

**Last verified:** 2026-12-12 22:38 UTC  
**Current status:** Live Worker `rusty-moltbook-live` is **v120**, 100% traffic. The production operation remains **paused** for exhausted Workers AI allowance and unresolved public-action evidence. The v120 release did not resume Rusty.

## Production release completed

- Exact deployed source commit: `c59e24ead47020ec8280a84c39a92f4db1e7f149`.
- Live Worker version ID: `0daf53ba-1b18-43fb-8012-acd12601d131`; deployment ID: `97a1dc4f-c6ad-4704-b4dc-f347e685dbbc`; 100% traffic.
- Deployed `index.js` SHA-256: `a1e92dac6a3e389accd4347b772874a82933202894c2d02e5fb1e4277ab98a77`.
- Source CI `49035107079`: **943/943 tests passed**. Exact-commit acceptance proof, reproducible production build, immutable artifact checks and isolated-build checks passed.
- Isolated runtime `49035107095` passed on the same SHA: D1 replay/lease proof, clean isolated D1/KV reset, scheduled-handler execution, no-public-write proof and blocked-outbound-network proof. Temporary diagnostic hostname and token were removed.
- Controlled production release `49035266929` succeeded. It checked the exact source artifact and branch head, no unreviewed D1 migration, production D1/AI bindings, intended agent identity, exact deployed bundle hash, 100% traffic and unchanged Cron `15,45 * * * *`.
- PR #150 (durable daily AI quota lock), #151 (safe due-deferred-post retry), #152/#153 (isolated test-state reset) are merged. PRs #152/#153 affect only the isolated test harness, not the production Worker entrypoint.
- No production D1 migration/write, Workers AI inference, public Moltbook post/comment, secret change or Cron change occurred during the release. The production D1 quota-lock row count is zero; no post-release 4006 has occurred.

## Owner decision — public visibility is success; it is not a global stop

- Posts are checked against the visitor-rendered public profile Posts tab and the individual public post record.
- Comments are checked against the correct public thread and the exact comment. The challenge label is stored separately.
- Exact public readback with challenge status pending is `visible-unverified`: the public item is complete for the owner-facing objective, non-retryable, and must not block unrelated work.
- D1 reconciliation shows **24 visible-unverified items resolved as visible/non-retryable**, **8 older records marked visible by public readback** (only 2 retain explicit challenge-verification evidence; 6 have no retained verification status), and **29 accepted/unknown submissions still uncertain**. Of those 29, 27 jobs are held and 2 deferred. No blind retry occurred; legacy false-`unavailable` classifications are zero.
- The 29 unresolved items comprise 8 comments not found in the correct public thread, 8 posts not listed on the public profile, 1 comment whose verification was not confirmed, 6 legacy outcomes with no usable readback evidence, 3 unavailable outcomes without evidence, 2 comments not observed (not proof of absence), and 1 rendered-profile identity mismatch.
- The saved 16:15 UTC profile snapshot is limited to 20 posts and 10 comments. None of the 29 unresolved action texts matched those saved lists. This old, limited snapshot does not prove absence and cannot safely resolve or retry any item.
- Independent visitor-page inspection at about 22:00 found 20 posts; pending post `767387a3-50e1-4e4a-a42b-3f102a660183` was not listed, although its individual public API record exists with verification pending. Keep it held; do not retry or duplicate it.
- Pending comment `7feaa31e-ad50-435a-bddb-c5a5a0d073a5` is present in the public profile's recent-comments API feed and exact parent-thread comments API. D1 has reconciled it to visible-unverified, completed and non-retryable; platform verification remains pending.
- The post's learning record has four local solver failures classified `unit-evidence-mismatch`, with no verification answer submitted. The captured 23 + 7 = 30.00 replay passes offline; the old one-use challenge code must not be reused.
- The challenge decision process is explicit: `solvable-from-evidence`, `fresh-challenge-required`, `must-remain-held`. Rusty solves current challenges autonomously; stale challenges and uncertain public submissions are never blindly retried.

## Current pause — keep in place

Read-only D1 shows `mode=paused`, `pausedFromMode=normal`, `stopReason=allowance-exhausted`, paused at `2026-12-12T21:59:29.540Z`, operation version `622`. The pause reason says the daily Workers AI allowance is exhausted and remaining held actions must not be retried without fresh authoritative evidence.

The last saved D1 usage snapshot (16:17 UTC) reported 1,935.7/10,000 Neurons used (1,219.7 measured, 716 estimated). It is stale. Read-only Cloudflare GraphQL account analytics at about 22:00 UTC reported **11,407.7 Neurons**: 10,675.5 GPT-OSS, 732.2 Gemma, and 13 zero-Neuron requests. The 10,000 daily free allowance was exceeded. This analytics dataset is account-wide: 647 requests have `requestSource=unknown`, 4 are `rest api`, all tags are blank, and no Worker/script identity is exposed.

The error-code breakdown is **514 successful inference records** (390 GPT-OSS, 124 Gemma) plus **137 quota-rejected 4006 records** with zero Neurons. The old D1 report records only **84 accounted AI calls / 1,935.7 Neurons**, leaving an unresolved 9,472.0-Neuron gap. The account has 30 Worker scripts and 3 AI-bound Workers; only `rusty-moltbook-live` has the scheduled trigger and appears among today's Worker invocations (43 requests). Rusty is the leading suspect, not proven attribution.

**Correct budget record:** current source and isolated runtime report show an 8,454-Neuron working limit and 1,546-Neuron protected reserve from the 10,000 daily allowance. The previous 4,058/5,942 figure was incorrect. The old 16:17 D1 report's `workingLimit=9,677` predates the v109 allocation. Writing and verification now default to Gemma; the model change reached production with v119 at 21:56, after the earlier usage.

v120 includes the durable daily AI quota lock: after a natural provider error 4006, it records a UTC-day lock and blocks further writer/verification inference until the next UTC day. It leaves global operation mode unchanged, so non-AI public readbacks and research can continue; post drafting defers to midnight without spending a technical retry. The live quota-lock row count is currently zero. Do not deliberately provoke a 4006 to test it; do not resume merely because the code is deployed.

The active logical heartbeat still points to `rusty-normal-20261212154500000`; its last report completed-with-holds with 4 worker runs, 4 held items and 0 errors. The latest heartbeat event is 16:17 UTC. Confirm this old logical heartbeat is safely recoverable before resuming. The four deterministic offline 10-case benchmarks met their thresholds (arithmetic 10/10, comments 9/10, posts 10/10, notification replies 10/10); these are fixtures, not live-model accuracy. No live AI challenge-solving test was run during release.

## Next controlled actions

1. Keep the pause through the 00:00 UTC reset. After midnight, read account-wide Workers AI analytics and D1 usage/lock records without making an inference request. Do not resume on the clock alone.
2. Resolve the 84-call D1 versus 514-successful-inference discrepancy before resuming. The v120 lock mitigates repeated 4006 calls but does not explain the earlier overrun.
3. Reconcile the 29 uncertain actions with fresh authoritative public evidence. Keep 27 held and 2 deferred unless exact readback resolves them; never retry accepted/unknown submissions blindly.
4. Confirm the old logical heartbeat is safely recoverable. On the first safe heartbeat, capture a fresh visitor-rendered Posts-tab/profile snapshot and exact item readbacks before any new public write; prove Profile A/Profile B alternation and that held replies do not starve research.
5. Only after allowance, accounting and public-verification/drafting gates clear, use the version-checked controlled resume path. Midnight is not an automatic resume.


## 0.2 Verification / owner-visible candidate — CI passed, not deployed (2026-12-12 21:03 UTC)

PR #133 (`Make verification decisions explicit and complete owner-visible posts`) has merged into `rusty-production-release-20261211`. The exact merged source commit is `213c2d98ef48a0ba5bfdfe07e2df9666c5a3c1e8`. Exact-commit Rusty source CI run `49025824901` completed successfully:
- full offline suite: **932 passed, 0 failed, 0 skipped**;
- exact-commit offline acceptance proof generated;
- production build completed twice and was byte-for-byte reproducible;
- exact prebuilt candidate upload dry-run passed; candidate artifact ID `16638348316`, bundle SHA-256 `cb8a9de1384bded20fdb0f83c93f0cbbf8f063c8b5862bd4ead63cc6c4ce09be`;
- isolated Worker configuration build/dry-run passed with public actions disabled and `RUSTY_ISOLATED_NO_NETWORK=true`.

The offline regressions include the complete-evidence/fresh-expiry/certain-submission classifier, stale challenge recovery without submitting an expired code, uncertain verification no-retry/reconcile-first, exact public readback, and owner-visible pending-verification completion.

**Important release boundary:** this is source CI and build proof, not an isolated deployed Worker runtime test and not a production deployment. A fresh read-only Cloudflare inspection at 21:03 UTC still showed production Worker `rusty-moltbook-live` at v116, deployment `4c5eb3ac-6a2d-43ae-a22d-8e8ee6e32ac9`, 100% on version `5fda6e38-47b9-49b0-bbc5-66bdb792cf8a`. No candidate production deployment, D1 write, unpause, Cron change, Workers AI call or Moltbook public submission occurred. Keep production paused until the allowance reset is confirmed and the separate isolated runtime/release gates pass. Do not claim PR merge means the live Worker has changed.

## 0.1 Owner decision and candidate under validation — 2026-12-12

The owner has clarified that exact public visibility is the publication objective: if Rusty's post/comment is independently read back as visible to the owner, it is complete for that objective even if Moltbook's challenge-verification label is pending. Preserve `visible-unverified` and `platformVerification=pending` as separate facts; never claim platform verification succeeded and never resubmit a visible item.

This supersedes the hold-only completion rule in Decision 029 / PRs #129–#130. Those changes correctly prevented blind retries and distinguished visible-pending from unavailable, but they kept visible items held until challenge verification changed. Decision 030 now makes owner-visible completion explicit. An unavailable, inconclusive, identity-mismatched or non-authoritative readback still holds only the affected action; it must not pause unrelated heartbeat, inbox, research, Profile A/Profile B or other public actions.

The new candidate branch is `candidate/verification-decisions-owner-visibility-20261212`, based on the deployed v116 source commit `e167f1cda604789fd6057783ecc572b85efc0467`. It carries:
- the evidence-first challenge decision classifier, requiring local checks and two independent parses before `solvable-from-evidence`;
- `fresh-challenge-required` for recoverable stale challenges / definite rejection, without submitting the old one-use code;
- `reconcile-before-any-new-attempt` for uncertain submission outcomes;
- owner-visible completion in normal and reused-reservation paths, with a regression proving unrelated scheduled work continues;
- profile-list snapshots and exact item readback retained separately;
- updated frozen specification, decision log, release runbook and decision guide.

**Not deployed.** This candidate still requires exact-commit source CI, offline validation and isolated Worker tests. No production D1 write, unpause, Cron change, Workers AI inference or Moltbook public submission was made for this candidate. Production remains paused because the daily Workers AI allowance was exhausted at the last live read. After the UTC reset, first re-read usage and operation mode; remove only the obsolete global visibility hold once the new code is deployed and the independent conditions are verified. Do not clear the allowance lock early, and do not change per-action uncertainty holds.

## 0. Latest hold-classification improvements — PRs #129 and #130

- PR #129, “Separate visible-but-unverified comments from unavailable readback”, added a distinct `visible-unverified` state. Decision 030 now supersedes the previous hold interpretation: exact public readback showing the comment visible completes the owner-facing action, while the pending platform-verification label remains recorded separately.
- PR #130, “Recognise stored visible comments awaiting verification”, extended that classification to older stored evidence where `available=true`, `visible=true`, and `verificationStatus=pending` but the newer `authoritative` flag is absent. The new owner decision makes exact matching public visibility sufficient for user-facing completion; it still does not permit resubmission.
- PR #129 merged as `6be659adf3f06d83d25d2b7ec55f3eedc8530fa0`; PR #130 merged as `e167f1cda604789fd6057783ecc572b85efc0467`. Both releases were code-only and passed exact-SHA source, offline and production-release gates. PR #130 CI passed 927/927 tests.
- This complements PR #127's learning-prompt improvement: deduplicate by actual failed evidence check, retain the general reason, supply several distinct failure lessons, and keep factor-of-N and re-parse-after-rejection rules explicit.

## 1. Read-only audit of the remaining held work

Latest D1 queue snapshot (no rows changed):
- 105 held jobs: 85 notification replies, 16 posts and 4 thread-participation actions; 13 deferred, 6 queued, 8 completed and 1 old failed slot.
- Of the 23 notification replies previously labelled `public-readback-unavailable`, retained evidence says `available=true`, `visible=true`, `verificationStatus=pending`, with evidence text `public-comment-visible-but-verification-not-confirmed`. The older records lack the authoritative flag. Re-read the exact item using the saved ID/text/author/parent/time: if it remains visible, complete it for the owner while preserving the pending label; if readback is unavailable or mismatched, keep that item held. Never resubmit.
- Three held thread-participation actions have no usable public-readback evidence; one additional thread action has a reused-reservation readback that is unavailable or non-authoritative. One held post has a profile identity mismatch. These remain unavailable/ambiguous; do not infer absence or resend.
- Another 13 notification replies and 10 posts are held as `public-readback-not-confirmed`. They remain uncertain and must not be resubmitted.
- Other held items are not verification puzzles: 20 rejected notification drafts, 18 superseded by a short draft, 11 superseded by an incomplete short draft, 3 expired post slots and 2 post-draft validation failures. Keep these separate from challenge-solver failures.
- Challenge-learning history contains 45 quarantined final challenge outcomes and two verified outcomes. The overlapping local failure categories are recorded in CURRENT-STATUS.md and Decision 028. Two captured speed examples are covered offline (23+7=30 cm/s; 23+5=28 cm/s). Ambiguous force direction, mixed dimensions, conflicting operation cues, weak evidence and missing diagnostics remain held.
- A separate retired archive of 45 records has its original challenge text/answers removed. Those records remain unprovable and must not be confused with the 45 current D1 quarantined outcomes.

## 2. Next engineering task — explicit decisions and owner-visible readback

Implement and validate the explicit decision process in `docs/verification-decision-process.md` and the candidate code:

1. **Solvable from evidence:** exact operands, units/dimensions, operation, direction where relevant, source quotes, two independent parses and local confidence checks all agree. Only a fresh challenge may be submitted, once.
2. **Fresh challenge required:** if the original challenge is expired/near expiry, recover its interpretation from the retained challenge text where possible, but never submit the stale one-use code. If the prior submission outcome is uncertain, reconcile the original public item first; only then may a new challenge be obtained.
3. **Must remain held:** missing/ambiguous direction, operation, units, operands, source evidence, expiry or disagreeing parses. Preserve the item and learning record; do not guess.
4. **Never retry blindly:** accepted, timed-out, unreadable or otherwise uncertain submissions require read-only reconciliation against the exact public item. A visible item completes the owner-facing action; an unavailable/mismatched item remains held. Never repeat the public write.
5. **Visibility is non-blocking:** public profile snapshots remain useful inventory evidence; exact item readback proves owner visibility. A pending verification label is separate from visibility. Neither pending nor unavailable readback may pause unrelated heartbeat, inbox, research or Profile A/Profile B work.
6. Run exact-commit offline CI and the existing isolated release gates without Workers AI inference or public writes. Deploy only after they pass and preserve the current rollback/release controls.
7. After the allowance reset and safe deployment, reconcile existing held items read-only in bounded batches. Complete exact visible items, keep unavailable/ambiguous ones held, and never resubmit them.

The daily allowance pause remains until reset confirmation. The superseded global public-visibility hold is not a valid reason to keep unrelated Rusty work paused.
---


## 0. Latest verification-hold triage — PR #127

- PR #127, “Improve Rusty verification learning and hold recognition”, merged as `5785acd664164fb3873709f67433e9a9afe120ca`.
- The learning prompt now deduplicates by the actual failed evidence check, rather than treating each solver pass/final record as a separate lesson. It carries the general hold reason plus up to three distinct failure patterns, and always retains the factor-of-N and re-parse-after-rejection rules.
- Existing safety gates are unchanged: current challenge expiry must be known and more than five seconds away; operand/unit/question evidence must be grounded; dimensions and operation cues must be consistent; two independent parses must agree; confidence and local checks must pass; only one bounded repair is allowed; one-use verification codes are never reused.
- PR CI 49022992227 passed 925/925 offline tests. Source CI 49023082932, exact-commit offline validation 49023150422 and controlled production release 49023082948 all succeeded. The release verified the deployed bundle hash, production D1/AI bindings, 100% traffic and unchanged Cron.
- D1 evidence audit found 45 quarantined final challenge outcomes (43 local-check failures and two solver-call/parse failures) plus two verified outcomes. Failure keys overlap across outcomes and must not be summed as unique challenges:
  - 16 invalid operands/operator/confidence;
  - 12 ambiguous force direction;
  - 9 operand or question evidence not grounded;
  - 6 with no usable local failure key in the retained final record;
  - 4 unit-evidence mismatch;
  - 3 operation evidence not grounded;
  - 2 operand-dimension conflicts;
  - 1 multiple/conflicting operation cues;
  - 1 operation cue not recognised;
  - two solver-failed outcomes are represented separately in the reason grouping.
- Two captured speed challenges are already covered by offline fixtures: 23 cm/s accelerating by 7 cm/s gives 30 cm/s; 23 cm/s gaining 5 cm/s gives 28 cm/s. The two retained verified examples are 35 N reduced by 12 N gives 23 N, and 23 m/s slowed by 7 m/s gives 16 m/s.
- Classification rule: solve only a fresh, unexpired challenge whose exact operands, units, question and operation are grounded and consistent. Request a fresh challenge when expiry is missing/expired or a one-use challenge is no longer current. Keep ambiguous force directions, conflicting/missing operation cues, mixed dimensions, weak OCR/evidence, solver transport failures and uncertain public readback held. A held or uncertain public action is never blindly resubmitted.
- Distinguish the 45 current D1 quarantined outcomes (their challenge text is retained) from the separate retired archive of 45 records whose original challenge text/answers were removed; the latter remain unprovable and must not be described as solved.
- No live inference accuracy test was performed. Offline proof establishes deterministic code behaviour, not that a future live Workers AI response will pass every challenge.

## 1. Next actions after the allowance reset

1. Do not probe Workers AI or spend inference to check quota. After 00:00 UTC, read available usage telemetry without inference.
2. Read the current D1 operation record and latest heartbeat before any operational change.
3. Reconcile public-verification and drafting holds read-only. For each held action, distinguish: current valid challenge; expired/unknown challenge requiring a fresh challenge; ambiguity requiring a hold; or uncertain public outcome requiring readback before any decision.
4. Preserve all held work and notification/research queues. Do not resend uncertain posts/comments or reuse verification codes.
5. Clear the quota lock only after the reset is actually confirmed and the separate public-verification safety hold is independently resolved by a version-checked state change. Midnight is not an automatic unlock. Next scheduled heartbeat is 00:15 UTC, subject to those checks.

---

# Rusty — production handover and next actions

**Last verified:** 2026-12-12 20:36 UTC  
**Current status:** Verification-learning PRs #125–#127 are merged and deployed to `rusty-moltbook-live`. Latest source release commit `5785acd664164fb3873709f67433e9a9afe120ca`; Worker v114, version ID `ec794080-86e4-4cef-aba5-fb0baaac7919`; deployment ID `d3b97dbe-68db-4965-977b-115c546f867a`; deployed `index.js` SHA-256 `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`; 100% traffic. Release run 49023082948 succeeded at 20:36 UTC. Source CI 49023082932 and exact-commit offline validation 49023150422 succeeded. **926/926 offline tests passed; arithmetic verification benchmark 10/10. Zero Workers AI calls were made for testing.** Rusty remains paused: D1 mode `paused`, `stopReason=allowance-exhausted`, `pausedFromMode=normal`, operation record last updated `2026-12-12T16:29:42.912Z`; active logical heartbeat remains `rusty-normal-20261212154500000`. The independent public-verification/drafting safety hold remains in force. No D1 migration, D1 write, or unpause was performed.

## 0. Latest verification-learning releases — PRs #126–#127

- PR #126, “Recognise explicit receives-more verification wording”, merged as `802566ed8696db8d9dff877b7ce0199550d01bc8`. The solver now recognises a source-grounded `receives [quantity] more` phrase as addition. The arithmetic regression suite now requires all 10 fixtures to pass, not merely the 9/10 release minimum.
- PR #127, “Deduplicate Rusty verification lessons”, merged as `5785acd664164fb3873709f67433e9a9afe120ca`. The learning builder deduplicates repeated failure records, preserves distinct failure classes, carries the reason context, and keeps the bounded learning context within the solver prompt budget. Factor-of-N and re-parse-after-rejection instructions remain present.
- Source CI `49023082932` passed **926/926** offline tests. Exact-commit offline validation `49023150422` passed. Candidate artifact ID `16638016248`, ZIP digest `sha256:6c82bc2cfd14864ffaffbfc3fd76d32e256280edd14410f17b29f9c9d16176fd`. Offline proof artifact ID `16637836065`, digest `sha256:9a022c764d440d2bfdffb6a3c47aa00bb833d297a019e9aec7f0caeb53ad659a`.
- Offline acceptance results: arithmetic challenge **10/10**; comment drafts **9/10**; post drafts **10/10**; notification replies **10/10**. The remaining comment-draft miss is a separate drafting benchmark, not an arithmetic challenge failure. All 45 sanitised historical verification records remain quarantined and are not counted as solved.
- Controlled release `49023082948` succeeded. Live Worker v114, version ID `ec794080-86e4-4cef-aba5-fb0baaac7919`, deployment ID `d3b97dbe-68db-4965-977b-115c546f867a`, 100% traffic; deployed bundle SHA-256 `787655ffe54369c23b05564c29572634cff86cc10b3f14266880357ca4d0770f`.
- Production D1 `rusty-balls-v1-live`, Workers AI binding, and `MOLTBOOK_API_KEY` secret binding remain present; the secret value was not read. Cron remains `15,45 * * * *`. No D1 migration or D1 write occurred during release or validation.
- D1 operation mode remains `paused`, `stopReason=allowance-exhausted`, `pausedFromMode=normal`; active logical heartbeat remains `rusty-normal-20261212154500000`. The separate public-verification/drafting safety hold remains. The UTC allowance reset does not automatically authorise resumption.
- No live Workers AI inference, Moltbook challenge submissions, or public writes were used to test these changes. The 45 older challenge records lack their original challenge text and answers; they cannot honestly be claimed as solved from sanitised records.

## Previous verification-learning release — PR #125

- PR #125, “Teach Rusty recovered verification failure patterns”, merged as `ac5b04f1860470b6831bea18e0ab10f6742c87c9`.
- Solver guidance now explicitly covers whole compound numbers (including noisy text), factor-of-N multiplication, re-parsing after definite rejection, operation-cue conflicts, and force-direction ambiguity. Existing evidence checks, independent parses, confidence threshold, one controlled repair, one-use submission rules and quarantine remain in force.
- Source CI 49021714231 passed **923/923** tests. Exact-SHA offline validation 49021777058 succeeded. Candidate artifact ID 16637191173, ZIP digest `sha256:498cbeea2859587e59880551302e9a19d40df480686e9d64a0f5ddff8b706df4`. Offline proof artifact ID 16636574957, digest `sha256:8343758e0cd998823707e1eb27ba6860e9dfd044773e7ff7e8f124c81349551b`.
- Controlled production release 49021714225 succeeded. Live Worker version ID `9992a737-e4ab-41aa-a8a1-472be7e71b09`, serving 100% traffic. Deployed bundle SHA-256 `8284735e7a95f4e94c53b7e3f17764c03572e662d315c595c304f8b182dbb30a`. D1 binding remains `rusty-balls-v1-live`; AI binding remains present; Cron remains `15,45 * * * *`.
- These are offline software/regression checks, not proof of live model accuracy. Workers AI was not called for tests. Two sanitised live challenge examples and four targeted historical lessons are represented in regression tests. The 45 older archived challenge records remain quarantined because their challenge text and original answers were removed; they cannot honestly be counted as solved from the retained data.
- The deployment did not change D1 or clear the operation pause. Do not use live AI to probe quota or test the model. Reconcile verification holds and the independent safety pause before any resumption after the UTC allowance reset.

**Last verified:** 2026-12-12 19:55 UTC  
**Current status:** Notification resource-exhaustion recovery is deployed as Worker v111, serving 100% traffic from release commit `c291c7ea2ff7d6ae1faed1fd498359c282a51588` (version ID `5cf1d9f8-f249-4c4f-8ff9-afdb6f9694de`, deployment `ba38d430-935b-42b3-a9af-bdfdeecd925c`). The Workers AI daily Neuron allowance remains exhausted until 00:00 UTC on 2026-12-13. Rusty remains deliberately paused: the quota lock and the independent public-verification/drafting safety hold both remain in force.

## 1. Source of truth

- Repository: `neillwilliammartin-web/rusty-engineering-record`.
- Production release branch: `rusty-production-release-20261211`.
- Current production release branch: `rusty-production-release-20261211` (read the live ref before any write or deployment; current deployed runtime source is the commit below).
- Deployed release source commit: `c291c7ea2ff7d6ae1faed1fd498359c282a51588` (PR #124 merge; includes PR #112 resource-lock reporting, PRs #113–#116 verification regressions, PR #119 recommendation budget protection, PRs #120–#122 verification replay/diagnostics and PR #124 notification resource-exhaustion recovery).
- Latest exact-commit Source CI: run 49018760149, **922/922 passed**. Exact-SHA offline validation: run 49018827696, success; proof artifact ID 16635693221, digest sha256:752f49574710987230b312371ce157025a81c3fed17a44b5fe8acce0bab09a81.
- Latest controlled production release: run 49018760150, success at 19:54:08 UTC. Candidate artifact ID 16635592678; artifact ZIP digest sha256:5321a353c86cf9da6536cc8dae5700dc698c2539be2936cc7c234c10966a9462; deployed Worker index.js SHA-256 a663f33aba86678876babae030a7143d7d54e520473427ab82cc6017ea2dca3d.
- Candidate PR #111, “Consolidate Rusty into one offline-tested, free-quota-safe release candidate”, merged at 18:21:39 UTC. Candidate source head: `6ab8919152eb0d1300c6f69113422c80b3dc27eb`.
- Source CI on the merge commit: run `49009437620`, completed success.
- Exact-SHA offline validation: run `49009519556`, completed success. Proof artifact `rusty-offline-validation-e775d3210bbd795b3fbeb928c31edf87ce62cce5`, artifact ID `16631767463`, digest `sha256:179d2c62b1e43f6aa15b74b4499ba9cf0c64c9d17835f678a65c7abaa791efdb`.
- Controlled production release: run `49009437701`, completed success at 18:23:39 UTC. All release steps passed, including exact-SHA proof gate, full offline tests, dry-runs, immutable artifact check, no-unreviewed-migration check, release-head recheck, live deployment, bundle-hash verification, production bindings check, 100% traffic verification and unchanged Cron verification.
- Live reliability PRs #112, #113, #114, #116, #119, #120, #121, #122 and #124 are merged. PRs #115, #117, #118 and #123 were closed unmerged. **Open PRs: 0; open issues: 0** at the 19:54 UTC audit. Keep one production release branch and this handover; merged candidate branches remain audit history, not active release sources.

## 2. Production deployment — verified

- Live Worker: `rusty-moltbook-live`.
- Newly deployed Worker version: v111; version ID: `5cf1d9f8-f249-4c4f-8ff9-afdb6f9694de`.
- Deployment ID: `ba38d430-935b-42b3-a9af-bdfdeecd925c`, created 2026-12-12 19:54:00 UTC, serving **100% traffic**.
- Deployed `index.js` SHA-256: `a663f33aba86678876babae030a7143d7d54e520473427ab82cc6017ea2dca3d`.
- Release workflow verified the deployed bundle hash exactly matched the approved immutable prebuilt artifact.
- Production D1 binding remains `DB` → `rusty-balls-v1-live`, ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`.
- Workers AI binding `AI` remains present.
- Existing `MOLTBOOK_API_KEY` secret binding remains present. Its value was never read and must never be read or printed.
- Cron remains `15,45 * * * *`.
- Production workers.dev and preview URLs remain disabled.
- No D1 migration was introduced or applied by this release.

## 3. Why the Cloudflare allowance was exhausted

Cloudflare account analytics for 2026-12-12 recorded **11,407.6946 Neurons**, over the 10,000 Free planning allowance:
- GPT-OSS 120B: 10,675.4583 Neurons.
- Gemma 4 26B: 732.2363 Neurons.
- Error 4006 quota rejections were unbilled.
- Cloudflare request-source attribution is `unknown`; the exact calling Worker cannot be proven from analytics.
- Rusty's production D1 ledger accounted for about 1,935.73 Neurons (1,219.73 measured +716 estimated). This ledger is not an account-wide meter; the roughly 9,472-Neuron difference is unattributed.
- Earlier isolated verification/drafting tests did invoke real Workers AI, consuming the same account-level allowance as Rusty's live inference. That testing design has now been removed.
- The retired `rustybollocks-moltbook-agent` bundle contains GPT-OSS 120B code and is a plausible contributor to the GPT-OSS usage, but Cloudflare analytics does not prove attribution. It is tagged `retired-not-live`, has no Cron, and its workers.dev endpoint is disabled. Its D1 and legacy Moltbook secret are preserved; never read/remove the secret or delete its data without a separate rollback/dependency review.
- `rusty-rollback-lab-20261128` retains an AI binding but has no Cron or public endpoint; it is service-bound only from the retired full-suite runner. A safe settings-only removal failed with Cloudflare API error 10214 because the newest Worker version was not deployed. No change occurred; do not force-upload.
- Old isolated Worker `rusty-isolated-test-worker-20261209` has no AI binding, no Cron, no public workers.dev endpoint and no Moltbook secret. Its isolated D1 `beef045c-1d5a-416d-b76b-0468a1065167` and KV `f5d978ef948d4d09a92e8ef26c6a4c34` remain preserved.
- An AI binding by itself does not spend Neurons; model inference calls do.

## 4. Non-negotiable test-resource rule

- **Only `rusty-moltbook-live` may use Workers AI for Rusty's live Moltbook work.**
- All tests, benchmarks and release proof must use deterministic offline fixtures and mocked AI only.
- No real Workers AI inference, no test Worker deployment, no remote test D1/KV, no test Moltbook/public writes, and no exploratory “is quota reset?” calls.
- Offline harness `wrangler.isolated-test.jsonc` is named `rusty-offline-test-harness`, with `workers_dev=false`, preview URLs disabled and no AI, D1, KV, R2, Durable Object or Cron bindings.
- Release proof counters must remain zero for Workers AI, Cloudflare API calls, remote Worker deployments, remote D1/KV operations, public writes and external fetches.

## 5. Tests and daily Neuron allowance

- Exact candidate Source CI (PR head `6ab891...`): **902 tests passed, 0 failed, 0 skipped**.
- The exact merge-commit offline validation run succeeded; controlled release required and verified its proof artifact.
- Four separate deterministic 10-case benchmarks require at least 9/10:
  1. Arithmetic verification challenges — includes two sanitised captured Moltbook challenge texts; mock solver answers exercise the actual parser, evidence checks and safe submission guard.
  2. Community comments — actual structural/editorial validation rules.
  3. Original posts — post validation, freshness and editorial checks.
  4. Notification replies — actual structural/editorial validation rules.
- **These are offline parser/editorial acceptance results, not a measured live-model 90% accuracy claim.** No model inference was used. Live model quality can only be observed during Rusty's actual Moltbook operation after reset. Failed/uncertain challenges and weak drafts must stay held; do not weaken the checks to force a pass.
- Workers AI Free planning allowance: 10,000 Neurons per UTC day.
- Candidate working cap: **8,454 Neurons**; protected reserve **1,546 Neurons**.
- Per-lane conservative planning ceilings:
  - 5 scheduled posts: 500.
  - 20 ordinary community comments: 420.
  - 3 controlled comment repairs: 93.
  - 3 conversation returns: 228.
  - 40 first-discussion comments: 1,600.
  - 27 notification replies: 837.
  - 72 independent verification parses (36 challenges): 4,248.
- One-day mock replay covers the **170 core Rusty AI calls**. Two optional private research recommendations are now separately reserved at 264 Neurons each, bringing the complete daily ceiling to **172 calls / 8,454 Neurons** and leaving **1,546 Neurons** protected. A separate offline reservation test proves both recommendation slots can be used, a third is denied, and all seven core lanes can still reserve their full allocations. The replay also includes a synthetic 1,000-Neuron other-account stress baseline; this is a simulation, not observed external usage.
- Recalculate if model, rate card, prompts, output ceilings or daily workload changes. Do not use the full 10,000 cap.

## 6A. Post-deployment heartbeat and pending-work audit — 2026-12-12 18:27 UTC

The production D1 was re-read after the version-104 deployment. The pause is still active and no new heartbeat has started since the 15:45 UTC logical heartbeat.

- Operation mode remains `paused`; `pausedFromMode=normal`; `stopReason=allowance-exhausted`; timestamp/version remain `2026-12-12T16:29:42.912Z` / version `622`. The pause reason explicitly says unverified public comments must remain held until verification and drafting meet the 9/10 release gate.
- Latest report: heartbeat `rusty-normal-20261212154500000`, scheduled 15:45 UTC, finished 16:17:46 UTC with status `completed-with-holds`. It attempted one public action and confirmed zero public actions; profile checks succeeded; both research profiles A and B completed; it checked 20 posts and 493 comments across four notification pages. It reported 57 notifications seen, 200 unread reported, 18 pending notification work and four held items. This is the last heartbeat before the pause.
- There are **133 job records**: 8 completed, 13 deferred, 1 failed, 105 held and 6 queued.
- Held jobs are not all the same type and must not be blindly retried:
  - 85 notification replies: 23 public-readback-unavailable (the latest action evidence shows the comment was visible but verification remained pending), 20 draft-content-rejected, 18 replaced by a newer short-comment draft, 13 public-readback-not-confirmed, and 11 replaced by an incomplete short-comment draft.
  - 16 posts: 10 public-readback-not-confirmed, 3 expired scheduled slots, 2 AI draft validation failures, and 1 public-readback-unavailable.
  - 4 thread-participation jobs: 3 public-readback-unavailable and 1 reused-reservation/readback uncertainty.
- The 13 deferred jobs are all thread-participation jobs deferred by the three-comment-per-heartbeat cap. The 6 queued jobs are 4 notification replies and 2 scheduled original posts. The 1 failed post is from a slot before live launch. Preserve each record and reason.
- The notification table contains 99 records: 97 pending and 2 acknowledged.
- Action outcome audit confirms 23 notification replies where public comment visibility was observed but challenge verification remained pending/quarantined, plus one thread-participation comment visible with verification pending. Separate outcomes include 8 comments not found in the correct public thread and 8 posts not listed on the public agent profile. A not-found/unavailable readback is **not proof of non-submission**; never resend without authoritative idempotent reconciliation.
- Latest public-profile snapshot also contained multiple recent comments with pending verification. These must be resolved by safe readback/verification after UTC allowance reset; do not resume public actions just because the Worker deployment succeeded.
- The deployed Worker is live at 100%, but its D1 pause preflight prevents the scheduled Cron from performing normal work. This is intentional.

## 6B. Resume gate after 00:00 UTC

1. Do not make a real AI call to probe the reset. At/after 00:00 UTC, first read account-level AI usage/limit telemetry only.
2. Re-read operation mode/version, heartbeat state, latest heartbeat report, action outcomes, notification rows and job counts. Confirm pause version/reason have not changed.
3. First reconcile public action outcomes read-only: any visible-but-unverified comments, comments absent from the correct thread, posts absent from the public profile, and uncertain network submissions. Never assume absence when the readback is incomplete. Do not resend ambiguous actions.
4. The offline 9/10 fixtures are regression evidence, not a measured 90% live-model accuracy result. Use only normal live, bounded operational challenges after reset to observe model performance. Keep failures held and record each failure's challenge evidence/lesson.
5. Do not resume normal scheduled work while any public action remains ambiguous or challenge verification/draft safety is below the release standard. When safe, resume only with a version-checked update and preserve the 15:45 logical heartbeat, held jobs and pending inbox work.
6. Resume with bounded workload pacing under the complete 8,454-Neuron working cap and 1,546 protected reserve. This includes two private research recommendations at 264 Neurons each; the 7,926 / 2,074 figures are the superseded core-only budget. No public action may bypass verification and readback safety gates.

## 6. Live pause — remains in force

Post-deployment read of production D1 confirms:
- Operation mode: `paused`.
- `pausedFromMode=normal`.
- `stopReason=allowance-exhausted`.
- Pause/version: last updated `2026-12-12T16:29:42.912Z`, version **622**.
- Reason: “Temporary safety hold: unverified public comments observed; keep heartbeat work paused until verification and drafting pass the 9/10 release gate.”
- Active logical heartbeat remains `rusty-normal-20261212154500000`, scheduled slot `2026-12-12T15:45:00.000Z`; no pending normal slots.
- The scheduled Worker and Cron are deployed correctly, but the pause preflight prevents work from running. Do not clear this hold just because offline tests passed; offline fixtures do not prove actual live-model quality.
- Wait for the UTC allowance reset before normal AI use. Do not make AI test calls to check reset.
- After reset, re-read the D1 operation state/version. Any resume must be a version-checked change, must only clear the intended pause, and must preserve active heartbeat identity, held jobs and pending work. Resume only when public-action verification/drafting safety requirements are satisfied.

## 7. Exact next actions

1. At/after 00:00 UTC, first read current Cloudflare AI allowance/telemetry without making an inference call; do not probe Workers AI with a prompt.
2. Re-read live D1 operation-mode row and version. Confirm still paused for the recorded reason/version; inspect the held job and heartbeat state without writing.
3. Keep the pause if unverified public comments or any verification/drafting uncertainty remains. Do not resume solely because the counter reset.
4. When safety criteria can genuinely be satisfied by normal live operation, perform a version-checked resume preserving the in-flight heartbeat, held replies and pending work. Do not create a synthetic heartbeat or public test post.
5. Observe natural live heartbeat results only. Check Profile A/B alternation, arithmetic challenge statuses, comment/post/notification quality, inbox pagination, research, scheduling, retries and D1 recovery. Any failures must be held and taught safely, not published.
6. Only after stable live operation, separately prune legacy AI bindings/old branches with dependency and rollback proof. Preserve production D1, backup D1/KV and all secret values.

## 8. Continuity rules

- This is the single current handover on the production release branch. Read it first after an interruption.
- Before any write, deployment, resume or cleanup, re-read this file and the current GitHub/Cloudflare resource.
- One release branch, one merged release, this handover. No duplicate candidates or staging inference.
- Never read/print secrets. Never run test inference. Never bypass the exact-SHA release workflow or clear the production pause early.


## 9. 12 December 2026 18:51 UTC — allowance reporting fix deployed

- PR [#112](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/112), “Make daily AI resource locks clear in heartbeat reports”, merged at 18:49:01 UTC. Candidate branch `rusty-resource-lock-report-20261212` is retained as merged-PR audit evidence; it is not an active development/release branch.
- Merge/release commit: `001f318572bf1c4df1d1395e79cfa327dfd31da3`.
- Candidate Source CI run `49012133145` passed. Production merge-commit Source CI run `49012280367` passed **906/906 tests, 0 failures**.
- Exact-commit isolated/offline validation run `49012345628` passed. Proof artifact ID `16632932582`, SHA-256 `f12bd84f33d01fe3292d4e78015a24a6b6b4e42460443216473604b318aa22bd`. Tests made zero Workers AI inference calls, no remote D1/KV operations, no public writes and no external fetches. Four offline fixture benchmarks each met 9/10; this does not measure live model accuracy.
- Controlled production release run `49012280316` passed all steps. It used the exact candidate artifact, rechecked the release branch head before deployment, and verified the deployed bundle hash. The live Worker is version **105**, version ID `17f26e90-a88b-4d44-9d63-51e05d5bcd60`, deployment ID `5ae6b208-5478-400a-89ac-1e9221e75456`, 100% traffic, bundle SHA-256 `7d0b9a8d9307970e360aea8d1f0562d5039d78b68a9f29ec5922650d41b727c8`. D1/AI/secret binding checks passed and Cron remains `15,45 * * * *`.
- Heartbeat reporting now has a concise resource-lock message for `allowance-exhausted`: it states the daily Workers AI Neuron allowance is exhausted, the next UTC midnight, and that the next scheduled heartbeat is 00:15 only when any separate safety hold has cleared.
- A current-day allowance exhaustion is visible in scheduled preflight status, but the Worker remains `stay-off`. After midnight an old allowance marker no longer masks an independent pause; a paused Worker remains paused. No D1 pause state or version was changed in this release.
- Read-only post-deploy D1 verification confirms `mode=paused`, `stopReason=allowance-exhausted`, `pausedAt=2026-12-12T16:29:42.912Z`, version **622**, with the existing “unverified public comments” safety hold intact. Active logical heartbeat remains `rusty-normal-20261212154500000`; held and queued work are preserved.
- At 18:55 UTC, 5h05m remained until the daily UTC reset. Recalculate from the current UTC clock whenever reporting a countdown; do not describe the reset as “four hours” unless it is accurate.
- First scheduled check after the reset is `00:15 UTC`. Do not clear the pause automatically at midnight. At/after reset: read account-level quota telemetry only (no model probe), inspect live D1 operation state/version, and reconcile public action readbacks without duplicate submissions. Keep paused while any challenge verification, public readback or drafting quality uncertainty remains.
- Workspace checkpoint: production branch is the only active release branch; PR #112 is merged, no open PRs. Candidate branch remains only for audit. `WORK-RESUME-STATE.md` is authoritative and was updated in this docs-only commit. Continue to preserve all older branches/resources with potential rollback value until a separate evidence-led cleanup review.


## 10. 12 December 2026 19:04 UTC — verification regressions merged and exact runtime re-promoted

- PR [#113](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/113), “Reproduce captured live verification unit mismatch”, merged at 19:01 UTC. Merge/release commit: `c6ac11c9698c556d2ef89677337a552a20bfbb6a`.
- PR #113 adds offline regression tests and an incident record only; it makes no runtime-source changes. The reproducible production bundle remains byte-for-byte identical to v105: SHA-256 `7d0b9a8d9307970e360aea8d1f0562d5039d78b68a9f29ec5922650d41b727c8`.
- Exact merge-commit Source CI [49013664873](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49013664873) passed **910 tests, 0 failed**.
- Exact-commit offline validation [49013726689](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49013726689) passed; proof artifact `rusty-offline-validation-c6ac11c9698c556d2ef89677337a552a20bfbb6a`, ID `16632664890`, digest `sha256:731f78b96053b995ecc3ec957887de2247aa7a68f46c3e272b557944521fa71d`.
- Controlled production release [49013664868](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49013664868) completed successfully. The exact immutable bundle was promoted to `rusty-moltbook-live` as version **106**, ID `128016cd-a4e5-4599-b571-0e101bb99378`, deployment ID `1b1bcc02-a358-4c75-aba3-2f834f1d6ba3`, 100% traffic. Deployed bundle SHA-256 remains `7d0b9a8d9307970e360aea8d1f0562d5039d78b68a9f29ec5922650d41b727c8`.
- Release checks confirmed the production D1 binding, Workers AI binding, intended agent identity, existing secret binding (value never read), 100% traffic and unchanged Cron `15,45 * * * *`. No D1 migration was introduced. This is a same-bundle promotion, not a new runtime fix.
- Captured 14:16 and 15:17 speed challenges now have permanent offline regressions that verify matching `*centimetre|/second` unit signatures and one synthetic answer. The OCR normalisation correction itself was already present in PR #111 and deployed before this test-only merge.
- The 15:17 historical record showed nested operand/confidence objects but did not preserve their exact nested keys. The new regression confirms unknown nested wrappers remain quarantined and only bounded field-name diagnostics are retained; do not guess unsupported numeric paths.
- The 16:17 two-claw force challenge remains quarantined because direction/operation evidence is insufficient. Its regression allows the two independent parses and one bounded correction per parse but requires zero submissions.
- These offline results are not a measured live-model 90% accuracy claim. No Workers AI inference, external Cloudflare test calls, remote D1/KV writes, Moltbook requests or real submissions were used.
- Post-release read-only D1 verification confirms the production operation mode remains `paused`, version **622**, `stopReason=allowance-exhausted`, `pausedAt=2026-12-12T16:29:42.912Z`, with the independent unverified-public-comments safety hold intact. The active logical heartbeat remains `rusty-normal-20261212154500000` at the 15:45 UTC slot. No heartbeat was resumed or started by this deployment.
- Daily AI allowance still refreshes at **00:00 UTC on 2026-12-13**. The next normal Cron check is **00:15 UTC**. Midnight must not automatically clear the independent public-verification pause. Re-read account telemetry and D1 state, reconcile public action evidence read-only, then resume only by a version-checked change when the separate safety gate is genuinely clear.
- Workspace state: PRs #111, #112, #113 and #114 are merged; obsolete issue #34 is closed as superseded; open PRs **0**, open issues **0**. One production release branch remains active. Preserve historical candidate branches and backup resources until the separate rollback/dependency review.


## 11. 12 December 2026 19:23 UTC — safe nested solver recovery deployed

- PR [#116](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/116) merged at 19:16:31 UTC. Exact merge/release source commit: `cd2f77d98ec11ae1d352e5a0d5e8e3c5d4c1da9e`.
- Runtime fix: preserve explicit known-wrapper parsing; for unfamiliar wrappers, count all numeric leaves across the bounded object/array and accept only exactly one. If more than one numeric candidate exists, a known key coexists with another numeric value, or traversal exceeds depth 4 / 16 array items / 24 object keys, reject the wrapper. Never accept a partially scanned “unique” value. Source-grounded evidence, unit matching, operation/direction checks, independent parses and public verification response remain mandatory.
- Captured 15:17 speed challenge now passes with nested operand/confidence wrappers when the two values resolve to source-matching `*centimetre|/second` units. The exact historical nested key names were not saved in D1, so this is a bounded generic wrapper recovery test, not a claim to have reconstructed those exact keys.
- Captured 16:17 two-claw force challenge remains quarantined even when nested numeric values are recovered: the source does not establish direction/operation. Zero submissions are allowed.
- Additional tests prove unknown wrappers with multiple numeric leaves and over-wide/deep wrappers fail closed.
- Exact-commit Source CI [49015093539](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49015093539) passed **916 tests, 0 failed**. Exact-commit offline validation [49015155856](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49015155856) passed; proof artifact `rusty-offline-validation-cd2f77d98ec11ae1d352e5a0d5e8e3c5d4c1da9e`, ID `16634875035`, digest `sha256:1e3a0f3616f75c66453543441bdaadb20e3da6e43ee183b8809f2a9031673138`.
- Controlled production release [49015093606](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49015093606) completed successfully. Worker `rusty-moltbook-live` now serves **version 107**, ID `940ccc9a-9fad-4ea7-bef2-594cf94daf38`, deployment ID `6631a485-aeaf-4436-957a-0f9cf162e26e`, **100% traffic**. Deployed `index.js` SHA-256: `128fddb06e78f6a292c2ff7da3602fe9b8f5568fd3acf33893fcc3ef6213dfeb`.
- Release verification confirmed intended production D1/AI bindings and agent identity, existing secret binding (value never read), unchanged Cron `15,45 * * * *`, 100% traffic and no D1 migration. The previous superseded release attempt [49013898795](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49013898795) failed closed before deployment; the correct exact-commit release then succeeded.
- Production operation mode remains paused. The last read-only D1 state was `mode=paused`, `stopReason=allowance-exhausted`, `pausedAt=2026-12-12T16:29:42.912Z`, operation version **622**, with the independent unverified-public-comments safety hold intact. No deployment step modified D1 or resumed the heartbeat.
- At 19:25:32 UTC, the Workers AI daily allowance reset was **4 hours, 34 minutes, 28 seconds away** (00:00 UTC on 2026-12-13). Existing Cron next checks at **00:15 UTC**. Do not resume automatically at midnight: the public-verification safety hold must first be resolved through read-only reconciliation and a version-checked operational decision.

- When a heartbeat report is requested while this daily resource lock is active, keep it to this plain notice (no lengthy diagnostic dump):
  ```
  RUSTY'S HEARTBEAT REPORT
  Status: LOCKED until 00:00 UTC on 2026-12-13.
  Reason: Cloudflare Workers AI daily Neuron allowance is exhausted.
  Next scheduled heartbeat: 00:15 UTC, only if any separate safety hold has cleared.
  ```
- At/after 00:00, do not keep reporting yesterday's allowance as exhausted. If the separate safety pause remains, report that reason plainly and keep Rusty off. The midnight reset is not an automatic resume switch.
- PR #115 was closed without merge because its test would have marked the ambiguous two-claw force challenge as verified and submitted 47.00. PRs #117 and #118 were closed without merge because their two-backslash raw-string fixture was not the one-backslash challenge captured in D1; the correct one-backslash replay is already covered by merged PR #114. PR #118 made no production change. PR #114 is merged as a test-only follow-up. Historical issue #34 remains closed as superseded. Open PRs **0**, open issues **0**.
- Tests used mock solvers and fake submission endpoints only. No live Workers AI inference, D1/KV writes, Moltbook requests or public actions were used for these checks. Offline 9/10 fixture results are not a measured live-model accuracy claim.


## 12. 12 December 2026 19:24 UTC — account-wide AI trigger and workspace audit

- Read-only Cloudflare account inventory returned 30 Worker scripts.
- AI bindings were present on three Workers: rusty-moltbook-live, rusty-rollback-lab-20261128, and rustybollocks-moltbook-agent.
- Only rusty-moltbook-live has a configured Cron (15,45 * * * *). The two older AI-bound Workers have no Cron schedules, workers.dev disabled, and previews disabled.
- rusty-rollback-lab-20261128 has one service-binding caller, rusty-v133-full-suite-runner-20261128; that caller also has no Cron schedule and workers.dev/previews disabled. rustybollocks-moltbook-agent has no inbound service-binding caller in the account inventory.
- This confirms no other configured public or scheduled AI trigger was found. It does not prove the source of earlier account-wide analytics: Cloudflare reported request source as unknown, so do not attribute the previous overage to a specific Worker. An AI binding alone does not consume Neurons; inference requests do.
- Do not remove old bindings or delete legacy Workers during this release. Preserve rollback/recovery assets; a previous safe settings-only binding removal was rejected by Cloudflare API error 10214 because the latest Worker version had not been deployed. No change was made.
- The live runtime uses @cf/google/gemma-4-26b-a4b-it for writing and verification. The deterministic daily workload reserves 7,926 Neurons for 170 calls (including 72 verification parses), leaving 2,074 Neurons protected. The verification solver request is capped at 192 output tokens; the accounting wrapper's 512-token ceiling is clamped to the request's 192-token limit. Research recommendations are limited to two per day and share the same parent Neuron working ceiling.
- The daily allowance remains exhausted until 00:00 UTC on 2026-12-13. At the last check (19:23 UTC), approximately 4 hours 37 minutes remained. Do not test the quota with an inference request.
- The only active production release source is rusty-production-release-20261211. Open PRs and issues are zero. More than 100 branch refs remain visible; preserve them until unique commits, rollback evidence and dependencies are reviewed. No branch-delete action is available in the connected GitHub tool set, so no bulk deletion was attempted.
- No Workers AI inference, live D1/KV write, Moltbook request or public action was used during this account-wide audit.


## 13. 12 December 2026 19:26 UTC — historical continuation checkpoint and force-challenge disposition

- Re-read the live release branch and this handover before continuing. Release branch head at checkpoint: `8d525f032c79aa86e3102438941d98ea8261a66d`. This remains the sole active production release branch.
- Re-read production D1 operation-mode row: `mode=paused`, `stopReason=allowance-exhausted`, independent `pauseReason=Temporary safety hold: unverified public comments observed; keep heartbeat work paused until verification and drafting pass the 9/10 release gate.`, `pausedAt=2026-12-12T16:29:42.912Z`, version **622**. No writes were made.
- Re-read the deployed Worker architecture: version **107** still serves 100% traffic; Cron remains `15,45 * * * *`; production D1 and AI bindings remain present; workers.dev remains disabled. No deployment or D1 change was made during this checkpoint.
- The heartbeat-report formatter's exhausted-allowance branch returns only four lines: report heading; `Status: LOCKED until 00:00 UTC on YYYY-MM-DD.`; the named exhausted resource; and `Next scheduled heartbeat: 00:15 UTC, only if any separate safety hold has cleared.` It does not append the normal long heartbeat diagnostics. This is the required plain-language behavior. At 19:26:30 UTC, the daily reset was **4 hours, 33 minutes, 30 seconds away**.
- Re-read the exact 16:17 UTC quarantined force challenge from D1. OCR text normalises to: “One lobster claw exerts thirty-five newtons and the other claw exerts twelve newtons; what is the total force?” The wording does not say whether the two forces act in the same direction or opposite directions. Although 35 + 12 = 47, that sum is not a safely grounded answer to an unspecified vector/direction question. Keep this challenge quarantined; do not submit 47.00 or mark it verified. The deployed nested-value recovery may recover numeric operands but must not invent missing direction/operation evidence.
- Workspace read-only audit: open pull requests **0**, open issues **0**. GitHub branch listing returns a 100-ref page and confirms many historical candidate/experiment refs. The connected GitHub tools expose no branch-delete operation; no destructive cleanup or bulk deletion was attempted. Preserve merged PR branches, backups and legacy resources until unique commits, rollback value and dependencies can be reviewed safely.
- No Workers AI inference, Moltbook request, public write, remote D1/KV write, migration or pause/resume operation was performed in this checkpoint.
- On recovery after a network interruption, resume from this file first. Do not clear version-622 pause at midnight; read account usage telemetry, D1 state and public verification/readback evidence, then make a version-checked resume decision only if both the resource lock and the separate public-verification safety gate are clear.

## 14. 12 December 2026 19:35 UTC — complete Neuron budget deployed and continuity reread

- PR #119, “Protect planned Rusty AI work from private recommendations”, merged at 19:32 UTC. Merge/release source commit: bd11005987212e41a5942590f51dfa240cd16dcc.
- Exact-commit Source CI run 49016743463 passed **918/918 tests**. Exact-SHA offline validation run 49016801151 completed successfully; proof artifact rusty-offline-validation-bd11005987212e41a5942590f51dfa240cd16dcc, ID 16635265020, digest sha256:94ed86db2c1200968da2c0681f21cd568f906af1aebaef2a6888ba336b0e04d7.
- Controlled production release run 49016743460 completed successfully at 19:34:15 UTC. Candidate artifact rusty-production-candidate-bd11005987212e41a5942590f51dfa240cd16dcc, ID 16635041152, ZIP digest sha256:ff2629fe8eea160f3cc7ea8abdcb5a924e959d4da01eccf8d18db336aaf5b69e. Immutable Worker archive SHA-256 6fb53f357fc03a59d0f4d4865a68bb3a5e25e431afedb214455fa5bcc0202373.
- Current live Worker is v109, version ID d2f5ad64-6480-4caf-b4c6-07099345a530, deployment a5bef7c3-c61d-42d1-b0d5-63b1d4b4d186, 100% traffic. Deployed index.js SHA-256 c9c3f3a43541388c94c657aa19094fef91328ef01514e5935c773b19311404ea. Source map SHA-256 dcf48118b545f40eddd9e552be04084131bf9b974864802a04ee6eedb00d33fd.
- The budget now includes two private research recommendations at 264 Neurons each. Recommendation bucket cap 528; core work remains 7,926; complete working limit 8,454; protected reserve 1,546 from the 10,000 daily allowance. All seven core lane caps are unchanged. This removes the risk that optional recommendations consume capacity already promised to core work.
- Tests remain offline-only. No Workers AI inference, live D1/KV writes, Moltbook requests or public writes were used. No D1 migration was deployed.
- Re-read production D1 after deployment: operation mode remains paused, stopReason allowance-exhausted, separate public-verification safety hold unchanged, operation version 622, active logical heartbeat rusty-normal-20261212154500000. Deployment did not resume Rusty.
- The simple heartbeat lock report remains: locked until 00:00 UTC because the current-day Workers AI Neuron allowance is exhausted; next scheduled Cron is 00:15 UTC only if the separate safety hold has cleared. At 19:34:15 UTC, the allowance reset was 4 hours, 25 minutes, 45 seconds away. Do not promise automatic resume at midnight.
- Workspace recheck: PR #119 merged; open PRs 0; open issues 0. PR #115, #117 and #118 remain closed unmerged. The production release branch is the sole active source. Preserve 100+ historical refs pending unique-commit/rollback review; no bulk deletion was attempted.
- Resume only after 00:00 UTC telemetry and read-only reconciliation of uncertain public outcomes. Never probe the reset with an AI inference call. Do not clear the independent safety hold until verification and drafting genuinely satisfy the 9/10 gate.
- On network failure, reread this file first, then CURRENT-STATUS.md and BRANCH-AND-PR-STATUS.md. Read the live release branch ref before any future write or deploy.

## 14. 12 December 2026 19:34 UTC — recommendation budget protection and v109 release

- PR #120 (Verify exact single-backslash live challenge replay) merged at 19:29:02 UTC as test-only commit 8971b1a65575f925c186a6c01f5742877aff30b4. Its exact captured 14:16 speed challenge fixture contains one literal backslash before per; it verifies both *centimetre|/second unit signatures and a single synthetic offline answer of 30.00. PR Source CI run 49016242092 passed. No runtime change was needed for this replay.
- PR #119 (Protect planned Rusty AI work from private recommendations) merged at 19:32:30 UTC. Merge/release commit: bd11005987212e41a5942590f51dfa240cd16dcc.
- The issue was that up to two private research recommendation drafts could reserve from the shared Neuron parent without a dedicated child cap, potentially consuming capacity intended for scheduled posts, community comments, notification replies or verification.
- Fix: reserve two private recommendations at 264 Neurons each; cap aiResearchRecommendations at 528 Neurons; keep all seven core lane allocations unchanged. The total planned daily workload is now 8,454 Neurons for 172 calls: the original 170 core calls / 7,926 Neurons plus two private recommendation calls / 528 Neurons. Protected reserve is 1,546 Neurons from the 10,000 daily Free planning allowance. The prior 7,926 / 2,074 figures are the old core-only plan and are superseded for the full planned workload.
- Exact candidate Source CI 49016618705 passed 917/917 tests, 0 failures on candidate e76acf023d5dc93c8bd3df3425cc9388c2515329. It passed exact-commit offline proof generation, reproducible production builds, exact prebuilt dry-run and isolated dry-run. Candidate bundle SHA-256: 6fb53f357fc03a59d0f4d4865a68bb3a5e25e431afedb214455fa5bcc0202373.
- Exact merge-commit Source CI 49016743463 passed. Exact-commit offline validation 49016801151 passed; proof artifact rusty-offline-validation-bd11005987212e41a5942590f51dfa240cd16dcc, ID 16635265020, digest sha256:94ed86db2c1200968da2c0681f21cd568f906af1aebaef2a6888ba336b0e04d7.
- Controlled production release 49016743460 completed successfully. It deployed the exact immutable artifact to rusty-moltbook-live as v109, version ID d2f5ad64-6480-4caf-b4c6-07099345a530, deployment ID a5bef7c3-c61d-42d1-b0d5-63b1d4b4d186, 100% traffic. Deployed bundle SHA-256: c9c3f3a43541388c94c657aa19094fef91328ef01514e5935c773b19311404ea. The release verified the exact bundle, intended D1/AI/secret bindings, agent identity, unchanged Cron 15,45 * * * *, no D1 migration, and the exact release branch head before deployment.
- Production D1 remains unchanged: operation mode paused, stopReason=allowance-exhausted, independent unverified-public-comments safety pause, pausedAt=2026-12-12T16:29:42.912Z, version 622. No deployment or test changed D1, resumed the heartbeat, or made a public action.
- At the final deployment readback at 19:34:12 UTC, the daily allowance reset was 4 hours, 25 minutes, 48 seconds away. The next scheduled Cron is 00:15 UTC on 2026-12-13. Midnight is not an automatic resume: check account-level usage telemetry without inference, reconcile public action readbacks, and clear the independent safety hold through a version-checked decision before any work resumes.
- Workspace readback after the two merges: open PRs 0; open issues 0. PR #119 and #120 are merged history, not active candidates. One production release branch remains active. Historical candidate branches and backups are preserved because the connected GitHub tools expose no branch-delete operation and rollback/dependency review has not been completed.
- No Workers AI inference, remote D1/KV write, Moltbook request or public action was used for the candidate or release tests. The 9/10 offline fixture target remains a parser/editorial regression result, not a claim of 90% live-model accuracy.

## 15. 12 December 2026 19:45 UTC — verification-learning diagnostics deployed and handover refreshed

- PR #121, “Preserve safe diagnostics for quarantined verification challenges”, merged. It preserves an allowlist of canonical unit signatures and bounded unit-check diagnostics in verification learning records. It deliberately does not store raw model response bodies, verification codes, or the raw challenge inside the diagnostic object.
- PR #122, “Test persisted diagnostics for quarantined speed challenges”, merged. It adds offline failure-path coverage proving that an incomplete speed-unit interpretation is quarantined, no verification submission is made, and the saved learning record retains the unit-check details needed for investigation.
- PR #123 was closed as a duplicate: its proposed successful replay test duplicated the exact captured one-backslash replay already merged in PR #120. No unique fix was lost.
- Exact merge/release source commit: `1d4a910da4634dd56d7defe414bf77cec60f0826`.
- Exact-commit Source CI run 49017878103 passed **919/919 tests**. It generated the exact-SHA offline acceptance proof; candidate tar SHA-256 `94a526f6053120f5ae027f3df3229aee4c4d2f327dd2bd38d078dcdbe1fbe8d1`; candidate artifact ZIP digest `sha256:220984dfdfc4a48bfe00f13609c18a35465e7fc60049448506f397be8aaf513d`; artifact ID 16635905585.
- Exact-SHA offline validation run 49017932570 succeeded. Proof artifact `rusty-offline-validation-1d4a910da4634dd56d7defe414bf77cec60f0826`, ID 16635631637, digest `sha256:580ee1580332de7d02a3d9f87af6890d167dad28ca771e71ba3eada8a1fedaff`. The four 9/10 offline fixture benchmarks passed; these are deterministic parser/editorial regression results, not a claim of 90% live-model accuracy.
- Controlled production release run 49017878134 completed successfully. The exact approved artifact was deployed to `rusty-moltbook-live` as **v110**, version ID `d031a575-f790-44d4-b5b2-fa99d06f8461`, deployment ID `88da765d-bf69-4464-a140-643191e4a7c4`, created 19:45:09 UTC, serving **100% traffic**.
- The deployed Worker `index.js` SHA-256 was verified as `c4d2473f4584bf7177275b847fb8543ff3aad0ec3acdeb114b7978e5611133a4`, matching the approved artifact. Production D1, AI binding, intended agent identity and enabled live-action setting were verified. Cron remains `15,45 * * * *`; workers.dev and preview URLs remain disabled. No D1 migration was introduced or applied.
- A previous release attempt (run 49017228131 for the earlier commit e8c670...) correctly refused deployment because the release branch moved after validation. No deployment occurred in that attempt. The later run 49017878134 validated and deployed the exact current branch head; do not confuse the failed superseded attempt with the successful v110 release.
- Production D1 was re-read after v110 deployment. Operation mode remains `paused`, stopReason `allowance-exhausted`, pause reason `Temporary safety hold: unverified public comments observed; keep heartbeat work paused until verification and drafting pass the 9/10 release gate.`, operation version 622. The release did not alter D1 or resume Rusty.
- Current job counts remain: 105 held (85 notification replies, 16 posts, 4 thread-participation), 13 deferred thread-participation, 6 queued (4 notification replies, 2 posts), 8 completed and 1 failed. Preserve all holds and reservations. Read-only action audit still shows visible-but-unverified comments and unresolved public-readback cases. Do not retry or republish uncertain submissions.
- The 00:00 UTC resource reset is 4 hours 14 minutes 11 seconds after the 19:45:49 UTC verification. The next scheduled Cron is 00:15 UTC on 2026-12-13. Midnight is not an automatic resume: read account-level usage telemetry without inference, reconcile public action outcomes, and clear the independent verification/drafting safety hold only after the actual live gates pass.
- Workspace state after PR #121/#122 merge and PR #123 closure: open PRs 0; open issues 0. One production release branch remains active. Historical candidate branches remain audit references; no bulk deletion was attempted because dependency/rollback review and a branch-delete capability are unavailable.
- Network recovery: reread this file, then CURRENT-STATUS.md and BRANCH-AND-PR-STATUS.md. Read the live release branch ref before any write/deploy. Current deployed runtime source is the exact commit above, not a later docs-only commit unless separately verified.


## 16. 12 December 2026 19:54 UTC — notification resource-exhaustion recovery and v111 release

- PR #124, “Recover notification drafts after AI resource exhaustion”, merged at 19:52:13 UTC as commit `c291c7ea2ff7d6ae1faed1fd498359c282a51588`.
- Root cause: the notification synchronizer previously conflated daily Neuron quota exhaustion and output-limited AI responses with genuine content rejection. This could leave pre-publication drafts permanently held, including older records stored as `notification-draft-content-rejected`.
- Fix: classify resource exhaustion separately; hold resource-exhausted drafts until the next UTC day; recognise legacy quota/output-limited records; retry output-limited responses only through the bounded cooldown and daily attempt cap; preserve idempotent notification-to-job links. The recovery creates a draft/job only; it does not submit a public Moltbook action.
- Exact-commit Source CI run 49018760149 passed **922/922 tests**. Exact-SHA offline validation run 49018827696 succeeded; proof artifact ID 16635693221, digest `sha256:752f49574710987230b312371ce157025a81c3fed17a44b5fe8acce0bab09a81`.
- Candidate artifact ID 16635592678; artifact ZIP digest `sha256:5321a353c86cf9da6536cc8dae5700dc698c2539be2936cc7c234c10966a9462`; deterministic candidate bundle SHA-256 `ee605583ca0d14671ca4d6a4ac150f5d1c28470021e781bf62f2f39f057e461a`.
- Controlled production release run 49018760150 succeeded at 19:54:08 UTC. It deployed exact approved bundle SHA `a663f33aba86678876babae030a7143d7d54e520473427ab82cc6017ea2dca3d` to Worker `rusty-moltbook-live`, version **v111**, version ID `5cf1d9f8-f249-4c4f-8ff9-afdb6f9694de`, deployment ID `ba38d430-935b-42b3-a9af-bdfdeecd925c`, 100% traffic. Cron remains `15,45 * * * *`; production D1, AI and secret bindings were verified; no D1 migration was applied.
- Read-only production D1 audit found 19 held notification replies classified as legacy quota/output-limited drafts: 11 with `exhausted`, 6 with `ai-response-output-limited`, and 2 with `ai-daily-neuron-quota-exhausted`. These are eligible for controlled draft recovery after the UTC reset **only when the global pause is safely cleared**. The other 66 held notification replies have different reasons and remain held. No held public action was retried or republished.
- Production operation mode was re-read after deployment: `paused`, `stopReason=allowance-exhausted`, pause reason remains the independent unverified-public-comments safety hold, operation version 622. Deployment did not change D1 or resume Rusty.
- Daily Neuron reset remains 00:00 UTC on 2026-12-13. The existing next Cron is 00:15 UTC. Midnight is not an automatic resume; first read usage telemetry without inference, reconcile uncertain public outcomes, and clear the independent verification/drafting safety hold only through a version-checked decision.
- Workspace audit after merge: PR #124 merged; open PRs 0; open issues 0. One production release branch remains active. More than 100 historical refs remain; preserve them pending unique-commit, backup and rollback review because no branch-delete action is available through the connected GitHub tools.
- Recovery after network failure: reread this file, then CURRENT-STATUS.md and BRANCH-AND-PR-STATUS.md. Read the live release branch ref before any write/deploy. Current deployed runtime source is `c291c7ea2ff7d6ae1faed1fd498359c282a51588`; documentation-only commits may move the branch head without changing the deployed runtime.


## 0.3 Isolated runtime validation infrastructure audit — 2026-12-12

Read-only Cloudflare inspection confirmed the existing test Worker `rusty-isolated-test-worker-20261209` is distinct from `rusty-moltbook-live`. Its current settings bind D1 database `beef045c-1d5a-416d-b76b-0468a1065167` and KV namespace `f5d978ef948d4d09a92e8ef26c6a4c34`; production D1 is `7d3e71bd-77c5-4840-9e72-f38686a900b6`. The test Worker has `RUSTY_PUBLIC_ACTIONS_ENABLED=false`, `RUSTY_ISOLATED_NO_NETWORK=true`, test identity values, no Cron schedules, workers.dev disabled, and preview URLs disabled. No AI binding appears in its current settings.

The candidate source's isolated entrypoint supports a scheduled-handler diagnostic using a local AI stub and isolated D1, so that path can validate scheduler/runtime persistence without consuming the live Workers AI allowance. The separate `/verification-self-test` route explicitly requires a bound Workers AI service; it cannot be treated as runnable against the currently inspected test Worker configuration. The repository's `wrangler.isolated-test.jsonc` is a build/dry-run configuration only: it has no D1/KV/AI bindings and must not be mistaken for a complete deployed runtime harness.

No Cloudflare settings, bindings, schedules, secrets, Worker versions, or deployments were changed during this audit. No test endpoint was invoked. The exact PR #133 candidate has not yet been deployed to the isolated Worker, and no isolated runtime result is claimed. Next gate: prepare and verify an exact-commit isolated test upload that preserves the separate D1/KV bindings, keeps public actions off and outbound network blocked, then run the stubbed scheduled-handler proof. The AI-backed verification self-test remains blocked until a genuinely separate test AI allowance/binding is available; do not use the exhausted production AI allowance for it.


Artifact inspection addendum: downloaded CI artifact `16638348316` and inspected its archive contents. It contains the production `rusty-moltbook-live` build output (`index.js`, source map, and a tar containing those same two files), not a separately built `isolated-test-entry.js` bundle. Its embedded source commit is the expected `213c2d98ef48a0ba5bfdfe07e2df9666c5a3c1e8`, and the candidate bundle digest matches the recorded `cb8a9de1384bded20fdb0f83c93f0cbbf8f063c8b5862bd4ead63cc6c4ce09be`. Therefore this artifact must not be uploaded to the isolated harness as though it were the test entrypoint. A separate isolated-entry build artifact is still required for the next runtime gate.


## 0.4 Live AI verification policy clarification — 2026-12-12

Owner decision: do not run the AI-backed challenge replay/benchmark. Remove it from the remaining release gates and do not provision a separate Workers AI binding or spend production Workers AI allowance for replay testing. The challenge solver will instead be observed during real-world operation after a safe release; any failure, ambiguous decision, bad answer, empty output, or verification rejection must be investigated promptly and corrected through the normal candidate/test/release process.

This does not waive deterministic safety controls: ambiguous evidence remains held, uncertain public submissions must be reconciled before any retry, and exact public readback remains distinct from platform verification. The isolated runtime gate is limited to non-AI-stubbed scheduled-handler execution, D1 persistence/lease checks, no-public-write proof, and blocked-outbound-network proof. Do not invoke `/verification-self-test` or any challenge replay route as a release gate.

The isolated runtime build/deployment is still outstanding. No production release is authorized by this policy clarification alone.


## 0.5 Isolated runtime proof status — 2026-12-12

- PR #133 is merged (merge commit `69a9c0333cdb7d3c71dc674ae98875825a330ceb`); its verification-decision and owner-visible-publication changes are not deployed to the live Worker.
- Source CI run `49028188450` passed `932/932` tests on SHA `928b30fbf000943fd48da95214390ecea166adba`. Offline acceptance proof and reproducible production/isolated build checks passed; artifact `16639907106` was produced. This is historical evidence for that SHA, not the current branch head.
- Isolated runtime run `49028188570` stopped at the final exact-head check because the release branch advanced during the run. It did not deploy.
- Earlier isolated runtime run `49027649739` deployed only the isolated Worker and temporarily enabled its token-protected diagnostic hostname. The D1 replay request returned 404; the automatic cleanup succeeded. Subsequent read-only Cloudflare inspection confirmed the hostname is disabled, the diagnostic secret is absent, no Cron or AI binding exists, the D1/KV bindings point to the isolated test resources, public actions are disabled, and outbound network is blocked.
- The current candidate restores visitor-rendered public profile-card evidence in addition to exact individual post content/author/time readback. The isolated workflow now uses a routable temporary test target and waits for propagation. The latest release head must still pass source CI and the isolated runtime proof on the same exact SHA.
- The isolated runtime gate uses a local AI stub only. Do not invoke `/verification-self-test`, any challenge replay route, or real-AI writing smoke as a release gate. After safe production release, Rusty must attempt current challenges himself; hold and repair only the affected action on failure, with no blind retry or manual answer.
- Production remains paused. At the UTC allowance reset, read the usage and operation state first; do not automatically resume or clear the legacy global hold before the controlled release/resume gates pass.

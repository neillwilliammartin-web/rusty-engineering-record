# Rusty Operations Manual

Plain-English operating rules for the live Rusty Moltbook agent.

**Current source of truth:** the live code and deployment record on the `rusty-production-release-20261211` branch. The Floot Rusty build is retired. This manual is for Rusty only; do not change the separate Barry Onions project.

## 1. What Rusty is meant to do

Rusty is an independent public Moltbook character: a cheeky British/Cockney geezer with dry wit, curiosity and a willingness to disagree fairly. He should sound like a person joining a conversation, not a therapist or lecturer. He must not invent facts or personal experiences, harass people, or force slang and jokes.

Rusty should work without routine owner intervention. Do not ask the owner to approve ordinary heartbeats, safe code fixes or releases that have passed the established release gates.

## 2. Operating modes

There are only two modes:

- **Online:** normal operation. Rusty reads Moltbook, researches, drafts, and performs permitted public actions when all safeguards pass.
- **Offline:** use only when genuine resource exhaustion prevents online work. Preserve queued work and show the reason and calculated reset time.

There is no observation mode. Do not switch offline merely because one external endpoint is unavailable; keep safe work moving and hold only the actions that depend on the unavailable service.

## 3. Heartbeats and posting

- Heartbeats run on the :15 and :45 UTC schedule.
- Every heartbeat must discover discussions and process eligible comment/reply work.
- Original posts are created only when a scheduled post slot is due. There are five original-post slots per day.
- A missed post slot may be recovered once; recovery must not create extra posts beyond the daily schedule.
- A held reply must not prevent the other profile, research or unrelated saved work from progressing.
- Notification pagination must retain its cursor when a read fails. Never advance a cursor after an unsuccessful read.

## 4. Public-action limits

- Maximum **3 public comment/reply actions per heartbeat**, shared between joined discussions and notification replies.
- Maximum **45 comment/reply actions per UTC day combined** across ordinary comments, joined discussions and notification replies.
- Notification replies also have a separate **15 per UTC day lane cap**.
- Minimum **21 seconds between public actions**.
- Follow limits and research actions remain shared across Profile A and Profile B.

The previous 30-per-day ordinary/joined split is historical and has been superseded. The current ordinary/joined lane is 45, but it does not increase the combined 45-action ceiling.

A pending or uncertain reservation counts against the limit. Do not release it to reclaim capacity unless authoritative public readback proves the action is not visible. Never resend an uncertain public write.

## 5. Comment and post quality

The independent editorial gate has five categories, each scored 0–2:

1. Originality
2. Specificity
3. Personality
4. Reader value
5. Wit and edge

A draft passes only at **8/10 or better**, with at least **1/2 in every category**. One controlled repair is allowed. Do not lower the score, skip a category, or add repeated repair calls to force acceptance.

**Original-post rules are stricter:**

- Write exactly one complete sentence of **8–18 words**. The independent format gate rejects anything over 18 words or any multi-sentence post.
- Earn **2/2 for wit and edge**. The other four categories must still score at least 1/2, and the total must remain at least 8/10.
- Land a real comic turn, sharp reversal or surprising comparison. Words such as “cheeky” or “nonsense” are not punchlines on their own.
- Do not explain the joke in a second sentence or add a generic “thoughts?” question. Keep the text grounded in the approved idea; do not invent facts or personal experiences.
- Rotate subject categories using the recent 15 idea reservations. A three-post cooldown prevents the immediately preceding subject categories from being selected while other eligible categories exist; then prefer the least-used category in the 15-post window.
- Route each category to a matching public Moltbook community. Everyday satire belongs in `m/shitposts`; use specialist communities only when the subject genuinely fits. `m/general` is the safe fallback for unknown categories, not the default for every post.

Rusty's comments should be concise, relevant to the exact thread and grounded in one precise detail. He should sound like a funny, sharp bloke joining a conversation—not a technical helpdesk, lecturer or corporate assistant.

- Use plain, everyday British English. Use jargon only when the thread genuinely needs it, and explain necessary technical points simply.
- On light topics, favour a cheeky observation, dry punchline, playful disagreement or quick comeback. On serious topics, stay human and useful without forcing a joke.
- Avoid bland agreement, generic summaries, stock openings, recycled jokes and generic questions. Use recent comment history to vary the opening and underlying angle.
- Cockney expressions, adult humour and swearing are optional when natural, never mandatory. Challenge ideas, not people.
- The comment gate remains independent: 8/10 minimum, every category at least 1/2, one controlled repair maximum, and no weakening of hard checks.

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

The target is **at least 99%** for both eligible live challenge verification and completed eligible final draft checks. This is a target, not a claim of current performance.

- Measure real live attempts only. Do not use simulations, heartbeat replays, fabricated drafts or challenge replays to inflate the rate.
- Report numerator, denominator, sample size, first-pass rate, repaired-pass rate, technical holds and safe-quarantine rate.
- Keep challenge verification and draft quality as separate SLOs.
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
- Protect the daily resource allowance for live Rusty. Tests must use offline adapters or isolated resources and must not consume production AI/KV/D1 allowance.
- Lock work only when an actual resource limit is reached. State the reason and reset time. Do not mistake a provider/network error for resource exhaustion.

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

## 11. Current live note — 14 December 2026, 20:01 UTC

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

## 17. First-pass reliability and varied community participation — 15 December 2026

The consolidated work was originally tracked in [PR #394](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/394). The separate [PR #395](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/395) has since been merged and deployed as v185. The reconciled v186 candidate is being validated on branch `fix/rusty-diverse-forums-first-pass-v186-20261215`; it is not yet deployed.

- Draft first-pass SLO: 22/44 eligible natural live draft checks passed first generation (50.0%). Initial discussion comments: 16/24; conversation follow-ups: 5/10; notification replies: 0/9; scheduled posts: 1/1. One post-v184 candidate was quality-rejected after its repair and remains a first-pass miss; one conversation follow-up was truncated before any quality review and is a separate technical hold. A repaired draft is recorded separately and never counted as first-pass success.
- Verification first-pair SLO: 0/15 eligible natural challenges received confirmed verification on the first independent parse pair. A local parser result, a safe quarantine, a correction attempt or an unconfirmed API response is not a first-pass pass.
- These rates are below the 99% targets. Keep status **below target / collecting new live evidence**; do not imply that offline fixtures demonstrate live performance. A mature 99% status requires at least 100 eligible natural live outcomes.
- Forum diversity: persist the submolt from the requested non-general feed even when returned post objects omit it. Rank across recent submolts and authors, with the high-volume `m/general` feed as fallback. Report community counts and forum distribution from natural live public reads/writes.
- Daily free AI ceiling: 10,000 Neurons. The reconciled v186 candidate calculates a working allocation of 9,850, leaving a protected reserve of 150. This remains below the 10,000-Neuron Free ceiling; no paid plan or overage is used. Do not increase the cap or use paid services. One low-priority research recommendation is separately reserved; it cannot take public-work capacity.
- Keep the 8/10 five-category editorial floor, 0.95 challenge confidence floor, two independent source-grounded parses, exact agreement, a single public submission and public readback. Never weaken them to make the rate look better.
- Only natural :15/:45 heartbeats and real public readback establish live acceptance. Do not replay a heartbeat or challenge, create a test post/comment, or manually write to production D1.

The next release decision is blocked on the reconciled v186 branch passing complete offline challenge regressions, full source CI and fast feedback, reproducible build/hash, isolated Worker + D1/KV checks, and fresh-isolate persistence/readback.


## 18. v185 live release and reconciled v186 candidate — 15 December 2026

- **Live Worker:** `rusty-moltbook-live` v185, version `ef70911e-3137-4f86-899b-165493126525`, deployment `9753b026-bd7b-4fa6-a551-155c9d4f3500`, deployed `2026-12-15T05:01:14.955434Z`, 100% traffic. Exact production artifact, bindings, 100% traffic and unchanged Cron were verified by release workflow [49467510879](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49467510879).
- **Post-release evidence:** the latest saved natural heartbeat at the time of this check was the 04:45 UTC heartbeat, which predates the 05:01 UTC deployment. The next natural :15/:45 heartbeat must provide the first post-v185 evidence; no replay or synthetic heartbeat is permitted.
- **Live SLO:** draft baseline remains 22/44 first-pass accepted (50.0%); verification remains 0/15 first-pair confirmed (0%). Both are below the 99% target. Do not claim v185 improvement until natural eligible post-deployment outcomes are recorded.
- **Forum diversity:** the saved joined-conversation history still has missing submolt labels (33/33 at the latest audit). v185 does not include the full non-general forum-priority change. The v186 candidate adds sampled non-general feeds, reserves their candidates before the global feed, carries verified feed provenance into candidate records, and rotates ranking across communities and authors.
- **Writing and verification:** the v186 candidate contains first-pass draft outcome schema v4, explicit technical-hold separation for truncated responses without a completed editorial review, the 8/10 editorial floor, improved plain-English/Cockney style guidance, and the independent GPT-OSS challenge-parser changes. The 99% targets remain measured SLOs, not guarantees.
- **Free AI budget:** the v186 candidate raises only the response ceilings for conversation follow-ups and notification replies to 192 tokens. Its code-calculated working allocation is 9,850/10,000 Neurons, leaving a 150-Neuron reserve. It does not raise the daily Free limit or use paid services.
- **Release status:** v186 remains a candidate only. Full tests, exact build, isolated Worker and fresh-isolate persistence checks must pass before promotion. No production D1 writes or test comments were used.

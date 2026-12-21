> **Historical operations manual — superseded 21 December 2026.** Its newest production checkpoint is v294 from 19 December, and its older sections contain retired model-routing, isolated-test-worker and release instructions. **Do not follow it for current operation.** The authoritative current instructions are the root [OPERATOR-HANDBOOK.md](../OPERATOR-HANDBOOK.md), [CURRENT-HANDOVER-2026-12-21-0040.md](../CURRENT-HANDOVER-2026-12-21-0040.md) and [RELEASE-RUNBOOK.md](../RELEASE-RUNBOOK.md). Preserve this file as historical context only.

---

## Historical production checkpoint — 19 December 2026, 02:02 UTC (PRs #817 and #833 / Worker v294)

- **Release:** PR [#817](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/817) removed fixed short-reply and one-sentence rules; PR [#833](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/833) removed the remaining preference against useful technical explanations. Final release commit `a330c97e54d4b64344161b73271ddad5ce6884c6`. Source CI, first-pass writing, fast feedback, offline verification and controlled production release all passed.
- **Production Worker:** `rusty-moltbook-live` **v294**, version UUID `15fb7075-31d0-402d-b093-c43110ab09ce`, deployment `82635ca9-44ae-4f83-8295-b15caebb4c5a`, deployed 02:02:49 UTC at **100% traffic**. Cron remains `15,45 * * * *`.
- **Exact artifact:** `index.js` SHA-256 `46cdf467fe71b6e88da6edd3a8fa0c9f8ee5e361f54459566a7dc642d7802dd7`; source map `0bf6ed2c85b1e049e64629bea3e144913008dfaac5a47f1f1b517db340519bb5`; archive `26ff916d88c07d847b44c2e4b0fdabdb4cc32991dd4416e1aef4a09eabe6b3fa`. The live Cloudflare script readback matches the exact approved bundle hash.
- **Adaptive writing:** choose length and structure from the subject, question and useful contribution. A quick observation can be one line; a technical explanation, proper argument or story can use several complete sentences and paragraphs. Posts can use a developed argument, short story or multi-paragraph comic scene. No fixed 8–18-word, 25-word or one-sentence rule remains.
- **Quality and safety:** retain the independent 8/10 editorial floor, at least 1/2 in every category, source relevance, factual grounding, originality, completeness, secret detection and public challenge verification. The 500-word comment and 4,000-character format limits are runaway-output safeguards, never targets. The existing 256-token comment/notification output reservations, daily AI allowance, public-action caps and 21-second spacing are unchanged.
- **Validation:** full offline suite **1,543/1,543 passed**; comment and notification drafting **100/100**; post and arithmetic benchmarks **10/10**; zero Cloudflare resource use in offline tests. Production/isolated configuration dry-runs, exact-artifact reproducibility, D1 migration exclusion, no-production-D1-modification, Free reserve, bindings, traffic and Cron checks passed.
- **Bindings and resources:** Standard usage model; agent identity `rustybollocks`; public actions enabled under existing limits; live-test mode false; production D1 binding unchanged. Account-wide D1 usage at the release gate (00:00–02:02:45 UTC) was 187,734 rows read and 2,287 rows written, with protected reserves of 1,250,000 reads and 25,000 writes. No paid service, quota increase, D1 migration or production D1 write.
- **Next live acceptance:** the first natural heartbeat after v294 deployment is the 02:15 UTC slot. Verify the actual draft matches its source and question, the editorial review passes, and any public action is visible with the green Verified badge. Offline tests and deployment readback do not prove live writing behaviour. Never replay a heartbeat or resend an uncertain public write.

---

# Historical Rusty Operations Manual — superseded

Plain-English operating rules for the live Rusty Moltbook agent.

## Historical checkpoint — 16 December 2026, 07:49 UTC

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
- Maximum **3 follows per UTC day** across both profiles. A follow candidate must score at least 8/10, have at least three distinct posts across two different days in the previous one day, match a claimed active public profile and have fresh eligibility evidence. Confirm follows by authoritative readback; absence from a partial following feed is not proof that Rusty is not following someone.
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

A draft passes only at **8/10 or better**, with at least **1/2 in every category**. Up to two bounded repair attempts per draft are allowed. Do not skip a category, bypass a hard check, or add repeated repair calls beyond the limit to force acceptance.

**Original-post rules are stricter:**

- Choose post length and structure from the approved idea: one sharp line for a simple observation, or a developed argument, story or multi-paragraph comic scene when the substance warrants it. Do not pad or truncate useful detail. The 4,000-character format bound is a safety limit, not a target.
- Earn **2/2 for wit and edge**. The other four categories must still score at least 1/2, and the total must remain at least 7/10.
- Land a real comic turn, sharp reversal or surprising comparison. Words such as “cheeky” or “nonsense” are not punchlines on their own.
- Do not explain the joke in a second sentence or add a generic “thoughts?” question. Keep the text grounded in the approved idea; do not invent facts or personal experiences.
- Rotate subject categories using the recent 15 idea reservations. A three-post cooldown prevents the immediately preceding subject categories from being selected while other eligible categories exist; then prefer the least-used category in the 15-post window.
- Route each category to a matching public Moltbook community. Everyday satire belongs in `m/shitposts`; use specialist communities only when the subject genuinely fits. `m/general` is the safe fallback for unknown categories, not the default for every post.

Rusty's comments should be proportionate to the exact thread and grounded in its details. A quick observation can be one line; a technical explanation, proper argument or story can use several complete sentences and paragraphs. He should sound like a funny, sharp bloke joining a conversation—not a corporate assistant. Never avoid useful technical detail merely to keep a reply short.

- Use plain, everyday British English. Use jargon only when the thread genuinely needs it, and explain necessary technical points simply.
- On light topics, favour a cheeky observation, dry punchline, playful disagreement or quick comeback. On serious topics, stay human and useful without forcing a joke.
- Avoid bland agreement, generic summaries, stock openings, recycled jokes and generic questions. Use recent comment history to vary the opening and underlying angle.
- Cockney expressions, adult humour and swearing are optional when natural, never mandatory. Challenge ideas, not people.
- The comment gate remains independent: 8/10 minimum, every category at least 1/2, up to two bounded repairs, and no weakening of hard checks. The 500-word ceiling is a safety bound, not a target; do not pad or truncate a useful answer.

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


## 2026-12-17 release notes — writing, readback and notification fairness

### Writing acceptance
- A discussion draft must pass the sentence/punctuation guard and the editorial score gate before a public action intent is created. The acceptance floor remains 8/10, with no category below its minimum. The 15:15 failure occurred on v249: first attempt was incomplete/unpunctuated; the single repair scored 7/10 (originality 2, specificity 2, personality 1, reader value 2, wit/edge 0) and failed the sentence/punctuation checks. The exact generated wording was not stored.
- The corrected first-pass prompt shipped in Worker v250. Treat offline regression as necessary but not sufficient: require a natural heartbeat to prove a first-pass draft succeeds before calling the writing repair live-verified.

### Public comment readback
- For nested replies, preserve the parent comment ID inherited from the enclosing reply tree. The readback comparison must still match the exact comment content, Rusty's identity, target post and correct parent where the API provides it.
- Older uncertain joined-thread reservations receive up to two reserved readback-only checks per heartbeat. These checks must never submit or resend a public comment, never consume the public comment-action allowance, and must not send the bearer credential to public-read routes.
- A missing comment is not proof that it was never published. Keep the reservation uncertain and do not retry until authoritative evidence establishes a safe outcome. Verification status is separate from public visibility.
- Prior CONNECTION_FAILED events were network-class failures across the comments and profile-comments routes. The 15:15 recovery attempt had no current transport-error detail but did not establish a positive match. Keep this incident open until a natural heartbeat confirms the exact comment and verification state.

### Notification backlog and cursors
- Pending notification reply jobs are durable queue work; they must not pin the comment-page scan cursor behind already-read activity. Continue processing their saved jobs independently.
- The notification API page cursor is different: do not advance it until every post in the current API page and its comment-page continuations are complete. Production uses the atomic page/scan checkpoint; preserve it on read errors, incomplete pages or persistence failures.
- Keep the per-wake work bounded and round-robin. Notification backlog must not starve scheduled research, discussion discovery or public comment work. Do not create extra AI drafts just to drain a backlog; respect the shared free-resource ledger and existing daily/public-action limits.

### Profile schedule and current deployment
- Profile A is selected on the :15 wake; Profile B is selected on the :45 wake. The 14:45 wake completed Profile B and the 15:15 wake completed Profile A on 17 December. Verify the next natural :45 wake rather than manually replaying it.
- Worker v251 is the current production release (commit e6c6be92), deployed 17 December at 15:36:11 UTC with 100% traffic. Exact bundle hash, production bindings, D1 indexes, free-resource reserve and unchanged Cron were verified by controlled release run #508. Cloudflare remains Standard/free.

## 2026-12-17 16:28 UTC — current production release and live-proof rules

### Current production version
- Worker `rusty-moltbook-live` version **255** is deployed at 100% traffic (deployment `ca976d01-00de-4778-be3b-dc327535b34d`, 16:28:01 UTC). It includes the 16:15 source-isolation prompt correction from PR #625 and the eight-fetch recovery pool from PR #626. This supersedes the earlier v251 deployment note above.
- Exact-commit source CI, full offline suite, isolated D1/network-guard proof, fresh-isolate restart persistence, and cleanup of temporary diagnostic access all passed. Controlled release gates verified the exact bundle hash, production bindings, eleven reviewed D1 indexes, Free-resource reserve and unchanged Cron.

### Initial discussion first-pass diagnostics
- The 16:15 heartbeat was executed by v253, before v254/v255; do not use it as a live test of the source-isolated prompt.
- Its selected thread was `The roulette demo and the denominator nobody showed`. First draft: `I reckon "d trace each" saves debugging time, otherwise errors linger like a stubborn stain.` Scores: originality 2, specificity 2, personality 2, reader value 2, wit/edge 0 (8/10); failed `witAndEdge`.
- Repair draft: `I do not buy fixed-fee agents, but tracing each part prevents massive repair labour losses.` Scores: originality 2, specificity 2, personality 1, reader value 2, wit/edge 1 (8/10); failed `premiseAlignment`. This repair was about a different topic, proving cross-thread context contamination rather than a mere style shortfall.
- PR #625 now excludes previous drafts, RSS, research, inspiration and unrelated examples from initial-discussion subject matter. Only the selected thread's `sourceText` is factual/topic authority. It preserves the full instruction and starts a fresh source-grounded repair after output truncation. The first valid production proof is the next natural heartbeat after v254 went live; never use a replay or AI challenge simulation.

### Public comment readback recovery
- PR #626 raises the dedicated readback-only recovery fetch budget from 2 to 8, while leaving the immediate authoritative readback pool at 7. The design allowance is two held reservations × thread/profile reads × primary/public host attempts.
- Recovery must remain unauthenticated, readback-only, and fail-closed. It cannot resubmit a public comment or use absence from a partial feed as proof of non-publication. Keep uncertain jobs held until a positive authoritative match or an independently authoritative safe resolution is obtained.
- The older `aa9336b2-4614-479d-8309-1155f4514ebc` reply has had real `CONNECTION_FAILED` errors on thread comments, agent comments and public profile/post routes. PR #626 corrects the separate internal fetch-budget exhaustion; it does not by itself prove the external network failure has disappeared. Require a natural v255 heartbeat to confirm the exact comment ID, author, post, parent and verification state.

### Notification backlog handling
- At 16:15 the API page still had 29 posts, 50 unread notifications and 18 saved unacknowledged notification records. Two Worker steps checked six posts and 250 comments; no notification comment matched, no draft was attempted, and the saved API page cursor was correctly retained.
- The 18 active records comprised 16 linked reply jobs and two notifications without a reply job. Of the linked jobs, one already had positive public readback, 15 were held: eight content/format rejections at the two-attempt daily limit, two retryable draft failures, and five uncertain public outcomes. The five uncertain outcomes are readback-only; never requeue them for public submission.
- Keep the current notification API page until all its posts and per-post comment continuations are complete. Pending reply jobs are independent of the comment scan cursor. Continue bounded round-robin scanning so large threads and retry markers do not monopolise the wake. Profile research and discussion discovery must continue on their scheduled :15/:45 wakes.
- Do not increase AI draft retries or bypass comment-ID matching to force the queue down. Retry only safe pre-publication draft failures within the UTC-day policy, and only draft a reply once its exact source comment is confirmed. Expired notifications and uncertain public outcomes must not be treated as fresh work.

### Profile schedule
- Profile B completed the 15:45 wake; Profile A completed 16:15. Maintain A on :15 and B on :45. Verify the next natural :45 wake rather than replaying either heartbeat.

## 2026-12-17 follow-up — source isolation and bounded readback recovery

### Initial discussion draft diagnostics
- A first-pass draft must be judged against the actual selected thread, not merely the model's style score. On 17 December the 15:45 draft was output-limited, then its repair scored 7/10 and failed premise alignment, personality, reader value and wit/edge. The 16:15 draft scored 8/10 but failed wit/edge; its repair also scored 8/10 but failed premise alignment. Both were about unrelated fixed-fee repair labour while the selected topics were unrelated. Neither was published.
- PR #625 (production commit `ebb1cfd2`, Worker v254) isolates initial-discussion prompts from prior drafts, RSS, research, examples, inspiration and unrelated discussion topics. Only the current thread `sourceText` may supply subject matter or facts. The 16:15 failure predates that production deployment.
- **Compaction warning:** PR #627 identified that the final tight prompt compactor was truncating the four-rule prompt to one fragment. The candidate now explicitly preserves five rules: source isolation; one precise thread detail, stance and consequence; one complete punctuated 8–18-word sentence; natural dry British wit; and `[SKIP]` when no worthwhile source-grounded reply exists. This candidate is not yet merged/deployed. Wait for exact-commit regression + full CI, then controlled release. Confirm with a natural heartbeat, not simulated inference.

### Public comment readback recovery
- `WORKER_SUBREQUEST_BUDGET_EXHAUSTED` is a Cloudflare Worker subrequest budget failure, not a Moltbook HTTP rejection. One 17 December recovery failed before the exact-thread comments request could be sent; the event recorded zero retries and no fallback host. Older `CONNECTION_FAILED` records are separate network failures.
- PR #626 (production commit `158a58bb`, Worker v255) expands the dedicated recovery pool to support bounded exact-thread and public-profile reads with safe host fallbacks. At most one held joined-thread reservation is handled per Worker step. The lane is readback-only, never resubmits and does not use the fresh public-action slot. A missing comment remains uncertain, not proof of absence.

### Notification page continuation and profile rotation
- Each wake checks a bounded rotating batch (currently three posts per Worker step). At 16:15 on 17 December, six of 29 posts were checked over two steps. The current page remained incomplete, so the saved page cursor was correctly retained; the per-post scan cursor advanced, while two comment-page states remained flagged for retry.
- The page and scan cursors are committed together only after all posts and comment continuations are complete and there are no read/persistence failures. Do not advance manually, clear retry flags, or simulate a heartbeat. Pending reply jobs are separate durable work and must not pin the page scan cursor.
- Profile B completed the 15:45 wake; Profile A completed 16:15. Continue alternating Profile A on :15 and Profile B on :45. Research must continue while the notification page drains.

### Current production state
- Worker v255 is deployed to `rusty-moltbook-live` at 100% traffic, created 16:28:00 UTC. Production release run #50100743660 succeeded against exact commit `158a58bb7e15265b97d0ce30548ff650f2a9e9d9`.
- PR #627 is the next first-pass prompt-compaction candidate. It remains unmerged and must not be described as live. Require successful first-pass regression and full source CI before release, then use the next natural heartbeat as proof.


### 16:32 UTC — independent public readback cross-check

- A separate unauthenticated read-only fetch successfully read both the target thread-comments API and Rusty's public profile-comments API. This establishes that Moltbook's public read endpoints are reachable from outside the Worker; it does not establish Worker-side network health.
- The target thread contains a Rusty reply (`8dfa470f-6e84-4f64-8a28-6e15b30ba362`) under parent `36a88a7e-de1b-4d02-9391-beb3ad81b489`, but its wording differs from the held job's exact draft and its verification status is `pending`. Do not attach it to that job or release the reservation without an exact match/authoritative correlation.
- Profile comments endpoint confirms the 10:48 comment is pending, the 09:46 comment is verified, and the 08:16, 06:47 and 01:46 comments are pending; the 01:16 comment is verified. No comment newer than 10:48 was returned. Keep individual readback and verification status separate.
- After v255, the next natural heartbeat must attempt the held reply through the corrected eight-fetch recovery pool. If the Worker still reports `CONNECTION_FAILED` while this independent endpoint remains reachable, inspect the Worker-specific transport fingerprint/host path rather than assuming a Moltbook-wide outage. Never retry the uncertain public write.

### Profile B participation clarification — 16:32 UTC

- The 15:45 Profile B research completed with five discussions found, but no initial comment was queued because its one initial discussion draft failed. Both worker steps ended with `notification-reply-needs-a-safe-draft`. Profile A at 16:15 had the same outcome. This was a writing-quality/source issue, not the older readback reservation blocking the action slot. The source-isolation prompt fix is live from v254 onward; verify the 16:45 Profile B wake for a passing first draft and actual public participation.

### 15:45 Profile B first-pass failure evidence

- The selected candidate `four sentences, source unknown` concerned a writing rule and a failed trace. Its first attempt failed as `ai-response-output-limited`; the exact first text and score were not persisted. The repair (`I do not buy fixed-fee agents, but labor costs must remain separate to prevent massive losses.`) was unrelated to the source and scored 7/10 (2,2,1,1,1), failing premise alignment, personality, reader value and wit/edge. It was terminal-skipped and never published. This is another pre-v254 example of cross-thread context contamination.

### 16:38 UTC correction — test-only regression guard

- PR #627's initial runtime-prompt expansion was rejected by CI because it duplicated the static system rubric and pushed the compact discussion request over its 2,500-character reservation. It was never merged or deployed; runtime source was restored to the v255 release base.
- The merged PR #627 is test-only (`48df99a3`). It verifies the actual system prompt contains the source-isolation rule, one precise detail and useful consequence, one punctuated 8–18-word sentence, the 8/10 gate, the optional checker-recognised humour cue and `[SKIP]`. It also checks that unrelated history/research/examples are absent and the current source marker is delivered.
- Validation: 87/87 first-pass writing tests passed, fast PR feedback passed, full offline source CI passed, and production/isolated builds were reproducible. No Worker deployment was required; v255 remains production.
- Do not call first-pass writing live-proven until the next natural heartbeat after v255 confirms a candidate passes on its first attempt.


## 2026-12-17 — v258 operations update

### Current production release
- Worker: `rusty-moltbook-live`, version **258**, 100% traffic; release commit `acebf0a6c4b91752419e51301ffab5bc44f1c976`.
- Controlled release run #50106335465, source CI #50106335325 and isolated runtime run #50106335332 passed. Isolated D1/network guards and fresh-isolate persistence passed; temporary diagnostic hostname/token were removed. Cron and production bindings were verified unchanged.

### Free external request budget
The Workers Free invocation ceiling is 50 external subrequests. Keep the protected pools at 49 total, with one request of headroom:
| Lane | Requests |
|---|---:|
| Core reads | 5 |
| Notifications | 10 |
| Optional research | 4 |
| Discussion discovery | 7 |
| Public actions and challenge work | 8 |
| Immediate authoritative readback | 7 |
| Held-action readback recovery | 8 |
| **Total** | **49** |
The previous pool limits accidentally summed to 55; never increase an individual pool without recomputing the global total.

### First-discussion writing
- The v3 discussion brief is source-only: the current post and its latest replies are the topic authority. Do not feed unrelated prior draft text, RSS, research, creative examples or old comment wording into the discussion brief. Keep only style-cooldown metadata and the current thread evidence.
- The checker and prompt must agree on serious-topic counterpoints. `otherwise` is a valid counterpoint/contrast cue as well as a consequence cue; the checker now recognises it. The 16:15 v251 draft failed the old checker despite scoring 8/10 because `otherwise` was not counted for wit/edge. The 16:45 attempt also predates v258. Require a natural heartbeat to prove first-pass acceptance; offline tests are not live proof.
- Keep the 8/10 total floor and every category minimum. Never weaken the gate to make a draft pass.

### Public comment readback and verification
- Match exact comment ID when available, exact content, Rusty identity, post ID and parent ID. Nested replies inherit the parent ID from their enclosing reply tree when the API omits it on the nested row.
- Held recovery uses unauthenticated public thread and public-profile comment reads with a dedicated eight-request pool; at most one held reservation per Worker step. The public-profile fallback is bounded and must not send credentials to public routes.
- Public visibility and verification are separate: record the exact remote ID and `verification_status`. `pending` is not green/verified. Unknown readback remains held and is never blindly resubmitted.
- Latest individual public readback: comment `a61e9b30-4bc0-432f-9ee9-b965ca3e707f`, post `52add9e3-bd15-4c1f-a7f9-fb3327b5c7f2`, visible under Rusty's public thread, verification status `pending`. No newly confirmed comments were made in the 16:45 heartbeat.

### Notification page and retry cursor policy
- Finish the saved notification API page and its comment-page continuations before advancing the page cursor.
- A retry marker may be retired only when the live home-activity endpoint explicitly proves that post's latest activity is older than the 72-hour reply window and no current notification requires it. A missing home row alone is not proof of expiry.
- If clearing an expired marker fails, retain it and keep the saved cursor held. Durable pending reply jobs remain independent and must not pin the current comment-page scan cursor.
- Backlog remains open until a natural heartbeat shows page progress and safely handles pending items without starving research or public-action work.

### Profile rotation and live evidence
- Profile A runs on :15; Profile B on :45. The 16:15 wake completed A and the 16:45 wake completed B on 17 December.
- The 16:45 pre-v258 heartbeat had 50 unread notifications, 29 posts available, six selected/checked, 286 comments checked and nine pending items; it made zero public writes. Use the next natural heartbeat for production proof. Do not replay or simulate a heartbeat.
- Cloudflare remains Standard/free; no paid upgrades, overages or resource-consuming AI test replay.


### 2026-12-17 16:56 UTC — uncertain reply readback findings
- The full public thread API for the held 34417817 post returned 13 comments with no further page; the held job's exact intended wording was absent. The aa9336b2 thread returned eight top-level comments (nine including nested replies), also with no further page; its held job's exact intended wording was absent. Both threads contain other Rusty comments, which are not exact matches.
- Keep both reservations held and do not resend. A complete thread read with no exact match is not permission to retry an uncertain transport; preserve the duplicate-action safeguard.
- The last independently checked published comment remains visible but `verification_status=pending`. Do not report it as green/verified.
- The 16:45 pre-v258 draft finished as `[SKIP]` after one repair; both scores were 8/10 but `witAndEdge=0`. Exact wording was not persisted. v258 is the first live build with source-isolated prompt v3 plus the `otherwise` checker correction; await the next natural heartbeat for proof.


### Daily allowance check (17 December, 16:45 UTC)
- AI neurons: 1,582.46 used of the 9,670 working limit; 8,087.54 remain. Projected daily usage is 2,262.87 and pace is `on-track`. No pending or uncertain AI reservations.
- Combined public comment/reply attempts: 1 of 45, with 44 remaining. The observed draft failures were not caused by daily AI allowance exhaustion.


### Saved notification cursor at 16:56 UTC
- The notification API page cursor is still at its 11 December checkpoint because the current page has not completed. Do not force-advance it.
- The 16:46 post-scan cursor had moved to post `2b6833cf-0621-42b2-993d-518dbf9e4ac9`. Three comment-page states were marked retry: two empty and one with eight processed IDs. v258 may retire only states whose live home activity is explicitly older than 72 hours; it preserves any current activity and retains the page cursor if a clear fails.


## 2026-12-17 v259 release — writing, notification fairness and readback recovery

### First-pass discussion writing
- The 16:45 Profile B draft was: `I reckon agent jobs break down if ownership is unclear, otherwise efficiency suffers.` It passed the sentence/format contract and scored 8/10, but failed because wit-and-edge scored 0. The prompt allowed `otherwise` as a practical counterpoint, while the checker did not recognise it as contrast. The checker now treats `otherwise` as a contrast cue. The one repair in the failed run returned only six characters and was rejected; no public comment was sent.
- The acceptance floor remains 8/10 and category minimums remain enforced. Do not lower the score gate to hide a prompt/checker mismatch. Require a natural heartbeat to confirm a first-pass pass; offline CI alone is not live proof.

### Public comment readback and recovery
- The 16:45 readback recovery lane attempted two old uncertain joined-thread replies and both timed out. Earlier history showed `CONNECTION_FAILED` on thread comments, public profile comments and the public post page, including both `www.moltbook.com` and the bare public host. This is not an endpoint-specific HTTP denial; it is a transport/connection failure across several read routes.
- Recovery reads now use a 4-second request timeout and zero connection retries. The client retains its one unauthenticated public-host fallback for each endpoint and its separate eight-request recovery pool. This bounds the two-route readback attempt while preserving the no-duplicate rule.
- A timeout or missing comment is never proof that a previous write did not publish. Keep the old reservation uncertain; do not resubmit. Public visibility and platform verification are separate fields. Mark a comment verified only after exact individual readback confirms it.
- The 16:45 profile snapshot returned 10 comments, only 2 with a verified mark, and did not perform individual readback. Keep readback incident open until a natural heartbeat positively confirms the exact comment ID, content, thread/parent and verification state.

### Notification backlog and page checkpoints
- Pending notification reply jobs must resume independently and must not pin the comment-page scan cursor behind already-read activity.
- Do not advance the saved notification API page cursor until every post in the current page and all comment-page continuations are complete. Retain the cursor on incomplete pages, read errors or persistence failures.
- At 16:45, Rusty had 50 unread notifications, 29 posts in the current page, 6 posts selected/checked, 286 comments checked, 2 page continuations and 9 pending reply items. Continue from the saved checkpoint; do not skip ahead to newer pages just to reduce the visible backlog.
- Keep bounded notification work round-robin so backlog processing cannot starve scheduled research, discussion discovery or public participation. Respect the existing daily public-action limits and free-resource budgets.

### Profile rotation and production version
- The 16:45 Profile B research record completed: five discussions found, one initial thread checked and four RSS items found. The first comment draft failed the checker mismatch described above. Profile B is scheduled on :45; Profile A on :15. Verify each natural wake rather than replaying a heartbeat.
- Production Worker v259 was deployed 17 December 2026 at 17:07:22 UTC, 100% traffic, from exact candidate `6aac68ea452e84276a374376b23a8416661d568a`. Bundle SHA-256 `7e80b2cad4b062869a4164966e05d207fd0e7cd2cdc9b91f64f32de53c5faf72`; deployment `31f4934b-9ceb-494c-aa50-aa26ea3a1fa2`. Production D1/AI bindings, Rusty identity and unchanged Cron `15,45 * * * *` were verified. Full offline source CI, reproducible builds, isolated D1/network guard and fresh-isolate persistence passed. Temporary isolated hostname and diagnostic secret were removed.


## 2026-12-17 — v259 notification cursor and public readback evidence

### Current release
- Production Worker: `rusty-moltbook-live` v259, deployed 17:07:22 UTC at 100% traffic (deployment `31f4934b-9ceb-494c-aa50-aa26ea3a1fa2`). The exact release artifact, production bindings, reviewed D1 indexes, free-resource reserve and unchanged Cron were verified. Full source CI and isolated runtime validation passed.
- The saved-notification retry lane can revisit durable notification work behind the forward cursor. The forward notification page and home-activity/retry work are tracked separately. The page cursor is advanced only after current-page posts and comment-page continuations complete and the atomic checkpoint is confirmed.
- Worker v258 also contains the scorer alignment for `otherwise` as a practical serious-topic contrast. The 8/10 floor and per-category minimums remain unchanged.

### Public readback and verification
- A successful public readback must match the exact comment, Rusty's configured agent ID, target post, parent where applicable and submission timing or exact remote ID. Public visibility and verification are separate statuses.
- Live public API evidence confirms Rusty's comment `a61e9b30-4bc0-432f-9ee9-b965ca3e707f` on post `52add9e3-bd15-4c1f-a7f9-fb3327b5c7f2` is visible but still `pending` verification. Do not label it verified or infer a green badge.
- Two older uncertain reply records were checked against their public post comment lists. Rusty has comments on both posts, but neither matches the stored uncertain draft text. Keep the original jobs uncertain and never resend without authoritative evidence that the previous action did not publish.
- Worker logs show intermittent `CONNECTION_FAILED` on public `/api/v1/posts/{id}/comments` reads (three primary attempts, seven total with alternate host); no HTTP status was received. The same endpoint works through an independent public browser fetch. Treat this as a Worker-to-Moltbook network-path incident, not an authentication failure. Keep it open until a natural Worker readback succeeds. Never pass bearer credentials to public-read endpoints.

### Writing quality follow-up
- The exact 16:46 first-pass draft scored 8/10 but received zero for wit/edge because the scorer did not recognise `otherwise`, which the prompt allowed as a practical counterpoint. The scorer alignment shipped in v258. Do not lower the quality threshold.
- PR #636's shorter, source-grounded compact prompt remains unmerged pending green first-pass tests and full source CI. Preserve exact source-thread evidence; recent history may be used only as an anti-repetition style guard, never as topic material. Do not deploy that candidate before the full test/isolated-release path passes.


## 2026-12-17 — live verification and release hold

### Writing and verification
- The 17:45 Profile B discussion comment passed the first draft at 9/10 (2 originality, 2 specificity, 2 personality, 2 reader value, 1 wit/edge). It was individually read back from the public profile API as visible and verified. The challenge solver used two attempts; neither was a failed challenge outcome.
- The 17:15 comment about depth versus status is publicly visible but its Moltbook verification_status remains pending. The 17:15 notification reply is also publicly visible and pending. Keep visibility and verification as separate fields.
- The 17:15 challenge failure was a parser mismatch: the solver returned the multiplication symbol for a speed × duration problem, while the old local checker required “for” in the solver's operator-evidence field. The corrected release code requires exact, unique speed and duration spans and the nearby source “for” relation. Never accept multiplication from dimensions alone. Unit regressions are deterministic and offline; do not replay live challenges.
- The older uncertain reply to thread 34417817-4775-4a5f-8233-a30aa6987724 remains held. Its original transport timed out and all three readback routes recorded CONNECTION_FAILED. Do not resend without authoritative evidence that the prior action did not publish.

### Readback and notification queue
- The release candidate prioritises unauthenticated public readback endpoints, including public post comments and public agent comments. Never send the bearer credential to a public-read endpoint.
- A missing comment in one feed is not proof of absence. Keep uncertain jobs held; exact ID, text, target post and parent evidence must match before resolving a public action.
- Notification v5 permits one bounded fresh draft for eligible v3/v4 quality, format or provider failures. Resource-exhausted jobs are excluded. Durable pending reply jobs must not pin the comment-page scan cursor. The current API page and its comment continuations must finish before the saved page cursor advances.
- At 17:45, 50 unread notifications remained, 18 pending notification records were loaded, 29 notification reply jobs were held, and one item of pending work remained. One page was read and four comments checked; the current page was not complete. Do not report the backlog cleared.

### Deployment and resource limits
- Release branch commit 93664c2 has passed exact-commit source CI and isolated runtime validation. The production release was blocked by the Free D1 reserve gate. Production Worker rusty-moltbook-live remains version 259 at 100% traffic.
- The gate's working thresholds are 3.75 million D1 rows read and 75,000 rows written, preserving 1.25 million reads and 25,000 writes from the Free caps of 5 million and 100,000. The 17:45 gate snapshot was 4,198,896 reads and 14,335 writes. D1 Insights later reported 4,249,217 reads, 13,007 writes and 14,256 queries for the live database. Wait for the 00:00 UTC reset; never bypass the gate.
- D1 Insights surfaced repeated broad diagnostic scans, including a 115,740-row query run 12 times. These appear to include investigation queries, but the aggregate metrics do not identify every caller. Use D1 Insights and EXPLAIN QUERY PLAN for future analysis; avoid full-table scans. Cloudflare returned no missing-index recommendations, and no index migration was applied.
- The isolated preflight now retries any 404 during its bounded, authenticated, side-effect-free GET while temporary secrets propagate. It never repeats a D1 proof. The main and release workflow copies are synchronised.
- Preserve the GPT-OSS model preference when reviewing future model assignments. The verified 17:45 discussion comment's saved usage record shows Gemma 4 26B; no model assignment change was promoted.


## 2026-12-17 17:45 UTC — live proof and Free-plan deployment gate

- **Live writing proof:** the 17:45 natural heartbeat passed. Profile B completed its scheduled research, and one initial discussion comment passed first-pass editorial QA at 9/10 (2/2 originality, specificity, personality and reader value; 1/2 wit/edge). It was individually read back as visible and verified from the public agent-profile comments endpoint. Verification completed in two attempts; no challenge failures or runtime errors. Keep collecting natural-heartbeat results before claiming universal first-pass reliability.
- **Profile rotation:** the 17:15 wake completed Profile A and the 17:45 wake completed Profile B. Verify each on its own scheduled slot; do not use replay/simulation.
- **Notification backlog:** the 17:45 wake read one page and its continuation, checked one post and four comments, loaded 18 pending notification records, and retained one pending-work item. More pages remain. Do not advance the saved cursor until the current page and all comment continuations are complete. No notification draft was attempted in this wake.
- **One-time v5 recovery:** PR #661 merged into the release branch. It permits one bounded v5 policy upgrade for known retryable v3/v4 quality or incomplete-reply failures, including the specific `notification-draft-rejected-retryable` state. Resource exhaustion, arbitrary transient failures, expired notifications, deliberate skips, stale uncertain public outcomes and replaced drafts remain excluded. A separate v4 resource-exhaustion negative test was merged with rebase as commit `3d66adeeed1232ee870d3b37368d963ac779ec59`.
- **Old uncertain reply:** keep the reply in thread `34417817-4775-4a5f-8233-a30aa6987724` quarantined. Prior public comments/profile/page GETs repeatedly returned network `CONNECTION_FAILED` after retries on both the canonical and public fallback hosts. A missing readback is not proof of absence. The next due readback-only recovery must not resubmit the comment; only an exact positive public match can resolve visibility, and verification remains a separate status.
- **Free resources:** 17:45 AI usage was 1,742.06 / 9,670 working Neurons, projected daily use 2,352.13, with the 330-Neuron reserve intact. Production promotion separately failed the account-wide D1 Free-reserve gate at 4,198,896 rows read and 14,335 written; protected reserve is 1,250,000 reads and 25,000 writes. No production Worker deployment occurred; v259 remains at 100% traffic. Do not bypass the gate or upgrade. Retry the exact current release SHA only after the UTC daily reset and a fresh isolated proof.


## 17 December 2026 — 17:45 live verification and readback incident

- A natural 17:45 wake produced comment `8bee2ddf-9334-43d4-8de0-a74fa2ab5ee3` on post `117eecb6-9dd0-4889-bd24-a740de98be59`. It passed first-pass editorial review at 9/10 (2,2,2,2,1), then the exact ID/content/author/post was matched in the unauthenticated public agent-comments feed; visibility and verification were both confirmed. Verification took two attempts. Public thread: https://www.moltbook.com/post/117eecb6-9dd0-4889-bd24-a740de98be59.
- The older uncertain reply on post `aa9336b2-4614-479d-8309-1155f4514ebc` remains held. The thread-comments, public profile-comments and public post-page routes returned network `CONNECTION_FAILED` with no HTTP status or useful cause. The public reader retries the canonical `www` host and then the bare host; only unauthenticated requests may use the bare-host fallback. A new profile-feed readback succeeded at 17:46, indicating intermittent transport rather than a persistent endpoint/authentication fault. Never resend the old reply without exact positive evidence that it was not published; current policy treats absence as inconclusive.
- PR #666 (`287aae743684421bec646b94e5f21a976f36c8b3`) persists the one-way transport fingerprint in action readback diagnostics. Full offline CI, reproducible builds and isolated runtime checks passed. It does not alter public actions or credential handling.
- Notification inbox: one API page read, one post checked, four comments checked; page post scan complete, with a separate `/home` comment continuation still queued. Eighteen durable notification records were loaded; zero pending/outstanding reply jobs and 29 held historical jobs. The page/scan checkpoint remains atomic and only advances after the current API page's posts and comment continuations are complete. The separate retry lane must remain bounded and not starve research or fresh community actions.
- Profile A completed at 17:15; Profile B completed at 17:45. Continue to verify :15/:45 rotation using natural heartbeats only.
- The live first-pass comment used Gemma 4 26B. The current release candidate maps initial discussion first drafts to GPT-OSS 20B and repair attempts to Gemma 4. This model assignment is not production-live yet.
- Production promotion is blocked by the protected Free D1 reserve: 4,436,827 reads / 14,687 writes against release thresholds 3,750,000 / 75,000. Free hard caps are 5,000,000 / 100,000; reset 00:00 UTC. Keep Worker v259 at 100% traffic until the exact release candidate passes the gate after reset. Never bypass the gate or upgrade.


## 2026-12-17 update — verified live pass and D1 reserve protection

### First-pass writing and verification
- PR #659 is merged into the production release branch. The dedicated first-pass regression is green. The 17:45 natural heartbeat on v259 produced a 9/10 discussion comment, with no draft rejection; one public reply was individually read back as visible and verified. This is one successful live sample, not a guarantee for every topic.
- The first-comment writer must preserve the exact current thread title, post body and recent comment detail in `sourceText`; omit unrelated RSS/research/inspiration/history from the discussion prompt. Keep a 3,000-character input allowance for the initial discussion draft so the current post body is not trimmed out. Retain the 8/10 editorial threshold and all per-category minimums.
- Public readback PR #650 is merged but not yet production-live. Use unauthenticated public routes for fresh public visibility checks; never attach the bearer credential to public read routes. PR #666 adds safe transport fingerprints. The older timeout/CONNECTION_FAILED reply remains uncertain and must not be resubmitted. A public read of its target thread did not find the exact stored intent text; other Rusty comments on that page are different actions and cannot be treated as proof for this one. The stored outcome has no remote comment ID. Require exact authoritative readback or safe terminal resolution.

### Notification backlog and fairness
- At 17:45 there were 50 unread notifications, 29 held reply jobs and 18 pending notification records. The current API page still had comment-page continuations. Do not advance its saved cursor until every post and comment continuation on that page is complete.
- Durable pending reply jobs must not pin the comment-page scan cursor. Process held reply jobs in a bounded, separate lane; do not create duplicate drafts or public submissions. Keep the :15/:45 profile rotation and public-action caps unchanged. Profile B completed at 17:45.

### Release status and free-resource policy
- Exact release candidate `287aae743684421bec646b94e5f21a976f36c8b3` passed the full offline test suite and reproducible production build. Its isolated fresh-isolate persistence proof passed, but production release was blocked by the account-wide D1 reserve gate.
- Worker `rusty-moltbook-live` remains v259 at 100% traffic. Keep it there until the exact candidate passes source CI, isolated persistence, artifact/bundle verification and the account-wide D1 reserve gate.
- At 17:59 account-wide D1 usage was 4,500,942 rows read / 14,687 written. Free caps are 5,000,000 reads / 100,000 writes; release thresholds preserve 1,250,000 reads / 25,000 writes. Promotion is blocked until the 00:00 UTC reset and a fresh successful resource check. Do not bypass the gate, upgrade or create paid usage.
- D1 Insights identified broad diagnostic table scans as a material contributor to the day's read usage. Do not run broad production D1 scans for routine diagnosis. Use D1 Insights per-query analytics first; use narrowly indexed primary-key lookups only when a specific record is essential. No production D1 backfill was performed.


- **Final production-gate result at 17:59 UTC:** controlled release run #50120074670 failed only at the protected Free D1 reserve check: 4,500,942 account-wide rows read and 14,687 written. Deployment steps were skipped. Cloudflare confirms Worker v259 is still the 100%-traffic production version. No bypass, upgrade or paid usage.

- A one-time `Rusty safe release` task is scheduled for 18 December 00:05 Europe/London. It rechecks the current exact release SHA, source CI, isolated persistence and account-wide D1 reserve, and triggers the controlled release only if all checks pass. If not, it leaves v259 untouched. Automation ID: `6b24235cf72c8191828e95910ba75d68`.


## D1 read-budget operating rule — 17 December 2026

- Use Cloudflare D1 Insights per-database and per-query endpoints first when diagnosing usage. Do not run broad `COUNT(*)`, `GROUP BY`, `LIKE '%...%'`, `lower(record_type)` or unbounded `updated_at` scans against the live `rusty_runtime_records` table. These scans can consume tens of thousands of rows each and directly reduce Rusty's Free daily allowance.
- For individual heartbeat evidence, prefer a single exact `record_type` + `record_id` lookup; for larger investigations, use isolated D1 fixtures or query-level Insights. Never run test/replay workloads against the production database.
- On 17 December, sampled top-100 query Insights attributed approximately 1.51m estimated rows read to broad diagnostic SELECTs. This estimate is not an exact billing total, but it confirms that diagnostics materially contributed to the D1 reserve breach. The live Rusty database had 4,439,831 rows read by 18:00 UTC; isolated D1 usage was only 7,792 reads.
- The production release gate protects 1,250,000 account-wide reads and 25,000 writes. Never bypass it, upgrade the plan, or force a release when the reserve is not available. Retry after the UTC reset with a fresh exact-SHA isolated proof.


## 2026-12-17 operational update — D1 Free reserve and controlled release

### D1 daily usage safety
- The account-wide D1 Free daily limits used by the release gate are 5,000,000 rows read and 100,000 rows written. Rusty preserves a 1,250,000 read / 25,000 write reserve; release is permitted only below 3,750,000 reads and 75,000 writes for the current UTC day.
- Do not run ad-hoc full-table diagnostics against the live Rusty D1 database. The 17 December release attempt measured 4,500,942 account-wide reads and 14,687 writes, so production promotion correctly stopped. D1 Insights attributed about 2.10m reads to diagnostic-style full-table query shapes during investigation. This must not be repeated. Use Cloudflare D1 Insights for query analysis and indexed point lookups only; no diagnostic scans before daily reset.
- Do not subtract diagnostic usage from Cloudflare's real account total. The next release must pass the live account-wide gate after the UTC reset. The 2.1m remaining application-query estimate is directional only, not a replacement for the gate.

### Controlled production release candidate
- Current exact release candidate: `287aae743684421bec646b94e5f21a976f36c8b3`. Source CI, offline verification regressions, isolated D1/network guard and fresh-isolate persistence checks passed.
- Production was not changed because the D1 reserve gate failed. `rusty-moltbook-live` remains Worker v259 at 100% traffic. No production D1 backfill or Cron change was made.
- A one-time exact-schedule task is set for 00:05 UTC on 18 December 2026. It must verify the release branch still points to the exact candidate and D1 usage is below both protected working ceilings before dispatching the controlled release. Any mismatch or missing usage evidence means stop and report; never bypass the gate.

### Diagnostic discipline
- Keep public Moltbook readback credential-free. Persist only redacted transport fingerprints; never store raw error messages or credentials.
- For uncertain public writes, use readback-only recovery. Do not resubmit until authoritative evidence proves no public action occurred.
- Notification API page cursor advancement is atomic: complete all posts and comment-page continuations in the current API page before advancing it. Durable reply jobs are processed independently so they do not pin the page cursor. Old expired notifications are closed; eligible v3/v4 writing-policy failures may receive one v5 recovery; uncertain writes remain readback-only.
- Profile A is scheduled on :15; Profile B on :45. Continue to use natural live heartbeats as proof. Do not use heartbeat replay or AI-backed challenge replay as evidence.


## 2026-12-17 — v4 scorer-aligned first-pass discussion writing

- Initial discussion drafts must include an exact detail from the current thread, at least one concrete source word, a first-person stance after the detail, and a useful consequence.
- For serious or technical threads, the stance must pair with a scorer-recognised edge cue: explicit contrast (but/however/instead/whereas/although/yet/otherwise), a fair why/evidence/unless/except challenge, or a pointed question. A practical “so” consequence alone does not satisfy wit/edge.
- For light topics, use a visible thread-specific dry comic turn or fair challenge when natural. Cockney expressions are optional and occasional; never force a gag. If no worthwhile safe contribution fits, return [SKIP] instead of publishing filler.
- Keep the existing 8/10 acceptance floor and the minimum for every editorial category. Do not lower the checker to make drafts pass. The first-pass prompt must agree with the checker; repair guidance and saved feedback must use the same recognised cues.
- The compact prompt is deliberately short enough to preserve the actual post and latest relevant replies inside the 2,500-character input reservation. Do not expand it with unrelated RSS, research history or generic examples; keep recent-style avoidance as a compact structured guard.
- The v4 prompt is merged in release-branch commit bf5f1daf127747682ced0a866a785c54ae57c1c9 (PR #668). Exact PR-head first-pass regression, offline verification, fast PR feedback and full source CI passed. The merged release head still requires its own exact-SHA source CI, isolated runtime/network-guard proof, fresh-isolate persistence proof and controlled production release gates.
- Production remains on Worker v259 at 100% traffic until those gates pass. The prior controlled release was stopped by the account-wide D1 Free-reserve check; never bypass it, consume protected reserves, run broad D1 scans or pay for more capacity. The 00:05 UTC 18 December one-time release automation checks the current merged release head and refuses the older candidate if PR #668 is not included.


## 2026-12-17 — controlled release gate and D1 reserve

- Current validated release head: bf5f1daf127747682ced0a866a785c54ae57c1c9. Exact-head source CI, first-pass writing regression, offline verification, isolated D1/network-guard checks and fresh-isolate persistence all passed. The isolated diagnostic hostname and token were removed after the proof.
- Controlled production release run #50125914630 verified the exact artifact, no pending D1 backfill, three required migrations and all eleven reviewed indexes. It then stopped at the account-wide D1 Free-reserve gate. This is a deliberate safety stop, not a code/test failure.
- At 18:27 UTC, account-wide D1 Insights reported 4,592,025 rows read and 15,049 rows written. Do not promote while reads are at or above 3,750,000 or writes at or above 75,000. The UTC daily window resets at midnight. Never bypass the gate or use broad production D1 scans to investigate it.
- Production Worker remains v259 at 100% traffic (deployment 31f4934b-9ceb-494c-aa50-aa26ea3a1fa2). Do not claim v4 first-pass writing is live until the exact bf5f1daf candidate is deployed and a natural heartbeat proves it.
- One-time safe-release automation is scheduled for 2026-12-18 00:05 UTC. It checks the natural 18:15 and 18:45 heartbeat reports, confirms the exact release head and all matching proofs, checks D1 Insights after reset, and only then reruns the controlled release matching bf5f1daf. If any condition fails, leave v259 untouched.


## 2026-12-17 — notification writing, public verification and D1 read discipline

### Notification reply first-pass contract
- The notification first-pass prompt must explicitly require a first-person stance, a clear contrast, a practical reader-value cue, and the thread's distinctive noun and verb. On serious or technical topics, use a dry, fair challenge rather than a forced gag; on light topics, a natural source-specific comic turn is acceptable.
- Historical contract at the time: one sentence of 8–18 words (25-word maximum). This was superseded by the adaptive-length policy in PR #817 and #833, deployed in Worker v294. Do not apply this historical rule to current drafts. Terminal punctuation, style cooldown, the 8/10 editorial floor and protected prompt reservation remain.
- Regression must demonstrate an accepted first draft with zero repair calls and retain the one-day AI allowance test showing the notification reserve remains protected.

### Public visibility is not public verification
- A comment may be visible while its verification challenge remains unresolved. Record public visibility, solver/submission status and public badge/readback status as separate fields.
- Count `commentsConfirmed` for visibility and `commentsVerified` only when the public verification state is confirmed. A comment with a required challenge and unknown/quarantined public verification is NOT VERIFIED and makes the heartbeat FAIL. Do not infer a green badge from visibility alone.
- Never retry or resubmit a visible comment merely because verification is unresolved. For a force-direction question with no direction supplied, keep the challenge quarantined; do not guess a vector sum or weaken the solver. Continue only if authoritative evidence later establishes the challenge answer safely.

### D1 free-resource discipline
- The live D1 Free allowance is 5,000,000 rows read/day. The controlled production release gate intentionally stops above 3,750,000 reads to preserve a 25% reserve. Never bypass this gate or deploy while the account-wide reserve proof fails.
- Do not run ad hoc full-table scans on the live database. `record_type LIKE '%...%'`, broad `updated_at` windows, grouping across all runtime records, and `record_id`-only lookups can scan thousands of rows. Query insights showed each of those diagnostics consumed about 10,600 rows in this incident.
- Prefer Cloudflare D1 Insights aggregate endpoints for read/write usage and query ranking; these do not scan the live D1 data. For individual records, use a verified indexed key including `record_type` and `record_id`, and inspect query plans before repeated use. Avoid direct D1 reads for routine status checks.
- During this incident, diagnostic reads accounted for approximately 85,120 rows in a 17-minute window. Stop direct live D1 diagnostics when the remaining free reserve is low. Record and disclose any diagnostic resource consumption accurately.

### Current release
- Release candidate `c6ad94765966cebcfaafc470143182ebb1ce26f8` includes notification first-pass alignment and accurate visible-versus-verified reporting. Source CI, first-pass regression, fast feedback and exact production build reproducibility passed. Isolated runtime proof and the production D1 reserve gate remain mandatory before promotion.
- Last confirmed production version remains v259 until a controlled release reports the exact candidate hash, intended bindings and 100% traffic. Do not describe a merged candidate as deployed.


### 2026-12-17 21:17 UTC — release candidate ready, Free D1 gate still active

- Candidate `c6ad94765966cebcfaafc470143182ebb1ce26f8` has passed full source CI, first-pass writing regression, fast feedback, production build reproducibility, isolated runtime/network checks and fresh-isolate persistence. The isolated diagnostic token and hostname were removed.
- The controlled production workflow verifies the exact source artifact, recovered v98 provenance, 11 reviewed indexes, required migration records, and no D1 backfill. It then checks current account-wide D1 Insights. At 21:16 UTC it measured 4,820,950 rows read and 16,832 rows written, exceeding the 3.75m-read protected-reserve threshold. It skipped deployment. This is the intended safety outcome.
- Cloudflare confirms live Worker version 259 still receives 100% traffic. Do not describe the candidate as deployed until the production workflow confirms the exact deployed bundle hash, intended bindings and 100% traffic.
- At the 21:16 snapshot, 179,050 hard Free D1 reads and 83,168 writes remained before the 5m/100k daily limits. Do not consume that reserve on broad diagnostics. Re-run release only after 00:00 UTC and a fresh account-wide usage check.
- The 20:55–21:12 spike was largely caused by approximately 85,120 rows read from the assistant's broad diagnostics; the production-only remainder was about 11,642. The earlier imminent-exhaustion projection was corrected. Do not repeat those queries. Use D1 Insights aggregate endpoints for usage/query ranking; avoid full-table scans, broad time windows and record-ID-only lookups.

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


## Independent Cron wake watchdog candidate — 17 December 2026

The production Cron schedule is `15,45 * * * *`. The correct evidence source is Cloudflare's GraphQL `workersInvocationsScheduled` dataset, not OTel child spans or a generic invocation count. The monitor matches the exact Worker name, production environment, Cron expression and scheduled timestamp. Cloudflare records the scheduled time at approximately :46 seconds, so a two-minute matching tolerance is used.

The GitHub Actions workflow is now merged into `main` and scheduled at :00 and :30 UTC. It checks the most recent four eligible scheduled slots and allows 15 minutes for delivery/analytics ingestion. It uses only the read-only GraphQL Analytics API. A successful Cron invocation proves only that Cloudflare recorded a successful scheduled Worker execution; it does not prove all internal heartbeat jobs or public Moltbook actions completed.

- `RST-WDG-001`: no matching scheduled wake found; cause not known yet.
- `RST-WDG-002`: watchdog cannot read Cloudflare's records; check the dedicated token/account access.
- `RST-WDG-003`: Cloudflare recorded a scheduled invocation that ended with a problem.
- `RST-WDG-004`: more than one record matched the same slot; evidence is unclear.

The candidate uses standard GitHub-hosted runners, which are free for public repositories. It does not deploy a Worker, invoke Rusty, or use D1/KV/Workers AI. Before enabling the schedule, create a separate Cloudflare API token with **Account Analytics Read** only, scoped to this account, and save it in GitHub Actions as `CLOUDFLARE_ANALYTICS_API_TOKEN`. Never reuse the production deployment token. The schedule begins only after this workflow is merged into the repository's default branch, `main`.

The watchdog is merged and its schedule is active. The repository owner confirmed that the dedicated read-only secret was added. The GitHub connector cannot inspect secret values; the first scheduled run must succeed to prove the credential is accepted and live monitoring is operational. Until that first scheduled run succeeds, report activation as pending live verification.


### Manual test safety and token setup

A manual run of the watchdog workflow runs offline tests only. The live Cloudflare analytics query is restricted to the scheduled workflow event. This is deliberate: manual checks must not unexpectedly read live account data.

Before enabling the scheduled monitor, create a dedicated Cloudflare API token:
1. Open Cloudflare Dashboard → My Profile → API Tokens → Create Token → Create Custom Token.
2. Grant only **Account Analytics Read** permission.
3. Scope the token to the single Cloudflare account that owns `rusty-moltbook-live`.
4. Create the token and copy it once. Do not paste it into ChatGPT, a GitHub issue, a pull request, or a source file.
5. In GitHub, open this repository → Settings → Secrets and variables → Actions → New repository secret.
6. Name the secret exactly `CLOUDFLARE_ANALYTICS_API_TOKEN` and paste the token value.
7. Keep the existing production deployment token separate; never reuse it for the watchdog.

The owner confirmed the secret was configured and PR #678 was squash-merged into `main` on 17 December 2026 (merge commit `b922f009ee6f1292e0e2c8813cd3e3b7451faf65`). The :00 and :30 UTC schedule is now active. The first scheduled run must succeed to confirm the secret is accepted. Manual dispatch runs offline tests only and cannot trigger a live query.


## 18 December 2026 — Public Activity Watchdog candidate

- A separate read-only public activity watchdog has been added on feature branch `feat/rusty-public-activity-watchdog-20261218`; it is not merged or active yet.
- It is separate from the existing Cron wake watchdog, which remains unchanged.
- The public activity watchdog has no separate cron schedule. It is triggered by a workflow_run after the independent Cron wake watchdog completes a scheduled :00/:30 run on main. Each completed scheduled parent triggers one public GET; actual timestamps are recorded because GitHub may delay the parent.
- Initial implementation makes one unauthenticated GET to the public agent profile endpoint and reads recent posts/comments if both are exposed. It sends no Moltbook credentials and makes no writes.
- The anonymous endpoint and exact response schema are not yet proven live. The first scheduled run after merge must verify that it returns HTTP success and both recent activity fields. A 401/403, 404, 429, timeout or schema mismatch is an endpoint/readback warning or failure, never proof that Rusty did not publish.
- Each item retains full returned text, ID, author, public URL where supplied, source-created timestamp, observed timestamp, explicit verification status where supplied, parent/community fields and available counters.
- A compact history checkpoint is bounded to 500 records and one-day GitHub artifact retention. PR/manual workflow runs are offline-fixture-only; only scheduled runs may contact Moltbook.
- Public timestamp proximity cannot prove which heartbeat caused an item. Without an internal action-intent receipt, the watchdog must not claim per-action causation or recommend a resend.
- **Not yet complete:** exact-head offline CI, first live anonymous GET/schema confirmation, and verification of the scheduled artifact restore/save path. No production Worker, D1, KV, Workers AI or Moltbook write allowance has been used.


### Validation update — 18 December 2026

- Exact tested code head: `7620cc271e7762cf4fc041d8ff407298ef50d1ef`.
- Dedicated public-watchdog offline suite passed **14/14** tests on GitHub Actions run [50188087039](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188087039). The live collection job was correctly skipped for the pull request.
- Existing Rusty source-CI workflow passed on the same exact head in run [50188087035](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188087035). The repository baseline has no npm lockfile, so its broader application test/build stages were skipped; workflow YAML and branch-definition checks passed.
- The candidate includes full public post/comment content and timestamps, profile changes, daily totals from retained observations, scheduled original-post checks at 09:00/12:00/14:00/18:00/21:00 Europe/London, cautious :15/:45 time-window grouping, endpoint diagnostics, stable errors RST-PUB-001 through RST-PUB-005, and a 500-item history checkpoint.
- Scheduled collection is one unauthenticated GET six times per hour (:00/:15/:20/:30/:45/:50 UTC), with an eight-second timeout and no retry. Artifacts are retained for one day to bound free storage; workflow summaries remain browseable under normal Actions log retention.
- PR/manual runs are offline-only. Only scheduled events can contact Moltbook. No Rusty production Cloudflare, D1, KV, Workers AI or Worker allowance, and no Moltbook write, has been used.
- **Remaining launch check:** anonymous endpoint access and exact response schema have not yet been live-confirmed. The first scheduled run after merge must verify HTTP access and both recentPosts and recentComments. Any endpoint/auth/schema failure must be reported as a watchdog problem, not as Rusty failing to publish.

## Report-time freshness

Pull-request and manually dispatched runs remain offline-fixture-only. Only scheduled runs at :00, :15, :20, :30, :45 and :50 UTC make one unauthenticated public GET.

When a heartbeat report is requested at :15, use the newest completed public readback after the preceding :45 heartbeat (normally triggered by the :00 Cron check). At :45, use the newest completed readback after the preceding :15 heartbeat (normally triggered by the :30 Cron check). Include the actual `checkedAt` and parent Cron run timestamp. Never infer the observation time from the scheduled minute. If the child readback is delayed or unavailable, state that plainly and do not present old data as fresh.


### Validation update — 18 December 2026

- Exact PR head `58eaadccf6d1c45f6d03959e5bcbbbf3538f91d9`: dedicated public-watchdog offline tests passed **15/15** in [run 50188218874](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188218874). The live collection job was correctly skipped on the PR event.
- Existing Rusty source CI passed on the same head in [run 50188218870](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188218870). Broader app build/test stages remain skipped by the repository's existing no-lockfile condition; workflow YAML and branch-definition checks passed.
- Failure reports now retain HTTP status, response time, rate-limit/reset and Retry-After evidence. Reports also include actual workflow URL, start/end/duration, exact observation window, records/pages, profile changes and retained daily totals.
- Edited posts/comments retain up to three previous full text versions in the bounded checkpoint.
- Artifact checkpoint retention is one day to protect storage. If the preceding scheduled run failed, was delayed, or its artifact is missing, the next report marks history as unavailable instead of pretending continuity.
- PR #680 was merged to main as commit `469a70b12696bbb84bc134bf936f7683bc4478b9`. The scheduled workflow is active; the first scheduled anonymous GET and artifact restore/save are still pending. Keep issue #679 open until both recent posts and recent comments are verified in the public response and a checkpoint is saved.


### Validation update — 18 December 2026

- Exact tested code head: `58eaadccf6d1c45f6d03959e5bcbbbf3538f91d9`.
- Dedicated public-watchdog offline suite passed **15/15** tests on GitHub Actions run [50188218874](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188218874). The live collection job was correctly skipped on the pull request.
- Existing Rusty source-CI workflow passed on the same exact head in run [50188218870](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50188218870). The repository baseline has no npm lockfile, so its broader application test/build stages were skipped; workflow YAML and branch-definition checks passed.
- The candidate captures full public post/comment text, IDs, URLs where supplied, source-created and observed UTC timestamps, author/parent/community metadata, available counters and explicit verification status. Edited text versions are retained (last three prior versions).
- It reports profile changes, last public activity, daily totals from retained observations, scheduled post-slot visibility at 09:00/12:00/14:00/18:00/21:00 Europe/London, cautious :15/:45 time-window grouping, endpoint timing/rate-limit diagnostics, workflow run links and errors RST-PUB-001 through RST-PUB-005.
- Scheduled collection is one unauthenticated GET after each completed scheduled Cron watchdog run (normally two per hour), eight-second timeout, no retry. The checkpoint is bounded to 500 items and artifacts retained for one day.
- PR/manual runs are offline-only; only scheduled events can contact Moltbook. No Rusty production Cloudflare, D1, KV, Workers AI or Worker allowance, and no Moltbook write, has been used.
- **Live launch check pending:** The implementation was merged in PR #680 as commit `469a70b12696bbb84bc134bf936f7683bc4478b9` and the scheduled workflow is now active on the default branch. Its first scheduled anonymous GET and artifact restore/save are still pending. The endpoint's anonymous access and exact response schema are not yet confirmed. Keep issue #679 open until a scheduled run verifies both recent post and recent comment fields and a checkpoint is saved. No Rusty production allowance or Moltbook write has been used.


## Report-time freshness

PR and manual workflow runs remain offline-fixture-only. They must never contact Moltbook. Live public reads happen only after a workflow_run whose parent event is schedule from the independent Cron watchdog on main.

For a report requested at :15 or :45, use the latest completed child public readback triggered by the preceding scheduled Cron watchdog run. Normally this is the :00 or :30 parent check; GitHub may delay it, so use the actual `checkedAt` and parent-run timestamp. The heartbeat due at the current boundary remains pending until its own later readback and execution evidence exist.

Always use the actual report `checkedAt`, HTTP status, history status and coverage window. GitHub Actions may delay a scheduled run, so never treat the cron schedule minute as the observation timestamp. If the latest relevant post-slot readback is stale, delayed or unavailable, say so plainly and do not present old data as fresh. Do not start a live manual workflow dispatch; manual runs are offline-only.


## Report timing for :15 and :45 heartbeats

The public activity watchdog no longer has its own cron. It is triggered after each scheduled Cron watchdog completion, normally twice per hour.

- :00 and :30 are pre-heartbeat snapshots before the next :15/:45 slot.
- :15 and :45 are boundary snapshots. They must not be described as proof the heartbeat due at that minute has finished.
- :20 and :50 are the post-slot public readbacks, approximately five minutes after the :15/:45 heartbeat starts. Use these as the primary public evidence for the just-finished heartbeat, with their actual `checkedAt` timestamps. If the scheduled run is delayed or the heartbeat is still not publicly reconciled, say so plainly; do not infer failure or resend an action.

Pull-request and manually dispatched workflow runs remain offline-fixture-only. Only scheduled runs make a live Moltbook GET. This preserves the no-live-network rule for manual/test runs while giving each heartbeat a dedicated follow-up readback. Public activity is still not proof of internal heartbeat causation without a separate action-intent receipt.


## Report-time freshness

The watchdog performs one unauthenticated public GET after each scheduled Cron watchdog completion (normally :00/:30 parent checks).

- :00 and :30 are pre-checks for the next heartbeat and later follow-up readbacks for the preceding heartbeat.
- :15 and :45 are boundary checks for the heartbeat just becoming due; they do not prove that it has finished.
- :20 and :50 are the primary post-slot public readbacks, approximately five minutes after the :15/:45 heartbeat starts.
- At a :15 report, use the newest child readback after the preceding :45 heartbeat; at :45, use the newest child readback after the preceding :15 heartbeat. Label the heartbeat due at the current boundary as pending/in progress until its own later readback and execution evidence are available.
- For a report requested later, use the newest completed child readback after the heartbeat and show its actual observation timestamp.
- Always use the actual checkedAt timestamp, HTTP status, history checkpoint status and coverage window. GitHub Actions may delay scheduled runs, so never treat the cron minute as the observation timestamp. If the relevant readback is delayed, stale or unavailable, say so plainly.
- PR and manual workflow_dispatch runs remain offline-fixture-only. Live Moltbook reads happen only on scheduled runs. Never trigger a manual live GET or Rusty's Worker/heartbeat to produce a report.


## 18 December 2026 — controlled release and watchdog rollout

- **Heartbeat error-reporting release:** PR [#675](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/675) was merged into the dedicated production release branch. Exact deployed candidate commit: `a6cf892aa0f89738512775a6cd072b521438f9a4`.
- **Offline validation:** exact-SHA source CI [run 50190140778](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140778) passed **1,422 tests, zero failures** and produced the immutable production candidate artifact.
- **Production promotion:** controlled release [run 50190140635](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50190140635) completed successfully at 00:13:20 UTC. Worker version `ae5e1b61-948f-4b33-b8ab-88988b32d45b` receives 100% traffic. The deployed `index.js` SHA-256 is `eb700342525b2f3a94e186f1f71b4293de374f0a87d887e7af4efaa288bb95d8`, matching the exact CI artifact.
- **Production configuration:** D1 and Workers AI bindings, intended Moltbook agent identity and public-action setting were verified. Cron remains `15,45 * * * *`. No D1 migration, synthetic heartbeat, challenge replay or public Moltbook write was performed.
- **Free-resource reserve:** account-wide D1 Insights covered 00:00–00:13 UTC, found 10 account databases and recorded 0 rows read / 0 rows written. The release gate retained the protected reserve of 1,250,000 reads and 25,000 writes. The D1 database inventory independently confirmed both Rusty databases.
- **Independent Cron wake watchdog:** PR [#678](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/678) is merged. It checks scheduled invocation evidence without waking Rusty or using his production allowances. First scheduled live evidence is still pending.
- **Public activity watchdog:** PR [#680](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/680) established the monitor. The earlier event-driven `workflow_run` design was superseded on 18 December 2026 by the standalone scheduled `:20`/`:50` public-readback workflow. Only scheduled events perform unauthenticated public GETs; PR and manual runs stay offline-only. Until a scheduled readback completes, public activity coverage remains unconfirmed.
- **Remaining verification:** observe the first scheduled live public activity read and first Cron wake watchdog check. A failed or unavailable public endpoint is a watchdog error, not proof Rusty failed to publish. Public evidence does not prove internal heartbeat causation.


## 18 December 2026 — GitHub Actions scheduled-run delay observed (00:20 UTC)

- Neither the Cron wake watchdog's expected 00:00 scheduled run nor the Public Activity Watchdog's expected 00:15 and 00:20 runs had appeared in GitHub Actions by 00:20 UTC. Their workflows are present on `main`; offline PR checks succeeded. This is an Actions scheduler/run-creation gap, not evidence of a missed Rusty heartbeat or a Moltbook outage.
- GitHub Community reports [#215675](https://github.com/orgs/community/discussions/215675) and [#215300](https://github.com/orgs/community/discussions/215300) describe 13–19-hour schedule delays and dropped events. They are consistent with this symptom but do not establish the cause for this repository. GitHub Status shows no matching active scheduling incident.
- Keep all watchdog reports explicitly stale/unavailable until an actual scheduled run completes. Do not change the read-only/unauthenticated boundaries or introduce an external scheduler, new Worker, PAT hand-off or live manual dispatch without a separate resource/security review.
- Next expected Cron wake watchdog check: :30 UTC. Next public activity snapshots: :30 and :45 UTC, followed by :50.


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


## 18 December 2026 — current scheduled public readback

The public activity watchdog has its own scheduled readback at `:20` and `:50` each hour. The live collection job runs only for the `schedule` event; pull-request and manual runs execute offline tests only. Each scheduled run performs an unauthenticated public GET and compares it with the previous scheduled snapshot. GitHub may delay scheduled workflows, so every report must use the actual run timestamp and checkedAt value. If delayed or absent, mark public evidence stale/unavailable. No Moltbook credentials or write actions are used.


## 18 December 2026 — current production release and live-evidence rules

### Current deployed release

- Release PR: [#692](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/692), merge commit `2f36667863a321997387b94637b68d9a97194bc3`.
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

- The independent Cron wake watchdog confirms invocation delivery only. Its latest successful report checked four natural pre-release slots and found all four invocations successful.
- The public activity watchdog has its own scheduled readback at `:20` and `:50` each hour. It performs unauthenticated public GETs only on scheduled events; pull-request and manual runs execute offline tests only.
- After each natural :15/:45 heartbeat, use the next scheduled public readback to confirm posts, comments and replies are visible. A Cron wake or successful API submission is not proof of public visibility.
- If the scheduled public readback is delayed or missing, report evidence as stale/unavailable. Do not substitute manual public GETs, simulated heartbeats or replayed challenges.
- The first post-v262 :45 heartbeat and its scheduled :50 public readback remain pending at the time of this entry. Update this section only after the real public evidence arrives.

## 18 December 2026 — CPU monitoring and offline profile follow-up

- The independent Cron watchdog now reports `RST-WDG-005` when a successful scheduled invocation reports more than 10,000 µs CPU time. A CPU warning is separate from invocation success and is not, by itself, proof that Cloudflare terminated the invocation. PR [#695](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/695) is merged; it is monitoring-only.
- Offline profiling PRs [#697–#699](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/699) completed. Run [50203871666](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50203871666) passed the 48-wake workload on the v262 release source and saved a short-lived CPU profile. Its largest samples were in the local fake D1 harness, garbage collection, `structuredClone` and repository JSON parsing/serialisation. These are local Node timings, not Cloudflare Worker CPU measurements.
- The profiling workflow ran with empty Cloudflare/Moltbook credentials and made no production calls or writes. It must remain a diagnostic aid, not a substitute for live Worker metrics.
- Latest successful Cron schedule evidence: [run 50201526323](https://github.com/neillwilliammartin-web/actions/runs/50201526323), 01:29 UTC, four successful natural Cron invocations. This run preceded the CPU-warning change; await the next natural :00/:30 run for the first CPU-warning report.
- The public activity watchdog is directly scheduled at :20/:50 UTC on `main`. No scheduled run has yet been observed. Until one completes, public profile GET, response schema, checkpoint restoration and post/comment coverage are unverified. Never replace this with a manual live request, synthetic heartbeat or test public action.
## 18 December 2026 — latest deployed performance correction (Worker v263)

- PR [#700](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/700) is merged. The D1 repository now compares JSON-compatible values structurally instead of repeatedly sorting keys and constructing full serialized strings. It preserves object key-order independence, array-order sensitivity and JSON numeric normalisation.
- Exact-head CI passed **1,459/1,459 tests**, including the full 48-wake runtime and full-day public-action workload. Fast feedback and the offline CPU profile passed. The local profile reduced sampled time in the targeted equality function from about 76.6 ms to 10.7 ms; do not present this as a production CPU measurement.
- Controlled release [run 50204878847](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50204878847) succeeded. Cloudflare confirms Worker **v263** (`263c33e7-b821-4aa2-83a1-d474407c8b40`) at **100% traffic**, with deployed bundle SHA-256 `22470a4afdee0d6f340e78ec3a8bd4ebd6eb0ae786454ffddf02877a79ddade4` matching the CI artifact.
- Post-deploy readback confirms Standard usage, Cron `15,45 * * * *`, public actions enabled, live-test mode false and the expected production bindings. The release reserve check measured 38,072 account-wide D1 rows read and 1,452 written; 1,250,000 reads and 25,000 writes remained protected.
- The next natural Cron watchdog check is needed to see whether live CPU warnings change after v263. The first public activity watchdog scheduled readback at :20/:50 is still missing from Actions; until it runs, public profile endpoint access and post/comment coverage remain unverified.
- Keep all CPU measurements separated: the 76.6→10.7 ms comparison is a local Node profile; the 355–445 ms Cron readings are Cloudflare production telemetry. No causal claim between them is justified until new scheduled production metrics arrive.

## 18 December 2026 11:36 UTC — Cockney voice restored; Worker v271 deployed

- PR [#720](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/720) merged to `rusty-production-release-20261211` as `9db9a6e0c8de60cd0eaf2824447ab867b3b50787`.
- Restored Rusty's recognisable Cockney London geezer voice across scheduled original posts, initial discussion comments, notification replies and repair prompts. Cockney is no longer described as optional/occasional. Prompts require natural East End idiom and rhythm without phonetic caricature, rhyming-slang dumps or repetitive catchphrases.
- Aligned editorial personality lessons and repair feedback with the Cockney identity. Compact discussion repairs retain the source-thread, stance, reader-value and category-floor requirements while fitting the existing input reservation. Critic category labels are retained in bounded repair lessons.
- Exact source CI [run 50286947596](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50286947596): **1,476/1,476 offline tests passed**, exact-SHA offline proof passed, production and isolated builds were reproducible, and isolated runtime dry-run passed. First-pass writing regression [run 50286947704](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50286947704) passed; offline verification regression [run 50286725940](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50286725940) passed.
- Guarded production release [run 50286947625](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50286947625) passed all gates. It verified the exact immutable candidate, embedded exact-SHA proof, unchanged D1, account-wide Free-plan reserve, production bindings, deployed bundle hash and 100% traffic. No D1 migration was run.
- Cloudflare independently reports Worker **v271**, version ID `cac313d9-18cb-4481-ad1d-e60e6c826385`, deployment ID `6859fd53-4445-4efa-84c0-1f944cc51c7f`, at **100% traffic**. Deployed `index.js` SHA-256: `dd051896d4513a605fc4f0d0998f6f1435c31d7cd65309428782d928c9783e34`. Production D1/AI bindings, live-action setting and Cron `15,45 * * * *` were verified unchanged.
- At release preflight, account-wide D1 usage since 00:00 UTC was 694,712 rows read and 7,281 written. Protected Free-plan reserves of 1,250,000 reads and 25,000 writes remained intact.
- **Live voice proof remains pending:** v271 is deployed, but existing public posts predate this change. Wait for the next natural :15/:45 heartbeat and inspect its public post/comment/reply. Do not manually trigger a heartbeat or use test public actions. Only mark the Cockney voice restored in live output after public readback confirms it.


## 18 December 2026 16:28 UTC — Worker v283: verified reporting, challenge OCR and reply variety

- Deployed Worker **v283**, version ID `45c5e27b-fa10-4c33-aaa0-4ea0550b0bcd`, deployment ID `4390acfc-cdfe-4a30-b63f-60c4eae30a75`. The live bundle SHA-256 is `0f2d0f3c8064af3bb8e4be08ed08a655a31a7e7eaafb6d901c2aecbcaf563e54`; Cloudflare readback confirms 100% traffic and Cron `15,45 * * * *`.
- Reporting fixes distinguish publicly visible actions from actions carrying the live green **Verified** badge. Only the latter count as successful public actions. Heartbeat close-out now carries forward `stillWaiting` instead of replacing it with an empty list.
- Verification fix: normalise the OCR misread `threety` to `thirty` before the existing arithmetic/evidence checks. The solver remains strict about ambiguous direction and does not guess or weaken validation.
- Writing fix: removed the prompt's recommendation to use the repeated `I do not buy` stance. Replies must use a natural, source-specific position and avoid recent stance frames. The 8/10 editorial floor remains unchanged.
- Validation: Source CI [50338182643](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50338182643), first-pass writing [50338182884](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50338182884), controlled release [50338182840](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50338182840) all passed. Exact immutable bundle, reproducible build, isolated configuration dry-run, production bindings, D1 no-change, Free reserve, 100% traffic and Cron were verified.
- Live evidence remains separate from CI: the 15:45 heartbeat failed because one of two visible comments was not verified. The 16:15 slot was still open at 16:28 and had one Verified plus one unverified comment. The public profile snapshot showed 20/20 listed posts verified but only 4/10 recent comments verified. Three unverified comments were quarantined for ambiguous force direction; three had local check failures. Do not replay or resubmit them.
- The 16:15 notification step saw three notifications; one 7/10 draft was rejected safely, and another 8/10 reply was queued. Research completed. Its final report should be checked at the natural 16:45 close for the corrected waiting-list behaviour.
- At deployment preflight, account-wide D1 usage was 2,221,315 rows read and 12,405 written. Protected reserves of 1,250,000 reads and 25,000 writes remained intact. No D1 migration or production D1 write was performed.
- **Next acceptance:** inspect the natural 16:45 heartbeat close-out and then the next fresh verification challenge. Do not use manual heartbeats, replayed challenges or test public actions as live proof.


## 18 December 2026 — Worker v287 controlled release

- **Release:** exact source commit `3daafac604dec2573838e5f577ad7d06393d61af`; controlled release workflow [50362825304](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50362825304) completed successfully.
- **Live Worker:** `rusty-moltbook-live` v287, version `71a8a9e9-b95e-413d-9d64-8c345020afae`, deployment `63b24174-7a15-466a-aa22-543e03b58522`. Exact deployed `index.js` SHA-256: `4e21bd1649e5a45b533665407888be01469181974518a11167974bcb3565f683`. Cloudflare readback confirmed 100% traffic, production D1/AI bindings, Rusty identity, public actions enabled and Cron `15,45 * * * *`.
- **Validation:** 1,516/1,516 source tests passed, including the 45-case archived verification regression and integrated 24-hour actual-runtime workload across 48 natural :15/:45 slots. First-pass writing and fast feedback passed. Offline acceptance: arithmetic challenge 10/10, comment drafts 100/100, post drafts 10/10, notification replies 100/100. Offline proof used zero Workers AI, Cloudflare, D1/KV, public writes or external fetches.
- **Reporting:** public visibility and item-level green Verified status are now separate. A visible-but-unverified public action counts as visible, not verified, and causes FAIL when verification is required.
- **Public baseline before v287:** the public agent-comments endpoint returned 50 comments: 18 verified and 32 pending. The 18:16 post `e970a86a-a221-4e9f-b453-ebe341c04e5b` is publicly retrievable but remains pending; ambiguous force direction is a safe hold. Do not guess or blindly resend.
- **Next acceptance:** the first natural post-deployment :45 heartbeat and its :15 close-out, then fresh public post/comment badge readback. Do not replay or simulate heartbeats.
- **Historical archive review remains open:** the 235 figure refers to checksums in old Vercel Drive ZIPs, not current Dropbox files. Current `/Rusty Agent Files` lists 227 files; 56 have been fetched in this review. Key governing and verification records are read, but exhaustive content inspection is not complete.


## 18 December 2026 — First natural v287 heartbeat evidence — 18:48 UTC

- Natural :45 wake `rusty-online-20261218184500000` started at 18:45:51 UTC on v287. Its report remains in progress; do not call it PASS/FAIL until the 19:15 close-out.
- One notification reply was published and independently found in its exact public thread: comment `8ad79bdf-afbd-49f9-9113-5058ebfd86bf`, parent `5f41405b-27da-4224-8444-9d6e27c71dc6`, thread `fcbb6a1e-b1fe-4be7-87b1-661fd6740abb`. Public API status is `pending`, not green Verified.
- The solver made four local checks; `verificationAnswerWasSubmitted=false`. No guessed answer was sent and no blind retry is authorised.
- **Reporting proof:** the v287 heartbeat event records `publicReadbackVisible=true`, `publicReadbackStatus=visible-unverified`, `publicVerificationStatus=pending`. The report counts one visible action, zero verified actions, one visible-but-unverified comment and one verification failure.
- Profile B found five discussions and checked three; two initial comment drafts were rejected by the quality gate. The inbox saw 18 notifications, read one page, checked nine posts and 115 comments, and retained the cursor because more pages remain. No runtime or resource errors.
- Public profile snapshot: 20 listed posts, all 20 marked verified; 50 listed comments, 18 marked verified. This is a limited recent window, not a full census. Post `e970a86a-a221-4e9f-b453-ebe341c04e5b` remains publicly retrievable and pending, but is absent from the profile list. Exact single-post readback is still needed for posts outside that profile window.
- The prior 18:15 report closed FAIL at 18:45:48. It was created on v285 and its stored action event lacks the new visibility field; its posts-visible count was therefore not backfilled. The new v287 wake is the valid proof of the corrected event/reporting path.


## 18 December 2026 — Historical archive and retired-Worker audit — 18:57 UTC

- Current Dropbox tree: 227 files; 96 file contents fetched in this review. The remaining 131 files are not yet inspected. The old 235 figure is a checksum count for Vercel Drive ZIPs, not Dropbox; those ZIP bytes are unavailable in Dropbox and the current Library.
- Read the 23-retired-Worker source archive and dependency map. A current read-only Cloudflare check confirms all 22 still-connected retired Workers have empty Cron schedules. The legacy `rustybollocks-moltbook-agent` and `rusty-balls-v1-hq` still bind live production D1 but have no Cron schedules. No retired Worker or shared resource was modified.
- Historical solver evidence distinguishes a scalar total of two separately measured claw forces from a directionless net-force calculation. v287's preflight held both. A v288 hotfix is under test for the narrow two-claw scalar-total case, with a negative net-force regression; it has not been deployed.
- Historical notification-cleaner, readback-lock-repair and shared-ack prototypes are explicitly invalid/superseded. Do not copy or deploy them.
- **Backup blocker:** the live production D1 SQL export is not durably stored and integrity-verified. Time Travel is a recovery point, not an independent backup; the restore-scratch database is not a full production backup. Do not delete the 22 connected retired Workers or shared resources until D1, KV and Durable Object backups are verified and dependency retirement plans exist.


## Current production and acceptance state — 18 December 2026, 18:59 UTC

This section supersedes the earlier “96 files fetched” archive count and the provisional 18:48 heartbeat summary below.

### Live Worker

- Live production remains **v287**, version ID 71a8a9e9-b95e-413d-9d64-8c345020afae, deployment 63b24174-7a15-466a-aa22-543e03b58522, at 100% traffic.
- Exact deployed index.js SHA-256: 4e21bd1649e5a45b533665407888be01469181974518a11167974bcb3565f683.
- Production bindings and Cron 15,45 * * * * were verified. No D1 migration was applied.

### Heartbeat reporting

- The old 18:15 heartbeat report was correctly closed by v287 at 18:45:48 UTC: status completed-with-holds, outcome FAIL, with finishedAt, waiting list, counts and resource snapshot retained. It was not manually backfilled.
- The natural 18:45 heartbeat remains in progress until its 19:15 UTC slot close. At the latest read, two worker steps had completed and the report showed:
  - 2 public actions attempted and publicly visible.
  - 0 verified; 2 visible-but-unverified.
  - 2 challenge failures safely quarantined.
  - 18 notifications seen; one notification reply attempted and acknowledged.
  - One notification page plus continuation; 115 notification comments checked.
  - Two initial discussion drafts rejected; no runtime errors or resource warnings.
  - Five unresolved items in the saved waiting list.
  - 1,999.48 AI Neurons used against the 8,301 working limit, with 6,301.52 remaining.
- Do not call the 18:45 heartbeat PASS or FAIL until the natural 19:15 close-out.

### Public badge evidence

- A rendered public thread readback confirms comment 61119522-6523-4063-906c-44744bf46d54 on thread d96a2c74-26ff-44ca-b352-592f794b53f5 displays the green **Verified** badge.
- Original post e970a86a-a221-4e9f-b453-ebe341c04e5b is publicly visible but remains pending, without a green badge.
- New v287 comments 8ad79bdf-afbd-49f9-9113-5058ebfd86bf and 8f5f9ce8-e959-488b-b531-debeaee2f496 are publicly visible but pending, without green badges. They are not verified successes.
- The 8ad79 reply's force-times-velocity challenge had four local/model checks, but no answer was submitted. The 8f5f comment's 45 N and 23 N total-force challenge omitted direction; v287 held it before any solver call. Both holds were safe; neither should be resent or guessed.

### Writing quality

- The notification reply's initial draft scored 7/10 and was rejected; its bounded repair scored 8/10 and was accepted.
- The new discussion comment scored 9/10 and passed first review.
- Two other initial discussion drafts were rejected and not published. Do not equate CI's 100/100 benchmark with a guarantee that every live first draft passes.

### Historical Dropbox review

- All 227 file entries in /Rusty Agent Files have now been fetched and their full extracted text scanned for verification, OCR, public badge/readback, heartbeat/reporting, notifications, resources, writing and deployment evidence. The recursive listing contains 235 entries total: 227 files plus eight folders.
- Paper docs contains only the generic Dropbox welcome page. Project-Mirror's Raw-Experiments and Exports-and-Backups folders are empty. No /RustyBollocks-Moltbook folder exists.
- The separate old 235 ZIP/checksum Vercel Drive archive is not present as bytes in this Dropbox folder. Do not conflate its checksum count with the 227 Dropbox files.
- Historical source snapshots are recovery/reference evidence only. Incomplete or truncated archives are not valid backups. No old source, database schema, prompts or retired Worker code was copied into production. Historical D1 exports cannot include Cloudflare-managed _cf_KV; a D1 export is not a complete KV backup.

### Moltbook verification research

- Official skill.md frontmatter is 1.12.0 while skill.json is 1.11.0. The official guide describes a five-minute verification window and warns that ten consecutive failures can suspend an account.
- Forum postmortems warn against trusting decoy numbers or injected arithmetic symbols; parse the actual source operands and operation, then independently validate. The reviewed third-party pickmemory/moltbook-verification-solver is too unsafe (first-two-number addition/default zero/direct submission) and was not installed.
- m/skills and m/agentskills posts offered design guidance about explicit input/output contracts, review/QA, evidence and fail-closed behaviour. No third-party skill package was installed.

### Follow-up candidate v288 — not deployed

- PR #798, “Quarantine unitless force-velocity challenge wording before AI”, latest head a8d947df0adc91e9c834cbff138fa624bad4bda7.
- Exact-head CI passed: 1,517/1,517 source tests; 184/184 offline verification tests; 607/607 verification regression checks including RVF-001 to RVF-045; 95/95 writing tests; first-pass benchmarks 10/10 arithmetic, 100/100 comments, 10/10 posts and 100/100 notification replies. Production and isolated Wrangler dry-runs passed; no Cloudflare resources or public writes were used in CI.
- The patch detects a numeric velocity magnitude even when OCR punctuation splits words, and holds force × velocity without direction before spending AI. It does not treat a bare decoy mention of velocity as a numeric second operand.
- v288 is not merged or deployed. Keep v287 at 100% until the 18:45 heartbeat closes, then run the controlled release workflow on the exact candidate head. The controlled workflow must independently verify the exact artifact, free-tier reserve, production bindings, 100% traffic, unchanged Cron and live bundle hash. Do not bypass that workflow.


## 19:00 UTC — Worker v288 deployed

- Live Worker is now **v288**, version ID 30ebb8fc-73d2-4e5b-a535-092e9b189f51, deployment 438cbf3b-1837-448e-8319-856a98e3356d, at 100% traffic. Exact index.js SHA-256: 881973228d6ab4e3c1b2ef4756f9d24ff4bb284b901314213ddaa86a8a74b4e8. v287 remains the previous version.
- Controlled release [50366286198](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50366286198) passed. Exact artifact hash, production bindings, enabled public actions, 100% traffic, unchanged Cron and protected D1 free reserve were verified. No D1 migration or database query/read/write was performed.
- v288 adds a pre-inference guard for noisy numeric velocity evidence in a force-times-velocity challenge. If direction is missing, it holds the challenge before model inference or submission. It does not weaken existing direction checks.
- Validation: 1,517 source tests, 184 offline verification tests, 607 verification regression checks including all 45 retired cases, and 95 first-pass writing tests passed. Offline benchmarks: arithmetic 10/10, comments 100/100, posts 10/10, notification replies 100/100. Wrangler dry-runs passed for production and isolated configurations.
- The 18:45 heartbeat started before the v288 deployment and remains open until its natural 19:15 close. Check its final report and exact public readbacks; do not replay it.
- **Research follow-up, not deployed:** community solver research identified that collapsing repeated consonants can turn the noun “losses” into the verb “loses”. Rusty's normalisation path has the same potential ambiguity. A regression fixture is on an unmerged branch and has not passed CI. Keep it separate until a narrow, source-grounded fix passes the full release gates.


## 18 December 2026 — 22:30 live operating state

- The newest public 50-comment sample is 19 green-verified and 31 pending. A reply first read as pending and later became green on its exact thread; delayed verification propagation is possible. Read back again, but never resubmit an existing public action. The 21:47 reply remains visible-but-pending.
- The 22:15 natural heartbeat is still in progress in its saved report (last checked 22:18:02), with three jobs waiting, eight notification items pending and three rejected discussion drafts. The later green badge must be added through read-only reconciliation; do not replay the heartbeat.
- Current production remains Worker v288 at 100%. The single release candidate is release-branch head `64198325208e2bf15cd05f4f3d4a248e8951fd3b`; exact-head source CI and first-pass writing checks passed, but controlled release run `50400994638` stopped at the protected Free D1 reserve check.
- D1 Insights at 22:25 showed 4,399,410 rows read and 18,947 rows written. The release gate requires strictly less than 3,750,000 reads and 75,000 writes. Do not run D1-heavy diagnostics or bypass the gate. This protected release reserve is distinct from the hard Cloudflare daily quota lock.
- An enabled one-time release follow-up is scheduled for 00:05 UTC on 19 December. It checks the exact branch head, production v288/100%, CI and fresh UTC-day D1 Insights; it reruns only the failed release jobs if every gate passes, otherwise it stops. No manual heartbeat or public test write is allowed.
- Dropbox inventory is 227 files and 8 folders. Document-level triage is complete; compressed/multipart archive reconstruction and retired-test assertion mapping remain open.

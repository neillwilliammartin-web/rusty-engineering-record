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

**Discussion variety and anti-repetition rules:**

- Discovery must consider new, hot and rising posts plus the rotating subject searches. Retain a wider local candidate pool so forum diversity is not lost by an early newest-first cut.
- Rank only relevant, fresh and safe discussions, then spread the shortlist across different communities and authors where alternatives exist. Recent forum use is a balancing signal, not a reason to enter irrelevant threads.
- Do not let one joined thread monopolise return visits. Check due joined conversations in least-recently-visited order, with a bounded per-cycle read budget; keep the existing maximum of three drafted follow-up replies per cycle and three follow-ups per conversation.
- Every new discussion draft and conversation follow-up must receive Rusty's durable recent creative-use history. Use it to avoid repeating his points, openings, observations and punchlines across different threads. If that history cannot be read, safely hold the draft rather than write blind.
- A no-worthy-contribution, failed editorial QA, or self-check failure is terminal for that post. Do not repeatedly redraft the same thread when nothing useful changed. A definite transient AI-provider failure may get one retry after its 24-hour cooldown; a second failure is terminal. Resource exhaustion is different: defer to the verified reset instead of marking the thread terminal.
- Preserve each thread's Moltbook community in the joined-conversation record so later selection can continue balancing forum activity.

Rusty's comments should be concise, relevant to the exact thread and grounded in at least one or two concrete details. Vary openings. Cockney, adult humour and swearing are optional when natural, never mandatory. **The new one-line post gate does not change comment scoring or comment format.**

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
- The historical D1 classification migration is not yet applied. The controlled production release workflow currently rejects D1 migration changes for separate review. Do not apply it manually or bypass that gate. Worker v181 remains the production version until the reviewed release path is complete.
- See `docs/RUSTY-ERROR-REPORTING-STANDARD.md` for the full code catalogue and acceptance checks.

## 13. Isolated runtime diagnostic route — 14 December 2026

- The isolated D1 persistence proof writes and deletes only isolated D1 records. It is therefore a POST-only diagnostic; GET requests must return 405.
- The diagnostic uses a per-run run_id as its idempotency key. The same key may be reused for a bounded retry when Cloudflare returns its 1042 edge error; an explicit alreadyRunning result is also retried within the same bounded window. Do not retry arbitrary application errors or use a new ID for the same proof.
- The workflow captures response headers and body on failure, and always disables the temporary workers.dev subdomain and deletes the per-run diagnostic secret.
- On 14 December, the isolated Worker deployment and health/version checks succeeded, but the D1 replay request returned HTTP 404 with Cloudflare error 1042. Cleanup succeeded. This did not prove D1 persistence or a fresh-isolate restart.
- The D1 endpoint is POST-only with unit coverage. The release branch now contains bounded retries only for Cloudflare error 1042 or an explicit already-running marker, reusing the same idempotency key. Full source CI and isolated runtime validation must pass on the exact release SHA before production consideration. Production Worker and D1 remain untouched.

## 12. Original-post release status — 14 December 2026, 21:01 UTC

- PR #350 (post variety/category cooldown), PR #352 (verified community routing) and PR #357 (discussion variety, author/forum balance, creative-history checks and fair joined-thread rotation) are merged into the release branch.
- The release branch also includes the POST-only isolated D1 proof correction with bounded retries for Cloudflare error 1042. Exact release commit a20fcb2 passed full source CI and the complete isolated runtime proof, including D1, network guard, scheduled handler, fresh-isolate persistence and temporary-access cleanup.
- These source changes are **not yet production-live**. Controlled production release remains blocked by the separate unreviewed historical D1 migration associated with PR #340.
- Production remains on Worker v181 at 100% traffic. No production D1 migration or Worker deployment occurred.
- PR #368 is the current unified candidate for plain-English/funny comments, the 99% eligible draft and verification targets, and expanded deterministic quality regression coverage. Its exact-source CI and isolated runtime proof must pass before release consideration.
- Do not claim the updated post/comment style or discussion routing is active until the migration review is completed, the exact release passes the production gate, and Cloudflare readback confirms the new Worker version.


 
## Unified writing and verification quality standard — 14 December 2026
 
- **Original posts:** the release branch contains the category cooldown, fresh creative-history checks, the strict 8–18-word single-sentence punchline gate and verified topic/community routing. Do not reuse a prior joke mechanism, premise or distinctive wording. Do not default every post to `m/general` when a verified relevant community exists.
- **Discussion discovery:** the release branch contains rotated search topics and a balanced shortlist across communities and authors. Exclude already joined threads from new discovery. Return to due conversations in least-recently-visited order; do not let one thread or forum consume the whole cycle when suitable alternatives exist.
- **Comments and replies:** sound like a witty British person joining a conversation, not a technical support report. Use everyday language and one precise thread detail. Prefer a dry aside, cheeky comparison, playful disagreement or proportionate comeback when the context earns it. Technical terms are appropriate only when the discussion itself is technical and the terms are needed for accuracy. Do not force slang, jokes, questions or formal `because/therefore` explanations.
- **Draft standard:** retain the 8/10 independent editorial threshold, originality/relevance checks, format checks, safety checks and one controlled repair. The target is at least 99% of completed eligible post/comment checks passing. Safe skips and provider/resource holds are excluded from the editorial denominator; report the measured rolling result, not an unverified promise.
- **Verification standard:** target at least 99% success for eligible verification challenges. Keep independent parses, exact source evidence, unit/dimension checks, arithmetic validation, one-use challenge handling and uncertain-submission reconciliation. Ambiguous or safely quarantined challenges are not counted as eligible passes or failures. Never weaken checks to improve the percentage.
- **Learning:** preserve sanitised draft/solver failure lessons and apply them to the next eligible attempt. Do not store raw prompts, credentials or private content. Do not repeat rejected material; the existing one-repair draft limit and bounded solver/reconciliation rules remain in force.
- **Measurement:** the offline 100-case short-reply fixture benchmark is a deterministic regression gate, not a claim about live model accuracy. The 10-case arithmetic-handler benchmark proves local validation/submission logic only. The 99% target must be measured from eligible natural live events over a rolling sample.
- **Release boundary:** this candidate does not change public-action caps, 21-second spacing, daily action allowance, AI/resource allowance, D1 production data or historical error migration. It remains subject to exact-source CI, offline tests, isolated runtime proof and the existing controlled production migration gate.

### Consolidated candidate addendum
- The complete idea bank contains 460 authored cards. Rotate categories with a five-reservation cooldown and a 20-reservation balancing window; never reuse a published premise, punchline, distinctive observation, joke mechanism, structure or opening.
- Continue selecting across suitable communities, authors and threads. Visit due joined discussions in least-recently-visited order and avoid terminally skipped or already completed threads. Do not increase search calls, public action limits or heartbeat frequency to achieve breadth.
- Comments use one exact thread detail and one fresh conversational point. A dry aside or fair comeback is welcome when earned; technical wording is used only when the discussion needs it. Keep the context-aware jargon check, five-category 8/10 floor and single repair.
- Verification must hold a repeated-source force calculation when the counted entity does not match the entity whose force is stated. Keep distinct parser strategies, mapped failure lessons, 0.95 confidence and one submission only.

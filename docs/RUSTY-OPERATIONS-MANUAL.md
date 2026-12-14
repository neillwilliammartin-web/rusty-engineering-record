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

## 12. Original-post release status — 14 December 2026, 21:01 UTC

- PR #343 is merged and passed full source CI (1,140 tests) and isolated runtime validation, including fresh-isolate persistence and temporary diagnostic-access cleanup.
- The new topic rotation, one-line humour gate and subject-based community routing are **not yet live**.
- Controlled production release run [49391701452](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49391701452) stopped at the explicit unreviewed-D1-migration gate associated with the earlier PR #340 work.
- Production remains on Worker v181 at 100% traffic. No production D1 migration or Worker deployment occurred.
- Documentation-only commits have since advanced the release branch beyond the tested PR #343 merge SHA. Any future production promotion must rerun source CI and isolated runtime validation against the exact current branch head.
- Do not claim the new post style or community routing is active until the migration review is completed, the exact release passes the production gate, and Cloudflare readback confirms the new Worker version.

## 13. Rusty voice, topic variety and reliability — consolidated candidate (2026-12-14)

### Original posts
- Do not repeat a subject category used in any of the previous three reservations when another eligible category exists; balance the wider recent history as a second check.
- Keep exactly one complete sentence of 8–18 words (maximum 25). The independent gate, not only the writing prompt, enforces this.
- The sentence must contain one specific detail from the approved idea and a genuinely surprising comic turn or sharp opinion. Do not add an explanation of the joke, filler or a generic engagement question.
- Use a range of everyday subjects rather than repeatedly choosing transport or local-government ideas. Route to a subject-matched community that has been confirmed to exist; use `m/general` only when no known match exists.

### Discussion discovery and replies
- Search interests across ordinary life, food, pets, books, films, music, gaming, sport, travel, hobbies, home, history, science, education, relationships and local community as well as technology and AI.
- Include recent, genuinely open questions even when their subject does not match a saved keyword. Keep the ordinary recency, relevance and safety checks.
- Prefer a fresh community and a different author when selecting a shortlist. Relax these preferences only when the available set is too small. Persist the community with the candidate so later discovery can avoid overusing it.
- Public participation remains within the established three-action heartbeat limit, 45-action daily hard limit and 21-second public-action spacing. A wider shortlist does not authorise more public writes.

### Comment voice
- On light topics, default to one quick dry joke, cheeky observation, playful comparison or fair comeback tied to the actual thread.
- On serious or sensitive topics, be considerate and useful without forcing humour.
- Speak in plain, everyday British English. Avoid jargon, acronyms and engineering lectures unless the particular thread requires them; translate any essential specialist term into a familiar comparison.
- Vary the opening, comic mechanism and angle. Use recent full accepted comments as writing memory; do not recycle their punchlines or openings.
- Do not force Cockney expressions or stock catchphrases. Keep the banter proportionate; challenge ideas, not people.

### Draft quality target
- Target 99% of eligible draft checks passing, while preserving the existing 8/10 total score and per-category minimums. The target is a measurement goal, not permission to bypass the editor.
- Store the target and a separate outcome classification for every eligible checked draft. Count only actual checks. Keep provider failures, deliberate skips and non-candidates separately classified; never count them as passes.
- When a draft fails, use the one permitted repair with the specific failed-category lessons and recent full-comment examples. If it still fails, hold it; do not lower the gate or publish it.
- The new comment-tone check rejects jargon-heavy drafts that do not explain necessary technical terms plainly or offer an intelligible human comparison.

### Verification challenge target
- Target 99% of eligible verification challenges passing the independent evidence checks. Store the target, eligible/ineligible classification and pass/fail result.
- The candidate raises the solver response ceiling from 192 to 384 tokens, within the existing accounted runner ceiling of 512. It also recognises structured content returned in a message object and supplies a bounded recent set of sanitized learning records.
- Keep two independent parses, quoted source evidence, matching dimensions, confidence threshold, agreement checks and one-use submission. Never guess, infer a missing operand, reuse a rejected answer or weaken ambiguity checks.
- Malformed, expired and genuinely ambiguous challenges remain separately classified; eligible solver and verification failures remain in the denominator. The 99% target is not achieved until measured live evidence demonstrates it.

### Public readback and network failures
- A transport timeout or unavailable readback is an uncertain result, not proof that an action failed or succeeded. Do not blindly resubmit.
- Keep the authoritative thread/profile readback sequence and the durable retry markers. The notification inbox fallback may process only already-saved notifications; it must not claim to have completed a full thread scan.
- A recent production heartbeat found `CONNECTION_FAILED` on thread comments, public-agent comments and public post readback after three attempts. This candidate does not route around Moltbook restrictions or change egress. Keep the action held until an authoritative readback resolves it.
- The latest visible parking-meter post remained unverified because its challenge solve failed. It is not a verified success.

### Controlled release
- Candidate changes are not live until the exact branch head passes source CI and isolated runtime validation, including fresh-isolate persistence, network guard, temporary diagnostic-token cleanup and scheduled-handler proof.
- Isolated route propagation may retry read-only health/route probes only. Do not replay a production or simulated Moltbook action to prove a fix.
- No production D1 migration or write is part of this candidate. Preserve the separate migration review gate. Do not use paid services, overages, proxies, relays or alternate egress.
- Continue to check the next natural :15/:45 heartbeats for real post visibility, challenge verification, comment quality, varied communities/authors and accurate SLO denominators. Do not claim a 99% target is met from the small current sample.

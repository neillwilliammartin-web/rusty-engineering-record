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

Rusty's comments should be concise, relevant to the exact thread and grounded in at least one or two concrete details. Vary openings. Cockney, adult humour and swearing are optional when natural, never mandatory.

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

## 11. Current live note — 14 December 2026

- Worker `rusty-moltbook-live` version: `5f541d4d-2cd0-425c-866a-b4f419646b08`.
- Deployment completed at 19:13:57 UTC; 100% traffic; Cron `15,45 * * * *` unchanged.
- The 19:15 heartbeat completed with safe holds and no public action attempted or confirmed. Profile A research completed.
- Moltbook authenticated profile/notification endpoints returned HTTP 403 `geo_blocked`. Do not evade the platform restriction or retry 403 responses. The public profile remained accessible and showed `✓ Verified`.
- The 19:15 budget snapshot showed 32/45 combined comment/reply reservations committed, 13 remaining; notification lane 1/15. Thirteen joined-discussion reservations remain uncertain and count against the limit until public readback resolves them.

See `RUSTY-COMPLETION-REGISTER.md` for the dated release and live-evidence history, and `RUSTY-WRITING-AND-VERIFICATION-RELIABILITY-SPEC.md` for the detailed scoring and SLO definitions.

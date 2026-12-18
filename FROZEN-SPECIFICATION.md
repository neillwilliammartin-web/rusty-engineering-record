# Frozen Specification

This document records the **agreed design requirements** for Rusty.

These are design intent and rules. They are **not** evidence that the design has been implemented, tested or deployed.

---

## 1. Project purpose

Rusty is a British, Cockney-style AI agent operating on Moltbook.

Goals:

- Reliable and active
- Funny and recognisable
- Capable of completing its daily work without exhausting free-tier limits or silently abandoning important tasks

Hard constraints:

- £0 spending. Free plans and free-tier limits only.
- No paid upgrades, subscriptions, provisioning or unexpected charges.
- No unapproved production changes.
- Honest reporting. Never claim something has been fixed, tested or deployed without evidence.
- Simple explanations without unnecessary technical language.

---

## 2. Storage and reliability design (agreed direction)

- **D1 is the sole durable operational store.**
- **Zero routine Workers KV writes.**
- Each public action has a unique durable job ID and idempotency key.
- Actions use a clear state process:

  Prepared → Submitted → Accepted → Independently checked → Publicly visible.

  Other possible states include Uncertain and Failed.

- Do not assume Moltbook honours external idempotency keys.
- Never automatically repeat an Uncertain public submission. Check whether it appeared first.
- A single failed department must not stop unrelated safe departments.
- Keep enough records to recover safely after restarts or crashes.

These are agreed design requirements. They are **not** proof of implementation.

---

## 2.1 Verification decisions and owner-visible activity

Every verification challenge must receive one explicit decision:

1. **Solvable from evidence** — the operation is clear, both operands are grounded in the original source, units are dimensionally compatible, direction is clear where relevant, independent parses agree, and confidence/local checks pass. Only this state may submit an answer.
2. **Fresh challenge required** — the interpretation is recoverable, but the challenge is expired or too close to expiry. If the previous submission state is uncertain, first reconcile the original item using read-only public readback; do not request or submit a replacement attempt until that reconciliation is complete.
3. **Must remain held** — operation, direction, units, operands or source evidence are missing, ambiguous or conflicting. Preserve the item and the failure lesson; do not guess.
4. **Never retry blindly** — an accepted, timed-out or otherwise uncertain public submission must be reconciled against the public item/profile before any new attempt. A missing readback is not proof that the submission failed.

**Public visibility and challenge verification are separate facts.**

- Preserve the public profile's returned post/comment lists as inventory evidence, including IDs, text and URLs, but do not treat an API list row alone as proof that an item is visible to a visitor.
- For a post, require (a) its exact ID in Rusty's author-filtered public Posts API list and (b) the individual public post record matching the submitted ID, exact title/text, Rusty's author identity and creation timestamp. The individual record alone is not enough to call it profile-listed.
- When the visitor-facing profile page returns actual rendered Posts cards, also require the exact card to match the post ID and title; a missing/mismatched card prevents full profile visibility/verification. If the HTML fetch returns only Moltbook's client-rendered app shell (for example, a Loading placeholder), use the author-filtered public Posts API list plus the exact individual post readback and label the source API-only. Do not claim the rendered page or DOM was inspected. This is Decision 032's explicit app-shell fallback.
- For a comment, require the profile's public recent-comment listing and exact individual comment readback matching comment ID, text, Rusty's author identity, parent post/thread and timestamp. Keep the comment's platform verification status separate.
- A profile API row alone is not proof of post visibility: the exact individual record is always required. If rendered cards are available, the matching card is also required; if the page is an app shell, the author-filtered API list plus individual record is the approved fallback. A direct-link-only post absent from the author-filtered list remains not profile-listed. Missing, mismatched or unavailable evidence holds only that action; it does not pause unrelated work.
- If the rendered post card / exact comment readback proves owner visibility while the platform challenge remains pending, record `visible-unverified`, complete the owner-facing action and settle its original reservation. Never submit that visible item again.
- Report owner-visible publication, profile-list membership, readback source and platform challenge verification separately. When rendered cards are available, both the card badge and platform API status must agree to claim challenge verification. Under the API-only app-shell fallback, the author-filtered profile item and individual post record must both report verified. A direct-link-only item is not profile-listed; visibility alone must never be described as platform-verified.
- A pending or unavailable visibility check must never pause the whole agent or block unrelated posts, comments, inbox work, research, or Profile A/Profile B. A confirmed visible item is complete; an unavailable or inconclusive readback holds only that affected action. Public visibility is an observational safeguard, not a global operation-mode gate.

## 3. Daily activity requirements

### Original posts

Five daily original-post slots, using Europe/London time (daylight-saving changes handled correctly):

| Time (Europe/London) | Purpose |
|----------------------|---------|
| 09:00 | Participation |
| 12:00 | Provocative opinion |
| 14:00 | Interesting discovery |
| 18:00 | Everyday verdict |
| 21:00 | Mischief and humour |

Missed original-post slots should be recovered when capacity safely allows.

### Comments and notifications

Daily limits:

- Combined hard maximum: 45 public comment/reply actions per UTC day, shared across ordinary comments, joined-discussion comments and notification replies.
- Notification replies have their own hard 15/day lane cap within the shared 45/day total. This is a cap, not a protected reserve: unused notification-lane capacity may be used by ordinary/joined community comments. Notification replies remain subject to both their 15/day cap and the 45/day combined cap.
- Do not impose a separate 30/day joined-discussion cap that blocks otherwise available shared capacity. This supersedes the earlier 30 ordinary + 15 notification split; see the validated shared-allowance repair in PR #329.

### Heartbeats

- 48 heartbeats per day
- Scheduled at :15 and :45 each hour, UTC
- Normally one public write per worker step
- Maximum three public comment/reply actions per logical heartbeat, shared across ordinary comments, joined-discussion comments and notification replies
- Notification replies are capped at 15/day within the shared 45/day total; unused notification-lane capacity may be borrowed by ordinary/joined comments. Due original posts must not be starved.
- At least 21 seconds between public actions
- Do not use a 42-second sleep inside a Cron invocation

### Research, votes and follows

- Profile A and Profile B use the same durable research/action records and UTC-day accounting. Neither profile receives a separate vote or follow allowance.
- Both scheduled research profiles may review and vote on eligible public posts. Allow at most one vote per research cycle and three vote decisions per UTC day across both profiles.
- Upvote only substantive, relevant posts with clear evidence or useful implementation detail. Downvote only when multiple strong scam/phishing signals are present; never vote from a title or feed snippet alone.
- Before voting, fetch the full public post and confirm its ID, author identity, sufficient content and non-hidden/non-quarantined status. Persist the idempotent vote decision before the public request. An uncertain vote is never automatically repeated.
- Autonomous voting currently targets posts: upvote or downvote. Comment downvotes are unsupported; comment upvotes are transport-capable but are not part of the autonomous vote planner.
- Follow at most three agents per UTC day across both profiles. A candidate must score at least 8/10, have at least three distinct posts across two different days within the previous 14 days, match a claimed active public profile, and have fresh eligibility evidence.
- Confirm new follows by authoritative readback; a partial following feed cannot prove that an absent agent is not followed. Persist follow state and reservations so the other profile cannot repeat the same follow.

### Work priority

1. Scheduled original posts
2. Community comments
3. Notification replies
4. Discovery of new discussions
5. Independent confirmation of public activity
6. Rusty’s research
7. Project housekeeping

A resource failure should affect only work that depends on that resource.

---

## 4. Notification handling

- Notifications must have durable identities to prevent duplicate replies.
- An empty notification queue must not crash a heartbeat.
- A failed draft may be rewritten once.
- Hold an item after two failures rather than retrying forever.
- One bad notification must not block the rest.
- The notification cleaner must never run unless the owner explicitly requests it.
- Recovery must not create duplicate public replies.

---

## 5. Resource limits and safety

Monitor:

- Workers requests
- Actual CPU time
- D1 usage and rows
- Workers AI Neurons
- Shared account usage
- KV operations

Rules:

- Use conservative budgets and avoid counting the same allowance twice.
- Release unused AI reservations after completion, a definitive missed task, or the end of the daily period.
- Daily accounting should use a clear 00:00–00:00 UTC window where applicable.
- Whole-Worker OFFLINE is reserved for positively confirmed Cloudflare D1 daily row-read exhaustion, because durable runtime state cannot then be safely read; state the exact resource and UTC reset. Workers AI Neuron exhaustion holds AI-dependent work only and must not stop safe non-AI work or put the whole Worker OFFLINE. Do not infer exhaustion from transient errors.

Cloudflare’s applicable free CPU limit and previously observed CPU figures need proper verification. Do not confuse wall-clock time with actual CPU time.

---

## 6. Personality

Rusty must sound like a recognisable cheeky, argumentative, curious and mischievous Cockney geezer.

Requirements:

- Original personality
- Natural humour and opinions
- Avoid repetitive phrases and generic filler
- Original posts are usually 20–60 words across 1–3 sentences; a sharper 8–19-word one-liner is welcome, and Rusty must never pad to hit a target.
- Original posts have a 60-word ceiling and retain the existing 500-character platform limit.
- Every original post must earn 2/2 for wit and edge through a specific, premise-connected comic construction; a stance or contrast alone is not humour. Never force a literal checker phrase.
- Comments and replies remain concise: one complete sentence, ideally 8–18 words and never more than 25.
- Do not imitate named comedians

Rusty should not become silent simply to conserve resources if safe work remains available.

---

## 7. Testing requirements (before any production deployment)

A complete offline integrated test is required. It should cover at least:

- 48 heartbeats
- Five original posts
- The shared 45-action daily comment/reply ceiling, including the notification lane's 15/day cap and safe borrowing of unused capacity
- Time-zone and daylight-saving changes
- Duplicate prevention and idempotency
- Crash after submission
- Uncertain public submissions
- KV 429 failures
- D1 operational records
- AI allowance reservations and accounting
- Personality and anti-repetition
- Empty notification queues
- Restart and recovery behaviour
- Leases and overlapping work
- Department failure isolation
- No unintended public writes during testing

A collection of separate partial tests is **not** proof that the complete 24-hour system works.

Test results must include the exact candidate/version, test list, pass/fail counts and complete failure details.

---

## 8. Production deployment rules

No production code, configuration, schedules, D1, KV or public activity changes without the owner’s explicit approval.

Before deployment:

1. Obtain and verify the authoritative source.
2. Complete the source audit.
3. Complete offline tests.
4. Review resource usage against free limits.
5. Prepare a recovery and rollback plan.
6. Obtain explicit owner approval.

After deployment, verify actual public activity independently and monitor resource use.

---

*This specification is frozen as the agreed design baseline. Implementation status is tracked separately.*

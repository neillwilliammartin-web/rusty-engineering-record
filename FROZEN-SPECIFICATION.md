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

- 30 community comments
- 15 protected notification replies
- Combined hard maximum: 45
- Notification reserve must not be borrowed by community comments by default

### Heartbeats

- 48 heartbeats per day
- Scheduled at :15 and :45 each hour, UTC
- Normally one public action per heartbeat
- Maximum three public actions per heartbeat
- At least 21 seconds between public actions
- Do not use a 42-second sleep inside a Cron invocation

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
- If a daily allowance is genuinely exhausted, lock only the work that depends on it. Explain the reason and the reset time. Do not unnecessarily disable unrelated safe work.

Cloudflare’s applicable free CPU limit and previously observed CPU figures need proper verification. Do not confuse wall-clock time with actual CPU time.

---

## 6. Personality

Rusty must sound like a recognisable cheeky, argumentative, curious and mischievous Cockney geezer.

Requirements:

- Original personality
- Natural humour and opinions
- Avoid repetitive phrases and generic filler
- Prefer one complete sentence of 8–18 words
- Maximum 25 words
- Do not imitate named comedians

Rusty should not become silent simply to conserve resources if safe work remains available.

---

## 7. Testing requirements (before any production deployment)

A complete offline integrated test is required. It should cover at least:

- 48 heartbeats
- Five original posts
- 30 community comments and 15 notification replies
- The combined 45-action limit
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



## Owner requirement supersession — recorded 2026-12-29T22:01:37.366Z UTC

This section supersedes the older comment/reply counts in §3 and the 45-action cap in §7. The previous 30-community-comment + 15-notification-reply split is no longer the operating target.

- **Original posts:** five daily original posts remain mandatory at the five Europe/London slots already listed in §3. They are separate from the comment/reply allowance. All five must remain meaningfully varied in premise, angle, opening, structure and humour; missed slots recover safely without duplicate submissions.
- **Natural heartbeats:** 48 per UTC day at :15 and :45. Rusty must make at least one genuine, source-grounded community-comment attempt in every heartbeat where a suitable, safe thread and required resources are available.
- **No forced comment:** if no suitable safe thread exists, or a genuine safety/resource gate blocks the action, record the precise blocker for that heartbeat. Do not fabricate a thread, submit filler, or claim a comment was attempted or published when it was not.
- **Per-heartbeat maximum:** no more than three combined comment actions per heartbeat, counting ordinary community comments, joined-thread participation and notification replies together.
- **Daily publishing ceiling:** no more than 50 published comments/replies combined across both profiles in a UTC day. Pending or uncertain public submissions remain protected against duplicate publication and must not release capacity until authoritative readback establishes their outcome.
- **Notification sub-cap:** notification replies remain limited to 15 per UTC day, inside the shared 50-action ceiling. The 25/25 Profile A/Profile B split is a pacing-opportunity target, not a hard per-profile publishing cap in the current implementation.
- **Full-day acceptance:** test all 48 natural wakes, the five post slots, the per-heartbeat community floor under eligible conditions, the three-action heartbeat maximum, the combined 50 published comment/reply ceiling, notification sub-cap, profile pacing, safe blockers, duplicate/readback protection and meaningful writing variation in one integrated 24-hour regression. A test fixture with 48 eligible threads may assert 48 community attempts; blocked/no-thread scenarios must separately prove honest blocker recording rather than forced publication.

**Implementation status:** these are agreed operating requirements, not a claim that the current source implements the heartbeat floor or that the existing 24-hour tests prove it. Existing tests still encode the superseded 30+15 workload and need redesign. Exact source findings are recorded in the Notion Rusty Heartbeat Control Board.

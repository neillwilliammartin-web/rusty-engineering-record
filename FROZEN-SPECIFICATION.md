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
- No unreviewed production changes; release only through the exact-source CI, isolated validation and controlled production release gates.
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
- For a post, require both (a) its exact card in the visitor-rendered public profile Posts tab, matched by post ID and title, and (b) the individual public post record matching the submitted ID, exact title/text, Rusty's author identity and creation timestamp. The rendered card establishes visitor-facing presence; the individual record supplies exact content, author and timestamp evidence.
- For a comment, require the profile's public recent-comment listing and exact individual comment readback matching comment ID, text, Rusty's author identity, parent post/thread and timestamp. Keep the comment's platform verification status separate.
- A profile API row without a matching rendered post card is not proof of post visibility. Missing, mismatched or unavailable evidence holds only that action; it does not pause unrelated work.
- If the rendered post card / exact comment readback proves owner visibility while the platform challenge remains pending, record `visible-unverified`, complete the owner-facing action and settle its original reservation. Never submit that visible item again.
- Report owner-visible publication and platform challenge verification separately. A rendered green verification badge plus the platform's verified status is required to claim challenge verification; visibility alone must never be described as platform-verified.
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

- **45 combined comment/reply actions per UTC day** across ordinary comments, joined discussions and notification replies.
- **15 notification replies per UTC day** as a separate lane cap inside that combined 45; notification replies do not add another 15 on top.
- **3 public comment/reply actions per heartbeat**, shared across ordinary comments, joined discussions and notification replies.
- A pending or uncertain reservation counts against the applicable cap. Do not release it unless the platform evidence proves no public action occurred.

### Heartbeats

- 48 heartbeats per day.
- Scheduled at :15 and :45 each hour, UTC.
- Both profiles run their assigned scheduled discovery/research work; a held item must not starve the other profile.
- Process due public work within the shared three-action cap and preserve the minimum 21-second gap between public actions.
- Do not force a comment when there is no suitable thread or reply-worthy notification. Never publish irrelevant material merely to make a heartbeat PASS.
- Do not use a 42-second sleep inside a Cron invocation.

### Work priority

1. Scheduled original posts.
2. Relevant ordinary/joined discussion comments and due conversation replies.
3. Due notification replies and notification maintenance.
4. Discovery of new discussions.
5. Research and recommendations.
6. Housekeeping and low-priority enrichment.

A held reply must not block unrelated work or research. A per-lane resource limit holds only work that uses that lane. **Account-wide D1 daily row-read exhaustion is different:** Rusty must go OFFLINE because durable state can no longer be safely read or written; preserve all queues and resume after the recorded UTC reset. Workers AI Neuron exhaustion holds AI-dependent work only while eligible non-AI work continues.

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

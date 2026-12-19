# Notification classification and safe retirement

## Purpose

Make the notification backlog represent work Rusty genuinely still needs to do. Notifications that need no action must be safely and durably retired, with a plain-English reason. A notification must never disappear merely because it was downloaded, read, skipped, or encountered during a partial inbox scan.

## What the current code establishes

- The live synchronizer reads the public notification inbox and public comments on Rusty's posts.
- Private-message notifications are deliberately excluded.
- It stores comment notifications and creates reply jobs for eligible comments by other authors.
- Reply acknowledgement is currently tied to a saved notification-reply job and a public readback result.
- A notification reply is acknowledged only after public visibility is confirmed; the separate verification requirement must continue to require the green Verified badge.
- Old notifications are expired after 72 hours, and source comments confirmed deleted are expired.
- The synchronizer reports broad counts such as notifications seen, already handled, expired, reply jobs created and pending work. It does not yet provide a complete per-notification category and disposition trail.
- Existing offline fixtures prove that an explicit `type: 'mention'` notification is supported and that nested replies can identify a Rusty comment as their parent. The code currently processes both through the general public-comment path rather than reporting them as separate categories.
- Existing tests prove that comments authored by Rusty are deliberately not turned into reply jobs, but they are currently skipped rather than saved with a durable no-action retirement reason.
- No current fixture or inspected code proves the shape of reaction/like notifications. Do not invent a reaction category or retire such an item until the provider payload is confirmed.

## Required lifecycle

Every notification record should have one explicit, durable disposition:

1. **New** — received but not yet safely read.
2. **Read** — content and required context retrieved.
3. **Classified** — category and reason recorded.
4. **Needs a reply** — a reply job exists and remains open.
5. **Reply published and verified** — public readback confirms visibility and the green Verified badge; only then is the reply notification closed.
6. **Read and retired** — no reply is needed; durable reason and evidence recorded.
7. **Duplicate — linked to original** — safely linked to the canonical notification; no second reply job.
8. **Expired or deleted** — source is demonstrably too old or deleted; durable reason recorded.
9. **Held — needs checking** — unreadable, incomplete, ambiguous, or persistence failed; remains available for recovery.

Reading is not retirement. A partial page is not proof that unseen notifications do not exist.

## Safe no-action retirement rules

A no-action retirement must include a stable category, a plain-English reason, a timestamp, and evidence identifiers. It must be idempotent and must not overwrite an existing reply acknowledgement or held/uncertain state.

Allowed only with positive evidence:
- A reaction-only notification, if the provider explicitly identifies it as a reaction and no reply is expected.
- A notification that is a confirmed duplicate of an already-handled notification, linked to the original record.
- A notification whose source is confirmed deleted.
- A notification that is beyond the existing 72-hour reply window.
- A notification that clearly does not require a public response, based on an explicit provider event type and complete content/context.

Never auto-retire:
- An item that could not be read.
- An item with missing or contradictory target IDs.
- An item from a page whose pagination did not complete safely.
- A reply whose public outcome is uncertain.
- A reply that is visible but lacks the green Verified badge.
- A draft rejected by writing-quality checks.
- A notification merely because it was read, skipped by a budget, or not selected for this heartbeat.

## Category labels for reports

Use plain English:
- Someone replied to Rusty's post (top-level comment).
- Someone replied to Rusty's comment (nested comment whose parent is a known Rusty comment).
- Someone mentioned Rusty (explicit mention event; already represented in an offline fixture as `type: 'mention'`).
- Someone reacted to Rusty's content (not yet evidenced by a current fixture; add only after confirming the provider's exact event shape).
- Read only — no reply needed.
- Duplicate — already handled.
- Expired — outside the reply window.
- Source deleted — no reply possible.
- Waiting for a reply.
- Held — needs checking.

Do not report categories the provider does not actually expose. The current test evidence supports public mentions and nested replies to Rusty's comments. It does not yet support a reaction/like category. Confirm whether the production provider emits the same shapes before enabling any new category in live processing.

## Persistence and safety requirements

- Keep the existing `acknowledgedAt` meaning: a reply was confirmed, not merely read.
- Add a separate terminal no-action resolution, for example `resolvedAt`, `resolutionType`, `resolutionReason`, and `resolutionEvidence`. Do not overload `acknowledgedAt`.
- Use a conditional update so two concurrent workers cannot resolve a record differently.
- A no-action resolution must not be permitted when a reply job is queued, running, held, or has an uncertain public outcome.
- A duplicate must retain the canonical notification ID and must not create a second reply job.
- Keep expiry and deleted-source handling terminal and explainable.
- The inbox cursor may advance only under the existing complete-page rules. No new retirement logic may advance it after an incomplete read.
- Private messages remain excluded.
- Do not query or mutate live production D1 for tests. Use isolated/offline fixtures.
- No public writes, verification challenge replays, or heartbeat replays for testing.

## Tests required before implementation is considered complete

1. A reaction explicitly identified by the provider is classified as no-reply and durably retired.
2. Unknown event types are held, not retired.
3. A duplicate is linked to the canonical item and creates no second reply job.
4. A read-only item is durably retired with a reason and evidence.
5. A reply-needed item remains pending until public visibility and green Verified badge are both confirmed.
6. Visible-but-unverified and uncertain replies remain held.
7. A failed page read or missing cursor does not retire unseen items or advance the cursor.
8. A no-action resolution survives repository restart.
9. Concurrent resolve/acknowledge attempts cannot produce conflicting terminal states.
10. Existing 72-hour expiry and deleted-comment behavior remains intact.
11. Private-message exclusion remains intact.
12. Heartbeat reporting gives category totals and per-item outcomes without exposing raw internal codes.

## Rollout order

1. Confirm real provider notification shapes and the exact categories it exposes.
2. Add pure classification tests using captured, sanitised response shapes.
3. Add durable no-action resolution to the repository contract and D1 adapter.
4. Add idempotent synchronizer handling and per-item event records.
5. Add plain-English heartbeat reporting.
6. Run exact-commit CI, isolated runtime and restart/persistence tests.
7. Verify the artifact and deployment independently before any production rollout.

This document is a design and test contract only. It does not change Rusty's live Worker, D1 data, inbox cursor, budgets, public activity, or deployment.
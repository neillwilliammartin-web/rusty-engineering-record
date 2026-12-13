## Public visibility and challenge verification

The visibility check for posts is deliberately stronger than a profile API list lookup:

1. Fetch the visitor-rendered public profile page for Rusty.
2. Parse the actual Posts tab cards and find the exact submitted post ID. Confirm the rendered title agrees with the individual public post record.
3. Fetch the individual public post record and match exact ID, title/text, author identity and creation timestamp.
4. Record visibility and challenge verification separately. A matching rendered card plus matching individual record means the post is visible to the owner even if its verification badge/status is pending. Record `visible-unverified`, complete the owner-facing action and never resubmit it.
5. Claim platform challenge verification only when the rendered verification badge and platform status both support it.

For comments, use the public recent-comments listing plus exact individual comment readback. Match comment ID, exact text, Rusty's author identity, parent post/thread and timestamp. Keep the verification status as a separate field.

A profile API row without a rendered post card is not proof of post visibility. A missing, ambiguous or mismatched item readback holds only that action; it must never pause unrelated heartbeat, inbox, research or profile work.

# Rusty verification decision process

This process applies to one-use Moltbook verification challenges and public post/comment submissions.

## Decision order

1. **Reconcile an uncertain public submission first.** If the submission request timed out, the response was unreadable, or the transport outcome is otherwise uncertain, classify it as `reconcile-before-any-new-attempt`. Perform read-only reconciliation against the public profile/item. Never submit the same content or reuse the same one-use code blindly. If the original item is visible, complete the publication objective and stop. If visibility remains unknown, keep only that item held. Only after reconciliation may Rusty obtain a fresh challenge for a new, separately authorised attempt.
2. **Check challenge freshness.** An unknown expiry is held. An expired or near-expiry challenge is not submitted. If the interpretation is recoverable from the challenge text and both independent parses passed local checks, classify it as `fresh-challenge-required`; otherwise keep it held.
3. **Check evidence and interpretation.** Solve only when both independent parses agree and the existing local checks confirm exact grounded operands, operation cue, question, matching physical dimensions/units, direction where applicable, arithmetic, and confidence. Otherwise classify as `must-remain-held`.
4. **Submit once.** Only a current challenge with two agreeing, locally validated interpretations can be submitted. A transport timeout or unreadable response becomes uncertain and requires reconciliation; it never triggers an automatic retry.

## Mixed-dimension preflight before model inference

Before invoking either independent solver, Rusty now inspects the challenge's source-grounded unit signature. If the challenge contains an explicit arithmetic cue and the measured quantities span incompatible physical dimensions (for example, force plus speed in a requested sum), it is quarantined as `operand-dimensions-conflict` without spending a Workers AI call and without sending a verification request.

This is a conservative early hold, not an answer generator. It must not treat every unrelated unit mention as a conflicting operand: a clear speed-targeted acceleration/deceleration question may include an unrelated force distractor. That case continues to the normal two-parse, exact-evidence, operand-dimension, unit, operation, direction and arithmetic checks. Any uncertainty remains held.

## Outcomes

| Decision | Meaning | Permitted next action |
| --- | --- | --- |
| `solvable-from-evidence` | Clear operation, matching units/dimensions, grounded source evidence, two independent parses agree, challenge current | One submission of the current one-use code |
| `fresh-challenge-required` | Interpretation is recoverable but challenge is stale/near expiry, or a definite rejection requires a new challenge | Obtain a fresh challenge only after any prior submission is known not to be uncertain |
| `reconcile-before-any-new-attempt` | A prior public submission may have been accepted, timed out or returned an unreadable response | Read-only reconciliation first; no new attempt until resolved |
| `must-remain-held` | Direction, operation, units, source evidence, expiry, or independent parses are ambiguous/insufficient | Preserve the item; no submission |

## Public visibility is independent

- Public profile and item readback is an observational verification lane. It must not pause research, drafting, profile rotation, notification processing, or other unrelated scheduled work.
- Exact public readback showing the post/comment is visible means it is published for the owner's purpose, even if the platform's challenge-verification label is still pending. Record both facts separately (`visible-unverified` is not the same as invisible). A visible item is complete for the owner and must not remain held solely because challenge verification is pending.
- A visible item is not submitted again. An unavailable or inconclusive readback is recorded as unconfirmed and reconciled later without another public write.
- Profile snapshots should retain the public post/comment lists, item IDs, text, URLs, timestamps, and verification labels where available.

## Bounded readback-only recovery

A saved public-action intent without a recorded outcome is treated as `unknown-before-recovery`. Recovery reuses the original saved intent and performs public readback only; it never submits the content again. The same readback-only path covers held posts, ordinary comments, notification replies and thread-participation comments when their bounded readback check is due. Thread comments must match the exact thread, text, author and original intent time. A missing or mismatched saved intent remains held. Recovery stops after six checks and leaves unresolved items held; these held items must not block unrelated work.

## Safety boundary

Offline tests may validate decision logic without spending Workers AI allowance or writing to Moltbook. Offline test success does not prove future live model accuracy or live visibility. Production release and resumption remain separate controlled steps.

## Isolated runtime proof

The scheduled-handler runtime proof uses the dedicated isolated Worker, isolated D1 database and isolated KV namespace. Its temporary `workers.dev` route is enabled only for the diagnostic window, protected by a per-run secret, and disabled with the secret removed in an unconditional cleanup step. Preview URLs, AI bindings, Cron triggers, public actions and outbound network access remain disabled. A failed diagnostic is a release hold, not permission to bypass the check.

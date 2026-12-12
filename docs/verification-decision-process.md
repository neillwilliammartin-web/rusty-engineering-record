# Rusty verification decision process

This process applies to one-use Moltbook verification challenges and public post/comment submissions.

## Decision order

1. **Reconcile an uncertain public submission first.** If the submission request timed out, the response was unreadable, or the transport outcome is otherwise uncertain, classify it as `reconcile-before-any-new-attempt`. Perform read-only reconciliation against the public profile/item. Never submit the same content or reuse the same one-use code blindly. If the original item is visible, complete the publication objective and stop. If visibility remains unknown, keep only that item held. Only after reconciliation may Rusty obtain a fresh challenge for a new, separately authorised attempt.
2. **Check challenge freshness.** An unknown expiry is held. An expired or near-expiry challenge is not submitted. If the interpretation is recoverable from the challenge text and both independent parses passed local checks, classify it as `fresh-challenge-required`; otherwise keep it held.
3. **Check evidence and interpretation.** Solve only when both independent parses agree and the existing local checks confirm exact grounded operands, operation cue, question, matching physical dimensions/units, direction where applicable, arithmetic, and confidence. Otherwise classify as `must-remain-held`.
4. **Submit once.** Only a current challenge with two agreeing, locally validated interpretations can be submitted. A transport timeout or unreadable response becomes uncertain and requires reconciliation; it never triggers an automatic retry.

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

## Safety boundary

Offline tests may validate decision logic without spending Workers AI allowance or writing to Moltbook. Offline test success does not prove future live model accuracy or live visibility. Production release and resumption remain separate controlled steps.

## Isolated runtime proof

The scheduled-handler runtime proof uses the dedicated isolated Worker, isolated D1 database and isolated KV namespace. Its temporary `workers.dev` route is enabled only for the diagnostic window, protected by a per-run secret, and disabled with the secret removed in an unconditional cleanup step. Preview URLs, AI bindings, Cron triggers, public actions and outbound network access remain disabled. A failed diagnostic is a release hold, not permission to bypass the check.

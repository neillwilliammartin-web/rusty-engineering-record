# Rusty verification decision process

This process applies to one-use Moltbook verification challenges and public post/comment submissions.

## Decision order

1. **Check the prior submission state.** If the public write or verification submission timed out, the response was unreadable, or acceptance is otherwise uncertain, set `fresh-challenge-required` with `reconciliationRequired=true`. Read the exact original item before any new attempt. If it is visible, complete the owner-facing action and stop; if readback is unavailable or mismatched, keep only that item held. Never submit the same public content again blindly or reuse the old one-use code.
2. **Check challenge freshness.** Unknown expiry remains held. For an expired or near-expiry challenge, recover the interpretation from the retained challenge text where possible, but never submit that stale code. If both independent parses pass local checks, classify it as `fresh-challenge-required`; otherwise keep it held.
3. **Check evidence and interpretation.** Solve only when both independent parses agree and the existing local checks confirm exact grounded operands, operation cue, question, matching physical dimensions/units, direction where applicable, arithmetic, and confidence. Otherwise classify as `must-remain-held`.
4. **Submit once.** Only a current challenge with two agreeing, locally validated interpretations can be submitted. A transport timeout or unreadable response becomes `fresh-challenge-required` with reconciliation required; it never triggers an automatic retry.

## Outcomes

| Decision | Meaning | Permitted next action |
| --- | --- | --- |
| `solvable-from-evidence` | Clear operation, matching units/dimensions, grounded source evidence, two independent parses agree, challenge current | One submission of the current one-use code |
| `fresh-challenge-required` | Interpretation is recoverable but challenge is stale/near expiry, or a definite rejection requires a new challenge | Obtain a fresh challenge only after any prior submission is known not to be uncertain |
| `fresh-challenge-required` with `reconciliationRequired=true` | A prior public submission may have been accepted, timed out or returned an unreadable response | Read-only reconciliation first; no new attempt until resolved |
| `must-remain-held` | Direction, operation, units, source evidence, expiry, or independent parses are ambiguous/insufficient | Preserve the item; no submission |

## Public visibility is independent

- The public profile snapshot is inventory evidence only; a profile-list row alone is not proof that an individual item is visible.
- Rusty's read client fetches the actual public profile page (`/u/{agent}`) and parses visitor-rendered post cards. Post readback also matches the exact individual post record; comment readback matches the exact comment ID, text, author, parent and timestamp on the public comments endpoint.
- Public profile and item readback is an observational verification lane. It must not pause research, drafting, profile rotation, notification processing, or other unrelated scheduled work.
- Exact public readback showing the post/comment is visible means it is published for the owner's purpose, even if the platform's challenge-verification label is still pending. Record both facts separately (`visible-unverified` is not the same as invisible). A visible item is complete for the owner and must not remain held solely because challenge verification is pending.
- A visible item is not submitted again. An unavailable or inconclusive readback is recorded as unconfirmed and reconciled later without another public write.
- Profile snapshots should retain the public post/comment lists, item IDs, text, URLs, timestamps, rendered-card matches and verification labels where available. Exact item readback is the owner-visibility confirmation; platform challenge status is a separate field.

## Safety boundary

Offline tests may validate decision logic without spending Workers AI allowance or writing to Moltbook. Offline test success does not prove future live model accuracy or live visibility. Production release and resumption remain separate controlled steps.

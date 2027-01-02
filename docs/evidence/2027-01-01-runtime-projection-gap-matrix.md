# Runtime projection gap matrix — 2027-01-01

## Scope

The D1 snapshot verifier validates source completeness, identities, cross-record ownership and fingerprint integrity. The target Activity-Control Durable Object has useful APIs and tables, but their operational semantics are not yet proven equivalent for every D1 runtime record.

The projection planner therefore continues to classify all runtime records as `unsupported-conflicting`. This document records the specific missing proof for each known type. It is a fail-closed assessment, not an implementation approval.

| D1 runtime type | Missing target parity proof |
|---|---|
| `action_intent` | Immutable public-action owner, attempt lineage and identity mapping |
| `action_outcome` | Terminal state, readback and visibility semantics |
| `action_submission` | Prepared/started boundary, transport receipt and readback state machine |
| `ai_quota_lock` | UTC-day/reset boundary, lock reason and idempotent seed |
| `heartbeat_event` | Slot/profile identity and event replay semantics |
| `heartbeat_report` | Report persistence and heartbeat completion parity |
| `heartbeat_state` | Singleton lease, stale-run recovery and holds parity |
| `job` | Idempotency, owner links and state-transition parity |
| `notification` | Notification lifecycle and linked reply-job parity |
| `notification_comment_page_cursor` | Per-post page inventory and continuation checkpoint parity |
| `notification_draft_pacing` | Pacing lease and timestamp semantics |
| `notification_page_cursor` | Page cursor compare-and-swap and continuation parity |
| `notification_scan_cursor` | Scan inventory and restart/resume parity |
| `operation_mode` | Mode transition and enforcement parity |
| `post_draft` | Draft content, ownership and publication linkage |
| `post_slot` | Scheduled slot claim, expiry and replay parity |

## Implemented guard

`src/activity-control/d1-activity-projection-plan.js` now emits a distinct reason for each known runtime type. The classifications remain unsupported, target remains null, and all authority flags remain false. Unknown types retain the explicit `unknown-runtime-record-type` reason.

The pure, storage-free gap-catalogue test checks that all 16 known runtime types return their expected missing-parity reason and that unrecognised and prototype-named values (`constructor`, `__proto__`, `toString`) return the conservative unknown-type reason rather than inherited object properties. The planner's existing snapshot-verification gate remains responsible for rejecting invalid or inconsistent source fixtures before classification.

## Why generic record storage is insufficient

The target's common notification-record envelope is not itself proof of semantic parity. For example:

- `saveJob` applies idempotency rules and default state/timestamps.
- `saveNotification` resets acknowledgement and reply-job fields for a new notification.
- cursor setters apply compare-and-swap or prefix-inventory rules.
- pacing setters apply reservation/monotonic-time behaviour.
- heartbeat state methods enforce lease and stale-run rules.
- the submission protocol has its own owner and receipt/readback state machine.

Calling those normal mutation APIs during import could rewrite source values, increment state, or create live operational authority. Raw insertion into the common table would bypass their invariants. Neither is an approved import mapping.

## Next bounded engineering step

Choose one non-public, non-authorising record family and specify its exact source-to-target representation, including identity, owner, state, timestamps, nullability, replay and readback. Prove it with fixture-only SQLite transaction/crash/restart tests before adding it to the exact mapping allowlist.

Do not start with action submissions, AI quota or community/public reservations: these directly affect send or budget authority and require the full single-owner protocol and account-wide budget proof.

## Release disposition

This gap matrix does not change projection readiness. The overall D1 projection remains blocked. AI allowance seeding and production budget grants remain hard-closed. Account-wide DO headroom, measured AI usage, stale-D1 D1-free runtime and production Workflow drain remain separate gates.

No production D1/KV/DO/AI/Workflow operation, migration, deployment, heartbeat, public Moltbook action, paid resource or Barry Onions resource was used or changed.

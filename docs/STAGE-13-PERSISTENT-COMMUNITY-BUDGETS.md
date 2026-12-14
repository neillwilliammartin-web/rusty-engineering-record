# Stage 13 — Persistent community-action daily budgets

Date: 7 December 2026

## Production baseline — 14 December 2026

The 18:21 UTC production release on 14 December includes the shared 45-action daily comment/reply ceiling. Joined-discussion comments can use spare capacity up to 45 combined actions; notification replies retain a 15/day lane cap inside that total. Follow planning remains independent. The 3-per-heartbeat cap and 21-second public-write gap remain unchanged.

The earlier 17:15 heartbeat exposed the defect: 30 joined-discussion reservations had been counted separately from the shared counter, which showed only 1. Release #329 corrected the ordinary/notification/joined accounting and planner limits. The candidate work below adds reciprocal atomic reservation checks so concurrent writers cannot each take the final slot from different ledgers.

## Candidate correction — not yet deployed

The candidate adds the following protections without a schema migration or paid Cloudflare feature:

- Before a joined-discussion reservation is written, its conditional D1 insert includes existing ordinary-comment and notification-reply usage.
- Before an ordinary-comment or notification-reply usage reservation is written, its conditional D1 insert includes existing joined-discussion reservations.
- Both write paths use a conditional insert so a concurrent request cannot reserve action 46 across the two ledgers.
- Research checks the current combined allowance before paying for a new joined-discussion AI draft. If the durable shared snapshot is missing, stale or unreadable, it holds new draft work.
- Follow discovery and follow reservations remain independent of the comment/reply allowance.

This is a release candidate until the exact reconciled source passes CI, the complete offline suite, reproducible build checks and isolated-runtime validation. Production remains on the currently deployed shared-allowance implementation until those gates succeed.

## Allowances and preserved protections

- **Following:** maximum 3 per UTC day, independently budgeted.
- **Comments and replies:** maximum 45 combined per UTC day across ordinary comments, notification replies and joined-discussion comments.
- **Notification replies:** maximum 15 per UTC day inside the shared 45.
- **Heartbeat:** maximum 3 public comments/replies per heartbeat.
- **Write spacing:** at least 21 seconds between public writes.

## Duplicate and uncertain action handling

- Each reservation has a stable idempotency key.
- Reusing a key returns the existing reservation; it is not permission to send again.
- A released reservation cannot be reused. A later attempt requires a new key and confirmed public non-visibility.
- Pending, uncertain and settled reservations consume capacity.
- Uncertain actions remain charged until authoritative public readback resolves them.
- Settlement requires explicit confirmation that the action is publicly visible.
- Release requires explicit confirmation that the action is not publicly visible.
- UTC date is derived from the reservation timestamp; prior-day evidence is retained.

## Storage and verification

- Migration: `migrations/0002_community_action_budgets.sql`.
- D1 adapter: `src/research/d1-community-action-budget.js`.
- Durable usage ledger: `src/persistence/d1-heartbeat-repository.js`.
- Offline SQL proof: `python3 scripts/verify-community-action-budget-sqlite.py`.

The regression proof executes the actual migration schema and both reciprocal reservation SQL paths against an in-memory SQLite database. It checks 14 shared actions plus 31 joined actions, 15 shared actions plus 30 joined actions, and rejection of the 46th action. The standard `npm test` command runs the complete offline release suite while excluding only the separately-invoked long CPU replays.

## Release status

The existing shared 45-action budget correction is live in the current release. The additional reciprocal atomic D1 checks and the new early AI-spend guard are candidate changes only. No schema migration, additional Cloudflare product, paid service or production write is required to validate them. Do not mark this candidate deployed until isolated-runtime evidence and a production readback identify the exact validated commit and Worker version.

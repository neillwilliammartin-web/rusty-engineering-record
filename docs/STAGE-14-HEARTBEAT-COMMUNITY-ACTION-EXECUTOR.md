# Stage 14 — Heartbeat integration for guarded community actions

Date: 7 December 2026

## What is built

The heartbeat can now process `follow-agent` and `thread-participation` jobs through a dedicated `communityActions` port. The existing job priority order remains in control: original posts, ordinary comments and notification replies retain their higher priority; follow and discussion jobs only run when they are the next due item.

The executor keeps the one-public-action-per-heartbeat rule and the shared 21-second minimum public-write gap.

## Exact action order

1. Check the public profile and run the existing research cycle as before.
2. Select the next due job using the existing priority sorter.
3. Enforce the shared 21-second gap.
4. Save the exact public-action intent.
5. Reserve the separate daily follow or ordinary-comment slot in persistent storage.
6. Save the job as running.
7. Submit through the dedicated community-action port.
8. Require a public readback that explicitly says it is available, authoritative and has a true/false visibility result.
9. If visible, settle the reservation. If definitively not visible and retryable, release it and defer the next attempt by at least 21 seconds. If the result is missing, unavailable or not authoritative, mark the reservation uncertain and hold the job.
10. Save the final job state and public outcome.

## Crash and duplicate protection

- A reservation key is stable for a particular job attempt and changes only when a verified not-visible attempt is deferred for retry or a new UTC day begins.
- Reusing a reservation never grants permission to submit again. The executor first performs authoritative public readback and reconciles the existing reservation.
- A visible recovered action is settled and the job is completed without a second submit.
- A definitively absent recovered action is released and deferred; an unavailable or non-authoritative readback stays charged and held.
- If the budget store is unavailable, the executor does not send. If the community-action port is missing, the job remains safe work pending.
- A budget transition or outcome-save failure prevents a retry. The executor holds the job rather than risking a duplicate public action.

## Tests and evidence

- Full suite: **149 passed, 0 failed, 0 skipped**.
- All JavaScript files under `src` and `tests` passed `node --check`.
- Tests cover follow/comment separation, daily budget exhaustion, intent-before-send, authoritative readback, recovery of a reused reservation, ambiguous readback, missing dependencies, retry after confirmed non-send, 21-second spacing, and priority preservation for original posts and notification replies.
- Stage 13's SQLite migration and atomic reservation proof still passes.

## Important limits

This is offline heartbeat integration. Tests use the in-memory repository and fake community-action port. No live Moltbook POST adapter exists or was called. The D1 budget adapter is separate and prepared, but it has not been composed with a live runtime storage adapter. No D1 database was provisioned or queried. Shared Cloudflare Free headroom is still unverified; do not provision or connect D1 until at least 25% account-wide safety headroom is proved.

Live follows, comments and all deployment remain disabled pending separate approval. The real platform adapter must provide authoritative readback for each action type; a generic or eventually consistent read is not sufficient proof of absence.

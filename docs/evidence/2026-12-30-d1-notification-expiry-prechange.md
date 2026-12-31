# Notification expiry batch — pre-change review

**Recorded:** 2026-12-30T13:46:01.542Z UTC  
**PR:** #1611  
**Reviewed blob:** `0e541f958abe4630a884ee958775055c2b2d1b78`

## Existing shape

`expireNotifications` accepts at most 500 entries, processes chunks of at most 200 notifications, and constructs one notification update per entry plus an optional reply-job update. The maximum chunk therefore has at most 400 SQL statements. The method relies on exact statement indexes to reconcile notification and reply-job outcomes.

## Planned conversion

- Add two exact catalogue entries: conditional notification expiry update and conditional reply-job failure update.
- Validate exact positional bindings and types before any provider preparation.
- Change the in-memory statement list to catalogue specifications and submit each chunk with `batchAdmitted()`.
- Preserve per-entry order, chunk size, result indexes, outcomes and the current conditional SQL semantics.

No change to the single-notification `expireNotification` path or other repository methods. No production D1 calls, Cloudflare API calls, migration, deployment, synthetic heartbeat or public Moltbook action.

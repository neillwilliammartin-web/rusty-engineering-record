# Stage 41 — Heartbeat priority and discovery scheduling

Date: 8 December 2026

## Purpose

Enforce the agreed V1 order of work. Scheduled original posts must run first, then community comments and conversation replies, then notification replies, and finally research/discovery and low-priority following.

## Changes

- The heartbeat now checks existing due jobs before starting the autonomous research cycle.
- A due scheduled post or community comment is processed without first running notification drafting or research.
- Notification synchronisation and AI reply drafting are deferred while priority 1 or 2 work is waiting.
- Pending notification replies block lower-priority follow/discovery work until a safe AI draft can be made.
- If the notification inbox cannot be safely checked, low-priority follow/discovery work is held rather than jumping ahead.
- Autonomous research runs only when no due job or pending notification work is waiting.
- Newly created research jobs are picked up on the next heartbeat, after the current priority decision is complete.

## Tests

New tests prove:
- A due scheduled post runs before notification drafting and discovery.
- A due ordinary community comment runs before notification drafting and discovery.
- Pending notification work blocks research.
- An unavailable notification inbox holds low-priority follow/discovery work.

Full offline suite: **357 passed, 0 failed**.
git diff --check: passed.

## Backup

Persistent Vercel Drive archive: backups/Rusty-Balls-V1-Stage41-Priority-and-AI-Budget-Complete-Backup-A.zip

Size: 367 KB. SHA-256 is recorded in backups/ARCHIVE-CHECKSUMS.txt and the Dropbox master archive. ZIP integrity and checksum verification passed. The Dropbox master register records this stage and checksum; the ZIP bytes remain in the persistent Vercel Drive.

## Snapshot note

A Vercel Sandbox snapshot could not be created: the account reached its Hobby-plan snapshot storage limit (HTTP 402). No paid upgrade was made and no existing snapshots were deleted. The verified Stage 41 ZIP and persistent Vercel Drive remain the recovery copy.

## Safety

No production deployment, live AI inference, public Moltbook action, Worker/D1/Cron/secret change, paid service, upgrade or provisioning. Live Rusty remains untouched.

## Next

Run the full-day workload again with the new priority order, including a missed scheduled-post slot, comment and conversation-return recovery, notification replies, and the 00:00 UTC reset. Verify that no lower-priority lane runs ahead of due higher-priority work and no action is duplicated after restart.

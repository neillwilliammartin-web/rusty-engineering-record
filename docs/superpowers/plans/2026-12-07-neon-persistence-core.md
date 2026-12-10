# Neon Persistence Core Implementation Plan

> For agentic workers: use the executing-plans skill and complete one task at a time. Every task uses test-first development and ends with a commit.

**Goal:** Give Rusty durable Postgres storage for jobs, public-action intents, post slots, notification queues, heartbeat leases and daily resource accounting.

**Architecture:** Keep business rules in the already-tested pure domain modules. Define a small repository port and implement it with a Neon/Postgres adapter using parameterised SQL and transactions. Test the schema on a temporary Neon branch; do not apply it to the main branch without the owner's explicit approval.

**Tech Stack:** Node.js 24 ESM, PostgreSQL, Neon, built-in Node test runner. No third-party package is needed for the offline core.

**Spec:** docs/BUILD-SPEC.md

## Global Constraints
- £0 only; no upgrades, billing changes, paid fallbacks or chargeable provisioning.
- Use the existing Neon project broad-silence-71864061, branch br-lingering-leaf-bg3galsq, database rusty_final_v1.
- No new Neon project. No changes to the main branch until explicit owner approval.
- No public Moltbook actions, production credentials or deployment.
- Keep the build sandbox network-denied; all unit tests use fake storage.
- Never delete, overwrite or silently reset existing data.
- Preserve idempotency, public-readback proof, unknown-usage holds and the one-heartbeat lease.
- Keep the 30 ordinary-comment, 15 notification-reply and 45 total attempt limits separate and enforced in the database transaction.

## Review Focus
1. Two concurrent workers try to acquire the same heartbeat lease; only one may win.
2. Two workers reserve the last available resource units; the database must prevent overspend.
3. A timeout occurs after a public send; the saved intent must prevent a second send.
4. A job is created twice with the same idempotency key; exactly one row may exist.
5. A notification is fetched twice or arrives out of order; it must not be lost or replied to twice.

## File Structure
- migrations/0001_core_persistence.sql: additive tables, checks, indexes and default resource limits.
- docs/NEON-SCHEMA.md: table ownership, relationships and migration proof.
- src/ports/repository.js: exact repository method contract.
- src/adapters/neon-postgres-repository.js: parameterised SQL and transaction logic.
- tests/helpers/fake-repository.js: deterministic in-memory repository for unit tests.
- tests/unit/repository-contract.test.js: idempotency, due-work and notification contract tests.
- tests/unit/neon-repository.test.js: query parameters, transaction boundaries and failure mapping.
- tests/integration/neon-schema-proof.md: temporary-branch schema inspection evidence; no credentials.

## Task 1: Additive database schema

**Files:**
- Create: migrations/0001_core_persistence.sql
- Create: docs/NEON-SCHEMA.md

**Tables:**
- rusty_schema_migrations
- rusty_jobs
- rusty_public_actions
- rusty_post_slots
- rusty_resource_limits
- rusty_daily_resource_counters
- rusty_resource_reservations
- rusty_heartbeat_state
- rusty_heartbeat_runs
- rusty_notifications

**Required constraints:** unique job and action idempotency keys; unique local date/slot name; one action attempt per saved attempt number; valid job and action states; priority 1–7; non-negative counters; separate child and parent resource buckets; a single heartbeat-state row; unique notification IDs. Seed AI Neurons (10,000 daily / 9,000 working / 1,000 emergency), AI call count (separate, uncapped counter), ordinary comments (30), notification replies (15), total comment/reply attempts (45), original posts (5), profile checks (96), positive upvotes (10) and follows (2).

- [ ] Write the migration using only additive CREATE TABLE IF NOT EXISTS, indexes and INSERT ... ON CONFLICT DO NOTHING. No DROP, TRUNCATE or destructive ALTER.
- [ ] Test the migration on a temporary Neon branch using the Neon migration workflow.
- [ ] Inspect every table, index, check and seeded limit. Confirm the parent database remains unchanged.
- [ ] Delete the temporary branch through the matching migration-completion cleanup call.
- [ ] Save the migration proof and commit.

## Task 2: Repository port

**Files:**
- Create: src/ports/repository.js
- Test: tests/unit/repository-contract.test.js

**Interface:**
- saveJob(job)
- getJob(jobId)
- listDueJobs(now, limit)
- savePublicActionIntent(intent, jobId, attemptNumber)
- recordPublicOutcome(actionId, outcome)
- acquireHeartbeatLease(runId, now, leaseMs)
- completeHeartbeat(runId, now, outcome, nextHeartbeatAt)
- reserveUsage(bucket, estimate, jobId, now)
- settleUsage(reservationId, actual)
- getBudgetSnapshot(bucket, now)
- upsertPostSlot(slot)
- saveNotification(notification)
- listPendingNotifications(limit)
- acknowledgeNotification(notificationId, replyJobId, now)

- [ ] Write fake-repository contract tests for duplicate keys, due ordering, notification idempotency and bounded queue reads.
- [ ] Run tests to verify failure before implementation.
- [ ] Implement the contract assertion and fake repository.
- [ ] Run focused and full suites; commit.

## Task 3: Neon jobs and public-action adapter

**Files:**
- Create: src/adapters/neon-postgres-repository.js
- Test: tests/unit/neon-repository.test.js

**Interface:** createNeonRepository(database), where database supplies query(sql, parameters) and transaction(callback).

- [ ] Test parameterised inserts, duplicate idempotency handling, bounded due-job ordering and legal state updates.
- [ ] Test that a saved action intent exists before any transport call can be made.
- [ ] Implement job and public-action methods using transactions and unique constraints.
- [ ] Confirm an uncertain action cannot create a second attempt automatically.
- [ ] Run focused and full suites; commit.

## Task 4: Durable resource reservations

**Files:**
- Modify: src/adapters/neon-postgres-repository.js
- Test: tests/unit/neon-repository.test.js

- [ ] Test reservation of child buckets and their 45-attempt parent in one transaction.
- [ ] Test concurrent reservation contention, measured settlement, unknown holds and UTC midnight rollover.
- [ ] Implement row-locked counter updates; never allow ordinary comments to borrow notification reserve.
- [ ] Run focused and full suites; commit.

## Task 5: Durable heartbeat lease and run history

**Files:**
- Modify: src/adapters/neon-postgres-repository.js
- Test: tests/unit/neon-repository.test.js

- [ ] Test only one active lease, matching-run release, stale-run inspection and missing-alarm repair.
- [ ] Test that an expired lease is not silently replaced before inspection.
- [ ] Implement transactional lease updates and heartbeat-run records.
- [ ] Run focused and full suites; commit.

## Task 6: Post-slot and notification persistence

**Files:**
- Modify: src/adapters/neon-postgres-repository.js
- Test: tests/unit/neon-repository.test.js

- [ ] Test unique local-date slots and safe deferred-slot recovery.
- [ ] Test duplicate and out-of-order notifications, bounded pagination and acknowledgement only after reply readback.
- [ ] Implement post-slot and notification methods.
- [ ] Run focused and full suites; commit.

## Task 7: Stage evidence

- [ ] Run all offline tests and syntax checks.
- [ ] Save exact output, schema proof, manifest and SHA-256 list.
- [ ] Create two separately named complete ZIPs in the persistent Drive.
- [ ] Read both back, compare checksums, extract separately and rerun tests.
- [ ] Record the result in the Dropbox master register.
- [ ] Do not apply this migration to the main Neon branch until the owner explicitly approves that exact action.

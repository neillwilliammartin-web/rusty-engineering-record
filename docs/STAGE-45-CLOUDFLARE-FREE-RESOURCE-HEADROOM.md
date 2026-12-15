# Stage 45 — Cloudflare Free resource headroom and account audit

Date: 8 December 2026

## Purpose

Check current Cloudflare account resource use without changing production or provisioning anything. The audit is read-only and keeps the project within the owner's strict £0 rule.

## Current account inventory

Read-only Cloudflare API results:
- 5 D1 databases exist in the account.
- 64 Worker scripts are listed in the account.
- Combined D1 file size across the five databases is 790,528 bytes.

Current official Free limits:
- D1: 10 databases per account, 5 GB total storage, 5 million rows read per day and 100,000 rows written per day.
- Workers: 100 Worker scripts on the Free plan.
- Workers AI: 10,000 Neurons per day at no charge; published documentation says the allowance resets at 00:00 UTC.

Current headroom:
- D1 databases: 5 of 10 used; 5 remaining.
- Worker scripts: 64 of 100 listed; 36 remaining.
- D1 storage: 790,528 bytes of 5 GB, approximately 0.015% used.

## D1 daily usage readback

The D1 usage endpoint reported this account-wide window: 2026-12-08 00:00:00 UTC to 2026-12-08 09:51:17 UTC.

Across databases with recorded usage in that window:
- 1,236 queries
- 2,611 rows read, against the 5,000,000 daily Free limit
- 868 rows written, against the 100,000 daily Free limit

The existing `rusty-balls-v1-live` database accounted for 1,197 queries, 2,470 rows read and 821 rows written in that window. This is existing account activity. This audit made no D1 writes and did not trigger a production heartbeat.

## AI usage visibility

The Cloudflare account API search did not expose a Workers AI Neuron-usage endpoint. Therefore:
- The V1 full-day replay's 913 Neurons is simulated model usage only.
- It is not live Cloudflare usage.
- Before any future release, actual Neuron usage must be checked in the Cloudflare Workers AI dashboard.
- The V1 6,821 working allocation and 3,179 safety margin remain the offline design budget, not a claim about live usage.

## Release-gate checks

The preceding Stage 44 test audit passed:
- Full offline suite: 359 passed, 0 failed.
- Workload, priority, runtime and D1 restart group: 69 passed, 0 failed.
- AI/comment-route group: 67 passed, 0 failed.
- Public profile check, verification challenges, research-cycle, following planner, vote-disabled capability and durable D1 persistence tests were included in the 104-test release-gate group; all passed.

Voting remains disabled because the public API contract still lacks reliable per-account vote-state readback and safe toggle guarantees.

## Safety

- Read-only account inventory and usage calls only.
- No production Worker, D1, Cron, secret or Moltbook changes.
- No live AI inference or manual heartbeat.
- No paid service, upgrade, provisioning or billing change.
- Live Rusty remains untouched.

## Next

Complete the remaining release-readiness review: inspect any gaps in public-profile evidence, challenge failure handling, research freshness and following evidence. Then perform a clean offline recovery drill. Do not deploy until the owner explicitly approves a fully verified release candidate.

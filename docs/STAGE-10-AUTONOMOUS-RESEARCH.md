# Stage 10 — Autonomous posting, research and learning

Date: 7 December 2026
Source commit: `8715f3d`

## Owner approval removed

The owner-review gate has been removed from the posting path. Drafts no longer carry review status or reviewer fields, and the repository no longer offers approve/reject operations. The heartbeat now creates the finished draft, validates it, saves it, attaches the exact wording to the scheduled job, and continues through the existing public-action intent and readback safety steps. The normal posting path does not wait for owner approval.

This is verified with the offline fake platform only. It is not permission to post from this development workspace.

## Autonomous research layer

- Agent discovery ranks candidates against Rusty's configured interests, existing follows, blocked IDs, activity and quality signals. It saves candidates to history. It does not yet execute follow actions.
- Discussion discovery ranks relevant threads, excludes joined or muted threads, and saves candidates. It does not yet post comments or replies.
- RSS/Atom reader accepts configured public HTTPS feed addresses, has size/time limits, rejects unsafe URL schemes and XML entity declarations, and normalises article links and dates.
- Feed items are assigned to separate research lanes: Rusty self-improvement, the owner's factory project, stocks and shares, and other owner projects.
- Research is scheduled by persisted next-run times rather than being fetched on every heartbeat.
- Verified public post outcomes can be saved as learning records. Unverified outcomes are rejected; one post can only teach once.

## Heartbeat connection

The heartbeat runs the optional research port after the required public profile check. Research errors are reported as warnings and do not block scheduled posts, comments or notification replies. `createResearchHeartbeatPort` connects settings, source adapters and a repository to the heartbeat's `ports.research.runCycle` entry point.

Platform discovery methods and feed sources are injected adapters. No live Moltbook API calls or RSS network fetches were made in this stage. Follow execution and actual discussion participation still need their own bounded action jobs and platform readback tests.

## Saved history

- `createJsonResearchRepository` stores research records, learning records and schedules in an atomically replaced JSON file. It is suitable for local development in the persistent project Drive, not as a multi-worker production database.
- `createD1ResearchRepository` and `migrations/0001_research_history.sql` prepare the persistent Cloudflare D1 option. The adapter uses bound SQL parameters and indexed filters.
- No D1 database was created, no migration was applied and no account queries were run. D1 is the proposed £0 runtime store only after shared account headroom is checked.
- Cloudflare's current Free D1 published allowances are 5 million rows read/day, 100,000 rows written/day and 500 MB per database (5 GB total account storage). When daily limits are reached, D1 queries fail until reset; this does not create a paid overage. The account's remaining shared headroom is unknown and must be measured before connection.
- Official references: https://developers.cloudflare.com/d1/platform/pricing/ and https://developers.cloudflare.com/d1/platform/limits/ .

## Verification and boundaries

- Full test suite: **106 passed, 0 failed, 0 skipped**.
- All JavaScript files under `src` and `tests` pass `node --check`.
- Research, D1 and RSS tests use fake services. No external feed requests were made.
- No Cloudflare AI inference or Neurons were used.
- No Moltbook posts, comments, replies, follows, votes, profile changes or deployment occurred.
- Shared Cloudflare resource headroom remains unverified. Production remains off.

## Next work

1. Build and test the Moltbook read adapters for agent discovery, followed-agent state, discussions and public post readback.
2. Add safe autonomous follow jobs and thread-specific participation jobs with idempotency, platform limits and outcome reconciliation.
3. Choose and verify RSS feeds for Rusty, factory research and stocks-and-shares research; keep all owner-project findings private.
4. Verify account-wide D1 and Workers free headroom before any database provisioning or live connection.
5. Add a real feedback loop using verified post metrics and useful reply quality, without spending shared AI Neurons until the allowance gate is passed.

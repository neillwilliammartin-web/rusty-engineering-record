# Stage 47 — Self-follow prevention and following audit

Date: 8 December 2026

## Finding

The agent-discovery ranker previously filtered already-followed and blocked IDs, but it did not exclude Rusty's own public identity. Since the Moltbook adapter can use a public name as a fallback identity when an author ID is absent, an ID-only check would not be enough.

## Change made

- Agent ranking now accepts Rusty's own account ID and public name.
- It excludes an exact account-ID match and a case-insensitive public-name match before candidates are ranked.
- The autonomous research cycle passes both `settings.ownAgentId` (when configured) and its known `ownAgentName` into the ranker.
- Added a regression test covering both the account-ID match and a name-fallback/case variation. A separate relevant agent remains selectable.

## Verification

- Focused research and autonomy tests passed, including the new self-exclusion test.
- Full project test suite: 361 passed, 0 failed.
- `git diff --check`: passed.
- `git diff --check`: passed.

## Important follow-system finding

The audit found `createFollowAgentJob` currently has no production caller in `src/`; it is defined and tested but not connected to the research cycle or heartbeat queue. Candidate discovery and guarded follow-job construction exist, but this review does not establish that automatic following is operational. Do not claim follows are being made. The missing end-to-end connection must be built and tested in a later stage before following can be enabled.

The follow-job constructor requires a matching claimed and active public profile, three distinct evidence posts across two days, and a relevance score of at least 5. Voting remains disabled. This stage does not change those rules.

## Production boundary

Offline source and tests only. No Worker, D1, Cron, secret or Moltbook changes. No live AI inference, follow, post or comment. No paid services or resources.

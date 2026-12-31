# Research vote-decision claim — post-change validation

**Recorded:** 2026-12-30T16:28:39.478Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Source/test change head:** `9b0cb8c94f20b2d549b4c54e7510e5567788abfa`

## Change

The vote-decision INSERT now uses the exact `research-vote-decision-claim` catalogue entry and `prepareAdmitted(...).run()`. Its SQL remains an INSERT with `ON CONFLICT(id) DO NOTHING`; the fixed SQL lane remains `moltbook`. The validator checks the seven SQL bindings and payload identity, including pending status, direction and target type, without requiring a payload lane field that the existing record format does not contain.

The initial validator incorrectly required `payload.lane === 'moltbook'`. Exact-head failures were recorded in `2026-12-30-d1-research-vote-claim-failure-diagnosis.md`; the unsupported payload-lane check was removed while preserving the fixed SQL lane binding.

## Validation

All five PR workflows completed successfully on exact head `9b0cb8c94f20b2d549b4c54e7510e5567788abfa`:

- First-pass writing regression: [52791538748](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52791538748) — success.
- Independent Cron watchdog: [52791538766](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52791538766) — success.
- Fast PR feedback: [52791538780](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52791538780) — success.
- Offline CPU profile: [52791538720](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52791538720) — success; diagnostic only, not production Worker CPU evidence.
- Source CI: [52791538763](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52791538763) — success.

## Safety and release status

This is source-level validation only. No live Cloudflare API call, production D1 query/write/migration, Worker deployment, synthetic heartbeat, challenge replay, watchdog/restart/pause experiment or public Moltbook action was performed. PR #1611 remains draft and unmerged. This change does not clear the universal pre-execution SQL guard or any other release blocker.

# Controlled production release — post-deployment audit

**Recorded:** 2026-12-31T04:58:39Z UTC  
**Release workflow:** [52904827085](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52904827085)  
**Source commit:** `c567fc3ba20e8295711251dd277e2a222b19e356`

## Production result

- **Status:** RELEASED — workflow completed successfully.
- **Worker:** `rusty-moltbook-live`
- **Previous 100% Worker version:** `8f5275e9-20aa-4721-89b1-2a339e3a837c`
- **Legacy-safe staging version:** `ef93efda-ed98-4d0b-b5e6-b54a86d9f1a6`
- **New Workflow-enabled Worker version:** `7563dc37-0c37-4cb6-9867-46c25b1d4dda`
- **Traffic:** 100% to the new candidate.
- **Exact bundle SHA-256:** `9350a716a013c961edae0d8c4791fb84fd796434c138e11f59da3eee93b6789d`
- **Workflow resource:** `1d58ffe8-1579-4833-a57d-19ac3c3337d8`
- **Workflow version:** `c7f24f86-202e-49f7-acfd-01deea68b358`
- **Cron:** unchanged, exactly `15,45 * * * *`.

## Gates verified by the controlled release

- Exact owner-merged release commit and successful Source CI / first-pass writing regression.
- Exact artifact and immutable bundle hashes.
- Production, legacy-safe staging and isolated source-configuration dry-runs.
- Historical D1 migration files excluded; no production D1 row reads, writes or migrations performed by this release.
- Account-wide non-D1 Cloudflare Free reserve and Workflow inventory check passed, including exact matching of the five known readback-recovery errors. They remain errored and retain the full 49-step charge each (245 estimated steps total).
- The 90-second heartbeat-idle guard passed before both staging and final promotion.
- Staging was verified at 100% with the legacy Cron fallback and no Workflow binding.
- The existing Workflow resource identity and refreshed version were verified against the deployed class; 1,024-step limit, three-day retention, intended bindings, identity, live-action setting and test mode were preserved.
- Final candidate version verified at 100% traffic with the original Cron schedule.
- No automatic rollback was configured; the previous Worker version was captured as a manual emergency reference.

## Operational validation still pending

The pre-deployment CPU observation was above the strict 10-ms target: Cron p95 11.203 ms, maximum 12.364 ms. The release gate explicitly allowed this repair-forward deployment so the candidate's real production CPU can be measured. Post-deployment CPU remains **PENDING** until natural :15/:45 heartbeats provide live evidence. No synthetic heartbeat or manual trigger is permitted.

## Follow-up

PR #1658 contains the additional individual-post readback before-send budget propagation. It is not part of this deployed commit. It must pass exact-head checks and then use the same controlled release path if merged. No direct Cloudflare queries or public Moltbook actions are performed for that follow-up.

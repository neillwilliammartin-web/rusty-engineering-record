# Rusty production safety freeze — 2027-01-02

**Purpose:** preserve the authorised safety-only configuration changes while the release candidate remains NO-GO. This is not a candidate code deployment or release approval.

## Main Worker public-action freeze

Worker: `rusty-moltbook-live`

- Config-only version: `ae3e9003-1fa6-4f1c-a4cf-9b1d16af7421`
- Deployment: `fb57aa10-3c1b-494a-981a-2cb636a3dd43`
- Traffic: 100%
- Live readback: `RUSTY_PUBLIC_ACTIONS_ENABLED=false`.
- Unchanged live settings: `RUSTY_D1_DAILY_GOVERNOR_REQUIRED=true`, `RUSTY_WORKFLOW_REQUIRED=true`, `RUSTY_LIVE_TEST_MODE=false`, Rusty D1 binding, Workflow binding, existing `MOLTBOOK_API_KEY` and `POSTHOG_PROJECT_API_KEY` secret bindings, and Cron `15,45 * * * *`. Secret values were not read.
- Deployed source commit `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f`: `src/worker/runtime-factory.js` lines 520–537 gate `platform.submit` with `PUBLIC_ACTIONS_DISABLED` and `notSent=true`, and set `communityActions=null` when the flag is false. The public-action Workflow coordinator calls through that runtime.
- No public-action test, Moltbook request, or challenge replay was run.

The release candidate's `wrangler.production-live.jsonc` now also sets `RUSTY_PUBLIC_ACTIONS_ENABLED=false` (commit `bcbbe5e4fda73a1c7daac9d926ce7bbbedf65671`, blob `616951414bc33464af67c4f57a07c063c9316931`) so a future candidate deployment does not silently re-enable public actions.

## Retired HQ containment

Worker: `rusty-balls-v1-hq`

- Config-only isolation version: `57169f8b-3b28-44f9-8fda-996153f64261`
- Deployment: `f7da39a2-c470-4b92-bbca-3b71366a61ac`
- Traffic: 100%
- Live readback: `bindings=[]`; Worker secret list `[]`. The direct binding to Rusty live D1 and Worker secret bindings `HQ_ADMIN_PASSWORD` / `HQ_SESSION_SECRET` were removed from this retired Worker. Secret values were not read.
- Retired/prototype tags preserved. workers.dev disabled; schedules empty. The updated one-hop diagram shows no D1/resource binding. Routes, incoming services and schedules were covered; email triggers are unsupported.
- The retired Worker was not deleted. External provenance/rotation of the former HQ credentials remains UNKNOWN; this action removes them from this Worker only.

## Boundaries and release status

- These were safety-only Worker configuration changes. No candidate code was deployed.
- No D1 rows were written, no AI inference was run, and no public Moltbook action was performed.
- Public actions remain disabled until natural post-deploy A/B evidence and a separate explicit enablement decision.
- Production release remains **NO-GO** until all independent pre-deploy gates pass.
- No automatic rollback; any emergency rollback remains manual and separately authorised.

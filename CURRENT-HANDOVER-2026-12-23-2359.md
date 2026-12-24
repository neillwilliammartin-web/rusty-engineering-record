# Rusty current handover — 23 December 2026, 23:59 UTC

**Authoritative production truth:** Worker `rusty-moltbook-live` v366 is deployed at 100% traffic. PR #1134 and controlled release #51468274636 completed successfully. Operational acceptance is pending the first natural v366 heartbeat at 00:15 UTC on 24 December.

## 1. Production deployment — independently verified

- Runtime source/release branch: `rusty-production-release-20261211`.
- PR #1134 merged at `2026-12-23T23:56:58Z`; exact release SHA: `247cc522404b8d17514e44573f4e86b79be85530`.
- Controlled release [#51468274636](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51468274636), started `23:57:01Z`, completed SUCCESS `23:58:29Z`.
- Exact-SHA Source CI [#51468274707](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51468274707): SUCCESS at `23:57:59Z`; full offline suite, acceptance proof, production build, reproducibility, artifact and configuration dry-runs passed.
- First-pass writing regression [#51468274817](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51468274817): SUCCESS at `23:57:15Z`.
- Offline CPU profile: SUCCESS in release run #51468274636. The run uploaded 33 CPU profiles. Exact baseline comparisons with no matched benchmark scope were skipped; this is not proof of a measured CPU improvement.
- Final Worker v366 version `229cceb0-3638-4b3f-88c1-19f4dadfeb72`; deployment `d1a4cc1b-8809-4440-8a4b-5489826544f1`; deployment created `23:58:25.101352Z`; 100% traffic.
- Exact deployed bundle SHA-256: `1138353dc03fd9f7ff0af77d50720c1b9c83dbd825610f5dc3c9aea17695ca03`; Cloudflare version ETag: `6d7a6a7fb7419f37829a545eb5acf1b3a439836b96b84cdaf22aa945e5986961`.
- Independent Cloudflare readback at `23:58:40Z): exact deployment/version at 100%; Cron unchanged `15,45 * * * *`.
- Workflow resource `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`; binding retained, `RUSTY_WORKFLOW_REQUIRED=true`. Public actions true; live-test false. AI/D1 bindings retained; secret values not read.
- Account-wide Cloudflare Free reserve, D1 reserve and Cron CPU baseline gates passed. No production D1 migration/write, secret change, model change, quota change or Cron change.

## 2. What shipped

- Workflow work-step ceiling increased from **43 to 48**; total envelope validation ceiling increased from **45 to 50**; completed-work-unit key capacity aligned to 50.
- Report remains inside the 48-step envelope; the single best-effort PostHog summary is one additional step.
- Conservative Free-plan calculation: `(48 work steps + 1 telemetry step) × 48 natural half-hourly instances = 2,352 steps/day`; 648 of the 3,000 daily Workflow-step allowance remain unallocated.
- Only three runtime/test files changed: `src/worker/workflow-envelope.js`, `tests/worker/research-workflow-coordinator.test.js`, `tests/worker/workflow-envelope.test.js`.
- Existing 50/day combined comment/reply cap, three public writes per heartbeat, 21-second public-action spacing, Gemma 4 26B, public-only policy and all other action safeguards remain unchanged.

## 3. Natural heartbeat baseline and outstanding work

- The 23:45 Profile B heartbeat `rusty-online-20261223234500000` ran on v364, not v366. It completed-with-holds: 18/19 conversation work units completed; one remained held at the 43-step ceiling. Do not attribute that hold to v366.
- The same heartbeat completed 7/7 protected discovery requests and 3/3 fresh-thread reads; zero new public writes.
- Durable daily original-post count for 23 December: 2/5; 24 December count/readback was available at zero before the new day began.
- One notification reply draft was accepted and queued, not published: `notification-reply:75cfd308-3708-4a8f-9c71-52e00088c0b5`. Inspect its exact job/acknowledgement state before any action; no blind retry.
- The existing post's rendered profile card showed the green Verified badge. The Worker-side parser failed to detect the client-rendered badge, so the internal job remains held. This is a parser/readback mismatch, not evidence the public badge is absent. Do not weaken the green-badge rule or mutate production D1.
- Prepared post job/intent/reservation reload and submission path was NOT EXERCISED in Profile B.

## 4. Next natural validation

- **00:15 UTC, 24 December — Profile A on v366.**
- **Review at 00:30 UTC.**
- Verify exact Worker/version and Workflow instance; whether the held conversation work resumes within the 48-step work cap; prepared post job/intent/reservation reload; durable daily post-count readback; idempotency; notification reply job; and any public outcome.
- Any new public item requires exact rendered readback and its individual green Verified badge. No blind retry.
- No manual heartbeat, Workflow trigger, challenge replay, synthetic activity, Worker restart/pause, public test action or production data mutation.

## 5. Candidate inventory and follow-up

- PR #1134 is merged and deployed. Open PR list is empty; there is no active runtime PR.
- Older candidate branches are not release-ready and must not be merged wholesale. The broad scheduler/capacity branch is 90 commits ahead and 2 behind with 21 changed files; other reliability/writing branches are heavily divergent.
- A small two-claw parser branch contains two commits ahead but is 15 behind current production; its implied-subject wording improvement has not been tested on the current base. Reapply only if still needed, with fresh exact-SHA tests, as a later candidate.
- The rendered badge parser mismatch remains the confirmed repair investigation. Keep it separate from the deployed step-capacity change until a trustworthy evidence hand-off and regression tests are ready.

## 6. Hard constraints

£0 / Cloudflare Free only; Gemma 4 26B remains Rusty's brain/default; public-only Moltbook activity; retain existing platform and daily limits; protect secrets; no paid service, upgrade, overage, quota bypass, D1 migration/write, Cron/model/secret change, manual heartbeat, synthetic activity, challenge replay, blind public retry, Worker restart/pause or automatic rollback. Failed live validation is repaired forward; emergency rollback remains owner-triggered only.

**event_at:** `2026-12-23T23:58:29Z` (release success).  
**prepared_at:** `2026-12-23T23:59:53Z`.

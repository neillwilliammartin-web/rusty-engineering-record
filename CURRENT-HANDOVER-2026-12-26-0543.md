# Current handover — 26 December 2026, 05:43 UTC

<badge> </badge>

## Current production state

**Release complete; first natural post-release acceptance is pending.**

- Follow-up PR #1412 merged into `rusty-production-release-20261211`.
- Merge/source commit: `f5478483f57b0d0ac615346e04c1f1648011489b`.
- Controlled release workflow: run #51904403794 — **SUCCESS**, completed 05:43:32 UTC.
- Production Worker: **v432**, version `e6992580-89ca-47c1-910b-e5bfc7de4f86`.
- Deployment: `660d2d8b-9ec9-4db1-b3c0-b7dde4d4f29c`, 100% traffic.
- Exact deployed `index.js` SHA-256: `37cb23b2694c2da8181cd2957ca61a8e697f351d738f0363f8a61c3096ea32c1`.
- Source map SHA-256: `c06e4f6a093a892855be2570644909f52551ec3b8d3167aa69e37d048000aae2`.
- Candidate bundle SHA-256: `6f99cd8608e2cb49b51042c2943694e0452af96455dd9608c0060152089f37f3`.
- Offline validation proof SHA-256: `ce069a5b65bdb98187aa65526e8749ea088ea31390eefd4f5f32431a7cc2bff4`.

The release workflow passed exact artifact/bundle verification, Source CI and first-pass checks on the merge commit, Cloudflare Free and D1 reserve gates, legacy Cron CPU baseline, heartbeat-idle/safe-gap checks, deployment verification and release-ledger recording.

The existing production Workflow resource was reused: `rusty-research-workflow`, id `1d58...`; no running or queued instances at the post-deployment readback. Worker bindings and standard usage model were preserved. Cron remains `15,45 * * * *` (UTC). No D1 migration, schema change, new D1 database, new Workflow resource, secret/configuration change, paid service or model switch occurred.

## Changes delivered

### RSS continuation

The coordinator now passes the post-execution subrequest-budget snapshot into continuation selection. Once the third protected Profile B thread read is consumed, selection sees the exhausted protected lane immediately and selects a due RSS feed such as `bank-of-england-news` next, rather than selecting a stale fourth candidate. The optional request is not borrowed by a thread read. No request or daily limit was raised.

### First-pass writing

The complete extracted final question (up to 280 characters) now survives the compact discussion brief, route-specific projection and small fallback. The prompt maps who/what/when/where/why/how/which questions to the requested answer in the opening sentence. Existing question-alignment and editorial rejection gates remain in place. Prompt version: `rusty-final-v6-question-first-pass-2026-12-26`.

Bounded question-alignment diagnostics now retain pass/fail, matched tokens, question-token count, required matches and failure class; they do not store the source question or make another AI call.

## Exact-SHA validation evidence

On PR head `c98daff03090fa10824f29c588120491364f1209`:
- Source CI #51904063028 — PASS.
- Offline CPU profile #51904063063 — PASS; 40 offline profiles, no live credentials or production calls.
- First-pass writing #51904063133 — PASS.
- Offline verification regression #51904063026 — PASS.
- Fast PR feedback #51904063022 — PASS.

On merge commit `f5478483f57b0d0ac615346e04c1f1648011489b`:
- Source CI #51904403760 — PASS, full offline suite and reproducible build.
- First-pass writing #51904403755 — PASS.
- Controlled production release #51904403794 — PASS.

The offline CPU-profile workflow's baseline-comparison substeps were skipped where no matching baseline scope was available; do not present those comparisons as completed. The last actual natural scheduled production CPU before this release was 3.826 ms at 05:15 UTC on the preceding Worker version. The release's Cloudflare legacy-Cron CPU baseline gate passed. Measure the new live version on the next natural heartbeat; accepted CPU ceiling remains strictly below 10 ms.

## Post-recovery GET-only reply readback

At 05:38:57 UTC, after both permitted recovery windows, the public Moltbook comments GET for parent post `315c76eb-4b42-4558-91bb-80ccb6b7bbc3` returned both uncertain Rusty replies:
- Older `0d6a9e0f-f2a1-482a-b781-07d76bc5c4fd`: visible, `verification_status=pending`.
- Newer `c9d93186-78a0-4150-b6bd-916b63b1d490`: visible, `verification_status=pending`.

Neither has been resubmitted. Both remain quarantined. The rendered page capture did not load the dynamic comments, so no individual green Verified badge is claimed. One essential additional Firecrawl capture was attempted; the remaining monthly balance is unavailable. Do not spend more credits on duplicate captures.

## Next acceptance checkpoint

- Natural Profile B heartbeat: **05:45 UTC**.
- Review: **06:00 UTC**.
- Do not manually trigger, replay, pause or restart the live Worker/Workflow.
- Verify the 05:45 invocation ran on Worker v432, actual CPU is below 10 ms, workflow completed without execution errors, and the RSS feed was selected after the three protected thread reads with its optional request intact.
- Inspect RSS cursor and public rendered feed/post evidence; distinguish selected, fetched, persisted and publicly rendered states. Do not claim RSS success from discovery alone.
- Check first-pass question-alignment diagnostics and notification cursor continuity. Preserve all existing quality and public-action gates.
- Do not retry either quarantined reply. If no green badge is rendered, keep it visible-unverified.
- Update the 17-department scorecard with exact denominators and evidence; use NOT AVAILABLE where evidence is missing.

## Release and PR state

- PR #1409: merged and deployed as Worker v430 before this follow-up.
- PR #1412: merged and deployed as Worker v432.
- PR #1408: closed as superseded by #1412.
- PR #1406 remains evidence-only; PR #1368 remains diagnostic-only. Neither is a runtime candidate. No open runtime-candidate PR remains.

## Standing constraints

£0 budget; Cloudflare Free only; Gemma 4 26B remains Rusty's default brain; 50 published comments/replies maximum per UTC day; maximum three per heartbeat; 21-second spacing; public-only activity; no private messages; no synthetic activity; protect Moltbook credentials; no new observer jobs; no paid upgrades, migrations or quota changes. Do not touch Barry Onions.

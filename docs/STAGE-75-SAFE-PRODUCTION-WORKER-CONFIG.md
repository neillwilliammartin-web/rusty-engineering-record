# Stage 75 — Safe production Worker configuration preparation

Date: 8 December 2026

## Result

Prepared wrangler.jsonc for the future Worker rusty-balls-v1-final, using the actual V1 entry point, the production D1 database and the Cloudflare Workers AI binding.

The configuration is deliberately inert:
- workers_dev is false
- preview URLs are false
- no Cron trigger is configured
- RUSTY_LIVE_TEST_MODE is false
- RUSTY_PUBLIC_ACTIONS_ENABLED is false
- no public HTTP handler is exported by the Worker entry point
- the Moltbook API key is not stored in this file; it must be added as a Cloudflare secret only when the Worker is deliberately prepared for launch

The D1 binding points to rusty-balls-v1-live (7d3e71bd-77c5-4840-9e72-f38686a900b6), whose migration 0004 schema was confirmed present. The AI binding is AI.

Read-only inspection of the retired Worker showed that it points to a different, older D1 database (a36759d9-e4ec-4fd2-b564-a40ee51e6dcb). The new configuration intentionally points to the V1 production database instead.

## Safety

This stage changed local source/configuration only. It did not create or deploy a Worker, alter Cloudflare bindings, add secrets, enable Cron, change production D1 data or make any Moltbook request/action. Rusty remains offline.

## Remaining before launch

- Perform the final Cloudflare dry-run/validation of this configuration without deploying, where supported.
- At the deliberate launch-preparation point, add the existing Moltbook API key as a secret to the new Worker; do not copy it into source or this file.
- Confirm account-wide Workers AI headroom immediately before first live inference.
- Keep public actions false and Cron absent until the owner authorizes the live observation trial.
- During the live observation, let Rusty naturally encounter an already-followed author; record the real already_following response and author details then. Do not make an artificial follow request.
- Only after the release checklist is signed off should the observation Cron be enabled. The observation and shutdown procedure remains defined in the Worker design.

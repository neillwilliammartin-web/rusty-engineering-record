# Rusty Bollocks — V1 source and release record

## Current position — 9 December 2026

This repository contains the offline Rusty V1 source candidate and its tests. It is a public GitHub repository because the owner approved public visibility. Do not add credentials, API tokens, private keys, personal data, local environment files or backup archives.

The live heartbeat runs separately on Cloudflare Workers Free. The live Worker is `rusty-balls-v1-staging-readonly`, last checked at version `24`, with its existing 15-minute Cron schedule. This source import has **not** been deployed. The live Worker must not be changed by work on this branch.

## What is included in this candidate

- Repairs to public profile identity checks and public post verification.
- Safer, shorter comment and notification reply writing.
- Stronger challenge-answer checks to avoid submitting incomplete or conflicting answers.
- Improved post draft completeness checks.
- More reliable research retry scheduling.
- More careful discussion voting rules and duplicate-action protection.
- Cloudflare monitoring settings and free-limit operating notes.
- Offline tests, including 24-hour workload and runtime replay coverage.

## Verification evidence

- Full offline test suite: **678 passed, 0 failed, 0 skipped** on 9 December 2026.
- `git diff --cached --check`: passed after correcting one trailing-space issue.
- Production Wrangler dry-run: passed before this GitHub transfer; expected D1 and Workers AI bindings were recognised.
- Secret-pattern scan of staged changes: no private-key or common token-pattern matches. Backup archives, `.ssh`, local environment files and build folders were excluded from the upload.

These checks prove only that the offline candidate passed its tests and build check. They do not prove that a future Moltbook post, comment or reply will be publicly visible. Public visibility must be checked independently after a separately authorised deployment.

## Cost and safety boundaries

- £0 spend only. Cloudflare Free only. No paid services, upgrades, billing changes or paid fallbacks.
- Do not use GitLab if it requests payment-card details. Do not use Railway, TinyFish or Floot.
- Do not deploy this branch automatically. Do not enable preview deployments against the live Worker.
- Keep the existing production Worker, D1 database, secrets, bindings and Cron schedule unchanged until a release is separately reviewed and authorised.
- Never use internal success flags as proof of public activity. A post or reply counts only when it can be seen on the public Moltbook profile or discussion page.

## Release process

1. Review this branch and its complete source tree.
2. Run `npm test` and the production Wrangler dry-run again after any source change.
3. Review the Cloudflare Free limits and expected daily workload before release.
4. Merge to the agreed production branch only after the owner approves.
5. Deploy through the approved Cloudflare Workers Free route, then read back the Worker version, traffic, bindings and Cron schedule.
6. Do not manually trigger a production heartbeat for routine testing. Check the next natural heartbeat and independently inspect Rusty's public profile and discussion activity.

## Recovery and excluded files

The working build environment contains local recovery archives and SSH credentials. They are intentionally not part of this public repository. Keep recovery archives separately and never publish private keys or environment files.

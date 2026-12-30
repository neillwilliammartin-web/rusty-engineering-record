# Natural Cron schedule conflict — release blocked pending source-of-truth reconciliation

**Recorded:** 2026-12-30T13:11:15.970Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Candidate head reviewed:** `e9c4ef0288cc8b7a04f6e131847a6e582f20d57e`

## Exact source comparison

- Candidate `wrangler.production-live.jsonc`: `10,40 * * * *` (blob `8881ea8952699b330ee75527073401ffe2c1519d`).
- Production release branch `rusty-production-release-20261211` `wrangler.production-live.jsonc`: `15,45 * * * *` (blob `6e1777eb32b77fd0fe2fd736a1e44ae3c2fa4b69`).
- Canonical `main` `wrangler.production-live.jsonc`: same blob and `15,45 * * * *`.
- Candidate `src/worker/scheduled-handler.js` exports `OFFICIAL_CRON = '10,40 * * * *'`.
- The PR patch also changes the controlled release workflow, manual emergency rollback workflow, source-CI config assertions and release summaries from `15,45` to `10,40`.

## Why this is a hard release conflict

The current canonical operator instructions in `main/AGENTS.md` specify production Cron `15,45 * * * *`, prohibit changing production Cron during ordinary work, and require the controlled release to verify the unchanged existing schedule. The production release branch and `main` config both agree on `15,45`. PR #1611 instead changes the candidate config and rewrites the verifier to accept `10,40`, so it does not preserve the currently checked-in production schedule.

There is a separate project-history/memory indication that :10/:40 was intended to supersede :15/:45. That conflicts with the current canonical repository documents and the release branch. This audit does not decide which owner instruction is authoritative; it records the mismatch and leaves it unresolved.

## Required resolution

Do not merge or deploy this candidate while the schedule sources disagree. Resolve the owner-approved intended schedule in the canonical decision/handover records first. If the approved schedule is :15/:45, restore the candidate Worker schedule, Wrangler config, Workflow payload expectations, release verifiers, tests and poller relationship consistently. If the approved schedule is :10/:40, update the canonical main decision/handover and production release base under an explicit, separately validated schedule-change decision, then revalidate the controlled release workflow against live Cron before promotion. Never silently treat a changed schedule as “unchanged.”

No live Cloudflare schedule read or mutation was performed in this audit. No production Worker/Workflow/Cron action occurred.

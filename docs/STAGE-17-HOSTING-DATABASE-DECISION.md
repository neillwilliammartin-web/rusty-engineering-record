> Historical decision note. Superseded by Stage 94 and Rules revision 15 for live operations. The selected Cloudflare Free runtime remains, but the old 15-minute/96-heartbeat schedule and pre-deployment wording below are not current.

# Stage 17 — Hosting and database decision

**Decision: Cloudflare Workers Free + Cloudflare D1 Free for the V1 runtime.** This is an architecture choice only. Nothing has been provisioned, migrated or deployed.

## Why this is the chosen arrangement

- Workers and D1 are in the same Cloudflare account and connect directly through a D1 binding. This avoids an extra database provider and external database connection layer.
- The V1 heartbeat target is 96 scheduled runs per day (one every 15 minutes). One Cron Trigger is enough; it stays below the Free account allowance of five triggers.
- The account's latest read-only check found 62 Worker scripts, including 25 scripts that export a scheduled handler. The schedules endpoint returned no active cron schedules for those 25 scripts. A new V1 Worker would bring the script count to 63, below the current Free limit of 100. Do not delete or alter any existing Worker.
- The account's latest read-only D1 check found two databases and 155,648 bytes total storage. That leaves eight of ten Free database slots and substantial space below the 5 GB account storage allowance. Re-check all headroom immediately before creating the V1 database.
- Current Cloudflare Free limits: 100,000 Worker requests/day, 10 ms CPU per invocation, 128 MB memory, and five Cron Triggers per account. D1 Free includes 5 million rows read/day, 100,000 rows written/day, 500 MB per database, 5 GB account storage and ten databases per account.
- The D1 persistence adapter, heartbeat runtime and migration have passed offline tests using local SQLite behind a fake D1 interface. The actual Cloudflare account has not been given a Rusty database or migration.

## Why not Neon for this build

Neon Free currently offers 100 compute-hours per project per month, 1 GB storage per project and scale-to-zero after five minutes of inactivity. It is a good free Postgres option, but it adds a separate provider and connection path when the selected runtime is Cloudflare Workers. D1 is the simpler fit for this SQLite-shaped workload and already has measured account headroom. Neon remains a fallback only if a tested D1 requirement cannot be met; do not provision it.

## Hosting boundaries

- Cloudflare Workers Free is the selected runtime host, subject to the 10 ms CPU limit. A real Worker CPU measurement is still required before release. If the workload cannot fit the Free limits, stop and redesign; do not upgrade or accept charges.
- Use one UTC Cron Trigger at `15,45 * * * *` for 48 heartbeat/profile checks per day. Cron Triggers run on UTC. Missed/overlapping invocations must be handled by the durable lease and recovery logic.
- Vercel Hobby is not selected as a production host. Vercel's terms restrict Hobby use to personal or non-commercial use. Keep the current Vercel sandbox as a temporary source/build workspace only, and revisit its use before any commercial deployment or operation.
- The AI provider/model decision is separate and remains open. Do not spend shared Cloudflare AI Neurons until account-wide usage and the 25% safety reserve are verified.

## Explicitly not done

No Worker was created, changed or deployed. No D1 database was created, queried or migrated. No Neon resource was created or changed. No billing, plan, spending limit, secret, Cron Trigger or live Moltbook setting was changed. This decision does not authorise deployment or public Moltbook activity.

## Current official references

- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare Cron Triggers: https://developers.cloudflare.com/workers/configuration/cron-triggers/
- Cloudflare D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- Cloudflare D1 limits: https://developers.cloudflare.com/d1/platform/limits/
- Neon Free plan: https://neon.com/blog/neon-free-plan-1-gb-per-project
- Vercel Hobby terms: https://vercel.com/legal/terms

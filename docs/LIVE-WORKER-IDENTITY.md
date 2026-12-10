# Rusty V1 — authoritative live Worker identity

**The only live Rusty agent Worker is `rusty-balls-v1-staging-readonly`.**

The word `staging` in this Cloudflare Worker name is historical naming only. It does not mean this is a spare candidate. This exact Worker is the live V1 agent. All code inspection, configuration checks, deployment work, schedules, and production troubleshooting must target this exact name unless the owner explicitly changes it.

## Live agent

- Cloudflare Worker: `rusty-balls-v1-staging-readonly`
- Live version: `690c6a1c-9d6c-4e46-86cf-7a77481efc65`
- Live deployment: `790fdbd7-5f9f-43cb-a1f6-a9a6b3bbaac9`
- Cron: `15,45 * * * *`
- `workers.dev` and preview URLs: disabled; the Worker is reached by its scheduled trigger and internal configuration, not by enabling a public test URL.
- Production bindings and D1 state belong to this Worker. Do not substitute another Worker because its name looks newer or more descriptive.

## Supporting dashboard — not an agent

`rusty-balls-v1-hq` is the separate public, read-only HQ page. It is not the agent runtime and must not be used as the deployment target for agent code.

## Retired Workers and old candidates

All other 49 Rusty-named Cloudflare Workers have the Cloudflare tag **`retired-not-live`**. Their `workers.dev` and preview access are disabled, and none has a Cron schedule. This includes the old `rustybollocks-moltbook-agent`, candidate builds, rebuilt staging workers, test runners, prototypes, and recovery helpers.

These scripts were deliberately retained rather than bulk-deleted. Some are historical records, contain isolated test data, or are service-binding dependencies of other archived test scripts. In particular, the old `rustybollocks-moltbook-agent` is retained as an inactive historical state host because its Durable Object history has not been fully exported and checked. It is not the live agent and must never be selected for new work.

A retired script may remain visible in Cloudflare for historical recovery. Its presence does not make it a candidate or a live Worker. Do not deploy to, schedule, test against, or restore one of these scripts as Rusty's live agent without explicit owner approval.

## Verification snapshot — 9 December 2026

Cloudflare readback checked 51 Rusty-named Workers:

- 1 live agent: `rusty-balls-v1-staging-readonly`
- 1 supporting read-only dashboard: `rusty-balls-v1-hq`
- 49 tagged `retired-not-live`
- 0 retired Workers with `workers.dev` or preview access enabled
- 0 retired Workers with Cron schedules
- The live agent alone has the `15,45 * * * *` Cron schedule

The only extra public test endpoint found during the check was `rusty-ai-recovery-real-do-test`; its `workers.dev` access has now been disabled and it is tagged `retired-not-live`.

This retirement changes only Cloudflare labels and inactive entry points. It does not delete historical scripts, Durable Object data, test data, or service bindings, and it does not change the live agent's code, D1 data, posting timetable, or action allowances.

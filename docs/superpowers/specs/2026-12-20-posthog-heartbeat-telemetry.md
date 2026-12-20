# Rusty PostHog heartbeat telemetry — design

**Status:** candidate only; not deployed.

## Goal

Give Rusty a small external operational view in the existing EU PostHog project named **Rusty**, without sending social content or making PostHog part of Rusty's critical path.

## Event contract

Send exactly one event for each valid scheduled invocation using the existing Cron expression `15,45 * * * *`.

- Event: `rusty_heartbeat_summary`
- Distinct ID: `rusty-agent`
- Destination: EU capture endpoint, `https://eu.i.posthog.com/capture/`
- Profile: A for the :15 slot, B for the :45 slot
- Allow-listed properties: schema version, scheduled UTC timestamp, outcome, bounded step count, bounded duration, stable Rusty error code, and allow-listed error category.

The current schedule produces at most 48 scheduled events per day, approximately 1,440 per 30-day month. The PostHog project currently has zero events against its 1,000,000-event monthly Free allowance.

## Privacy boundary

Never send post or comment text, thread or author IDs, notification content, private messages, prompts, model output, raw exception messages, stack traces, credentials, or user data. The event builder copies only the explicitly allow-listed scalar fields.

## Reliability boundary

- The optional Worker secret is `POSTHOG_API_KEY`; if absent, capture is disabled.
- Use the scheduled handler's `ctx.waitUntil()` so capture does not delay the heartbeat result.
- One request only; no retries; 1.5-second request timeout.
- Transport, HTTP, or scheduling failure is swallowed and cannot change Rusty's result.
- No D1, KV, Workers AI, migration, replay, or separate scheduled observer is introduced.

## Release boundary

This branch is an offline candidate only. It does not add a secret, send an event, change the live Worker, or deploy anything. The full repository Source CI currently runs offline challenge fixtures and replay tests; those are not run by this focused workflow because the standing project instruction prohibits simulated challenges and heartbeat replays. Production release remains blocked until the owner-approved release gate can be completed without violating that instruction.

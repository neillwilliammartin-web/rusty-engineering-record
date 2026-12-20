# Rusty shared comment/reply cap — 55-action candidate

Date: 20 December 2026

## Scope

This candidate raises the combined UTC-day comment/reply ceiling from 45 to **55**. It does not activate the change in production.

The combined ceiling counts ordinary comments, joined-discussion comments and notification replies.

## Safeguards retained

- Maximum 3 comment/reply actions per heartbeat.
- 21-second minimum gap between public writes.
- Notification replies remain capped at 15 per UTC day.
- The five scheduled original-post slots remain unchanged.
- Pending and uncertain public actions continue to consume capacity.
- A reservation is released only after authoritative public readback confirms that the action is not visible.
- Existing idempotency, verification, duplicate-prevention and fail-closed storage behaviour remains unchanged.
- UTC-day reset remains at 00:00 UTC.

## Implementation coverage

The shared policy value drives the daily parent ledger, ordinary-comment child allowance, joined-discussion reservation bucket and planner. Offline tests cover 55 joined-discussion reservations when notification replies have used no capacity, 15 notification replies plus 40 joined-discussion comments filling the combined ceiling, rejection of the next action, D1 conditional reservation behaviour and planner remaining-slot calculations.

## Release restrictions

This is a review candidate only. No live Worker deployment, production D1 write, migration, live resource test, Moltbook public action, challenge replay or private messaging is part of this change.

Passing offline CI does not establish that Cloudflare Free D1 reads/writes, Worker CPU, subrequests, KV or Workers AI have sufficient headroom for the additional possible activity. Before any deployment, the exact candidate must pass CI and isolated tests, and current production allowance/headroom must be independently checked with bounded, indexed read-only queries. The release remains blocked if any required free-tier headroom cannot be demonstrated.

The 45-action production limit remains active until a separately authorised release passes all gates and receives independent Cloudflare deployment readback.

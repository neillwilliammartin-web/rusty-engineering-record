# Rusty HQ control room

This is the source for the existing Cloudflare Worker `rusty-balls-v1-hq`.

## What it provides
- Social-style public activity feed, posts/comments/research tabs and live status.
- Owner-only control panel protected by a passcode and signed, HttpOnly session cookie.
- Real pause/resume controls backed by the live D1 `operation_mode` record.
- Refuses to change mode while a heartbeat is active and refuses to bypass a daily allowance hold.
- Records each successful owner control action in the existing runtime event table.

## Secrets required on the Worker
- `HQ_ADMIN_PASSWORD`: randomly generated owner passcode.
- `HQ_SESSION_SECRET`: independent random HMAC signing secret.

Neither secret belongs in Git. The Worker must retain the existing live D1 binding named `DB`.

## Safety boundary
The HQ does not expose feature switches, manual posting, notification cleaning, or any other action that the live Worker does not yet support as a safe, independently verified control. Only working controls are displayed.

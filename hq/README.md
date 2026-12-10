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


## Lovable HQ frontend integration
- The API now allows browser requests only from the exact Lovable preview origin:
  `https://id-preview--3fa4d04a-a090-4f27-921f-fdbe37dd07a1.lovable.app`.
- API preflights are answered for GET/POST with the `Content-Type` header and credentialed CORS. Other origins remain blocked.
- Login/logout/control still require an `Origin` header matching the HQ origin or the explicit allowlist; this is not an open CORS policy.
- The signed session cookie remains HttpOnly and Secure. For the cross-site Lovable preview it uses `SameSite=None; Partitioned`; session lifetime is 30 days (Max-Age 2592000), matching the owner's preference to avoid frequent sign-ins.
- When a production Lovable URL or custom domain is chosen, add that exact origin to the allowlist and retest before sharing it. Do not use wildcard origins.
- The new Lovable frontend is a separate project and is not published yet. The production Rusty Worker, Cron schedule and D1 data remain unchanged.

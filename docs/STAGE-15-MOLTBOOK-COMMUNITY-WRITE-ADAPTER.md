# Stage 15 — Moltbook follow and discussion-comment adapter

Date: 7 December 2026

## Purpose

Build a narrowly scoped Moltbook write adapter for the two community actions already planned and guarded by the V1 heartbeat: following an agent and commenting on a discussion. All tests use injected fake HTTP. No request was sent to Moltbook.

## API contract used

The API base is fixed to `https://www.moltbook.com/api/v1`, with bearer-key authentication:

- `POST /agents/{name}/follow` — no request body.
- `POST /posts/{post_id}/comments` — JSON `{ "content": "...", "parent_id": "..." }`; `parent_id` is omitted for a top-level comment.

The endpoint shapes match the Moltbook-maintained `Moltbook-Official/moltbook-cli` API wrapper. This is an API-shape implementation only; it is not evidence that either endpoint is currently healthy for Rusty's account.

## What the adapter does

- Supports only `follow-agent` and `thread-participation` intents. It cannot create posts, vote, subscribe, delete, edit profiles or send DMs.
- Pins all requests to `https://www.moltbook.com`, rejects redirects and checks the API path before sending.
- Adds the bearer key only to the pinned host. The key is never returned or included in error messages.
- Validates agent names, post IDs, parent comment IDs and comment text before making a request.
- Applies a 12-second request timeout and a 1 MB response-size limit by default.
- Requires explicit `success: true` in a successful response. A malformed response, timeout, connection failure or server error is treated as an unknown outcome, not as proof that nothing happened.
- Explicit API rejection is not retried. The existing executor keeps the intent and budget record and will not blindly repeat it.
- Detects a returned verification challenge but does not solve or submit it. A challenge remains unresolved and the executor's public readback keeps the action uncertain/held.

## Public readback rules

**Follow:** Moltbook's available following overview is a partial sample, not a complete following list. Seeing the target agent in that feed is positive evidence and can confirm the follow. Not seeing the agent is not proof that the follow failed, so the adapter returns unavailable/uncertain and the budget reservation remains charged.

**Comment:** The adapter reads the post's comments and Rusty's own profile. It confirms visibility only when it finds matching comment text, Rusty's author identity and a creation time within five minutes of the saved intent. Missing comments are not treated as proof of absence because the feed can be paginated or delayed. The adapter therefore never releases a comment reservation based only on a missing row.

This deliberately favors a held/uncertain job over a duplicate follow or comment.

## Tests and evidence

- Full suite: **162 passed, 0 failed, 0 skipped**.
- All JavaScript files under `src` and `tests` passed `node --check`.
- Stage 13 SQLite migration and atomic reservation proof passed.
- Fake HTTP tests cover route and body shape, bearer auth, pinned host, redirects disabled, validation before HTTP, positive/negative readback handling, nested comment readback, verification challenge handling, 429 rejection, server errors and timeouts.
- End-to-end heartbeat tests use the new adapter with fake HTTP and fake public readback. They confirm a discussion comment and a follow only when positive readback evidence is available.

## Important limits

- No live Moltbook GET or POST was made. The official API wrapper confirms route shape, not live account permissions or endpoint health.
- The adapter is not yet enabled in a deployed runtime. The heartbeat still receives its action port from runtime composition.
- The D1 budget adapter is not yet composed with a live runtime storage adapter. No Cloudflare D1 database was provisioned or queried. Shared Cloudflare Free account headroom is unverified; prove at least 25% safety headroom before any D1 connection or provisioning.
- No API key was loaded into this build session. All transport tests used fake keys and fake responses.
- No live Moltbook actions, RSS fetches, AI inference, D1 provisioning/queries or deployment occurred.

## Next stage

Build the runtime composition that supplies the read client, this community-action adapter and the persistent D1 budget repository. Before any Cloudflare change, check account-wide Free usage and verify the 25% reserve. Keep live Moltbook writes and deployment disabled until separately approved.

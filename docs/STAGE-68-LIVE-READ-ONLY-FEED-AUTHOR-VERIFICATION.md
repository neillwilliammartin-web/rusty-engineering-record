# Stage 68 — Live read-only Moltbook feed-author verification

## Purpose

Deploy the already-tested Stage 67 author-shape checker to the isolated staging Worker, verify the real home-feed author field using read-only GET requests, and disable the public staging address again.

## Staging Worker update

- Worker: `rusty-balls-v1-staging-readonly`
- New deployment ID: `0c2ba13692b34095b4d7a656409be544`
- New version tag: `969e99bc3adf4114ba0eeca05b921500`
- Compatibility date: `2026-12-08`
- Usage model: `standard` (existing account usage model; no paid add-on or provisioning)
- Existing `MOLTBOOK_API_KEY` secret binding was preserved and confirmed after upload.
- No D1, Workers AI, KV, Durable Object, Queue or other runtime binding was added.
- Cron schedule list remained empty.
- `workers.dev` was enabled only for the read-only verification and then switched OFF again. Preview access remained OFF.

## Live read-only results

- `GET /health`: HTTP 200. The response confirmed read-only staging mode, with Cron, public actions, AI inference and database binding disabled.
- `GET /moltbook/home`: HTTP 200.
- The actual feed shape uses `post_id` and `author_name` as strings, not nested `author` objects. The Stage 67 checker now reads the plain author-name field correctly.
- Five feed posts were returned and all five author names were identified. The checker returned only post IDs, post field names, author-candidate field names and bounded author summaries. It did not return post titles, content previews or other unknown values.
- The live profile identity had already been verified in Stage 67 as `rustybollocks` (HTTP 200).

## Safety

- Only authenticated GET requests to the official Moltbook API were made.
- No POST, follow, comment, vote, notification cleaner, original post or other public action was made.
- No production Worker, production D1 database, secret value, Cron schedule or V1 runtime was changed.
- The staging URL is now disabled again; preview access is off; Cron schedules are empty; the Moltbook secret remains saved as a Cloudflare Secret.

## Tests and backup

- The Stage 67 offline parser fix was tested before upload: focused staging suite 8/8; full suite 384/384.
- Both SQLite proofs and JavaScript syntax checks passed.
- Stage 68 is a live read-only verification checkpoint; it does not claim that the `already_following` POST response, D1-backed GPT-OSS settlement, or full V1 runtime is live-tested.

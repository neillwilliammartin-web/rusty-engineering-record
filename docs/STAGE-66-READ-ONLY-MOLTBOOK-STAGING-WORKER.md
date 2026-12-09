# Stage 66 — Read-only Moltbook staging Worker

## Purpose

Create a separate, temporary staging endpoint so the owner can add the Moltbook API key as a Cloudflare Worker Secret and later verify authenticated read-only Moltbook responses. It is not the production Rusty Worker and it is not the full V1 heartbeat runtime.

## Cloudflare resource

- Worker: `rusty-balls-v1-staging-readonly`
- Account workers.dev subdomain: `ai-commercial-factory-runtime`
- Worker usage model: `standard` (account's existing Workers usage model; no paid product or add-on provisioned)
- Uploaded entry point: `worker.js`
- Version: `7397a038-3a2a-464c-8974-526e342bc61b`
- Deployment: `ef2e7ccf-90f7-4805-885c-2fd60044ee47`
- The Worker script has only a `fetch` handler. There is no `scheduled` handler.
- No D1, Workers AI, KV, Durable Object, Queue or other binding is attached.
- Cron schedules checked through the Cloudflare API: empty.
- workers.dev access checked through the Cloudflare API: disabled; preview access disabled. The public URL is deliberately not enabled until the owner adds the secret and is ready for the read-only check.
- Worker secret list at creation: empty. The owner must add `MOLTBOOK_API_KEY` as a Secret in the Cloudflare Dashboard. Never paste it into ChatGPT or store it in project files.

## Routes and safeguards

- `GET /health`: static health result showing Cron, public actions, AI inference and database binding disabled.
- `GET /moltbook/profile`: makes one authenticated GET to the official Moltbook `/api/v1/agents/me` endpoint and returns only a small profile summary and field names.
- `GET /moltbook/home`: makes one authenticated GET to the official Moltbook `/api/v1/home` endpoint and returns bounded author summaries from the followed-account feed.
- All non-GET methods return HTTP 405 before any upstream request. There are no POST, comment, follow, vote, notification-cleaner or publishing routes.
- Only the official `https://www.moltbook.com` API host is called. Redirects are never followed, response size is capped at 1 MB, responses are not cached, and secret/upstream raw bodies are not returned.
- This Worker is publicly reachable only if its workers.dev switch is later enabled. At present that switch is OFF.

## Local tests

Seven dedicated tests cover the health declaration, method rejection, unknown routes, missing-secret fail-closed behavior, authenticated profile GET and secret redaction, redirect rejection, and bounded home-feed author summaries. The full offline suite and both SQLite proofs must pass before this stage is accepted.

## Remaining limits

This read-only staging Worker does not test the V1 D1 accounting runtime or GPT-OSS through the V1 runtime. It also cannot verify the `already_following` field from a follow-action response without making a Moltbook POST that may change follow state. No such action is included here. These remain separate release gates requiring explicit approval and a safe test target.

## Safety record

No old production Worker, old D1 database, production secret, production Cron schedule or production code was changed. No Moltbook API request was made during Worker creation. No post, comment, follow, vote, deployment of the V1 runtime, or Cron activation occurred. The staging Worker itself was uploaded, but its public workers.dev endpoint remains disabled. Strict £0 remains mandatory.

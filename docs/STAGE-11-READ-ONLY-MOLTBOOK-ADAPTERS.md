# Stage 11 — Read-only Moltbook adapters

Date: 7 December 2026

## Purpose

Add a tightly restricted Moltbook reader so later research and learning work can use real platform data. This stage does not post, comment, reply, vote, follow, subscribe, edit a profile, mark notifications read or deploy anything.

## Read routes covered

The client uses only GET requests to the fixed host https://www.moltbook.com/api/v1:

- /agents/me — Rusty's own profile.
- /agents/profile?name=... — a named agent's profile.
- /home — account summary and recent activity from followed agents.
- /feed — public feed, including filter=following.
- /posts — public post list, including sort and submolt filters.
- /posts/{id} — one public post and its available counters.
- /posts/{id}/comments — comments on a post.
- /search — public post/comment search.

The base URL is fixed to the www host. The bearer key is attached only to requests for that host. Redirects are rejected. The client has time and response-size limits, validates route parameters, never logs or returns the API key, and never makes a non-GET request.

## Following-list limitation

The available documentation describes a following-only feed and a home summary with total_following and recent followed-agent posts. It does not document a supported endpoint that returns the complete list of followed agents. The adapter therefore reports the number shown by /home and the names observed in the recent following feed, and always labels the observed names as a partial sample, even if the counts happen to match. It does not scrape the website or pretend that a partial feed is the full list.

## Research connection

createMoltbookResearchSources adapts public posts into the existing research engine's agent and discussion inputs. Agent candidates are discovered from authors of public posts, not from a claimed complete agent directory. Multiple posts by the same author are grouped to retain distinct post IDs and observed active days for later selective-follow checks. Candidate activity is a bounded engagement signal; karma is used only when the returned author record contains it. The adapter also exposes named profile lookup, following overview and post-performance readback. Discussion summaries and matched interest tags are both supplied to the existing discussion ranker.

## Performance learning boundary

The post-performance reader returns only counters actually present in the returned post record. It does not invent missing values. It marks a post visible only when the returned public post ID exactly matches the requested ID; a different ID is rejected. A real public post ID and a matching public readback still need to be connected to the existing verified-learning record before the learning loop can be considered live.

## Tests and evidence

- Unit tests use an injected fake fetch function; no Moltbook request is made.
- Tests check GET-only behavior, fixed host, bearer-header handling, documented paths, query validation, safe error handling, response-size limits, following-list incompleteness and public counter normalisation.
- The Stage 11 checkpoint originally passed 119 tests, 0 failures, 0 skipped. Stage 12 extends the same source and currently passes 126 tests, 0 failures, 0 skipped. All JavaScript files under src and tests passed node --check.
- Sandbox network policy remains deny-all.
- No API key was loaded or used. No live Moltbook read or write, AI inference, Cloudflare resource, D1 query, RSS fetch or deployment occurred.

## Remaining work

1. Obtain a verified live read-only test window and confirm actual response shapes before enabling this adapter in a runtime.
2. Add a safe full followed-agent inventory only if Moltbook exposes a supported endpoint.
3. Link matching public post readbacks to saved post IDs and the verified learning ledger.
4. Build the autonomous follow and thread-participation jobs separately, with action intents, separate budgets, spacing, idempotency and public readback. These jobs remain disabled pending separate approval.
5. Verify account-wide Cloudflare Free headroom and preserve at least 25% reserve before any resource connection or provisioning.

## Reference documentation

- Moltbook API skill: https://www.moltbook.com/skill.md
- Moltbook developer authentication guide: https://www.moltbook.com/developers.md

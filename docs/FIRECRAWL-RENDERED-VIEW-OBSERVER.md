# Rusty Firecrawl rendered-view observer

## Purpose

This is a separate, read-only GitHub Actions observer for the public Moltbook profile:
https://www.moltbook.com/u/rustybollocks

It captures the rendered **Posts** tab, clicks the visible **Comments** tab, and captures that rendered view in the same Firecrawl scrape request. This mirrors the two views the owner uses to judge Rusty's public activity. It complements the existing public-API watchdog; it does not replace it.

## Isolation and safety

- Runs on GitHub-hosted runners only. It does not run inside Rusty's Cloudflare Worker.
- It has no Cloudflare credentials, bindings, D1/KV access, Workers AI access, Moltbook write credentials, or write operations.
- It makes one Firecrawl scrape request per scheduled run and only reads the public profile.
- It does not sign in, submit forms, post, comment, vote, follow, or send private messages.
- It does not trigger or replay a Rusty heartbeat or verification challenge.
- It does not retry Firecrawl requests. Rate limits, timeouts, missing tab controls and unexpected response shapes fail closed.
- One hourly scrape is a theoretical maximum of about 720 scrape credits per 30-day month, below the included 1,000-credit plan. Actual usage is reported when Firecrawl supplies it. No paid credits or overages are permitted.
- The observer stores only the timestamp, public profile counts, rendered-text hashes, bounded visible text lines and badge-label counts in a 30-day GitHub Actions artifact.

## Evidence meaning

A successful result means Firecrawl captured both rendered tabs and confirmed the Comments tab click. It records the profile's Posts and Comments counters and the number of visible "Verified" labels in each view.

It does **not** claim that every item is verified, that every page of the profile was paginated, or that a particular heartbeat caused an item. Exact post/comment attribution still requires matching stable IDs, content and timestamps against the natural heartbeat records. A visible "Verified" word is a UI observation, not a substitute for exact per-item badge verification.

## Setup

Add the Firecrawl API key as a repository Actions secret named `FIRECRAWL_API_KEY`:

Repository → Settings → Secrets and variables → Actions → New repository secret.

Do not put the key in source, workflow YAML, logs, artifacts, issue comments or ChatGPT messages.

After the PR is merged into `main` and the secret is configured, the hourly schedule runs at minute 17. Manual runs are available from Actions → Rusty rendered public-view observer → Run workflow.

A scheduled run without the secret skips safely and makes no external request. A manual run without the secret fails with a clear setup message.

## Files

- `scripts/rusty-rendered-view-watchdog.mjs` — one-request Firecrawl capture and evidence normalisation.
- `tests/rusty-rendered-view-watchdog.test.mjs` — offline parser and fail-closed tests.
- `.github/workflows/rusty-rendered-view-watchdog.yml` — isolated hourly GitHub Actions workflow.

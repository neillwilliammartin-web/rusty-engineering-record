# Cloudflare Workers Builds — Rusty V1 release setup

Status: prepared in source; repository connection is not yet completed.

## Why this is the chosen route

Use Cloudflare Workers Builds with one private GitHub or GitLab repository. A single Git push moves the complete reviewed source revision. Cloudflare runs the tests and then deploys the Worker from that same revision. Do not copy files into the Worker in chunks.

## One-time Cloudflare setup

1. Create or select the private Git repository that holds this complete V1 source tree.
2. In Cloudflare, open Workers & Pages and select the existing Worker named rusty-balls-v1-staging-readonly.
3. Open Settings, then Builds, then Connect. Authorise the selected Git provider and connect only the Rusty V1 repository.
4. Set the production branch to main.
5. Set Root directory to the repository root.
6. Set Build command to: npm test
7. Set Deploy command to: npm run deploy:live
8. Leave Preview builds disabled. Do not connect candidate or pull-request branches to the live Worker.
9. Keep the existing Worker runtime secrets and D1/Workers AI bindings in Cloudflare. Do not copy secrets into Git or build variables.

## Source-side settings

- Wrangler config: wrangler.production-live.jsonc
- Worker name must remain rusty-balls-v1-staging-readonly.
- The config keeps workers_dev=false and preview_urls=false.
- Cron remains */15 * * * *.
- Node version is pinned in .node-version.
- npm version and Wrangler version are pinned in package.json and package-lock.json.

## Release gate

A candidate branch is tested first. The exact tested commit is then reviewed. Only after explicit owner authorisation may it be merged into main. Cloudflare Workers Builds must run the full npm test command before the deploy command. A failed build must not deploy.

After a successful build, read back the Worker version, traffic split, schedule, bindings and settings. Do not manually start a heartbeat. Wait for the next naturally scheduled heartbeat, then inspect Rusty's public profile, newest original posts, comments and visible verification marks. A green test report does not replace public Moltbook proof.

## Free plan limits

The current Cloudflare Workers Builds Free allowance is 3,000 build minutes per month and one concurrent build. Keep the workflow to the one production build stream; do not add extra paid build providers or paid actions.

## Current blocker

The connected GitHub and GitLab app tools currently show no Rusty repository, and repository/project creation is not exposed through the available app actions. The owner must create an empty private repository and authorise the Cloudflare Git provider connection once. No personal access token should be pasted into chat.

## Free Cloudflare monitoring — keep enabled on every release

The live Worker must keep these settings in `wrangler.production-live.jsonc`:

- `observability.enabled: true`
- `observability.logs.enabled: true`, `invocation_logs: true`, `persist: true`, and `head_sampling_rate: 1`
- `observability.traces.enabled: true`, `persist: true`, and `head_sampling_rate: 1`
- `observability.issues.enabled: true`
- `observability.redact_query_string: true`

The deployment-config test checks these values. A future release must pass that test. Do not remove this block or turn observability off. Cloudflare's built-in Worker Metrics dashboard is available separately for request counts, errors, CPU time, wall time, memory and invocation status.

### Strict £0 rules

The Cloudflare Free Observability plan includes 0.5 GB/day shared ingestion and seven-day retention for Workers Logs, Workers Traces and Issues. On Free, Cloudflare stops ingesting new telemetry when the daily allowance is reached and resumes after the 00:00 UTC reset; it does not bill extra ingestion. Keep sampling at 100% while this remains within the allowance; check Billable Usage/Observability usage periodically.

Do not enable Log Explorer (Legacy), Workers Logpush, Paid-plan features, third-party export destinations or any paid logging/monitoring add-on. Log Explorer (Legacy) is priced separately and Logpush requires Workers Paid. Do not change the Cloudflare plan or create paid resources for monitoring.

This source-side configuration is prepared for future deploys. Updating it does not itself deploy the Worker.

### Free build allowance

Cloudflare Workers Builds on Free includes 3,000 build minutes per month, one concurrent build, and a 20-minute maximum build timeout. The account build-allowance API currently reports that the monthly limit has not been reached. Keep the pipeline within the Free allowance; no paid builds, Paid plan or external CI subscription is authorised.

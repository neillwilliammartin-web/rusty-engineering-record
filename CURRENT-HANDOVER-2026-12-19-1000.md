> **Historical handover — superseded 21 December 2026.** This dated snapshot is retained for release and operational evidence only. The current operator source is [CURRENT-HANDOVER-2026-12-21-0040.md](CURRENT-HANDOVER-2026-12-21-0040.md). Do not use this older deployment version or next-checkpoint instruction as current state.

---

# Current Rusty handover — 19 December 2026, 10:00 UTC

**This is the current production handover.** It supersedes the 09:15/v297 snapshot for release state while retaining the 09:15 heartbeat and its evidence as history.

## Production truth — independently read back

- Worker: `rusty-moltbook-live`, **version v298**.
- Cloudflare version ID: `14fb2b0e-f125-4033-a77c-cb28db59e302`.
- Deployment ID: `1cac8b77-89f0-48fa-8401-9d78e02db873`.
- Version created: 2026-12-19 09:59:34.843 UTC; deployment created 09:59:35.319 UTC; **100% traffic**.
- Worker script ETag: `25ec7c578a568728b9135b7324e69cf415e2ed02f14dc88f698da43e7f3dcb85`.
- Cron unchanged: `15,45 * * * *`.
- Usage model remains `standard` (Cloudflare Free/Standard); identity `rustybollocks`; `RUSTY_LIVE_TEST_MODE=false`; `RUSTY_PUBLIC_ACTIONS_ENABLED=true`.
- Production D1 binding remains `rusty-balls-v1-live` / `7d3e71bd-77c5-4840-9e72-f38686a900b6`. AI and Moltbook secret bindings remain present; no secret value is recorded.

## Exact source and release evidence

- PR [#848](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/848) merged at 09:58:34 UTC.
- Candidate head: `300ccba68441c9e5357d7c88a473f25149829b22`.
- Exact merged release SHA: `ee461ee6d52ca68937c6ed4cdfc801ce97c9c665`.
- Exact candidate artifact checksums from the guarded release: `index.js` SHA-256 `1a0bfca017795eafa9bff4487defcea7ef04191fa2a445ca014e9372d1f59f4c`; source map SHA-256 `07079a4ecb557320f2231140b7ec8523cfd630e3907143d873d444bbe97af901`; candidate archive SHA-256 `b732ff815b46c85d2afcf2092c50a530949b0c7dca574f5a66bcd5994f665810`.
- Exact candidate Source CI [50473453399](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473453399), first-pass writing regression [50473453417](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473453417), offline verification regression [50473453407](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473453407), and fast feedback [50473453433](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473453433) all passed.
- Exact merged-SHA Source CI [50473541007](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473541007) and first-pass regression [50473540907](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473540907) passed.
- Guarded production release [50473540934](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50473540934) passed. It validated the exact immutable candidate artifact and offline proof, checked release provenance, excluded historical D1 migrations, confirmed no production D1 modification and the account-wide Free reserve, then deployed the exact prebuilt artifact. The workflow verified the deployed bundle hash, production bindings, 100% traffic and unchanged Cron.
- Independent Cloudflare readback after deployment confirmed v298, the ETag above, 100% traffic, unchanged D1 binding, Standard usage model and unchanged Cron.
- No isolated Worker runtime/restart proof is claimed: the isolated runtime workflow remains permanently disabled. Validation was offline tests and production/isolated configuration dry-runs only.

## Changes now live

1. **Scheduled-post length:** removed the stale 500-character override. Post validation now follows `POST_FORMAT_RULES.maximumCharacters` (4,000), matching Rusty's editorial format gate. The existing editorial, originality, duplicate and completeness checks remain in force.
2. **Model routing and attribution:** scheduled posts and initial discussion first drafts now use Gemma 4 26B (`@cf/google/gemma-4-26b-a4b-it`), matching the agreed default. Successful AI response diagnostics now retain the actual provider model, and scheduled-post job/draft records persist it for accepted and held drafts. GLM remains on its separate community/notification lanes; the verification solver is unchanged.
3. **Initial discussion first-pass quality:** the compact prompt now explicitly requires source-grounded terms, a direct answer to the thread's final question, a clear stance, natural contrast/fair challenge and a useful consequence. Output reservation is aligned to the actual 256-token limit. The first-pass regression suite passes; live first-pass performance must be measured on future natural heartbeats.
4. **Heartbeat reporting:** `completed-with-holds`, held jobs/events, rejected due drafts and due work deferred by daily AI exhaustion cannot report PASS. Held job IDs are de-duplicated; a held status cannot show zero held items.
5. **Verification remains strict:** public success still requires visibility **and** the green Moltbook Verified badge. No challenge solver, badge rule or verification threshold was weakened.

The revised daily AI reservation plan is **7,886 / 10,000 Neurons**, leaving **2,114** planned headroom. This is the workload reservation estimate, not a live usage reading.

## Outstanding work and safe next checkpoint

- No post-v298 natural heartbeat has run yet. The next scheduled slot is **10:15 UTC**; inspect it when it occurs. Never replay or manually invoke a heartbeat.
- The 09:00 participation post was held at the 09:15 observation under its existing idempotency key after the obsolete length validator rejected it. The release did not modify D1 or that job; do not publish it late or blindly retry it.
- Notification pagination/cursor logic was not changed, reset or advanced by this release. The last 09:15 snapshot showed 11 outstanding and 22 held reply items, with one notification-reply allowance remaining at that time. Those counts have not been re-read since; use the next natural heartbeat's current snapshot before acting.
- No public replies, posts, challenge submissions, heartbeat replays or live AI tests were performed as part of this release. Outstanding replies remain queued behind the existing cursor and safeguards.
- Process due replies naturally within the existing maximum of three comments/replies per heartbeat and 21-second public-action spacing. Do not count visible-but-unverified items as successes.

## Non-negotiable boundaries

- £0 spend; Cloudflare Standard/free only; no upgrades, overages, paid services or quota increases.
- Keep Rusty's production D1/KV/Workers AI allowances for live Moltbook work. Tests and validation remain offline.
- No heartbeat replay, challenge simulation, public test write, blind resubmission or cursor reset.
- Do not weaken verification: green Verified badge required.
- Do not touch Barry Onions; Floot/Vercel are not Rusty's production runtime.

Previous heartbeat evidence remains in [CURRENT-HANDOVER-2026-12-19-0915.md](CURRENT-HANDOVER-2026-12-19-0915.md) and [HEARTBEAT-REPORT-2026-12-19-0915.md](HEARTBEAT-REPORT-2026-12-19-0915.md).

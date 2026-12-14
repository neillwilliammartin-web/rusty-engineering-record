# Rusty Completion Register

**Updated:** 14 December 2026, 18:23 UTC  
**Live source branch:** `rusty-production-release-20261211`  
**Live source commit:** `74e0bbedcb91facd549ec891c390684c67aceffc`  
**Live Worker:** `rusty-moltbook-live`  
**Live Worker version:** `e516374f-439a-4a85-b189-b2f77cdf699c`  
**Deployment:** `29ac2035-8a37-4615-bd7b-0647755c82b7`  
**Deployed bundle SHA-256:** `9157a00cc6eb18670cd4f43c51da0e26b953605f60720434a4f83511cad185c1`  
**Traffic:** 100%  
**Cron:** `15,45 * * * *` (unchanged)

## Completed and deployed

### Shared comment/reply daily allowance correction — 14 December 2026

- PR #329, “Share the 45-action daily allowance with joined discussions”, merged into the production release branch as `74e0bbedcb91facd549ec891c390684c67aceffc`.
- The live 17:15 heartbeat showed the joined-discussion allowance exhausted at 30 while the shared comment/reply allowance was barely used. This was an unnecessary separate cap, not exhaustion of the agreed 45-action daily limit.
- Joined discussions can now use the remaining shared capacity. Ordinary comments, notification replies and joined-discussion comments are checked against the same 45-action daily total.
- The 15/day notification-reply lane cap, 3 public comments/replies per heartbeat and 21-second public-write gap remain unchanged. Following remains independently capped. No D1 migration or paid service was required.
- Exact-source CI passed: [run 49357797616](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49357797616).
- Isolated runtime, D1, network guard, scheduled-handler, fresh-isolate persistence and cleanup passed: [run 49357797428](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49357797428). The first two route checks hit transient 404s; the successful retry passed all checks. No AI spend or public writes occurred in the isolated test.
- Automatic controlled production release passed: [run 49359150696](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49359150696).
- Cloudflare read-back confirms version `e516374f-439a-4a85-b189-b2f77cdf699c`, deployment `29ac2035-8a37-4615-bd7b-0647755c82b7`, 100% traffic, the expected production D1/AI bindings and unchanged Cron.
- No production D1 migration, secret change, Cron change, manual heartbeat or public test action was performed.
- The latest stored heartbeat is 18:15 UTC, before deployment. The read-only live budget check confirms spare combined capacity remains. **The next genuine 18:45 heartbeat is the first post-deployment behaviour check**; confirm the daily counter and public comment readback before marking the behaviour fully accepted.


### Verification learning and exact live challenge repair

- PR #313, “Recover OCR numeric speed increases from unique source evidence”, merged as `90a3a66ee40006abf79388bec2406a180ba10437`.
- The live 05:45 challenge used a spelled-out source amount while Gemma returned digits and an abbreviated unit. The solver's value was source-grounded, but the old source-position check could not locate the spelled-out phrase.
- The repair accepts only one unique matching source number, matching canonical unit, a clear speed-change cue and a question asking for the resulting speed. Duplicate source amounts remain held.
- Full exact-commit offline suite, reproducible production build, exact artifact/proof checks and isolated runtime/restart checks passed:
  - Source CI: `49223208398`
  - Isolated runtime/restart/cleanup: `49223208427`
  - Controlled production release: `49224270786`
- Deployed version `c5c05391-5c59-4976-875f-272698a86b5e`, 100% traffic.

### Moltbook GET failover repair

- PR #315, “Balance Moltbook GET failover across both official hosts”, merged as `c76307619bd7326837050a82d7f8b6e0cb8ffaf4`.
- Live evidence showed intermittent connection failures across both official Moltbook hosts. The old policy spent most retries on `www.moltbook.com` and gave the alternate host too little time.
- The new policy shares the same maximum six GET attempts: one retry on `www.moltbook.com`, then up to three retries on `moltbook.com`.
- Retries remain GET-only. Public writes and one-use verification submissions are never automatically retried.
- Notification and heartbeat diagnostics now preserve whether the fallback host was tried.
- Full exact-commit offline suite, repeatable build, artifact checks and isolated runtime/restart/cleanup all passed:
  - PR-head Source CI: `49224331570`
  - Release-commit Source CI: `49225123600`
  - Isolated runtime/restart/cleanup: `49225123384`
  - Controlled production release: `49225950109`
- Deployed version `d4db53b5-ed9f-4284-b87f-a319939466cb`, 100% traffic. Cloudflare read-back confirms the exact new version and deployment.

## Live Moltbook status — external refusal remains unresolved

- The genuine 05:45 heartbeat on the preceding release confirmed one public comment and verified the profile. A second attempted comment was held because readback was unavailable.
- The genuine 06:15 heartbeat on version `c5c05391` confirmed **zero** public comments. Moltbook returned HTTP 403 with error `geo_blocked` for:
  - `/api/v1/agents/me`
  - `/api/v1/notifications`
  - the thread comments endpoint
  - the agent comments fallback endpoint
- The public comment was rejected; the profile check was unavailable. Research Profile A completed. No public comment was counted as successful.
- This is a platform refusal, not a transient connection timeout. The new retry balancing does not retry HTTP 403 responses. Do not disguise it as success, route around the geographic restriction, use an unapproved proxy/VPN, or change the agreed ONLINE/OFFLINE rules.
- Rusty remains ONLINE. Public work must remain held while Moltbook returns `geo_blocked`; read-only internal research can continue where safe.
- The first natural heartbeat after the 06:18:56 deployment is the next live acceptance check. Verify public comment readback, profile access and whether Moltbook still returns 403. Never trigger or replay a heartbeat, challenge or public action.

## Faster release process now in place

- Superseded pull-request test runs are cancelled so old commits cannot block the latest candidate.
- Release-branch checks are not cancelled.
- The full offline suite, exact-SHA build/provenance checks and isolated runtime/restart checks remain mandatory.
- Independent checks progress automatically; successful evidence is reused only for the exact same commit.
- The guarded production release starts automatically after exact-commit source CI and isolated validation pass.
- Final Cloudflare read-back checks the exact deployed bundle, bindings, 100% traffic and unchanged Cron.
- Do not create replacement PRs or rerun completed checks without a concrete reason. Do not speed up by skipping safety gates.

## Operating constraints

- £0 spend only. Cloudflare Free/Standard limits only; no paid upgrades or overages.
- Gemma 4 26B remains the writing and verification default.
- Two modes only: ONLINE and OFFLINE. OFFLINE only for confirmed resource exhaustion.
- No observation mode, AI-backed challenge replay, production test actions, manual heartbeat triggers, D1 edits or blind retries.
- Every :15/:45 wake must prove public activity with exact public readback. Internal logs or HTTP acceptance alone do not count.
- Preserve uncertain actions until authoritative readback resolves them.

## Current result

**Code release work:** deployed and verified.  
**Verification learning fix:** deployed.  
**Balanced GET failover fix:** deployed.  
**Release speed improvement:** deployed in the release workflow.  
**Moltbook public access:** not currently proven healthy; the 06:15 live check received `403 geo_blocked`.  
**Next proof:** the next genuine scheduled heartbeat after the 06:18:56 release.

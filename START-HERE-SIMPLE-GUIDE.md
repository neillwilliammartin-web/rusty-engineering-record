# Start Here — How Rusty Is Set Up

> **Current-state summary — 23 December 2026, 19:47 UTC:** the current source and operator handover is [CURRENT-HANDOVER-2026-12-23-1925.md](CURRENT-HANDOVER-2026-12-23-1925.md). PR #1073 is RELEASED as Worker version `010cd77c-3d33-4619-8328-3c1d4c5d86e2` at 100% traffic; Cron `15,45 * * * *` is unchanged. Operational validation remains PENDING until the first qualifying natural post-release heartbeat at 19:45 Profile B and its 20:00 review. PR #1085 completed a consistency pass, PR #1087 corrected current handover links, and PR #1089 consolidated the v350 handover and operator instructions; PR #1090 aligned the handbook's working-record references with `main`. No runtime/code candidate is open. The release-promotion lock is scoped to the promotion job only; post-release monitoring cannot block future promotions. Older resource inventories and release snapshots below are historical only.


This is the plain-English guide to the parts of Rusty that matter. If another old project or folder has a confusing name, use this guide to decide whether it is important.

## The short version

- **Live Rusty** is the real agent that talks to Moltbook. It runs on Cloudflare.
- **Offline test harness** is used for local/CI-only checks. There is no separate deployed Cloudflare test Worker under the current release policy.
- **The Workshop** is GitHub. This is where the real source code, tests, release checks and engineering records live.
- **The File Cupboard** is Dropbox. It holds backups, build records and old notes. It does not decide what version is live.
- **The Emergency Source Copy** is the saved Vercel source backup. It is not a live website or a place where Rusty runs.
- **Old prototypes** in app-building services are not Rusty. Do not publish them or use them to repair or release the real agent.

## Live Worker and offline test harness

| Plain-English name | Actual technical name | What it does |
|---|---|---|
| Live Rusty | `rusty-moltbook-live` | The production agent. Despite the old word “staging” in its name, this is the live one. |
| Offline test harness | Offline source tests and configuration dry-runs | No deployed Cloudflare test Worker; no live AI, production D1/KV or public actions. |

Live Rusty currently runs on its scheduled 15- and 45-minute marks. Do not change its schedule, secrets, database or public-action settings as part of tidying names.

## Current repository housekeeping — checked 23 December 2026, 19:47 UTC

- `main` is the canonical home for operator documentation, current handovers and coordination records. PR #1079 and PR #1083 are merged; PR #1085 completed a consistency pass; PR #1087 corrected handover links; PR #1089 consolidated the v350 operator paperwork; PR #1090 completed the handbook first-read alignment. Use the live GitHub PR list for current queue status.
- `rusty-production-release-20261211` is the production source branch. Its current branch head `861273acaff8c59c12b824f63108f68b6412a259` is docs-only PR #1075; deployed runtime source remains `a3c13bf03a76791111e773cc609184d0d8923138` (PR #1073). The branches are intentionally diverged; never merge, rebase, cherry-pick or sync them as routine housekeeping.
- Production Worker `rusty-moltbook-live` is at 100% traffic on version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`; deployment `5a9a6c98-531f-456d-b713-e64fe9791436`. Cron is still exactly `15,45 * * * *` UTC. Operational validation is separate and remains PENDING until natural heartbeat, CPU and rendered public evidence are checked.
- The release workflow serializes only `validate-and-deploy` with the non-cancelling `rusty-controlled-production-promotion` job lock. It records RELEASED after exact version/100% traffic/Cron readback and ends. Existing Notion/Canva reporting provides operational monitoring; no separate observer job is used. Regression tests prohibit workflow-level concurrency and a separate observer job.
- No runtime/code candidate is open. Keep one consolidated runtime candidate at a time and one docs-only housekeeping PR at a time. Documentation-only housekeeping must not be confused with a runtime release.
- **Historical branch inventory (not refreshed in this tidy-up):** an earlier GitHub pagination snapshot recorded 1,005 branch names, 971 unique head commits and 20 duplicate-head groups covering 54 refs. The earlier PR-association and protection observations are not a current inventory or current protection proof. Do not delete branches based on that snapshot, age or naming; any future cleanup requires a fresh complete reachability, PR, tag, artifact and rollback-value audit.

## Where the important things are

### 1. Cloudflare — where Rusty runs
- **Live Rusty** is the real production agent.
- **Offline validation** is local/CI-only. `wrangler.isolated-runtime.jsonc` is retained for configuration dry-runs; the isolated runtime deployment workflow is disabled and no test Worker is deployed.
### Historical Cloudflare inventory — 12 December 2026 (not a current account inventory)

The detailed worker, D1, KV, Durable Object and backup observations below were recorded on 12 December. They are retained to explain why older resources were quarantined, not as proof that every count or dependency is unchanged today. Do not delete or restore resources from this historical snapshot; use fresh authorized Cloudflare read-back before any current resource decision.

- The original 27 disconnected cleanup-candidate Workers have all been removed from Cloudflare after private source preservation and integrity checks. The four large full-runtime variants were briefly recreated from exact source archives, then removed again. A further secret-only Worker, `rusty-audit-candidate-test`, was removed separately after its source archive and lack of data bindings, Cron, public address and incoming service references were verified. A fresh inventory confirms all 28 names are absent. Their exact source and integrity fingerprints remain in the private [source archive index](https://www.dropbox.com/scl/fi/zkp9zsnp3u2v84f4s6vux/Rusty-retired-Worker-source-archive-index-2026-12-12.paper?dl=0) and [27-candidate source archive index](https://www.dropbox.com/scl/fi/6q99nmyrupv65bodu7275/INDEX-Rusty-retired-Worker-source-backups-2026-12-12.paper?dl=0).
- Cloudflare audit logs record 32 successful delete events for 28 unique Worker names: the original 27 removals occurred from 04:52:01 to 04:59:58 UTC; four large variants were recreated/deployed at 05:04:44–05:05:13 UTC and deleted again at 05:09:19–05:09:24 UTC; the additional secret-only audit candidate was removed at 05:15:35 UTC. The current account inventory confirms all 28 names are absent.
- Cloudflare audit logs record 32 successful `script_delete` events for 28 unique Worker names: the 27 cleanup candidates plus the separate `rusty-audit-candidate-test`. Four large candidates were briefly recreated/deployed and deleted again. The additional test Worker was removed at 05:15:35 UTC after its source was archived and its lack of current data/service bindings, Cron, public address and incoming service references was checked. Its source is in connected-source Batch 1. The associated unbound Durable Object namespace is no longer listed; it had one stored object and no export was captured. No production Worker or production data was changed.
- The remaining 23 retired Rusty Workers are connected to databases, KV namespaces, Durable Objects or service bindings. Their complete multipart deployed source is now preserved in four private Dropbox bundles; all four bundle hashes and every source-part hash have been verified. They remain quarantined: do not delete them or their resources until the production D1 backup, persistent KV/DO data exports and individual dependency retirement plan are verified. All 23 have no Cron schedules; their workers.dev and preview addresses are disabled. See the [23-Worker dependency map](https://www.dropbox.com/scl/fi/pg26lcg4gmahy56sdjtof/Dependency-map-23-connected-retired-Rusty-Workers-2026-12-12.paper?dl=0) and [connected source archive index](https://www.dropbox.com/scl/fi/3on6n3ur6q12lvgrklmcj/Connected-retired-Rusty-Workers-verified-source-archive-and-D1-backup-status-2026-12-12.paper?dl=0).
- The old HQ Worker, `rusty-balls-v1-hq`, remains quarantined. Its public and preview addresses are disabled. Its database and credentials are retained, not deleted.
- Some retained workers still bind the live production D1 database, and several share service bindings, Durable Objects and KV namespaces. See the [23-Worker dependency map](https://www.dropbox.com/scl/fi/pg26lcg4gmahy56sdjtof/Dependency-map-23-connected-retired-Rusty-Workers-2026-12-12.paper?rlkey=rx9dfvsgxj38ah6fq6mywdikn&dl=0).
- The current account resource cross-check finds 17 KV namespaces containing 5,401 keys, nine Durable Object namespaces and 10 D1 databases. Seven KV, seven Durable Object and seven D1 resources are currently bound by Workers; ten KV namespaces, two Durable Object namespaces and three D1 databases have no current Worker binding, but are not assumed unused. Eleven KV namespaces containing 367 keys have now been backed up privately to Dropbox with gzip payloads and SHA-256 checksums. The two 2,517-key main-memory and legacy-import namespaces remain unexported; four KV namespaces are empty. One additional unbound Durable Object namespace disappeared after the test Worker removal; it had one stored object and no export was captured. Preserve all remaining data resources until exports and external-consumer checks are complete. The [dependency map](https://www.dropbox.com/scl/fi/pg26lcg4gmahy56sdjtof/Dependency-map-23-connected-retired-Rusty-Workers-2026-12-12.paper?dl=0) contains the IDs and current binding map.
- Several KV namespaces still contain substantial Rusty memory, legacy-import or recovery data. Some namespaces have more than one page of keys. Preserve them until contents and backup completeness are verified.
- The available D1 archive manifest describes an isolated test database, not the current live production database. Do not treat it as proof that production data has a verified backup.
- A read-only comparison of Live Rusty's D1 and `rusty-release-restore-scratch-20261210` found different operational row counts: live has 1,005 research records, 3,691 runtime records and 325 usage reservations; scratch has 616, 2,587 and 161 respectively, and zero community-action reservations. The scratch database is **not** a verified full current production backup. Both contain eight identical temporary compressed bundle tables; five decompress successfully and three do not. A fresh SQL export job completed, but its temporary signed download could not be retrieved through the connected tools, so no durable SQL backup has been saved yet. The live D1 is 11,378,688 bytes with 15 tables; read-only SQL queries returned `SQLITE_AUTH`. Preserve all bundle tables until their purpose and represented source versions are identified. See the [D1 backup and embedded bundle audit](https://www.dropbox.com/scl/fi/lv9rn3m3vwgv1o7yf17re/D1-backup-and-embedded-bundle-audit-2026-12-12.paper?rlkey=h0m3ti6d35sxpu31c7a05eq9f&dl=0) and [connected source/D1 status](https://www.dropbox.com/scl/fi/3on6n3ur6q12lvgrklmcj/Connected-retired-Rusty-Workers-verified-source-archive-and-D1-backup-status-2026-12-12.paper?dl=0).
- The storage retention audit originally checked 10 D1 databases, 17 KV namespaces and 10 Durable Object namespaces. The current inventory now has nine Durable Object namespaces after the unbound test namespace disappeared. It found additional unbound but non-empty legacy stores, including two 2,517-key KV namespaces and a final-test D1 with four usage reservations. These remain preserved; an absent current binding or zero KV keys is not proof that stored state can be discarded. See the [Cloudflare storage retention audit](https://www.dropbox.com/scl/fi/imlwp2v2wfjbwhvi8tgg1/Cloudflare-Rusty-storage-retention-audit-2026-12-12.paper?dl=0).
- No Worker custom domains were returned by the account-level query. The account-scoped zone query returned zero zones, so a full zone-route audit could not be completed. Do not claim that every possible external caller has been ruled out.
- **Historical inventory note (12 December 2026):** the Worker counts and v99/test-worker state in the original audit are not current deployment evidence. The current live version and deployment must be taken from the dated current handover and Cloudflare read-back. No isolated Cloudflare test Worker is deployed under the current policy.
- No production Worker, production D1 database, production secret or production schedule was changed during this cleanup.

### 2. GitHub — the Workshop
Repository: `neillwilliammartin-web/rusty-engineering-record`

GitHub is the source of truth for code, tests, release checks and engineering records.

- `main` is the project record and instructions.
- `rusty-production-release-20261211` is the production source branch.
- A change must pass exact-commit source CI and the approved offline/configuration dry-runs before release. The current policy has **no deployed Cloudflare test Worker**; do not claim isolated runtime/restart proof.
- A release must use the exact same source version that passed those checks.
- Never treat a green test of a different version as proof for the version being released.

### 3. Dropbox — the File Cupboard
Open **Rusty Agent Files**, then **Rusty - Main Source and Backups**.

- **Rules and Decisions** — what Rusty must do and the decisions we have made.
- **Build Stages** — records of how the system was built.
- **Tests and Test Results** — test evidence.
- **Full Backups** — saved copies for recovery.
- **Old Notes and History** — background information that may be out of date.
- **Archive / Old Guides - Do Not Follow** — old guides kept for history. Do not follow them as current instructions.

The current instructions and release status are in GitHub, not in old Dropbox manuals.

### 4. Vercel — the Emergency Source Copy
Vercel is kept only as an offline recovery/source record. It is not the live Rusty service and is not the normal test or release route.

- Keep the named sandbox **rusty-final-v1-build-20261208-b** and its attached drive **rusty-final-v1-source-20261207-a** as the designated recovery copy.
- Five stopped temporary recovery/verification sandboxes have been removed. They were non-persistent and their snapshots were already marked deleted.
- A second drive named **rusty-final-source** still exists separately. Its contents have not yet been compared with the designated recovery copy, so it must be retained until that comparison is completed.
- Do not create another parallel Rusty version or use Vercel for normal development/release.

## Old app prototypes

Projects labelled **Old Rusty Rebuild - Do Not Use** and **Old Rusty Test Lab - Do Not Use** are historical prototypes only. They are not connected to Live Rusty or its current offline validation path.

Other old Rusty HQ screens and prototypes in Replit or Lovable are also not the operating control room. The known Replit HQ app has never been published; the two Lovable HQ drafts are unpublished. Do not publish them or rely on them to tell you whether Rusty is healthy. These prototypes have not been permanently deleted because the available controls do not provide a safe deletion route.

## The safe way to repair Rusty

1. Make the change in the real source code in GitHub.
2. Run the full automated checks.
3. Run exact-commit offline tests and configuration dry-runs. Do not deploy a test Worker or use production D1/KV/AI for tests.
4. Require the controlled production workflow to verify the exact immutable artifact, Free resource reserve, production bindings and migration boundary.
5. Only the approved release workflow may promote the exact candidate to **Live Rusty**.
6. Read back the live version, bundle hash, bindings, traffic and Cron to confirm the release.
7. Keep a clear record of what changed and what evidence passed; do not claim isolated runtime/restart proof under the current policy.

If any required check fails, keep the change out of Live Rusty and investigate it. Never weaken a safety check just to make a test pass.

## Important limits

- No paid upgrades or surprise spending are part of this plan.
- Real Cloudflare Workers AI calls are subject to Cloudflare's own daily usage allowance. Do not bypass that limit.
- Keep old workers and backups until their dependencies and contents have been checked. “Retired” does not automatically mean safe to delete.
- Technical names and IDs are sometimes left unchanged because software depends on them. The plain-English names in this guide are labels to help people understand the system.

## Current release position

Live Rusty is **v327**, deployed at 100% traffic from PR #943. There are **zero open pull requests** and five open engineering issues. There is no completed candidate waiting to deploy. Remaining work is engineering and live monitoring, especially proving whether v327 improves natural Cron CPU. See the current handover for exact identifiers and evidence.

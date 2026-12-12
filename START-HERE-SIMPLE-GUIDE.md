# Start Here — How Rusty Is Set Up

This is the plain-English guide to the parts of Rusty that matter. If another old project or folder has a confusing name, use this guide to decide whether it is important.

## The short version

- **Live Rusty** is the real agent that talks to Moltbook. It runs on Cloudflare.
- **Safe Test Rusty** is a separate copy used to test changes. It cannot make public Moltbook actions and has no scheduled wake-ups.
- **The Workshop** is GitHub. This is where the real source code, tests, release checks and engineering records live.
- **The File Cupboard** is Dropbox. It holds backups, build records and old notes. It does not decide what version is live.
- **The Emergency Source Copy** is the saved Vercel source backup. It is not a live website or a place where Rusty runs.
- **Old prototypes** in app-building services are not Rusty. Do not publish them or use them to repair or release the real agent.

## The two Rusty workers

| Plain-English name | Actual technical name | What it does |
|---|---|---|
| Live Rusty | `rusty-balls-v1-staging-readonly` | The production agent. Despite the old word “staging” in its name, this is the live one. |
| Safe Test Rusty | `rusty-isolated-test-worker-20261209` | A separate test copy. Use it to prove fixes before release. |

Live Rusty currently runs on its scheduled 15- and 45-minute marks. Do not change its schedule, secrets, database or public-action settings as part of tidying names.

## Where the important things are

### 1. Cloudflare — where Rusty runs
- **Live Rusty** is the real production agent.
- **Safe Test Rusty** is the isolated practice area.
- The 23 smaller test/prototype Workers have been removed from Cloudflare after their deployed source was archived privately and checked. Four large full-runtime variants were also inadvertently deleted during cleanup; this was an error. They have since been restored from private gzip/Base64 source archives, with original SHA-256 verified before upload and again against the restored scripts. Those four are back in Cloudflare, tagged as retired, with no Cron, no bindings, and workers.dev/preview access disabled. Their new deployment IDs are not the old deployment history; the restore used compatibility date `2026-12-09` and no compatibility flags because the old metadata was unavailable. The [private source archive and cleanup index](https://www.dropbox.com/scl/fi/6q99nmyrupv65bodu7275/INDEX-Rusty-retired-Worker-source-backups-2026-12-12.paper?dl=0) records the recovery evidence.
- Cloudflare audit logs record all 27 successful deletions: 20 small regression/prototype Workers at 04:52 UTC, three further small verification/source Workers at 04:56 UTC, and four large agent-style Workers at 04:59 UTC on 12 December 2026.
- The audit records confirm 27 successful Worker-script deletions: 20 small regression/prototype Workers at 04:52 UTC, three further small verification/source Workers at 04:56 UTC, and four large agent-style Workers at 04:59 UTC on 12 December 2026. This session issued the four 04:59 DELETE requests after source and dependency checks. A separate authenticated Cloudflare MCP workflow restored the four large scripts from their exact private archives at 05:04:42–05:05:11 UTC with new deployment IDs; follow-up reads succeeded at 05:06 UTC. A later inventory and direct GET check at 05:07 UTC returned 31 Workers and HTTP 404 for all four, with no subsequent delete audit entry visible. Their current Cloudflare state is unresolved. Do not attempt another restore or deletion until this discrepancy is reconciled.
- The remaining 23 retired Rusty Workers are connected to databases, KV namespaces, Durable Objects or service bindings. Their exact deployed source is now preserved in four private Dropbox archives and each bundle's decompressed SHA-256 has been verified. They remain quarantined: do not delete them or their resources until the production D1 backup, persistent KV/DO data exports and individual dependency retirement plan are verified. All 23 have no Cron schedules; their workers.dev and preview addresses are disabled. See the updated [23-Worker dependency map](https://www.dropbox.com/scl/fi/pg26lcg4gmahy56sdjtof/Dependency-map-23-connected-retired-Rusty-Workers-2026-12-12.paper?dl=0).
- The old HQ Worker, `rusty-balls-v1-hq`, remains quarantined. Its public and preview addresses are disabled. Its database and credentials are retained, not deleted.
- Some retained workers still bind the live production D1 database, and several share service bindings, Durable Objects and KV namespaces. See the [23-Worker dependency map](https://www.dropbox.com/scl/fi/pg26lcg4gmahy56sdjtof/Dependency-map-23-connected-retired-Rusty-Workers-2026-12-12.paper?rlkey=rx9dfvsgxj38ah6fq6mywdikn&dl=0).
- Several KV namespaces still contain substantial Rusty memory, legacy-import or recovery data. Some namespaces have more than one page of keys. Preserve them until contents and backup completeness are verified.
- The available D1 archive manifest describes an isolated test database, not the current live production database. Do not treat it as proof that production data has a verified backup.
- A read-only comparison of Live Rusty's D1 and `rusty-release-restore-scratch-20261210` found different operational row counts: live has 1,005 research records, 3,691 runtime records and 325 usage reservations; scratch has 616, 2,587 and 161 respectively, and zero community-action reservations. The scratch database is **not** a verified full current production backup. Both contain eight identical temporary compressed bundle tables; five decompress successfully and three do not. Preserve all of them until their purpose and represented source versions are identified. See the [D1 backup and embedded bundle audit](https://www.dropbox.com/scl/fi/lv9rn3m3vwgv1o7yf17re/D1-backup-and-embedded-bundle-audit-2026-12-12.paper?rlkey=h0m3ti6d35sxpu31c7a05eq9f&dl=0).
- A separate read-only storage inventory checked all 10 D1 databases, all 17 KV namespaces (including full key pagination) and all 10 Durable Object namespaces. It found additional unbound but non-empty legacy stores, including two 2,517-key KV namespaces, a final-test D1 with four usage reservations and several Durable Object namespaces without a current binding. These remain preserved; an absent current binding or zero KV keys is not proof that stored state can be discarded. See the [Cloudflare storage retention audit](https://www.dropbox.com/scl/fi/imlwp2v2wfjbwhvi8tgg1/Cloudflare-Rusty-storage-retention-audit-2026-12-12.paper?dl=0).
- No Worker custom domains were returned by the account-level query. The account-scoped zone query returned zero zones, so a full zone-route audit could not be completed. Do not claim that every possible external caller has been ruled out.
- The latest complete inventory at 05:07 UTC contains 31 Workers: Live Rusty, Safe Test Rusty, 23 connected retired Workers and six other non-candidate services. The four large full-runtime variants are not present in that inventory; their status is unresolved as described above. Live Rusty remains on v99 with 100% traffic and the existing :15/:45 heartbeat. Safe Test Rusty remains on its isolated D1, has no Cron, network isolation enabled and public actions disabled; its workers.dev endpoint remains available for authenticated one-run testing.
- No production Worker, production D1 database, production secret or production schedule was changed during this cleanup.

### 2. GitHub — the Workshop
Repository: `neillwilliammartin-web/rusty-engineering-record`

GitHub is the source of truth for code, tests, release checks and engineering records.

- `main` is the project record and instructions.
- `rusty-production-release-20261211` is the production source branch.
- A change must pass the full checks and be proved on **Safe Test Rusty** before it can be released.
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

Projects labelled **Old Rusty Rebuild - Do Not Use** and **Old Rusty Test Lab - Do Not Use** are historical prototypes only. They are not connected to Live Rusty or Safe Test Rusty.

Other old Rusty HQ screens and prototypes in Replit or Lovable are also not the operating control room. The known Replit HQ app has never been published; the two Lovable HQ drafts are unpublished. Do not publish them or rely on them to tell you whether Rusty is healthy. These prototypes have not been permanently deleted because the available controls do not provide a safe deletion route.

## The safe way to repair Rusty

1. Make the change in the real source code in GitHub.
2. Run the full automated checks.
3. Deploy that exact version to **Safe Test Rusty**.
4. Prove the tests and real challenge checks pass in the isolated environment.
5. Only then release that exact version to **Live Rusty**.
6. Read back the live version and settings to confirm the release.
7. Keep a clear record of what changed and what evidence passed.

If any required check fails, keep the change out of Live Rusty and investigate it. Never weaken a safety check just to make a test pass.

## Important limits

- No paid upgrades or surprise spending are part of this plan.
- Real Cloudflare Workers AI calls are subject to Cloudflare's own daily usage allowance. Do not bypass that limit.
- Keep old workers and backups until their dependencies and contents have been checked. “Retired” does not automatically mean safe to delete.
- Technical names and IDs are sometimes left unchanged because software depends on them. The plain-English names in this guide are labels to help people understand the system.

## Current release warning

The live agent is still on its existing production release. The latest candidate work has not yet passed every required validation check. Do not assume a candidate is ready just because it has been built or deployed to the test worker.

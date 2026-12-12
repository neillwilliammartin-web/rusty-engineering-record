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
- All 27 disconnected cleanup-candidate Workers have now been source-archived, integrity-checked and removed from Cloudflare. The 23 connected retired Rusty Workers remain quarantined; their workers.dev/preview addresses are disabled and they have no scheduled runs.
- The old HQ Worker, `rusty-balls-v1-hq`, is also quarantined: its public and preview addresses are disabled. Its database and credentials are retained, not deleted.
- Some retired workers still have old credentials, databases, shared Durable Objects or service connections. The dependency audit confirmed that one retired worker still binds the live production D1 database, the old HQ worker also binds that same database, and several retired test/recovery workers share service bindings, Durable Objects and KV namespaces. Do not delete them until each dependency, source backup and stored data have been checked. A retired label alone is not proof that deletion is safe.
- The updated inventory has 23 connected retired Rusty Workers remaining. All remaining retired Workers have no Cron schedules; their public/preview endpoints remain disabled.
- Several KV namespaces still contain substantial Rusty memory, legacy-import or recovery data. Some namespaces have more than one page of keys. They must be preserved until contents and backup completeness are verified.
- The available D1 archive manifest describes an isolated test database, not the current live production database. Do not treat it as proof that production data has a verified backup.
- A read-only comparison of Live Rusty's D1 and `rusty-release-restore-scratch-20261210` found different operational row counts: live has 1,005 research records, 3,691 runtime records and 325 usage reservations; scratch has 616, 2,587 and 161 respectively, and zero community-action reservations. The scratch database is **not** a verified full current production backup. Both contain eight identical temporary compressed bundle tables; five decompress successfully and three do not. Preserve all of them until their purpose and represented source versions are identified. See the [D1 backup and embedded bundle audit](https://www.dropbox.com/scl/fi/lv9rn3m3vwgv1o7yf17re/D1-backup-and-embedded-bundle-audit-2026-12-12.paper?rlkey=h0m3ti6d35sxpu31c7a05eq9f&dl=0).
- The first dependency scan identified 27 retired Workers with no configured resource bindings and no inbound service or Durable Object references in the deployed-version inventory. Their Cron schedules are empty and their Workers.dev/preview addresses are disabled. This does not prove that every possible external route is absent: the account-level Worker custom-domain query returned no Worker domains, but the account-scoped zone query returned no zones, so a full zone-route audit could not be completed.
- All 27 of those Workers remain deployed and quarantined; **none has been deleted**. Their deployed source was captured into private Dropbox Paper recovery documents in the Full Backups folder. The [source-backup index and original-source SHA-256 manifest](https://www.dropbox.com/scl/fi/6q99nmyrupv65bodu7275/INDEX-Rusty-retired-Worker-source-backups-2026-12-12.paper?rlkey=olkmqjeyyqh1qpmrb89woah8h&dl=0) lists the four large agent-style scripts and the other 23 test/prototype scripts. The captures are split into code blocks; the recorded hashes identify the original Cloudflare source, not a verified checksum of a Paper export.
- Four of the 27 are large full-runtime variants. Their source contains Moltbook API calls, internal Rusty service endpoint references and environment-variable lookups. They differ from Live Rusty's current source. Preserve them for recovery and comparison; do not deploy them or delete them.
- The other 23 contain focused tests and prototypes. The [first-pass test crosswalk](https://www.dropbox.com/scl/fi/pgn3fk8ro3dphoon16byd/Retired-Worker-test-crosswalk-preserved-cases-vs-Workshop-2026-12-12.paper?rlkey=a3enf84sy0b0hqdmt09b41kzs&dl=0) found substantial overlap with maintained Workshop tests, but also unique inbox overflow/preservation, acknowledgement/cleaner recovery, AI usage edge cases and publication-status regressions that are not yet fully reconciled. Do not delete those test Workers until the unique cases are ported or deliberately retired.
- The other 23 retired Workers are connected to databases, KV namespaces, Durable Objects or service bindings. The [23-Worker dependency map](https://www.dropbox.com/scl/fi/pg26lcg4gmahy56sdjtof/Dependency-map-23-connected-retired-Rusty-Workers-2026-12-12.paper?rlkey=rx9dfvsgxj38ah6fq6mywdikn&dl=0) records their exact relationships. Some still bind the live production D1 database or hold production credentials. These remain quarantined and must not be deleted.
- No retired Worker, database, KV namespace or Durable Object namespace has been deleted in this cleanup.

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

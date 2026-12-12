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
- The 50 other Rusty workers are labelled retired and quarantined. Their workers.dev addresses and preview addresses have been checked and disabled. They have no scheduled runs.
- The old HQ Worker, `rusty-balls-v1-hq`, is also quarantined: its public and preview addresses are disabled. Its database and credentials are retained, not deleted.
- Some retired workers still have old credentials, databases, shared Durable Objects or service connections. The dependency audit confirmed that one retired worker still binds the live production D1 database, the old HQ worker also binds that same database, and several retired test/recovery workers share service bindings, Durable Objects and KV namespaces. Do not delete them until each dependency, source backup and stored data have been checked. A retired label alone is not proof that deletion is safe.
- The inventory found 50 retired Rusty Workers, all without Cron schedules. Their public/preview endpoints remain disabled.
- Several KV namespaces still contain substantial Rusty memory, legacy-import or recovery data. Some namespaces have more than one page of keys. They must be preserved until contents and backup completeness are verified.
- The available D1 archive manifest describes an isolated test database, not the current live production database. Do not treat it as proof that production data has a verified backup.
- A reverse dependency check found 27 retired Workers with no configured resource bindings and no inbound service or Durable Object references in the deployed-version inventory. Their Cron schedules are empty and their Workers.dev/preview addresses are disabled. This does **not** make them safe to delete: source review found full agent-style code in four of them, including Moltbook API calls, internal Rusty service endpoint references and environment-variable lookups. Those four are distinct from Live Rusty's current source and must be preserved and reconciled. The other 23 contain focused regression, verification, inbox, pagination, accounting and recovery tests/prototypes.
- Complete deployed-source copies for all 27 Workers have now been captured into private Dropbox Paper backups under `Rusty Agent Files / Rusty - Main Source and Backups / Full Backups`. The [source-backup index and integrity manifest](https://www.dropbox.com/scl/fi/6q99nmyrupv65bodu7275/INDEX-Rusty-retired-Worker-source-backups-2026-12-12.paper?rlkey=olkmqjeyyqh1qpmrb89woah8h&dl=0) records the archive locations, source character counts and original-source SHA-256 values. One earlier partial capture is clearly marked incomplete and is not a backup. The source archives are recovery copies only, not deployment candidates.
- The account-level Worker custom-domain query returned no Worker domains. The Cloudflare zone query returned no zones for this account, so the zone-route audit could not be completed; do not claim all possible external routes have been ruled out. Keep all 27 Workers quarantined until their archived sources are reconciled with the maintained test suite and the route check is resolved. No candidate Worker has been deleted.
- The remaining retired Workers include shared recovery/test service chains, Durable Object owners and callers, KV-backed test state, and Workers still bound to production or candidate D1 databases. These groups must be handled separately; deleting a Durable Object owner can destroy its namespace and stored state.
- The [23-Worker dependency map](https://www.dropbox.com/scl/fi/pg26lcg4gmahy56sdjtof/Dependency-map-23-connected-retired-Rusty-Workers-2026-12-12.paper?rlkey=rx9dfvsgxj38ah6fq6mywdikn&dl=0) records the exact active bindings and shared-resource groups. It confirms that the old HQ Worker and an older Moltbook agent still bind the live production D1, several recovery callers share a Durable Object namespace, the rebuilt staging/recovery pair share another namespace, and rollback workers share KV state. These Workers are quarantined but not disconnected from their data.
- The maintained production source branch already contains overlapping regression coverage for inbox pagination and held replies, public read/cursor handling, independent verification parses, AI/resource accounting, persistent heartbeat recovery and isolated test execution. The exact one-to-one crosswalk from each retired Worker to those maintained tests is still outstanding; do not delete test Workers until unique cases have been identified and preserved in the Workshop.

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

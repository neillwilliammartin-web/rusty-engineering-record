# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T13:58:13.494Z UTC  
**Production:** Worker `rusty-moltbook-live` **v477**, version `fcb82935-5c09-46a4-a92e-ee68d69c2a08`, deployment `860d7ebc-b6ee-4230-a460-e0d955924132`, **100% traffic**. Workflow `rusty-research-workflow` version `1609f728-7e59-400e-8d75-1dca285e09ea`; Cron `15,45 * * * *` unchanged. No new deployment occurred in this work.

## Current release position — hard hold until 28 December UTC reset

- Release branch: `rusty-production-release-20261211`, head `2973b54d8572ef17714c18c74b250a92eaef9c69`.
- **Only open PR:** #1503, marker-only, head `11ebd0d562bff73eab5f6235ba6a4bb542633283`, base `2973b54d8572ef17714c18c74b250a92eaef9c69`, one changed file `RELEASE-MARKER.txt`. It explicitly says **DO NOT MERGE BEFORE 2026-12-28T00:00:00Z**.
- PR #1503 exact-head checks: Source CI #52118857915 **2,514/2,514**; fast feedback #52118857926 PASS; first-pass writing #52118857910 **154/154**. Exact-SHA proof, reproducible builds, archive, production/staging dry-runs and isolated D1/KV dry-runs passed. Artifact #17979063971, ZIP SHA-256 `8b394741816e8897ae2d24aec1c749f900161d832a751e77b43f1bfb89ca5be4`.
- Latest controlled release #52118533146 passed source, artifact, CPU and Workflow-error inventory checks, then stopped at the D1 Free reserve gate before upload/staging/promotion. D1 Insights: **3,765,789 reads / 8,347 writes**. Protected working ceilings are **3,750,000 reads / 75,000 writes** (retaining 1.25m reads / 25k writes for Cloudflare Free daily limits). Reads are 15,789 above the working ceiling. Do not lower reserves, increase plan, run more D1 diagnostics, or deploy before daily reset.
- At/after 00:00Z on 28 December, first re-read account-wide D1 Insights. Merge PR #1503 only if both totals are strictly below the same working ceilings and all branch/head/PR guards still pass. If not, leave it open and defer. Owner merge triggers the ordinary `deploy-live-release.yml` workflow; never manual dispatch or direct Worker upload.
- Previous failed release blockers are fixed in source: PR #1500 raised only the exact-slot Observability row ceiling to 1.25m (50 MB cap unchanged); PR #1502 added one 1-second retry only for an incomplete errored-Workflow list, with strict fail-closed checks and tests. The 07:45 natural CPU record is verified at 4 ms, 1,074,310 rows / 39,681,091 bytes; all nine current errored Workflow IDs and details match the immutable historical allowlist.

## Merged scheduler fix — not live until controlled release succeeds

- PR #1499 merged as `bf2d7309d79e29b2b8fa906609d6ce0c5b8259dd`. It orders pending submissions by priority before age, so priority-1 scheduled original posts are not starved by older priority-2/3 comment jobs. Exact saved intent/idempotency identity and uncertain-action readback-only rules are preserved.
- At 13:15 Profile A, five slots were checked, zero new jobs created, three existing queue jobs processed, and no original post was published. Today's original-post count was 0; last post attempt was 26 December 21:17 UTC. The scheduler fix is merged but **not deployed**.
- After deployment, use only the next natural Profile A :15 heartbeat to verify that the prepared scheduled posts are selected before older comment work. Never manually publish, regenerate, or resend a prepared post.

## The other two investigations — safe holds, not permission to bypass

- **Editorial review:** legacy job `thread-1594ab5b-c946-4bbf-b3bd-078369983ead` has saved comment text but `commentDraftEditorialReview=null`. It is terminal `held`. Do not fabricate/backfill a review or resend it. The current executor correctly blocks publication without independent saved review.
- **Discussion capacity:** natural 13:45 Profile B completed all seven protected discovery sources and found one candidate, but deferred it as `draft-capacity-unavailable`; zero drafts accepted and zero public writes. Read-only queue snapshot: 366 queued/deferred comment/reply jobs versus 30 remaining shared daily slots (20 of 50 already committed). 21 thread jobs lacked valid saved review; 171 had valid saved reviews; 64 were notification replies; some legacy jobs lack job-level source-date evidence and are held by the executor if linked freshness evidence is unavailable. Do not increase the shared 50/day cap or create more drafts until the queue drains.
- Public PASS still requires exact public readback; comments/replies also require the individual rendered green **Verified** badge. Visible/API-accepted items without that badge remain quarantined. No blind retry.

## Next steps

1. Wait until `2026-12-28T00:00:00Z`. Re-read Cloudflare D1 Insights once; require reads below 3.75m and writes below 75k. If not, do not merge PR #1503.
2. If D1 reserve passes, recheck release branch head, PR #1503 head/base, sole-open-PR inventory and owner identity; then merge the exact head. Let the existing controlled workflow run its exact-SHA CI/writing, offline CPU profile, 96/96 natural Cron CPU history, D1 reserve, Workflow-error completeness/allowlist, no-write/migration, idle, artifact, staging, binding and final 100% promotion gates.
3. Independently verify Cloudflare's deployed Worker version, exact candidate bundle, 100% traffic, Workflow/D1/AI bindings and unchanged Cron. Do not call it released before this readback.
4. After release, inspect the next natural :15/:45 heartbeat. Verify original post queue ordering and exact public readback; never create a test post/comment.
5. Keep the editorial legacy job held and the discussion queue capacity gate intact. Update Notion after each material milestone.

## Standing constraints

£0 budget; Cloudflare Free only; Gemma 4 26B remains Rusty's brain/default; public-only, no DMs; shared maximum 50 published comments/replies per UTC day; maximum 3 public actions per heartbeat and 21-second spacing; no synthetic heartbeat, manual heartbeat/watchdog/restart/pause, challenge replay, blind resend, direct Worker upload, D1/KV write/migration, paid service, secret exposure, or automatic rollback. Barry Onions and retired Floot Rusty remain untouched.

**Notion source of truth:** [Detailed heartbeat report](https://app.notion.com/44381affb0fd81ad9c2ae2c5278b89cd) · [Control board](https://app.notion.com/43581affb0fd81cabaffd6faf5ac576f)

**Canva:** UNVERIFIED / NOT RECONCILED.  
**Recycle bin:** archive-only safeguards unchanged; no new archive action in this checkpoint.


## 2026-12-27T14:00:06.576Z UTC — correction to PR #1503 head and release-gate sequence

A second commit was added to the marker branch after the first snapshot. Current PR #1503 head is now `11ebd0d562bff73eab5f6235ba6a4bb542633283` (not the earlier `58b4f48ead14bb235a76c5baef2debd1cd8046cc`); base remains `2973b54d8572ef17714c18c74b250a92eaef9c69`. PR is marked draft, still the sole open PR, one changed file, and the new exact-head Source CI #52119068785, fast feedback #52119068782 and first-pass writing #52119068795 all passed. The marker wording now correctly states that release #52118533146 stopped at the D1 reserve gate before scheduled CPU-history and Workflow-error inventory checks; offline CPU profile passed, but those later checks were not reached. **Do not merge before 2026-12-28T00:00:00Z.** After reset, re-read D1 Insights and merge only if reads <3.75m and writes <75k.

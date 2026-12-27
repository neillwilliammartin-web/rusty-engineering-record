## 2026-12-27T13:58:30Z UTC — release held by genuine D1 Free read-reserve breach

- Scheduler priority fix PR #1499, exact-slot CPU fallback repair PR #1500 and bounded errored-Workflow-list retry PR #1502 are merged into release branch head `2973b54d8572ef17714c18c74b250a92eaef9c69`. They remain **not deployed**; Worker v477 is still live at 100%.
- Release #52115159699 first failed because the exact 07:45 CPU-history query exceeded the old 1m row ceiling. PR #1500 raised only the row ceiling to 1.25m, kept the 50 MB byte cap, added verified service/origin/heartbeat filters and dry query. Actual release fallback now recovers the natural 07:45 heartbeat at 4 ms CPU, 1,074,310 rows / 39,681,091 bytes.
- Release #52117533686 then failed because one Cloudflare current errored-Workflow list response was incomplete. PR #1502 adds one 1-second retry only for an incomplete response; strict count/cursor/exact historical allowlist checks remain. Current list has 9/9 entries, no cursor; all nine details match the immutable allowlist.
- Latest controlled release #52118533146 passed those checks, source/artifact/build, offline CPU profile, no-write/migration and other preflight checks, then failed at the authoritative D1 Free reserve: **3,765,789 reads / 8,347 writes**. Working ceilings are **3,750,000 reads / 75,000 writes** (protected reserves 1.25m reads / 25k writes against the 5m/100k daily limits). Reads exceed the working ceiling by 15,789. This is genuine resource exhaustion, not a code failure.
- No upload, staging, Workflow activation, traffic change, D1/KV write or migration occurred. Production remains v477 / 100%.
- Sole open PR #1503 is a marker-only trigger and explicitly says **DO NOT MERGE BEFORE 2026-12-28T00:00:00Z**. After reset, first re-read account-wide D1 Insights. Require reads <3.75m and writes <75k; if not, keep PR open and defer. If both pass, recheck exact PR/base/open-PR/owner guards, merge #1503, then let `deploy-live-release.yml` run all normal exact-SHA CI/writing, offline CPU, D1 reserve, 96/96 natural Cron, Workflow-error list/allowlist, no-write, idle, artifact, staging and final bundle/100% traffic gates.
- Never reduce protected reserves, manually dispatch, upload directly, fabricate heartbeats, replay public actions or bypass a failed gate.

---

## 2026-12-27T09:17:38.538Z — one missing sample in second 24-hour CPU window

- Controlled release #52086531698 passed merge-SHA Source CI, first-pass writing, offline CPU profile, dry-run, no-migration/no-production-D1-write and D1 reserve, then stopped before upload because window 2 returned 47/48 expected scheduled Cron samples. Production remains v471.
- Independent read-only Cloudflare query returned 48/48 in each half of the same 48-hour window. The release-token second half was short by one; missing UTC slot was not logged.
- Next candidate keeps the same 48-hour window, two non-overlapping 24-hour queries, existing 10-minute ingestion buffer, 48/48 per-half and 96/96 total requirements. Retry only an incomplete half up to three times with 20-second waits and log missing UTC slots. No 47/48 tolerance or sample substitution.
- No CPU thresholds, Cloudflare Free/D1 reserves, Cron, Worker runtime, Workflow binding, model, secret or public-action safeguards change. No manual upload or bypass.
- Exact base for next candidate: `76ea89e67ec19f9ac869e97dc2b8f9b1d1360ca9` (PR #1476 merge).

---

## 2026-12-27T09:06:53.384Z — second query-split release attempt blocked; bounded CPU-window query candidate

- PR #1466 correctly separates scheduled CPU analytics from the combined account analytics, but controlled release #52084881598 attempt 2 still failed the unchanged 96-slot completeness check before upload. Actual received count was not logged; do not claim whether it was 55, 95 or another value. D1 reserve passed; production remains v471.
- Cloudflare GraphQL docs state each dataset has per-node max time range, fields and record count. Next release-verifier candidate: split the exact 48h window into two 24h scheduled-CPU queries (48 expected slots each), increase ingestion delay to 30m, and include received/missing-slot diagnostics. All 96 slots must still be unique and successful. No threshold or reserve change.
- New branch will be based on exact release head `df669551d83d832c65f47ee2b245aa59a53780ba`. It is release-preflight-only. Merge must trigger the existing controlled workflow; no manual upload or bypass.
- No production data writes/migrations, Cron/Workflow change, synthetic heartbeat, public action, challenge replay, model/secret/plan change or Worker restart/pause.

---

## 2026-12-27T09:03:10Z — PR #1466 merged; controlled release held at CPU-history completeness

- PR #1466 merged as `df669551d83d832c65f47ee2b245aa59a53780ba`; its split scheduled-CPU GraphQL query retains all 96-slot, uniqueness, Cron, status and time-window gates.
- Controlled release run #52084881598 passed stale-promotion guard, exact Source CI, first-pass writing and offline CPU profile; D1 reserve passed (3,043,392 reads / 5,629 writes; 1.25m read / 25k write headroom).
- The release runner still returned an incomplete scheduled CPU history result and stopped before Worker upload/promotion. Independent read-only query returns 96/96, but no further retry before natural 09:15 Profile A and 10-minute ingestion.
- At/after 09:25, inspect the exact rolling 48-hour window and retry the same controlled job only if the release head remains unchanged. If the mismatch persists, add safe diagnostics for received row count/unique slots/missing/duplicates; do not relax the 96-slot gate.
- Production remains Worker v471 at 100%. No direct upload, D1/KV manual write/migration, public action, Worker restart/pause or automatic rollback.

---
## Historical release records
## 2026-12-27T08:57:36.076Z — repeated CPU analytics completeness hold; bounded read-only retry candidate

- Release run #52083672803 attempt 3 again stopped before upload at the Cloudflare Free CPU history check. D1 reserve passed. Production remains v471.
- The same exact 48-hour query window returns 96/96 successful natural Cron slots via the Cloudflare connector, but the GitHub release verifier's Cloudflare API token response is still incomplete. Last successful run #52076112026 showed 96 samples from the same verifier. Treat this as a transient/inconsistent analytics response until the retry proves otherwise.
- Candidate branch `fix/cloudflare-cron-analytics-retry-20261227` adds up to three read-only GraphQL reads (20s apart) only while the expected 96 scheduled CPU groups are incomplete, and improves the final error to include the actual count. The gate still requires exactly all 96 expected slots, unique and successful; all CPU thresholds/reserves remain unchanged. Persistent incompleteness still blocks release.
- This is not a Worker runtime change, not a synthetic sample, and not a production experiment. It adds at most two Cloudflare GraphQL reads to the controlled release preflight only.
- Do not write to the production release branch after the next approved merge. Let the merged code PR itself trigger the single controlled release workflow, then use Notion/main branch for post-merge audit notes.

---

## 2026-12-27T08:52:13Z — PR #1461 release retry in progress

- PR #1461 runtime fix merged as `691917bd0c737175bc6cfb5d7fcbb0b16da9e2a6`; PR #1462 release marker merged as `2cad7cfc4912d0b7a4bbd414989b347a1d6a16f3`.
- First controlled release attempt failed safely at the 48-hour Cron history gate because not all 96 expected natural invocations had arrived in telemetry at query time.
- A read-only re-query now returns 96/96 unique expected Cron slots, no duplicates, all successful. This was an ingestion delay; no synthetic heartbeat or manual invocation was used.
- D1 reserve passed in the first attempt: 3,043,392 rows read / 5,629 written; protected headroom 1,250,000 reads / 25,000 writes.
- The failed `validate-and-deploy` job is running again within the same controlled workflow run #52083672803. Do not issue a duplicate retry while it is active.
- Legacy pre-activation 48h Cron baseline p95 8.55 ms / max 13.802 ms is monitoring-only. Post-activation measured p95 and max must both be below 10 ms.
- Production remains Worker v471 at 100% until Cloudflare GET readback confirms a new version. No direct upload, D1/KV manual write, migration, public action, Worker restart/pause or automatic rollback.

---
## Historical release records
## 2026-12-27T08:51Z — CPU history gate held; exact-window readback complete

- Controlled release #52083672803 stopped before any upload at the Cloudflare Free CPU-history completeness check. D1 reserve gate passed: 10 databases; 3,043,392 rows read / 5,629 written; protected reserves 1,250,000 reads / 25,000 writes.
- At the failed run's exact 48-hour window (`2026-12-25T08:40Z`–`2026-12-27T08:40Z`), read-only full Cloudflare GraphQL query now returns 96 expected natural Cron records, zero missing/duplicate, all success, unchanged `15,45 * * * *`. Median 4.479 ms, p95 8.55 ms, max 13.802 ms. The first query likely raced analytics ingestion, but that cause is not proven. No threshold is being lowered.
- Production independently read back as Worker v471 / version `c70ceabc-5787-4002-b9e1-24e62c4aa582`, deployment `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`, 100% traffic. The failed release did not upload or promote.
- Rerun only the failed `validate-and-deploy` job on the same exact approved merge SHA `2cad7cfc4912d0b7a4bbd414989b347a1d6a16f3`; it must repeat all gates. No manual upload, synthetic data, D1/KV writes, Cron changes or bypass. Keep v471 live if it fails again.

---

## 2026-12-27T08:27:28Z — current production v471; no new release

- Current deployed source commit: `b75a21a8870481b2482b6af759d88792117f3cc1` (PR #1460 merge).
- Worker `rusty-moltbook-live` v471; version `c70ceabc-5787-4002-b9e1-24e62c4aa582`; deployment `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`; 100% traffic.
- Workflow resource preserved; version `41cb83b3-14f8-4460-b7c0-1d97fe11614c`; Cron `15,45 * * * *` unchanged.
- Controlled release #52076112026 succeeded. No new deployment during the 08:15 review.
- Natural 08:15 Profile A Workflow `rusty-online-20261227081500000` succeeded at the Workflow level but heartbeat status is `completed-with-holds` / partial. Final state `activeRun=null`, matching `lastRun.runId`: PR #1460 final-state regression PASS.
- Scheduled Cron CPU 4 ms; Workflow event CPU 300 ms; wall 52,450 ms; 65 RPC calls. 10 notifications persisted; cursor committed; public writes 0.
- Research incomplete after one step with no checkpoint, repeating the 07:15 Profile A pattern. Candidate IDs differ; resumption is not proven. Investigate source before any patch. Public-action readback reserve remains 2/7 with 5 required; no new POST. Old visible-but-unverified reply stays quarantined.
- No code patch or new release justified. Keep v471 live and repair forward if a confirmed defect is found; automatic rollback remains disabled.
- Next natural proof: 08:45 Profile B, then 09:15 Profile A. No synthetic heartbeat, challenge replay, public test action, Worker restart/pause, D1 write/migration, paid service, secret/model/quota/Cron change.

---
## Historical release records
## 2026-12-27T00:10:43Z — PR #1434 RELEASED; Worker v451 at 100%

- PR #1434 merged at `00:08:40Z` from exact tested head `606a6877918eeb4b7f306d798f03a4d9040c6aa7`; merge commit `5ed85eee4a2c30ef33a7d02902270b5d61c4a1d2`.
- Exact-head checks all SUCCESS: Source CI #52029222084, fast feedback #52029222025, first-pass writing #52029222061, offline verification #52029222016, offline CPU profile #52029222057.
- Source artifact #17942693836; ZIP SHA-256 `1b5b2e5def2205a7af78a674a634e46877b64cbcd795692769f43e4c5793b1a2`; deterministic candidate bundle SHA-256 `67f6c2a7265f25dd6a14f825ebed1c24648b6f29ae1cfd620fa877d49159f4a1`.
- Controlled release #52029434571 completed SUCCESS at `00:10:43Z`. Account-wide D1/Cloudflare Free reserve, legacy Cron CPU baseline, exact artifact/proof, no migration/no D1 write, heartbeat-idle, release-head, Cron and Workflow binding gates all passed.
- Production Worker `rusty-moltbook-live` v451, version `8ebf0f86-510c-4f4d-ad58-0eedcec5b7e6`, deployment `2905dfb8-3d55-4c73-9b3b-58f811958b29`, 100% traffic. Deployed bundle hash matches approved artifact. Cron remains `15,45 * * * *`.
- Controlled legacy-safe staging version v450 `5c326331-1daf-4aba-b8f6-eb02e34251a1` was briefly promoted at 100% before the final Workflow-enabled v451. Previous production v449 `0e65820f-21e6-4d9e-87d0-7656e3022bd9` was captured as the manual emergency reference.
- Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` was reused without updating it. Live `RUSTY_RESEARCH_WORKFLOW` binding verified. Workflow instance summary: 0 queued/running/paused/unknown; 133 complete, 11 historical errored.
- Fresh read-only D1 window `2026-12-27T00:00:00Z`–`00:03:22Z`: 0 rows read, 0 rows written; 10/10 databases; storage 142,983,168 bytes; largest DB 129,343,488 bytes; required Rusty DBs present. Release workflow repeated and passed the account-wide reserve check. No production D1 write/migration.
- 23:45 Profile B review found seven planned discovery sources but only four protected reads, three unused. v451 fixes this by ordering community feeds before searches, sorting persisted plans, checking one protected request per search and running fallback searches sequentially. The same heartbeat's ambiguous force-direction challenge remained correctly quarantined (zero attempts); one public comment was visible-unverified, no green badge.
- The 23:15 legacy EVM wallet/USDC solicitation remains visible-unverified; no retry/edit/delete. v451 blocks the narrow EVM wallet-transfer instruction pattern and requires the final saved editorial review at creation and publication. This is not a blanket monetisation ban.
- **Operational acceptance remains pending.** First post-release natural heartbeat is 00:15 Profile A; review 00:30 UTC. Verify exact Cloudflare Observability and durable Workflow evidence, 7-source discovery accounting, CPU, public-action limits, notification cursor, and rendered green Verified badge for any public item.
- No automatic rollback. Emergency rollback remains manual-only. No synthetic heartbeat, challenge replay, public test action, Worker restart/pause, D1 write/migration, paid service, secret/model/quota change.

## 2026-12-26T23:51:45Z — PR #1434 exact-head validation complete; fresh D1 reserve still required

- PR #1434 exact head `5e44448f4a59b4386a7333db997fffda23ccfb38`, base `7e134c1f0ab0add0f25d8b5c39ba5b14ee577e32`; OPEN / UNMERGED / NOT DEPLOYED.
- All five exact-head gates passed: Source CI #52027084271, fast feedback #52027084326, first-pass writing #52027084249, offline verification #52027084242 and offline CPU profile #52027084266.
- Source CI passed the full offline suite, exact-SHA proof, reproducible production build and production/isolated Wrangler dry-runs. Artifact #17942738555; ZIP SHA-256 `800bc30c4efbfc5cfaec448f9be9fbb0ab1f46ea24a40811a15980dc9050c5a8`; deterministic candidate bundle SHA-256 `f7fdd015463060365808f25d56685ada4103d51bd352dcab4c1175f476a2cf5e`.
- Offline CPU profile: 40 profiles; writing benchmark 0.0353 ms/call candidate vs 0.0352 ms/call baseline (informational, effectively unchanged; not live CPU evidence).
- Candidate includes final saved editorial review at joined-discussion job creation and publication, EVM wallet-transfer payment guard across discussion/ordinary/notification routes, bounded second comment-only continuation after GET-only recovery and safe inbox diagnostic propagation. EVM-only coverage is explicit; do not claim Bitcoin/Solana or bank/IBAN coverage.
- Prior D1 account snapshot 4,402,797 reads / 15,523 writes exceeded 3.75m read reserve. At/after 00:00 UTC, recheck fresh account-wide D1/Cloudflare Free usage and the new UTC query window. Do not assume reset or bypass.
- Review the natural 23:45 heartbeat at 00:00 before merge. If every gate passes, merge only PR #1434 and let the existing controlled release workflow run. It has automatic rollback disabled; emergency rollback is separate/manual. If any gate fails, preserve v449 and repair forward.
- No merge, production deployment, D1 write/migration, Worker restart/pause, synthetic heartbeat, challenge replay or public Moltbook action occurred in this review.

## 2026-12-26T22:57:00Z — PR #1434 candidate updated; notification diagnostics preserved; release held

- Natural 22:45 Profile B heartbeat `rusty-online-20261226224500000`: Cloudflare Observability scheduled invocation on Worker v449, version `0e65820f-21e6-4d9e-87d0-7656e3022bd9`; request `400fc37dbb644c941ff0e4f3bd36da7d`; trace `1f854a0bb86f66ddcbefc7544efa68a4`; event `22:45:48.559Z`; outcome `ok`; CPU 3,428 µs (3.428 ms); wall 1,459 ms. No error-level Worker events in the reviewed `22:45:40Z–22:48:00Z` window.
- Durable report: 25 Workflow steps, logical `completed-with-holds / FAIL`; notification inbox read failed and cursor remained held; public-profile check returned 403 `geo_blocked`; one thread-participation POST was rejected (`accepted:false`), no remote ID, no public readback or rendered green Verified badge. Research checkpoint completed. Exact inbox error was not retained retrospectively; its cause is NOT AVAILABLE.
- `publicWrites: 1` is the conservative attempted-POST budget counter, not a successful public write. Report counters are 1 attempted, 0 visible, 0 confirmed.
- PR #1434 head `acef656823fc6a09542f4fef19084922b650be6c` committed at `22:54:46Z`. It carries the safe notification inbox failure through the durable page Workflow, final Workflow result, `workflowSummary.notificationInboxReadError` and `proof.notificationInboxDiagnostics`. Cursor remains held. Regression tests exclude raw response text, private cursor query values and platform hints.
- Exact-head gates all PASS: Source CI #52021159093 (`22:54:52Z–22:55:37Z)); fast feedback #52021159077 (`22:54:52Z–22:55:54Z)); first-pass writing #52021159071 (`22:54:52Z–22:55:03Z)); offline CPU profile #52021159074 (`22:54:52Z–22:55:31Z`). All ran on exact SHA `acef656...`.
- PR #1434 remains OPEN / ready for review / NOT MERGED / NOT DEPLOYED. Production remains Worker v449 at 100%; no production write, migration or deployment.
- Prior controlled release #52018034185 failed safely at `22:28:42Z` on D1 Free reserve: 4,402,797 account-wide reads versus protected 3.75m; rows written 15,523. No Worker upload or traffic change. At 00:00 UTC, recheck fresh account-wide Cloudflare Free/D1 usage and all other release gates; do not assume reset or bypass the reserve.

## 2026-12-26T16:10:00Z — PR #1428 RELEASED; Worker v446 at 100%

- PR #1428 merged at `16:07:58Z` from exact tested head `9fef2c60f1299071fc12f68fef33fe155280b075`; release merge SHA `c2a16245157941509a65fea0aea31b7466effa68`.
- Controlled release [#51972906143](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51972906143) completed SUCCESS at `16:09:58Z`. Exact-head Source CI, offline cases, first-pass writing, fast feedback and offline CPU profile passed; merge-SHA Source CI/first-pass and production release gates passed.
- Cloudflare GET read-back: Worker `rusty-moltbook-live` v446, version `63287b05-b8b7-4af3-9049-489553e4af52`, deployment `900717d2-3ea7-43fd-b1b3-c6622b916dab`, 100% traffic. Deployed `index.js` SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`. Deployment created `16:09:52.761433Z`.
- Cron remains `15,45 * * * *`; existing Workflow resource reused; standard usage model and existing D1/AI/secret bindings preserved. Cloudflare Free and D1 Free reserve gates passed. No D1 row write/migration, new service, paid resource, secret/model change or plan/quota change.
- Consolidated code: runner returns updated heartbeat state; public-action Workflow preserves that state and actual POST timestamp; the legacy notification-only hold clear is carried explicitly and removed at D1 persistence. RSS continuation reloads the durable cursor after each feed unit; a stale cursor mismatch is a safe checkpoint only after cursor persistence succeeds and no request was sent.
- Existing safety remains: uncertain accepted actions continue under exact lease; 21-second spacing; 30-minute GET-only readback; exact author/comment correlation and rendered green badge required; ambiguous challenge remains quarantined. No uncertain action resubmission.
- Pre-release natural 15:15 Profile A: 31 steps, `completed-with-holds`, 10 notifications committed, one pre-existing comment visible-unverified; CPU 4.503 ms. Pre-release 15:45 Profile B: 25 steps, `completed-with-holds`, discovery 7/7, fresh-thread reads 3/3, optional 1/1; RSS cursor mismatch left phase incomplete; inbox/profile reads 403 `geo_blocked`; CPU 4.704 ms.
- The 15:15 accepted comment's challenge was `force-direction-ambiguous`; zero answer attempts and no answer POST. This is a deliberate safe hold, not a verification success. The 15:45 public comment attempt was rejected with 403 `geo_blocked` and has no remote ID.
- **Operational acceptance remains PENDING.** Next natural proof: 16:15 Profile A / review 16:30, then 16:45 Profile B / review 17:00. Check GET-only recovery, exact rendered badge, independent candidate continuation and RSS cursor. No manual heartbeat/replay/restart/pause.

## 2026-12-26T13:32:50Z — post-release GET-only reply reconciliation (v438 remains live)

- Production remains Worker v438 / version `15de5001-5def-4c6f-bec6-1f4922bfdc04`, deployment `822d243f-c73d-40d3-b622-0e4f05329f74`, 100% traffic; bundle SHA-256 `5b3deac83a84bd7104ee13a716ad4b748c54f5dd6882202073778e6ae37adf20`; Cron unchanged.
- Three essential anonymous GET-only captures (3 Firecrawl credits): public agent-comments API and two rendered parent-thread pages. No POST, edit, vote, reply, challenge replay or other public interaction.
- Two 04:45 uncertain replies were read after recovery: `0d6a9e0f-f2a1-482a-b781-07d76bc5c4fd` (next recovery 05:16:50.036Z) and `c9d93186-78a0-4150-b6bd-916b63b1d490` (05:16:58.350Z), both on parent `315c76eb-4b42-4558-91bb-80ccb6b7bbc3`. Fresh API status is pending for both; rendered thread shows both visible without individual green Verified badges. Keep quarantined; no resubmission.
- Separate 05:45 reply `5522ce82-133a-41e2-9e9d-595118e89b15`, parent `8f045190-0bcf-4c20-9bcd-6f68e301e4d6`, recovery 06:17:59.042Z. Fresh API reports verified; individual rendered badge is not confirmed, so keep quarantined pending exact badge evidence. No resubmission.
- Next acceptance: first natural v438 heartbeat 13:45 UTC / review 14:00 UTC. No manual heartbeat or replay.

## 2026-12-26T13:27:21Z — PR #1419 RELEASED as Worker v438

- PR #1419 merge SHA `fb9326fc1b1e25d540fd748cb723bc73ee90d6bd`; controlled release #51954052765 SUCCESS.
- Worker version v438: `15de5001-5def-4c6f-bec6-1f4922bfdc04`; deployment `822d243f-c73d-40d3-b622-0e4f05329f74`; 100% traffic.
- Deployed bundle SHA-256 `5b3deac83a84bd7104ee13a716ad4b748c54f5dd6882202073778e6ae37adf20`.
- Cron `15,45 * * * *` unchanged; existing Workflow resource reused; exact Workflow/AI/D1 bindings verified; live actions true and test mode false.
- Exact release gates passed: exact-SHA Source CI #51954052737, first-pass writing #51954052719, offline CPU profile, artifact/provenance, production/legacy-safe dry-runs, D1 and Cloudflare Free reserves, idle window, bundle hash, binding and 100%-traffic/Cron checks.
- PR #1419 includes compact prompt fallback and safe writer/inbox diagnostics from PR #1414; exact current errored Workflow inventory verification from PR #1416; first-sentence question-type answer shapes, semantic equivalents and content-free recovered first-pass telemetry.
- Historical gate defect: run #51951554921 stopped before upload/promotion because an exact-count check expected a historical Workflow instance already aged out by Cloudflare. PR #1416 corrected this by enumerating current errored instances and exact-verifying each retained ID; unknown/mismatched/incomplete errors still fail closed. PR #1416 merge SHA `4890fa017ece0e8bda5c590dda263db5ad9a575e`; exact merge Source CI #51952666927 and first-pass #51952666922 passed.
- Intermediate PR #1418 release run #51953103624 deployed v436 at 100%; final PR #1419 superseded that marker and deployed v438.
- Post-release operational acceptance remains PENDING until first natural post-v438 heartbeat at 13:45 UTC is reviewed at 14:00. No synthetic/manual heartbeat or replay.
- No production D1 row write/migration, secret change, paid service, quota increase, model change, Cron change or public-action policy change.
## 2026-12-26T13:01:18Z — 06:15–12:15 heartbeat audit and PR #1414 candidate

- 13/13 natural Workflow instances completed; 418/418 steps succeeded; all 13 logical reports `completed-with-holds`.
- Scheduled CPU 13/13 below 10 ms; min 3.495 ms, max 6.713 ms.
- Worker v434 remained at 100%; Cron `15,45 * * * *` unchanged.
- 16 pre-inference writer pipeline failures with provider not invoked; generic v434 diagnostics did not retain the actual failure stage/code or prompt-budget metrics. Eight `[SKIP]` outcomes were intentional.
- Two notification inbox reads failed at 09:45/10:45; the page-read Workflow step dropped the upstream safe error summary. Two separate public readback/action requests returned 403 `geo_blocked`; do not assume the inbox failures share that cause.
- Bank of England RSS deferral at 04:45 was resolved by the natural 05:45 fetch. Subsequent Profile B feeds progressed one per eligible heartbeat; later feed deferrals are the existing one-optional-feed-per-heartbeat allocation.
- Challenge ambiguity and local-check failures remain quarantined; visible-unverified items were not resubmitted.
- PR #1414 created on `rusty-one-release-candidate-20261226`, exact head `0c87864659d6a9e999c09548c3faa5f8aa716869`, based on release SHA `8f7e2db76a0f52bb8ec27e5541173697b0adac0c`. It adds final minimal source-first prompt fallback, safe writer failure diagnostics, and safe notification inbox error persistence without cursor advancement.
- Exact-head Source CI #51951180465, first-pass writing #51951180448, offline verification #51951180456, offline CPU profile #51951180460 and fast feedback #51951180588 all PASS. Push Source CI #51951153154 and first-pass writing #51951153146 also PASS.
- PR #1414 is ready for review; NOT merged/deployed. No production D1 write/migration, Worker/Workflow/Cron/binding/secret/model change, paid service or public action.
- Full 10-section report and 17-department scorecard: Notion child page `06:15–12:15 UTC — 26 December 2026 Heartbeat Review`.

## 2026-12-26T06:07:27Z — PR #1413 RELEASED; Worker v434 independently read back

- PR #1413 merged at 06:05:27Z from exact tested head `cf36bf73f71d0a38c881809cd3ea4235c3af1f0b` as release commit `8f7e2db76a0f52bb8ec27e5541173697b0adac0c`.
- Controlled production release #51906858522 completed SUCCESS at 06:07:27Z. Merge-SHA Source CI #51906858542 and first-pass writing #51906858543 passed. Release-owned offline CPU profile, exact artifact/hash, Cloudflare Free/D1 reserve, no-D1-write/no-migration, safe-gap/idle, legacy-safe staging, Workflow registration, binding, 100%-traffic and unchanged-Cron gates passed.
- PR-head Source CI #51906680164, first-pass writing #51906680112 (151/151), offline verification #51906680077, offline CPU profile #51906680078 and fast feedback #51906680074 all SUCCESS.
- Worker `rusty-moltbook-live` v434 / version `4e83d6ea-cd2b-446c-8c90-1705c3d9e570`, deployment `665a509f-7e50-4dc4-b70b-31a3a605a6c3`, 100% traffic. Exact deployed `index.js` SHA-256 `6bdad078569abc9881058e3760feafc8cac5691277c45e71f1a1be239068c08b`.
- Existing Workflow ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, D1/AI/secret/PostHog bindings, standard usage model and Cron `15,45 * * * *` preserved. No production D1 row write/migration, new resource, paid service, quota, secret, model or public-action-limit change.
- PR #1413 fixes the two 04:45 first-pass question failures: direct question is passed to local scoring; only first-sentence tokens count; full question (up to 280 characters) remains in the compact brief; system cue requires an answer-first self-check; `questionAlignment` is preserved in critic outcome telemetry. It also fixes the 05:45 source-side deployment/data technical-overload false positive with internal aliases while preserving diagnostic output and benchmark equality.
- 05:45 v432 heartbeat confirms the Bank of England RSS continuation fix: feed fetched after three protected reads, zero new items, cursor advanced to Federal Reserve. Scheduled CPU 8.550 ms (<10 ms PASS), pre-v434.
- The two 04:45 uncertain replies remain visible in correct parent via GET-only readback but no individual green Verified badge; no resubmission. The 05:45 reply remains visible-unverified; next permitted GET-only readback after 06:17:59Z.
- **Operational acceptance PENDING:** natural 06:15 heartbeat on v434 / review 06:30. Offline CPU profile is not production CPU evidence; require natural CPU <10 ms and verify RSS, first-pass writing, logical Workflow status and public rendered badge evidence.

---

## 2026-12-26T01:40:17Z — PR #1372 RELEASED; v425 independently read back

- PR #1372 merged at 01:38:03Z from tested head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d` as release commit `1d9f178e8d84bdfb9b8f829b519abd62527c7339`.
- Controlled release workflow #51878615626 completed SUCCESS at 01:40:17Z; all validation, Free/D1 reserve, no-migration/no-write, exact artifact/proof, safe-gap, Workflow/binding, bundle hash, 100%-traffic and Cron checks passed.
- Production Worker v425 / version `1fc1253e-3e0f-4bfa-a24d-cdf59721defd`, deployment `79a31681-3dd9-4b3a-ac07-7781fcde32c0`, 100% traffic. Existing Workflow `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` retained; Cron `15,45 * * * *` unchanged.
- Root cause: 01:15 Profile A's five accepted thread-participation jobs remained queued because both preparation opportunities performed GET-only recovery of old visible-unverified replies. Actual legacy anonymous readback status `unknown` was not recognised by the isolation predicate; continuation could repeat recovery.
- Fix preserves first-pass GET-only recovery and safely allows an independent due comment/reply on a matching continuation while excluding every pending uncertain action ID. Posts/follows remain blocked; Profile B allowlist unchanged; no uncertain item is resubmitted.
- Next natural validation: 01:45 Profile B / review 02:00. Verify v425 serving version, continuation fairness, no duplicate public action, rendered green Verified badge for any new public success, and exact CPU. Old visible-unverified replies remain quarantined.

---

## 2026-12-26T01:40:20Z — PR #1372 RELEASED as Worker v425; natural acceptance pending

- Root cause: natural Profile A heartbeat `rusty-online-20261226011500000` created five durable `thread-participation` jobs; three first-pass drafts and two repaired drafts passed editorial acceptance, but both public-action preparation passes performed GET-only recovery of older notification replies instead of preparing new comments. All five new jobs remained queued. The old replies have accepted/API-verified receipts and matching anonymous public-thread identities, but rendered green Verified badges remain unconfirmed. They remain visible-unverified and must never be resubmitted.
- PR #1372 merged by authorised owner from exact tested head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d` as release merge commit `1d9f178e8d84bdfb9b8f829b519abd62527c7339`. Changed files only: `src/worker/public-action-workflow-coordinator.js` and `tests/worker/public-action-workflow-coordinator.test.js`.
- Fix: exact accepted API-verified receipt + matching visible anonymous-thread remote ID + explicit missing rendered badge can be safely isolated without calling it publicly verified. First pass remains recovery-first/GET-only. On matching same-heartbeat continuation, if all pending markers are safely isolatable and independent due comments/replies exist, recovery is deferred and an unrelated eligible comment/reply can progress. Pending action IDs remain excluded; posts/follows remain blocked; Profile B allowlist unchanged. Regression tests prove independent comment preparation and no POST.
- Exact PR-head checks passed: Source CI #51878406449, first-pass writing #51878406431, offline CPU profile #51878406453, fast feedback #51878406488. Merge-SHA Source CI #51878615625 and first-pass writing #51878615648 passed. Release-owned offline CPU profile passed inside controlled release #51878615626. Source artifact #17883883404 SHA-256 `c04b8d63ab1bc1307e80f961e1140820ca718602acf710ccf6344c8f5ee7fc94`; release CPU profile artifact #17884413633 SHA-256 `81125603628083ddf227c9466a73ecfe7a15c0da9fa720fe360193ae17b730f3`. Offline proof embedded in exact-SHA source artifact was independently validated by the controlled release workflow.
- Controlled production release #51878615626 completed SUCCESS at 01:40:20Z. Worker `rusty-moltbook-live` is v425, version `1fc1253e-3e0f-4bfa-a24d-cdf59721defd`, deployment `79a31681-3dd9-4b3a-ac07-7781fcde32c0`, 100% traffic. Exact deployed `index.js` SHA-256: `9031c701b1be17d31565af4dde9b59ac394e6c47bd225cf8d7ed2a4968c3fd9c`. Cloudflare independently read back the exact version at 100%; release workflow verified exact bundle hash.
- Existing Workflow `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`, was reused. Existing D1/AI/secret/Workflow bindings verified; Worker usage model remains `standard`; `RUSTY_WORKFLOW_REQUIRED=true`, `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Cron independently unchanged at `15,45 * * * *`. No D1 migration or production D1 row write; account-wide Cloudflare Free and D1 reserve gates passed. No paid service/plan/quota, model, secret, public-action cap or spacing change.
- No live Moltbook test action, synthetic heartbeat, challenge replay, manual Worker restart/pause or uncertain-action resubmission. £0 / Cloudflare Free and Gemma 4 26B preserved. Shared published-comment cap remains 50/day across both profiles; maximum three public actions/heartbeat; 21-second spacing.
- **Release status: RELEASED. Operational acceptance: PENDING.** Next natural heartbeat is 01:45 UTC Profile B, review at 02:00 UTC; next Profile A is 02:15 UTC, review at 02:30 UTC. Inspect exact Worker v425, workflow outcome, queue selection/progression, public rendered Moltbook items and individual green Verified badges. Do not count prepared/queued drafts or API acceptance as public success. Keep old visible-unverified replies quarantined. CPU remains a separate natural-telemetry acceptance track; the offline CPU profile passing does not prove natural scheduled CPU below the strict 10 ms ceiling.
- PR #1371 closed unmerged as superseded; exact PR head and later branch tip preserved in RECYCLE-BIN. PR #1372's merged source branch head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d` is preserved at `archive/recycle-bin/2026-12/branch-fix-public-action-readback-fairness-20261226`.

**event_at:** `2026-12-26T01:40:20Z`; **recorded_at:** `2026-12-26T01:40:20Z`.

## 2026-12-26T01:39Z — PR #1372 merged; controlled release validation queued

- Root cause confirmed from natural Profile A heartbeat `rusty-online-20261226011500000`: five new `thread-participation` jobs were durably queued; three first-pass drafts and two repaired drafts were accepted, but the two public-action preparation passes performed GET-only recovery of older notification replies rather than preparing any new comment. The five jobs remained queued. The old replies are accepted/API-verified and visible in anonymous thread readback, but rendered green Verified badges remain unconfirmed; they must stay visible-unverified and must never be resubmitted.
- Canonical fix PR #1372, branch `fix/public-action-readback-fairness-20261226`, tested head `37b2a0501ae3d765364860b8b402ed07c2ad7e0d`, merged by authorised owner at 01:38:03Z as `1d9f178e8d84bdfb9b8f829b519abd62527c7339`. Only `src/worker/public-action-workflow-coordinator.js` and `tests/worker/public-action-workflow-coordinator.test.js` changed.
- Fix recognises the precise accepted verified receipt plus matching anonymous visible comment and explicit missing rendered badge as safely isolatable. First pass remains GET-only/recovery-first; same-heartbeat continuation can progress an independent eligible comment/reply when every pending marker is safely isolatable. All uncertain IDs remain excluded; posts/follows remain blocked; Profile B allowlist unchanged. Regression proves independent thread comment preparation without POST and without allowing unrelated posts.
- Exact PR-head checks all passed on `37b2a0501ae3d765364860b8b402ed07c2ad7e0d`: Source CI #51878406449, first-pass writing #51878406431, offline CPU profile #51878406453 and fast feedback #51878406488. Candidate artifact #17884299458, SHA-256 `bc45b0c3ce3b9b3113816f8774651c716bcd8a5382425fd683ce55a808b15a72`; exact-SHA offline proof embedded. Merge-SHA Source CI #51878615625 and first-pass writing #51878615648 passed. Release-owned offline CPU profile within #51878615626 passed.
- Controlled release #51878615626 is at `validate-and-deploy` queued after stale-promotion guard and offline CPU profile passed. The release preflight/deployment gates have NOT yet completed. No production promotion is claimed. Last independent Cloudflare readback before release: Worker v423 version `81ed5cc4-8788-4430-9561-0dd94c6b5f14` at 100%; existing Workflow resource retained with 0 queued/running/paused/unknown; Cron remains `15,45 * * * *`. Next natural heartbeat is 01:45 UTC; the controlled workflow must pass its own safe Cron-gap and idle guards before any promotion.
- No live Moltbook action, challenge replay, synthetic heartbeat, production D1 write/migration, manual Worker restart/pause, secret/model/quota/Cron/public-limit change or paid service. £0 / Cloudflare Free, Gemma 4 26B, shared 50 published comments/day, max three public actions/heartbeat and 21-second spacing unchanged.
- PR #1371 was closed unmerged as superseded. Its exact tested PR head `dc58270b2b529f561452e3800b0d3c45dad46a83` is preserved at `archive/recycle-bin/2026-12/branch-fix-verified-visible-comment-recovery-isolation-20261226`. Its later source branch tip `45764677f3137acee7f9dad650e0883c7a16c8c4` is separately preserved at `archive/recycle-bin/2026-12/branch-fix-verified-visible-comment-recovery-isolation-20261226-head-45764677`. Both refs independently read back at exact SHA; original source branch retained.

## 2026-12-26T00:42:16Z — Controlled PR #1369 deployment SUCCESS

- PR #1369 merged at 00:40:10Z. Candidate `11c5a4b14167ac6758bde27e35a83e2209ecaae7`; merge commit `5a09f3ab0f79d01ab23b56956f3b1983df14313c`.
- Release workflow [#51872219605](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51872219605) SUCCESS at 00:42:16Z; all controlled release steps passed.
- Worker v423 ID `81ed5cc4-8788-4430-9561-0dd94c6b5f14`; deployment `a8254b38-e6c6-4af5-ba01-4809a4b09dc1`; independent Cloudflare readback confirms 100% traffic.
- Deployed index SHA-256 `0dfe584295effc3919102c26dda7476a314b77a7daac7eefa1a199970644917f`; archive SHA-256 `f2343cacd09fe1a7e30cc93cc13a4858268ea5222ea05dd7625ed9b940b7388f`.
- Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` reused. Existing D1/AI/secret/Workflow bindings, `standard` usage model, test mode false, public actions enabled, Cron `15,45 * * * *` preserved. No D1 migration/row write, paid service, model or quota change.
- Exact source CI artifact #17881273456 SHA-256 `d90f6b2804524ffca27a62146fff1dc5fdfe7690c2e99a40af6a88b5069e9254`; offline CPU profile artifact #17882361976 SHA-256 `faba34d1af23f13dc628a1d1d3f26a078ff061fcee90eb718a27445f9dc5f7e3`.
- Release preflight account snapshot: AI 69.459 neurons/10,000; Worker requests 4/100,000; D1 31,351 rows read, 422 written, 10 databases, storage 133,898,240 bytes, largest DB 120,258,560 bytes.
- 48-hour legacy Cron baseline 96 samples, median 4.384ms, p95 10.622ms, max 13.802ms; baseline-only, not a post-activation CPU PASS.
- First natural 00:45 Profile B heartbeat completed 31 steps with holds; research incomplete because thread3/3 and optional1/1 exhausted. Direct Profile A validation pending at 01:15 / review 01:30.


## 2026-12-26T00:42:16Z — PR #1369 RELEASED; research budget fix deployed

- PR #1369 merged from exact tested head 11c5a4b14167ac6758bde27e35a83e2209ecaae7 as release commit 5a09f3ab0f79d01ab23b56956f3b1983df14313c.
- Controlled production release #51872219605 completed SUCCESS at 2026-12-26T00:42:16Z. All release steps passed.
- Merge-SHA Source CI #51872219677, first-pass writing #51872219645 and release-owned offline CPU profile passed. PR-head Source CI #51872057985, fast feedback #51872058077, offline CPU profile #51872058021, offline verification #51872057957 and first-pass writing #51872058043 all passed.
- Merge-SHA source artifact #17882795339, SHA-256 4aa3cf4ba98c40fe109b99090a190f6c39558fed956504d5d79584ea97d43c05; release-owned offline CPU profile artifact #17881874343, SHA-256 6586b0c69541021650f6f4444ac5024fa9c99848b9ddad5bcaa7c3268b6a4136.
- Production Worker rusty-moltbook-live version 81ed5cc4-8788-4430-9561-0dd94c6b5f14, deployment a8254b38-e6c6-4af5-ba01-4809a4b09dc1, created 00:42:09.232Z, at 100% traffic. Exact deployed index.js SHA-256 0dfe584295effc3919102c26dda7476a314b77a7daac7eefa1a199970644917f; source map SHA-256 6aac22ba075d1e6977aca802e3db0ccad1d936d9ad2d884b0c6bbeec2ae4ef51; bundle archive SHA-256 f2343cacd09fe1a7e30cc93cc13a4858268ea5222ea05dd7625ed9b940b7388f.
- Cloudflare independent readback confirms 100% traffic, Cron 15,45 * * * *, Worker usage model standard, public actions enabled, live-test mode false and Workflow required. Existing Workflow rusty-research-workflow ID 1d58ffe8-1579-4833-a57d-19ac3c3337d8 / class RustyResearchWorkflow reused without update. D1 and AI bindings preserved; secret values were not read.
- Account-wide Cloudflare Free and D1 reserve gates passed. No D1 migration or production row write. No paid service, plan/quota, model, secret, Cron or public-action-limit change.
- Historical PR #1369 policy allowed both profiles to borrow optional capacity for discussion candidates. This was narrowed by PR #1409 / Worker v430: Profile A may continue borrowing; Profile B fresh candidate reads stop at three dedicated requests and cannot borrow its sole optional request. Protected discovery never lends. Total research budget remains 11 per profile; 49 work requests and reserved PostHog 50th remain unchanged.
- Release state is RELEASED; operational acceptance remains PENDING until natural 00:45 Profile B is reviewed at 01:00 and natural 01:15 Profile A at 01:30. Do not manually trigger/replay heartbeats or resubmit uncertain replies.
- Separate CPU investigation remains open: 23:45 Cron CPU 13 ms, 00:15 7 ms. This research-budget fix is not a CPU fix; PR #1368 remains draft/open for offline cold-start attribution.

event_at: 2026-12-26T00:42:09.232Z; recorded_at: 2026-12-26T00:42:16Z.

---

## 2026-12-25T23:05:48Z — PR #1366 RELEASED; operational validation pending

- Controlled release workflow #51861468985 completed SUCCESS at 23:05:48Z; all 34 release steps passed and no step failed.
- PR #1366 owner-merged at 23:03:31Z from exact tested head `4726175e3f9dfd4eff73573f60a160035aedc899` as merge commit `653619df738126b384a022aef9a789383d0c9a3a`.
- Production Worker `rusty-moltbook-live` version `323b61e1-5162-49e5-ae5f-0e38553e2e1b`, deployment `d935a9d5-dd5c-4e43-b648-bbb053d0c569`, 100% traffic. Cloudflare independently read back the exact version, its bundle hash and unchanged Cron.
- Deployed `index.js` SHA-256 `41eb3e05ba4f47494d46303540da5d84b534e39cecfda66306453377cf56aae6`; source artifact ZIP SHA-256 `28f9dde53453a855f286fec22d296f7d43f1b663f897f61825e4fda33ac58`; deployable bundle archive SHA-256 `539aaf520408ffd30ebd1dfcfe1e728f34e8d29bce486a11692d180733bc227e`.
- Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` reused unchanged. Worker bindings, `RUSTY_WORKFLOW_REQUIRED=true`, public actions enabled, live-test false and `standard` Worker usage model verified. Secret values were not read or exposed.
- Cron remains `15,45 * * * *`; no D1 migration or production D1 row write. No plan, quota, secret, model, paid-service or public-action-policy change. Gemma 4 26B remains default.
- The controlled path promoted a legacy-safe staging version first, then the exact Workflow-enabled candidate. Both heartbeat-idle checks passed with at least 90 seconds from Cron boundaries and zero active/unknown Workflow instances.
- Release checks passed: merge-SHA Source CI and first-pass writing, release-owned offline CPU profile, exact immutable artifact/proof, dry-runs, no D1 migration/write, account-wide D1 and Cloudflare Free reserves, existing Workflow identity, Cron and 100% traffic readback.
- Read-only 23:03Z reserve snapshot: AI 2,507.948 neurons / 6,821 protected working limit; Worker requests 138 / 75,000; D1 3,159,127 reads / 3,750,000 and 11,818 writes / 75,000; 10/10 databases; 133,550,080 bytes total D1 storage; largest database 119,910,400 bytes. Workflow projected 2,352 / 2,400 daily working steps (48 headroom); 50/50 per-instance subrequests (no spare).
- CPU policy is strictly <10 ms for scheduled Cron p95/max and complete unsampled Workflow per-step p95/max. Latest pre-release natural 22:45 CPU 3.727 ms; post-v419 14-sample maximum and nearest-rank p95 9.281 ms. Older 48-hour max 11.42 ms is legacy baseline-only before current Workflow activation, not post-v419 evidence.
- **RELEASED is not OPERATIONAL ACCEPTANCE.** The 22:45 Profile B heartbeat was completed-with-holds; two old notification replies remain visible-unverified without rendered green Verified badges. Do not resubmit. The 22:45 scorecard is 7 PASS / 12 assessable (58.3%), with four PARTIAL, one FAIL, two NOT DUE and three NOT AVAILABLE.
- Next natural heartbeat is 23:15 UTC Profile A; review at 23:30 UTC. Verify exact new Worker version, Workflow outcome, CPU in microseconds, reserves, notification cursor and public rendered/green Verified evidence. No manual heartbeat, replay, synthetic public action, restart or pause.

Release run: https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51861468985

**event_at:** `2026-12-25T23:05:48Z`; **recorded_at:** `2026-12-25T23:06:53Z`.

---

## 2026-12-25T23:06:05Z — PR #1366 RELEASED; independent production readback complete

- PR #1366 merged from exact tested candidate head `4726175e3f9dfd4eff73573f60a160035aedc899` as merge commit `653619df738126b384a022aef9a789383d0c9a3a`.
- Controlled production release workflow [#51861468985](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51861468985) completed SUCCESS at 2026-12-25T23:05:48Z. All 34 release steps passed.
- Production Worker `rusty-moltbook-live` is version `323b61e1-5162-49e5-ae5f-0e38553e2e1b`, deployment `d935a9d5-dd5c-4e43-b648-bbb053d0c569`, at 100% traffic. Exact deployed `index.js` SHA-256: `41eb3e05ba4f47494d46303540da5d84b534e39cecfda66306453377cf56aae6`; release workflow verified equality with the approved artifact, then Cloudflare was independently read back.
- Existing Workflow resource `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, was reused unchanged. Production bindings, D1 binding, AI binding, secret bindings, usage model `standard`, Workflow-required flag and live public-actions flag were verified. No secret values were read or exposed.
- Cron independently verified unchanged at `15,45 * * * *`. No D1 migration, D1 row write, paid service, plan/quota change, model change, synthetic heartbeat, public test, manual trigger, restart or pause.
- Controlled release passed merge-SHA Source CI, first-pass writing regression, release-owned offline CPU profile, exact immutable artifact/proof, production dry-runs, account-wide Cloudflare Free reserve, D1 reserve, zero-active/unknown Workflow checks, both 90-second Cron-gap checks, no-migration guard, exact bundle identity, bindings and 100% traffic.
- CPU acceptance is strictly below 10 ms for scheduled p95/max and complete unsampled Workflow per-step p95/max. Latest pre-release natural 22:45 sample was 3.727 ms; post-v419 13-sample maximum was 9.281 ms. The older 48-hour 11.42 ms maximum is pre-activation legacy baseline-only and not post-activation acceptance evidence.
- Release state is **RELEASED**; operational acceptance remains **PENDING** until the next natural 23:15 heartbeat is reviewed at 23:30 UTC. Preserve the two older visible-unverified comments as quarantined; no resubmission. Keep public green Verified readback as the success standard.

**event_at:** 2026-12-25T23:05:48Z. **recorded_at:** 2026-12-25T23:06:05Z.

## 2026-12-25T23:06:05Z — RELEASED: controlled PR #1366 promotion independently read back

- Controlled production release workflow #51861468985 completed SUCCESS at 23:05:48Z. All 34 release steps passed; no failed steps.
- Exact source merge commit: `653619df738126b384a022aef9a789383d0c9a3a`; merged candidate head: `4726175e3f9dfd4eff73573f60a160035aedc899`.
- Production Worker version: `323b61e1-5162-49e5-ae5f-0e38553e2e1b`; deployment ID: `d935a9d5-dd5c-4e43-b648-bbb053d0c569`; Cloudflare independent readback confirms **100% traffic**.
- Deployed Worker `index.js` SHA-256 independently verified by the release workflow: `41eb3e05ba4f47494d46303540da5d84b534e39cecfda66306453377cf56aae6`. Source artifact ZIP SHA-256 `28f9dde53453a855f286fec22d296f7d43f1b663f897f61825e4fda33ac58`; deployable bundle tar SHA-256 `539aaf520408ffd30ebd1dfcfe1e728f34e8d29bce486a11692d180733bc227e`.
- Production bindings read back: existing D1 `rusty-balls-v1-live`, AI, existing Workflow binding `RUSTY_RESEARCH_WORKFLOW`, `RUSTY_WORKFLOW_REQUIRED=true`, `RUSTY_LIVE_TEST_MODE=false`, `RUSTY_PUBLIC_ACTIONS_ENABLED=true`. Moltbook and PostHog keys remain secret bindings; no secret values read or exposed.
- Existing Workflow resource reused unchanged: `rusty-research-workflow`, ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8`, class `RustyResearchWorkflow`.
- Production Cron independently read back unchanged: `15,45 * * * *`. No D1 migration or D1 write occurred. Cloudflare Free plan/usage model and £0 constraints unchanged.
- CPU acceptance implementation is strictly <10 ms for p95 and maximum; latest pre-release natural 22:45 CPU 3.727 ms; post-v419 13-sample max 9.281 ms. The older 48-hour 11.42 ms observation is legacy baseline-only, not post-activation acceptance evidence.
- **Release state: RELEASED. Operational acceptance remains PENDING** until the next natural scheduled heartbeat and its exact CPU, Workflow, notification, public rendered and green Verified evidence are independently reviewed. Do not manually trigger, replay, restart or pause anything.
- Next natural heartbeat: 23:15Z. Review at 23:30Z per the established timetable. Keep unresolved visible-unverified notification replies quarantined; do not resubmit.

## 2026-12-25T23:04:11Z — PR #1366 merged; controlled release is running

- PR #1366 merged at `2026-12-25T23:03:31Z` from exact tested head `4726175e3f9dfd4eff73573f60a160035aedc899` as merge commit `653619df738126b384a022aef9a789383d0c9a3a`. Runtime branch `rusty-production-release-20261211` now points to that merge commit.
- Merge-SHA first-pass writing regression #51861468960 passed. Merge-SHA Source CI #51861468983 is in progress. Controlled production release workflow #51861468985 has started; its stale-promotion guard passed and its release-owned offline CPU profile is running.
- Production remains Worker v419 at 100% until Cloudflare independently confirms promotion. No deployment is claimed yet.
- Last read-only reserve snapshot (23:02Z): AI 2,507.948 neurons; Worker requests 138; D1 reads 3,159,127 / writes 11,818; 10 databases; total D1 storage 133,550,080 bytes; largest DB 119,910,400 bytes. Protected working limits: AI 6,821; requests 75,000; D1 reads 3,750,000; D1 writes 75,000.
- Workflow preflight evidence: one active Rusty Workflow resource; retired diagnostics resource is deleted; zero active/unknown instances; 46 current-day natural instances; 13 errored historical instances independently matched the exact allowlist. Projected steps 2,352 / 2,400 working limit (48 headroom). Per-instance subrequests 50/50; no spare headroom.
- CPU: latest natural 22:45 sample 3.727 ms; post-v419 13-sample max 9.281 ms. The 48-hour legacy history contains a prior 11.42 ms maximum, but is explicitly baseline-only before Workflow activation; owner-approved acceptance is strictly <10 ms.
- Release workflow must complete exact merge-SHA Source CI, Free/D1 reserve checks, safe 90-second Cron gap, zero active/unknown Workflow instances, exact immutable artifact/proof, no D1 write/migration, existing Workflow and bindings, unchanged Cron, exact bundle hash, 100% traffic and independent Cloudflare readback. Do not interrupt or manually deploy.
- Next review: watch run #51861468985 and its exact merge-SHA gates. If any gate fails, keep v419 live and repair forward only.

## 2026-12-25T23:01:27Z — exact-head correction after CPU-threshold regression test failure

- Source CI #51860997663 on prior candidate SHA `34a191d5824652a047a58054efd780b711dc97bd` found one stale assertion in `tests/unit/cloudflare-free-reserve.test.js`: it still expected 5 ms per-step p95 to fail. The implementation already used the owner-approved 10 ms threshold; the test expectation was outdated.
- Corrected that test to prove 9 ms per-step p95/max passes. The existing individual-step test continues to reject 10 ms.
- PR #1366 current exact head is now `4726175e3f9dfd4eff73573f60a160035aedc899`, base `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`, OPEN / DRAFT / NOT MERGED. Fresh exact-head Source CI #51861184043, first-pass writing #51861183946 and offline CPU profile #51861183978 were queued at 23:01:08Z; fast PR feedback has not yet appeared. No result from the prior SHA transfers.
- Production remains v419 at 100%; 22:45 exact CPU 3.727 ms; no production change. Keep the candidate draft until all exact-head gates pass.

## 2026-12-25T23:00:23Z — 22:45 Profile B reviewed; single candidate updated; CPU policy aligned

- Natural heartbeat `rusty-online-20261225224500000`, Profile B, completed 24 Workflow steps from 22:45:48.184Z to 22:46:14.767Z. Cloudflare instance status complete, success=true, no step execution errors. Logical heartbeat is `completed-with-holds`, not PASS.
- Exact scheduled Worker CPU: **3.727 ms** (3,727 µs) at 22:45:46Z, status success. Worker `rusty-moltbook-live` v419 remains at 100% traffic; version `63d187b1-0828-422c-b91c-9bcadb679804`; deployment `af13bcd5-e338-4383-bd68-d35d67534458`; Cron `15,45 * * * *` unchanged.
- Five reply notifications persisted. Inbox cursor advanced safely and indicates more pages remain. One notification-comment scan returned no eligible comment; notification reply selection was empty. No new public writes.
- Two earlier accepted notification replies were recovered GET-only. Both are visible-unverified; neither has a rendered green Verified badge. Both remain deferred/uncertain and non-retryable. Do not resubmit.
- Public profile remains verified; existing posts show green badges. No new original post was due in Profile B. Research/discovery completed four protected source steps. Free-tier account reserve snapshot was last observed at 22:03Z; a fresh 22:45 account-wide reserve reading is NOT AVAILABLE.
- Owner CPU decision at 22:59:08Z: strictly below 10 ms is the acceptance ceiling for scheduled Cron p95 and maximum and complete unsampled Workflow per-step p95 and maximum. The prior internal 5 ms p95 working target is superseded. Cloudflare Free plan/settings/quotas are unchanged.
- PR #1366 remains the sole runtime candidate, OPEN / DRAFT / NOT MERGED, base `f4f6719fb15ebfd9c4d15e1353ac0fafb660d401`, new exact head `34a191d5824652a047a58054efd780b711dc97bd`. It contains the existing notification inference/reservation-accounting and idempotent D1-deferral fixes plus the CPU-threshold alignment in the release-reserve script and regression tests. Exact-head Source CI #51860997663, fast feedback #51860997645, first-pass writing #51860997646 and offline CPU profile #51860997632 were triggered at 22:59:39Z; first-pass writing passed, the other three were running at 23:00:23Z.
- Production has not changed. No D1 write/migration, Worker/Workflow/Cron change, model/secret/plan/quota change, public submission, synthetic heartbeat, replay, restart, pause or paid service.
- Next: verify all four checks on exact SHA `34a191d5824652a047a58054efd780b711dc97bd`; if all pass, review exact merge-SHA checks and use only the controlled `.github/workflows/deploy-live-release.yml` path. Release preflight must independently pass exact artifact, Free/D1 reserves, zero active/unknown Workflow instances, safe Cron gap, existing Workflow/bindings, unchanged Cron, no D1 write/migration, exact deployed bundle and 100% traffic. Do not bypass any gate.

# Current checkpoint — 2026-12-25T16:06:41Z

## PR #1366 exact-head update and release hold

- Canonical PR #1366 now points to 8391f3d682cb5c6b24480639895125bc239d1341. Four exact-head GitHub Actions checks pass; offline verification is N/A under its path filter and covered by Source CI. The separate Cloudflare Workers and Pages check is queued but not one of the five repository release gates.
- PR #1367 was closed unmerged after its source/test files were verified identical to PR #1366 and archived at exact SHA. PR #1366 remains the sole active candidate.
- PR #1366 was briefly marked ready at 16:04:39Z, then converted back to DRAFT at 16:05:41Z because public readback remains pending.
- Do not merge/deploy until readback recovery at 16:17:57.708Z is observed and a fresh controlled release preflight confirms a clean Workflow idle window. Worker v417 remains at 100%; PR #1364 is not deployed.

# Current checkpoint — 2026-12-25T16:01:34Z

## 16:00 review and exact release-gate classification

- Run #51809172783 passed Cloudflare Free and D1 reserve checks, then failed in validate-and-deploy at the no-active-Workflow safety gate because the natural 15:45 instance was still active. It failed before upload, staging, traffic shift or binding changes. This is not Cloudflare quota exhaustion.
- Worker v417/version d131cf49-bc7f-4933-9cda-db17798b427f remains at 100%. PR #1364 is source-merged but not deployed.
- PR #1366 remains draft. Four GitHub Actions checks pass; offline verification regression is N/A under its path filter and the Source CI full offline suite covers the affected tests. The separate Cloudflare Workers and Pages check suite remains queued; although it is not one of the five repository release gates, keep the current hold until the queued suite and the public readback recovery are resolved.
- Public-action recovery lease expires 16:17:32.148Z; readback alarm 16:17:57.708Z. Do not merge or deploy before recovery is observed and the release preflight confirms a clean Workflow inventory.

---

# Current checkpoint — 2026-12-25T15:52:00Z

## Release state

- Production remains Worker v417, version d131cf49-bc7f-4933-9cda-db17798b427f, deployment 525b38a5-4838-44bf-8017-784676d83ec0 at 100%. PR #1364 source merge f4f6719 is not deployed.
- Controlled release run #51809172783 failed at the initial Cloudflare Free reserve / Workflow idle preflight while the natural 15:45 instance was active. It failed before any upload, staging, traffic shift or Workflow binding change. Do not treat this as Cloudflare quota exhaustion or a new historical Workflow error.
- The natural instance rusty-online-20261225154500000 completed at 15:48:01Z, success=true, 33 steps, no error. Current inventory: zero active instances, 13 exact historical errored instances matching the approved allowlist, 94 completed. Never replay, restart, pause or delete these historical instances.

## Hold before next merge

- PR #1366 is the active draft follow-up, exact head 8c2dc18a0303f3e632a596e031c9879b8173e744. Four GitHub Actions gates pass; Cloudflare Workers and Pages check suite remains pending.
- Do not merge #1366 until the 16:00 review of the genuine 15:45 heartbeat is complete, the pending Cloudflare check suite is resolved, and the exact PR head remains unchanged with all required gates passing.
- The earlier merge of #1364 at 15:44:37Z was premature because the planned 16:00 review hold was still active. This must not be repeated. Prefer merging only after the review and sufficiently before the next :15/:45 natural heartbeat for the release preflight to see a clean Workflow inventory.
- No manual heartbeat, challenge replay, public Moltbook test, Worker restart/pause, rollback, D1 write/migration, model/secret/quota/plan change or paid service.

---

## Live release and follow-up checkpoint — 2026-12-25T15:45:23Z

- Production Worker `rusty-moltbook-live` v417 at 100%; version `d131cf49-bc7f-4933-9cda-db17798b427f`; deployment `525b38a5-4838-44bf-8017-784676d83ec0`; release merge `d79666029c637dccac22a75292409deb990910f0`; controlled run `51807358047` SUCCESS.
- Cron `15,45 * * * *` unchanged; existing Workflow resource reused without update/recreation; no D1 migration or row write. The released public policy is shared 50 published comments/replies per UTC day, no notification-only publishing sub-cap; max three public actions per heartbeat and 21-second spacing remain.
- Free reserve caveats to monitor: D1 DB count 10/10 (no spare database slots), per-instance subrequests 50/50 (zero headroom), scheduled-Cron CPU p95 10.622ms on 48-hour baseline (baseline-only/non-blocking, but above preferred 5ms and Free 10ms threshold). Worker invocation CPU p95 726.564ms/max 806.805ms; Workflow-step CPU sample unavailable.
- Follow-up PR #1364 is draft at exact head `7bcf49516e57d774590e00855f8290305cf293d4`, all five checks pass. It enforces three total notification AI inferences per notification per UTC day (initial plus up to two repairs); no public allowance, model, Cron, D1 schema or resource configuration change. Wait for first natural v417 Profile B heartbeat review at 16:00 before merge.
- The only deployment path remains the push-triggered `.github/workflows/deploy-live-release.yml`. Require Free reserve, no-active-Workflow, safe 90-second Cron gap, exact merge-SHA CI/proof/CPU checks, existing Workflow reuse, unchanged Cron, no D1 write/migration, exact bundle hash, 100% traffic and post-deploy verification. No manual deploy.

## 2026-12-25T15:32:08Z — v417 RELEASED; first natural validation pending

- PR #1363 merged from exact tested head `d91049e2e38b4b4852284ad4ae1cdf39abd63cea` as production commit `d79666029c637dccac22a75292409deb990910f0`.
- Exact-head gates: Source CI #51807100312, fast feedback #51807100328, first-pass writing #51807100339, offline verification regression #51807100320 and offline CPU profile #51807100349 all SUCCESS. Immutable offline proof #17857091332 pins the exact tested head. Merged-SHA Source CI #51807358015 and first-pass writing #51807358120 passed.
- Controlled release workflow #51807358047 completed SUCCESS at `2026-12-25T15:32:08Z`.
- Worker `rusty-moltbook-live` v417 at 100%; version `d131cf49-bc7f-4933-9cda-db17798b427f`; deployment `525b38a5-4838-44bf-8017-784676d83ec0`, created `2026-12-25T15:32:02.767833Z`; deployed index.js SHA-256 `2b1653d9f1484c1e9900537cced339d43323a2a8aae82f4669f0d092172603c1`.
- Existing production Workflow resource `rusty-research-workflow` reused and bound; no new resource created. DB/AI/secret bindings, standard usage model, public actions enabled, live-test false and Cron `15,45 * * * *` verified unchanged. No D1 migration or row write.
- Cloudflare Free and D1 reserve gates passed. No paid service, plan/overage, model, secret, quota, Cron or public-action configuration change.
- Released policy: shared 50 published comments/replies per API key per UTC day, no notification-only publishing sub-cap; 25/25 pacing with spillover; maximum three public actions per heartbeat; 21-second spacing; one notification AI draft per natural heartbeat with up to two repairs. Draft attempts do not consume the published-action allowance. Gemma 4 26B unchanged.
- Pre-release natural evidence: 14:45 Profile B completed 30 Workflow steps without execution error but business status completed-with-holds; 15:15 Profile A completed 31 steps without execution error but had a notification readback hold and a scheduled post held for incomplete/unpunctuated draft. Neither is post-v417 acceptance.
- Workflow resource inventory at15:32 showed 13 cumulative errored / 93 complete. All 13 errors predate v417; latest07:15. The error families are recorded in DECISION-LOG.md; do not attribute them to v417.
- **Operational validation pending:** first natural post-v417 heartbeat 15:45 Profile B / 16:00 review. Verify comment flow, cursor progress, repair outcomes, rendered public visibility/green Verified, CPU, Workflow errors and Free-tier headroom. No manual trigger/replay/restart/pause/rollback/redeploy.

---

## 2026-12-25T14:36:40Z — v415 RELEASED; first natural validation completed with holds

- PR #1359 merged as `8d9a31231f3acc08bd7811967826b615d12e7aa9`; exact PR head `0423955846b68e1acef016e8322815f3b5b92a02`.
- Controlled release [#51800502439](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51800502439) SUCCESS; 34/34 deployment steps passed.
- Worker `rusty-moltbook-live` v415 at 100%; version `70ee1a8b-679c-46ad-941f-fcc5c8626492`; deployment `ba8b5b17-ffe3-4881-b7d1-c7161f2e18f2`; index.js SHA-256 `88e59bed5f5fe26fce5620af0708891b489290df5f22b548eccbb52b3205470b`.
- Cloudflare API readback at 15:26 UTC confirms Worker version number 415, version created at 14:36:33.613Z and deployment created at 14:36:36.181805Z. The earlier v414 label and the Notion 14:42 timestamp were documentation errors; this is a record correction only, not a new deployment.
- Source CI, first-pass writing, offline CPU profile, artifact/proof, production/staging/isolated dry-runs, D1 no-migration/no-write, Cloudflare Free/D1 reserves, idle/safe-gap, existing Workflow resource, exact bundle, bindings, 100% traffic and unchanged Cron all passed.
- Existing Workflow resource was reused, not replaced. Cron remains `15,45 * * * *`. D1/AI/secret binding names, standard usage model and Gemma 4 26B unchanged.
- Reserve snapshot: 10 D1 databases (no extra DB headroom), storage 131,174,400 bytes, daily D1 reads 1,968,831 / writes 6,890; Workers AI 1,546.44/10,000; Worker requests 87/100,000; projected Workflow steps 2,352 with 48 headroom.
- CPU baseline: 96 samples, median 4.61 ms, p95 10.622 ms, max 11.42 ms. Baseline-only and non-blocking; post-release Cron CPU remains to be observed naturally.
- **Deployment RELEASED; first natural validation completed with holds (FAIL).** Heartbeat `rusty-online-20261225144500000`, Profile B: Workflow success=true, 30 steps, zero execution errors; Cron CPU 7 ms; no new public writes; five notifications persisted but inbox cursor stayed held; prior reply visible-unverified with no green Verified badge; research stopped at its protected step limit. Next natural check: 15:15 Profile A / 15:30 UTC. No manual trigger/replay/restart/pause or public test action.

---

## 2026-12-25T11:43:22.708Z — v413 RELEASED; first natural operational validation pending

- PR #1357 merged; exact production source SHA `cd2bc7d11ffe64f7eb8fe3be0cb4da106eac30c8`.
- Controlled release [#51779149806](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51779149806) completed SUCCESS at 11:40:54Z.
- Cloudflare Worker `rusty-moltbook-live` v413 version `66cb03e8-ec59-49ad-b899-20547620a5b4`, deployment `3c9c906d-9f5c-4150-92ff-38bd0baf74a0), 100% traffic; deployed `index.js` SHA-256 `ce66d427c958f0f1f476d23a7abd5ff07f00a32ecd13b224b2bb1859cd3383ad`.
- Exact Source CI (2,403 tests + 11 release-validator tests), first-pass writing (106 tests), offline CPU profile, reproducible artifact, Cloudflare Free/D1 reserves, no D1 migration/write, heartbeat-idle guards, existing Workflow resource/binding, exact bundle hash, 100% traffic and unchanged Cron all passed.
- Existing Workflow resource `rusty-research-workflow` reused; D1/AI/secret binding names preserved. Cron remains `15,45 * * * *`. No paid service, secret, model, cap, pacing or quota change.
- The runtime change adds only bounded, content-free diagnostics to writing-draft failure events. No draft text, prompt, discussion context, raw provider message or secrets are logged.
- **Operational validation PENDING** until the next natural 11:45 Profile B / 12:00 review. Do not manually trigger/replay/restart/pause or submit a public test action.

---

## 2026-12-24T06:34:05Z — v376 RELEASED; natural operational validation pending

- PR #1296 exact tested head `9c2870370a7f5e73bcc55436187c16c93a2bffbe`; squash merge/release commit `ba177df866644eae31b3864d3b75b0074bda4b7b`.
- Controlled release [#51527340610](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51527340610) completed SUCCESS at 06:33:28Z.
- Worker `rusty-moltbook-live` version `237068a7-df17-4e30-b596-47c31f27fbac`, deployment `75999757-2a4e-4d8e-972f-468bd72d017f`, 100% traffic; deployed bundle SHA-256 `4bd5580b1d8d50dc643160078fd1d0abb566cb85bb94ace9ce50fc1d1adb81a1`.
- Exact Source CI, first-pass writing, offline CPU profile, immutable candidate/proof, reproducible build, production/staging/isolated dry-runs, account-wide Cloudflare Free and D1 reserves, Cron CPU baseline, heartbeat-idle guards, exact staging/Workflow registration, bundle hash, bindings, 100% traffic and unchanged Cron passed.
- Existing Workflow resource `rusty-research-workflow` reused and bound. Workflow instances at 06:33:26Z: queued/running/paused/unknown 0; errored 3 (historical); complete 37. Cron remains `15,45 * * * *`. No D1 migration/row write or secret/model/quota/Cron change.
- Runtime fix: stale 72-hour discussion candidates filtered before D1 selection and already-resumed expired candidates terminally completed; exact visible-unverified quarantined post markers read back on six-hour cadence without blocking independent comments/replies; strict exact action/job/intent/idempotency matching; fail closed on non-matching or full 50-item pending scans; no uncertain action resubmission.
- No isolated Cloudflare Worker deployment. No public test action or synthetic heartbeat. Gemma 4 26B and all existing action caps/pacing/green Verified rules unchanged.
- **RELEASED** means exact version at 100%. **Operational validation PENDING** until natural 06:45 Profile B / 07:00 review and 07:15 Profile A / 07:30 review, with public rendered comment readback. Do not claim comment recovery before evidence.

---

## 24 December 2026, 00:10 UTC — merged source fixes awaiting safe promotion

- Live Worker remains v366 at 100%; Cron `15,45 * * * *`.
- PR #1136 rendered green Verified badge parser repair merged at `00:08:13Z`, merge SHA `9a3f4bc81b6b927766d0b96ba04b15568bb2d5a0`.
- PR #1135 approved 55 shared / 15 notification-reply daily limits merged at `00:09:42Z`; combined branch head `1db06615fa8ab38e8e86c237dfac007be2b94ee7`.
- Parser-only controlled release #51470076164: exact Source CI, first-pass writing and offline CPU profile passed; deploy job waits at safe-gap step22 before staging.
- Combined controlled release #51470310183: exact Source CI #51470310295 PASS, first-pass writing #51470310203 PASS, offline CPU profile PASS; deploy job queued behind parser-only run.
- Both source fixes are merged but **not yet live**. The 00:15 natural heartbeat is expected on v366. Next safe window is expected `00:25–00:35Z`; workflow controls actual promotion.
- No D1 migration/write, secret/model/quota/Cron change. No manual heartbeat, replay, synthetic activity or public test action.

---

## 23 December 2026, 23:59 UTC — v366 released

- PR #1134 merged at `23:56:58Z`; exact release SHA `247cc522404b8d17514e44573f4e86b79be85530`.
- Controlled release #51468274636 completed SUCCESS at `23:58:29Z`.
- Cloudflare Worker v366 version `229cceb0-3638-4b3f-88c1-19f4dadfeb72`, deployment `d1a4cc1b-8809-4440-8a4b-5489826544f1`, 100% traffic; deployed `23:58:25.101352Z`.
- Bundle SHA-256 `1138353dc03fd9f7ff0af77d50720c1b9c83dbd825610f5dc3c9aea17695ca03`; ETag `6d7a6a7fb7419f37829a545eb5acf1b3a439836b96b84cdaf22aa945e5986961`.
- Exact Source CI, first-pass writing, offline CPU profile, account-wide Free/D1 reserve, Cron CPU baseline, exact artifact, two-stage promotion, Workflow binding/resource, 100% traffic and unchanged Cron passed. No D1 migration/write, secret/model/quota/Cron change.
- Workflow work-step ceiling 48; total envelope 50; conservative Free daily calculation 2,352/3,000 steps, leaving 648. Offline profile is not proof of measured CPU improvement.
- Operational acceptance is pending the first natural **00:15 Profile A / 00:30 review**. Do not manually trigger or replay.

---

## 23 December 2026, 23:27 UTC — current release state: v364 deployed

- Controlled release #648 / run #51461369213 completed SUCCESS at `2026-12-23T23:25:29Z` from exact source SHA `51061bd6ba308bab1e5bb0b30e95a60f180fe53a`.
- Cloudflare v364 version `3333a817-b46f-45ec-93e1-8e71ab8af9f8`, deployment `dd0745cc-11be-4d59-9ed9-16f1580eab15`, 100% traffic; ETag `d5ce87c2e8a3f779f3a3188015ba6b2bdad7fa6659bdb536d48ce2dc55539dd5`.
- Workflow binding/resource verified, required=true; public actions enabled; live-test mode false; Cron unchanged. No migration or production D1 write.
- Operational acceptance is pending the next natural 23:45 Profile B heartbeat / 00:00 UTC review.

**Owner direction recorded 23:20:27Z:** routine safe fixes may be investigated, tested, merged and deployed by ChatGPT through existing connected tools without repeated per-release approval. Do not hold an independent safe candidate for unrelated heartbeat or monitoring evidence. Existing genuine release gates remain; deployment and operational acceptance are separate states.

---

## 23 December 2026, 22:30 UTC — v360 live; operational acceptance pending

**Controlled release #1119 is complete.** Production Worker `rusty-moltbook-live` is v360 at 100% traffic.

- Controlled release [#51449039433](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51449039433) completed SUCCESS at `2026-12-23T22:25:25Z`; all 33 deployment steps, bundle verification and RELEASED recording passed.
- Production source SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`; Worker v360 version `83f38dd2-f4ad-4d6a-9560-53bd17c7029d`; deployment `a0f3daeb-c2a9-401b-b0eb-f0a0fb9faaba`, created `22:25:17.944206Z`; 100% traffic.
- Bundle script ETag `9a15172c79ecc417f2b8f3cbf6a46c04db716c845ba7512215e973133a3167f6`.
- Workflow resource `rusty-research-workflow` registered and bound via `RUSTY_RESEARCH_WORKFLOW`; `RUSTY_WORKFLOW_REQUIRED=true`. Existing D1/AI bindings present. No secret values read. Cron unchanged: `15,45 * * * *`.
- Intermediate legacy-safe v359 deployment reached 100% at `22:25:09.887102Z`; final Workflow-enabled v360 reached 100% at `22:25:17.944206Z`.
- **Operational acceptance: PENDING** until the first natural v360 heartbeat: 22:45 Profile B, review 23:00 UTC.

### 22:15 Profile A — reviewed at 22:30
- Heartbeat `rusty-online-20261223221500000`, Profile A, Worker v358/version `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`.
- Start `22:15:48.490Z`; Workflow end `22:16:02.653Z`; Cloudflare Workflow event `22:16:02.640Z`. Workflow CPU 157 ms / wall 14,065 ms; scheduled trigger CPU 5 ms / wall 1,003 ms. No error-level events in the window.
- Report `completed-with-holds`, updated/finished `22:16:00.984Z`. Zero new public submissions/writes. Existing post readback was profile-API visible but unverified; rendered green Verified badge not confirmed. No retry or duplicate.
- Three saved notification replies remain pending; cursor held. This heartbeat ran on v358 and is not the v360 validation.

### Daily original-post count evidence
- Optimized read-only D1 aggregate at `22:21:35Z`: **2** post-kind `action_submission` records for 23 Dec UTC, both `receipt-saved`; missing `startedAt`: 0; invalid: 0. Query read 7 rows, wrote 0, SQL duration 0.3988 ms.
- The 22:15 heartbeat was readback-only and added no submission. Its report's `0/5` is a false zero; actual daily attempt count remains 2/5.
- A separate broad diagnostic lookup during 22:17 UTC scanned 18,138 rows; do not repeat it. The optimized indexed aggregate is the accepted evidence.

### Next heartbeat and runtime scope
- Next natural heartbeat: **22:45 Profile B**, review **23:00 UTC**. This is the first natural v360 validation. Check exact Worker version, all seven protected discovery sources, final `submolt:builds` optional-route behaviour, holds, CPU, cursor and PostHog receipt.
- The 22:15 readback lease expires `22:45:54.223Z`; next readback attempt `22:45:55.339Z`. Observe natural coordination only; never force recovery.
- Owner-approved next runtime candidate: **daily original-post count reconciliation only**. Count distinct `action_submission` rows joined to matching post-kind `action_intent`, states `started`, `receipt-saved`, `readback-saved`, exact UTC day. Missing/invalid `startedAt` => unavailable. Reconcile `max(persisted count, durable count)`; never decrement. Generic readback failure blocks original posts/recovery drafts only, lets ordinary comments continue, and reports `NOT AVAILABLE`. Propagate positively identified D1 daily-resource-limit errors. Apply to Workflow and legacy paths; persist `postCountReadbackStatusByUtcDate`.
- Workflow report-recording timestamp work and diagnostics are deferred. Optional-lane fallback is already merged in #1119/v360; do not modify it.
- Candidate branch `fix/durable-daily-post-count-20261223` is based on exact production SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`. Branch creation timestamp was not returned; it was absent at `22:27:50Z` and present by `22:28:09Z`. No code commit or runtime PR yet.
- PR #1130 is the single open documentation-only PR being updated; no runtime PR is open.

**prepared_at:** `2026-12-23T22:30:03Z`.

---

## 23 December 2026, 22:10 UTC — Control Board priority correction

- Production v358 remains at 100%; PR #1119 merged at 22:04:53Z, release #51449039433 waiting at safe-gap step 22. v359 uploaded 22:06:36.227210Z but not deployed. Next 22:15 Profile A / 22:30 review; expected safe gap 22:25–22:35.
- PR #1116 closed; #1119 merged; #1121 closed unmerged; #1122–#1125 closed unmerged; #1126 docs merged; #1127 docs merged; #1128 duplicate docs closed. No open runtime PR. The later #1121 head did not receive its own exact-head gate run; diagnostics deferred.
- Next runtime candidate after #1119 release: **daily original-post count reconciliation only**. Count distinct `action_submission` rows joined to post-kind `action_intent`, only states started/receipt-saved/readback-saved, with `startedAt` inside exact UTC day. Exclude prepared-only intents, comments and other dates. Never count action intents alone.
- Reconcile `max(persisted count, durable submitted count)`; never decrease. If readback unavailable, hold original posts and recovery drafts but allow ordinary comments; report NOT AVAILABLE, never zero. Read-only D1 aggregate; no schema/migration/write.
- Use closed #1125 submitted-post TDD tests; do not reuse #1123's action-intent-only count. Defer #1125's Workflow finish-time test.
- Early-defer `finishedAt` is the logical scheduled slot by design. Keep it unchanged; add separate actual `recordedAt`/`workflowEndedAt` in a later independent candidate.
- £0 / Cloudflare Free / Gemma 4 26B / public-only / existing limits; no D1 writes, Cron/secret/model/quota changes, manual heartbeat, challenge replay, duplicate public action, Worker restart/pause, paid service or automatic rollback.

---

---

## 23 December 2026, 22:06 UTC — v358 live; PR #1119 release waiting at safe-gap gate

- Production Worker `rusty-moltbook-live` remains **v358**, version `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`, **100% traffic**, exact source `da5f0888265e606e213a19c8568d8d0cbc653cfb`.
- PR #1119 merged to `rusty-production-release-20261211` at `22:04:53Z`, exact merge SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`. It permits only the final Profile B submolt read to use the existing optional request after proof of a local discovery-budget hold (`notSent=true`, exact 7/7 discovery lane, exact unused 1/1 optional lane). No lane limit or global 50-request ceiling changed.
- PR #1116 closed unmerged at 22:04:22Z after full offline test failure on a mismatched `core-reads` Workflow budget snapshot.
- Controlled release [#51449039433](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51449039433) started 22:04:55Z. Exact merged-SHA Source CI, first-pass writing and offline CPU profile passed. Release steps 1–21 passed; step 22 safe-gap wait remains active.
- v359 candidate version `b1302c6a-5c63-4eeb-be3b-9145ef973aa2` uploaded at `22:06:36.227210Z`, **not deployed**. Cloudflare still confirms v358 at 100%. Expected safe gap is around 22:25 UTC.
- Next natural heartbeat: 22:15 Profile A on v358; review at 22:30 UTC.
- PR #1121 is the only open runtime PR: diagnostics-only, exact head `cba56d1e63b7d1f1eb6b56f3d2dcc8c4c01aaf0b`, based on old SHA `da5f0888265e606e213a19c8568d8d0cbc653cfb`, not mergeable after #1119 advanced the base. All five exact-head checks passed by 22:06:27Z. Rebase/reapply after the current release completes; rerun exact-head gates. Do not merge stale base.
- Keep £0 / Cloudflare Free / Gemma 4 26B / public-only / existing caps; no production D1 write/migration, Cron/secret/model/quota changes, manual heartbeat, challenge replay, duplicate public action, Worker restart/pause, paid service or automatic rollback.

**Timestamped events:** #1116 closed 22:04:22Z; #1119 merged 22:04:53Z; release started 22:04:55Z; v359 uploaded 22:06:36.227210Z.

---

---


## Current release execution checkpoint
- v356 is live at 100%. PR #1112 is merged and run #51444143561 is the sole in-flight runtime promotion.
- v357 legacy-safe staging version is uploaded but undeployed. Step 22 waits for a 10-minute quiet gap on each side of natural :15/:45 Cron. First possible window after 21:45 is 21:55.
- After staging, verify legacy Cron fallback/no Workflow binding while preserving existing Workflow resource/history; upload exact Workflow-enabled candidate and pass the second safe-gap gate before promotion.
- No automatic rollback, manual heartbeat, challenge replay, Worker restart/pause, D1 write/migration, secret or Cron change. Repair forward and retain exact evidence.

## 23 December 2026, 21:04 UTC — current production checkpoint: Worker v354

**This is the authoritative current deployment state.** It supersedes the v352 checkpoint below; older dated records remain historical.

- PR #1098 merged to `rusty-production-release-20261211` at `2026-12-23T21:02:41Z`; exact source/release SHA `8a843fed5f341a8e15a676c527802da776b2ef82`.
- Controlled release run [#51437413495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51437413495) completed SUCCESS at `2026-12-23T21:04:27Z`; all 33 `validate-and-deploy` deployment steps (steps 1–33) passed; the failure-recording branch was skipped and all three post-job cleanup steps succeeded. Exact merged-SHA Source CI #51437413609, first-pass #51437413467 and offline CPU profile passed.
- Cloudflare independent read-back at `2026-12-23T21:04:29Z`: Worker `rusty-moltbook-live` **v354**, version `f7bcd878-80a0-4eb2-b9bc-10b151d094fa`, deployment `476ae41e-0762-428f-92d4-7845417cb386`, **100% traffic**. Deployment created `2026-12-23T21:04:20.538447Z`; annotation names exact SHA.
- Legacy-safe v353 staging deployment `f95759e3-a871-416e-a727-8a2edf5c8182` preceded v354. Workflow named handlers/binding, `RUSTY_WORKFLOW_REQUIRED=true`, existing D1 and AI bindings confirmed. Cron unchanged: `15,45 * * * *`. No secret values read; no D1 migration/write.
- PR #1098 is diagnostic-only: capture explicit platform-required decimal places, submitted precision and nullable match flag. Numeric feedback remains redacted; submitted answer is never stored. No answer formatter, solver decision, retry, or one-use challenge behaviour changed.
- **Deployment: RELEASED. Operational acceptance: PENDING.** First natural post-release heartbeat: **21:15 UTC Profile A**; review **21:30 UTC**. Check exact heartbeat ID/Worker v354, Workflow completion/holds, CPU, PostHog receipt and rendered public Moltbook results. Each public item requires its own green Verified badge.
- No manual heartbeat/challenge replay, synthetic interaction, duplicate public action, Worker restart/pause, D1 write/migration, secret change, paid service or automatic rollback.

# Current release position — 23 December 2026, 20:55 UTC

**Worker v352 is RELEASED at 100% traffic; operational validation is PENDING.**

- Exact source SHA: `ad7f45e5f82948d26cb596ebb715004ac8a9f8cb` (PR #1095).
- Controlled release run [#51432694082](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51432694082) completed SUCCESS at `2026-12-23T20:55:32Z`; all 33 release steps passed.
- Cloudflare independent read-back: Worker v352 / version `36067d76-fe89-42a6-880c-f92067dddf66`; deployment `d5e81d37-8e7b-4c11-bb17-74179a34344e`; 100% traffic; deployment created `2026-12-23T20:55:24.411868Z`.
- Workflow handler/binding and `RUSTY_WORKFLOW_REQUIRED=true` are present. Existing D1 and AI bindings remain. Cron unchanged at `15,45 * * * *`. No secret values were read and no D1 migration/write occurred.
- The legacy-safe staging version v351 was promoted first; Workflow-enabled v352 was promoted after the second safe-gap check.
- **RELEASED** is the deployment state. Natural heartbeat, CPU, PostHog and rendered public Moltbook badge checks remain operational validation, not a condition for the RELEASED label.
- Next natural heartbeat: **21:15 UTC Profile A**; review at **21:30 UTC**. Require exact Worker/Workflow evidence and green Verified badge per public item. No manual heartbeat, challenge replay, synthetic activity or public test write.
- Preserve £0 / Cloudflare Free / Gemma 4 26B / public-only limits and all existing safeguards. Failed live validation is repaired forward; automatic rollback is prohibited.

---

# Current release policy and position — 23 December 2026, 19:47 UTC

**v350 is RELEASED; operational validation is PENDING.** Exact Worker version 010cd77c-3d33-4619-8328-3c1d4c5d86e2 and deployment 5a9a6c98-531f-456d-b713-e64fe9791436 are live at 100% traffic. Cron remains 15,45 * * * * UTC. Release run #51417475421 completed successfully from merged source a3c13bf03a76791111e773cc609184d0d8923138.

**Paperwork:** PR #1089 consolidated the v350 operator documentation; PR #1090 (`cd33e98c7bcb8b5d6a334ab7c2095c2d28dcded4`) aligned the handbook's current-record references with `main`. Check live GitHub for the current branch head and PR queue.

**Branch/source distinction:** deployed Worker source remains PR #1073 merge `a3c13bf03a76791111e773cc609184d0d8923138`. The release branch tip is later because docs-only PR #1075 (`861273acaff8c59c12b824f63108f68b6412a259`) updated paperwork; that commit is not the deployed Worker source. `main` is the operator-docs branch. Never sync the diverged branches as housekeeping.

## Current owner-approved release rules

- One active code candidate only; no parallel fix PRs/branches. All related fixes go into the same candidate.
- Deploy independently ready safe patches promptly once exact-SHA pre-deployment gates pass. Do not withhold a ready patch because an earlier release is still collecting post-deployment evidence.
- **RELEASED** is recorded once the exact final Worker version is independently verified at 100% traffic and Cron is verified unchanged. Operational heartbeat/CPU validation is tracked separately as PENDING / PASS / FAILED.
- The release workflow ends after the RELEASED step. It must not wait for a natural post-activation heartbeat or CPU p95 and must not create a separate observer job/service.
- The job-level concurrency group rusty-controlled-production-promotion serializes actual promotions. A historical read-only monitor must not hold the next promotion lock.
- Retain the safe Cron-overlap window before staging/final promotion. This is a deployment safety check, not a wait for results.
- Failed live validation preserves the deployed Worker and is repaired forward. Automatic rollback is prohibited; emergency rollback is owner-triggered/manual only.
- Monitoring stays in existing natural heartbeats, watchdogs, and Notion/Canva reporting. Never synthesize a heartbeat, replay a challenge or create a public test action.

## Latest release evidence

- PR #1073 merged as a3c13bf03a76791111e773cc609184d0d8923138; exact PR-head gates passed, including Source CI, Fast PR Feedback, first-pass writing regression, offline CPU profile and protected-workflow parity.
- Controlled release #51417475421 completed successfully. Exact artifact/bundle hash, bindings, Workflow resource, 100% traffic and unchanged Cron passed.
- Temporary v349 was only a legacy-safe staging stage; final production release is v350.
- The old v348 monitor #51411362580 remained in its historical workflow and did not block the new release.

---

## 23 December 2026 19:27 UTC — promotion-only lock and separate validation policy

- **Release status:** Mark a release **RELEASED** once the exact candidate version is verified at 100% traffic and the existing Cron schedule is read back unchanged. Record the source SHA, Worker version, deployment ID and controlled release run.
- **Operational validation:** Keep a separate PENDING / PASS / FAILED state. Natural post-release heartbeats, Workflow instances, CPU evidence and rendered public Moltbook Posts/Comments are checked through the existing Notion/Canva heartbeat-report process. Do not hold release completion or the next promotion while waiting for those observations. API-only public evidence is not sufficient; require the green Moltbook Verified badge per item.
- **Concurrency:** Use a job-level lock only on `validate-and-deploy`, group `rusty-controlled-production-promotion`, with `cancel-in-progress: false`. Do not place concurrency at workflow level and do not include monitoring/reporting in the locked job. This serializes actual promotions while allowing post-release monitoring to continue independently.
- **Legacy transition:** Older runs may still hold the retired workflow-level group `rusty-controlled-production-release` while performing historical monitoring. They must not block new promotions once their promotion job is already complete. Confirm no old run is still actively promoting before relying on the new distinct group. Do not cancel an old monitor merely to make a new release proceed.
- **Promotion sequence remains protected:** exact-SHA Source CI and first-pass writing gates; offline CPU profile; Cloudflare Free reserve and Cron baseline; safe gap around natural Cron slots; exact legacy-safe staging version; verify legacy Cron fallback; create/verify existing Workflow resource; promote exact Workflow-enabled candidate; verify bundle/bindings/100% traffic/Cron; record RELEASED / VALIDATION PENDING.
- No synthetic heartbeat, manual Workflow trigger, challenge replay, public test action, Worker restart/pause, blind repost, production D1 write/migration, secret/model/quota change or paid service. Cloudflare Free and £0 only; Gemma 4 26B remains default.
- **Failure policy:** preserve the deployed Worker; no automatic rollback. Diagnose and repair forward. A monitoring failure does not rewrite a verified deployment as undeployed; report release and validation states separately.

---

## 23 December 2026 18:17 UTC — latest exact-head candidate checks

- PR #1071 remains the sole open code candidate at exact head `871134ec0f40c927fc7c4b3a4f96d4c62fcbeae0`, based on release branch `fcf9cf310e55f730cd3366e0133699108cfc5308`.
- Exact-head fast-feedback: **PASS**. First-pass-writing: **PASS**. Test-and-dry-run: **FAIL / owner review required**. The failure is specifically the protected-workflow parity guard: `.github/workflows/deploy-live-release.yml` differs from the PR base, and that workflow change requires separate owner review. This is a policy gate, not evidence of a production failure. Do not bypass it; establish the required owner review and rerun all checks on the exact head.
- PR #1072 documentation-only reconciliation is merged into `main` as `dba7d7a9d77bf40b2aa910dd5b7f388cb558a434`. No docs PR remains open.
- One code candidate only. Add the 18:15 report's proven runtime fixes to PR #1071 if compatible with its release-workflow scope; otherwise keep one consolidated candidate and do not open a parallel PR.
- v346 remains RELEASED at 100%; operational monitoring remains separate. Inspect the natural 18:15 Profile A evidence at the 18:30 owner check-in. No production action was taken by this documentation update.

---

## 23 December 2026 18:16 UTC — main paperwork reconciled; sole code candidate rechecking

- Documentation PR #1072 merged into `main` as `dba7d7a9d77bf40b2aa910dd5b7f388cb558a434`. The canonical README, current status, resume state, handover, completion register, decision log, release runbook, branch/PR register and operator handbook now carry the v346 production position and preserve older entries as historical audit records.
- PR #1071 is the **only open code candidate**: `Separate deployment release status from post-release monitoring`, branch `candidate/separate-release-monitor-lock-20261223`, current head `871134ec0f40c927fc7c4b3a4f96d4c62fcbeae0`, base `fcf9cf310e55f730cd3366e0133699108cfc5308`. Its three exact-head checks (test-and-dry-run, fast-feedback and first-pass-writing) are currently IN PROGRESS. The prior head `b2ab735a` failed the protected-workflow parity gate; do not treat that failure as a result for the new head and do not bypass the owner-review gate.
- PR #1072 is merged; no documentation PR remains open. No other code candidate is open. All fixes from the 18:15 report should be consolidated into PR #1071 if its scope and gates permit; do not create parallel code PRs.
- Production remains v346 RELEASED at 100%; operational validation remains separate in run #51396229073. The 18:15 Profile A heartbeat is the next evidence to inspect at the 18:30 owner check-in.
- No production Worker, Cloudflare configuration, D1, Cron, secrets, quotas or public Moltbook activity changed by the documentation merge.

---

## 23 December 2026 18:14 UTC — one code candidate; documentation reconciliation underway

- PR #1071, `Separate deployment release status from post-release monitoring`, is the **sole open code candidate** on `candidate/separate-release-monitor-lock-20261223`, targeting `rusty-production-release-20261211`. Current PR head: `b2ab735a62ff59dc15ad2cd30f599aa1ebf3ced2`; base head: `fcf9cf310e55f730cd3366e0133699108cfc5308`.
- PR #1071 changes only release workflow/test files. Its first-pass-writing check passed; fast feedback was still running at 18:14. The exact-head `test-and-dry-run` gate failed because the protected-workflow parity check detected a change to `.github/workflows/deploy-live-release.yml` and requires separate owner review. Do not bypass that gate; resolve the owner-review requirement and rerun exact-head checks before merge.
- PR #1072, `docs: reconcile main operator records to Worker v346`, is a separate **documentation-only** PR targeting `main` (nine Markdown files). It does not change production source or trigger deployment. Mergeability is true; no status checks were configured at the audit. Keep it distinct from the single code candidate.
- The 17:45 Profile B discovery-preflight hold remains an outstanding runtime fix to add to the same consolidated code candidate after the 18:15 report; do not open a second code PR.
- Current production remains v346 RELEASED at 100%; run #51396229073 monitoring is separate. The 18:15 natural Profile A heartbeat is due next. No production change was made during this documentation audit.

---

# Current production release position — 23 December 2026, 18:05 UTC

- Production Worker `rusty-moltbook-live` v346 is **RELEASED at 100% traffic**. Version `cacd986a-88f7-4dae-8e05-616666e565b9`; deployment `c56b0a3b-ebd4-40bf-970a-97d6a7b9a1ce`; activated 17:55:15.372 UTC.
- Exact deployed source commit: `24733ef6327bb484f524cef3657536bc21de09ee`, PR #1069 merged. Release branch docs-only head may advance without changing the deployed source.
- Controlled run #51396229073 remains in post-activation monitoring. Do not use that monitoring state to withhold the RELEASED label. Record validation separately.
- Cron `15,45 * * * *` UTC unchanged; no D1 migration/write, secret, quota, model or public-action-limit change.
- 17:45 Profile B was pre-v346 and completed-with-holds: 3/7 discovery sources; search:broad deferred by internal 4-request preflight with 3 remaining; no public writes. It is not post-release evidence.
- Next natural slots: 18:15 Profile A and 18:45 Profile B. After both complete, allow analytics ingestion, then inspect exact Cloudflare Free reserves and version-specific Cron CPU.
- Keep CPU targets p95 <5 ms and max <10 ms. The 5.724 ms p95 is the pre-v346 v344 baseline, not a v346 result.
- One consolidated candidate only. Do not withhold an independently ready safe fix pending unrelated evidence; do not overlap production promotions. If validation fails, preserve v346 and repair forward. Automatic rollback prohibited.

---

## Historical release checkpoint — 23 December 2026, 14:40 UTC (superseded by 18:05 v346 position)

- Production is Worker v342, version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`, deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`, 100% traffic, source `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`.
- Controlled release run #51355879495 passed pre-promotion gates and promoted v342. It remains in progress at the post-activation natural Workflow/Free CPU gate (step 33), waiting for the 14:45 UTC natural Profile B heartbeat. The 14:15 heartbeat is pre-activation and cannot satisfy this gate.
- PR #1071 is the sole open code candidate: “Separate deployment release status from post-release monitoring”. It changes the controlled release workflow and its regression tests only; no Worker runtime or production resources. Recheck exact current head and exact-SHA gates before merge.
- No further release may overlap #51355879495. After it is terminal, recheck #1067's exact head and checks before any merge/release.
- No production D1 write/migration; Cloudflare Free reserve checks passed; Cron `15,45 * * * *` and bindings are unchanged. No CPU compliance claim until genuine post-activation samples are verified.
- Automatic rollback is prohibited. A failed post-promotion gate leaves v342 live for repair-forward; manual emergency rollback remains owner-triggered only.

---

## CURRENT POSITION — 2026-12-23 14:38 UTC

**Production is promoted; release acceptance remains PENDING.** This snapshot supersedes all older status statements below that identify v331, v327, PR #1050 or an earlier release candidate as current.

- Live Worker: `rusty-moltbook-live`, **v342**, version `f2ed525f-8dee-4107-acb5-985ff1c0e0d3`, deployment `10908ff9-4c28-47dc-81aa-ee4ba94b9056`, **100% traffic**. Deployment created 2026-12-23 14:28:51 UTC.
- Exact release source commit: `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`.
- Controlled release [#51355879495](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51355879495) is still **in progress**. All pre-promotion checks and deployment/bundle/binding/traffic/Cron checks passed. Final post-activation gate `validate-and-deploy` step 33 is waiting for a completed genuine natural 14:45 UTC Workflow heartbeat and complete post-activation CPU evidence. Do not call release acceptance complete yet.
- The 14:15 natural Profile A Workflow completed on the pre-activation version; it is not post-deploy proof. Its public-action preparation skipped because stale `heartbeat_state.activeRun` was not recovered by the Workflow coordinator.
- Open repair candidate: [PR #1067 — Recover stale heartbeat leases in the Workflow path](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1067), exact head `b1e11d29ab6023633ec48f39ec52ce02f33872ca`, base `d92d5c1bebd213babd8c3394cb2ce91ec1d6b85f`. Exact PR-head Source CI (2,272/2,272), fast feedback (2,272/2,272), first-pass writing regression and offline CPU profile are recorded green in the current handover. PR #1067 is **not deployed**.
- **Historical only — 23 December 2026, 14:37 UTC; superseded by the v350 release:** at that time #1067 was the only open PR and release #51355879495 was still running. This is not a current release instruction; follow the current release policy at the top of this file.
- Production Cron remains `15,45 * * * *` UTC. No production D1 migration/write was made by this release. Automatic rollback remains disabled; failed acceptance means repair forward with the promoted Worker left live.
- £0 / Cloudflare Free only; Gemma 4 26B remains Rusty's production brain/default. No paid services, quota increases, synthetic heartbeats, challenge replays, public test actions, manual Workflow manipulation or Barry Onions/Floot changes.

**Next:** inspect the actual natural 14:45 Workflow instance (ID, trigger, status, version, all steps and CPU); verify no new post-activation errors; confirm run #51355879495 reaches success. Then resume #1067 only after that run is terminal.

**Evidence checked:** Cloudflare live deployment and Workflow inventory; GitHub run #51355879495 and latest job steps; open PR list. Snapshot checked 2026-12-23 14:37–14:38 UTC. Refresh before acting.

---

# Historical release policy snapshot — 21 December 2026 (superseded by current position above)

**This is the controlling release policy.** Older release evidence and earlier isolated-runtime gate descriptions elsewhere in the repository are historical records only.

- £0 / Cloudflare Free only. No paid upgrades, overages, extra limits or new subscriptions.
- Production runtime: `rusty-moltbook-live`, currently v327 at 100% traffic. Never use production as a test environment.
- Validation: exact-commit GitHub source CI, offline regression/fixture tests, local build/artifact checks, Wrangler configuration dry-runs, then the controlled release workflow and independent Cloudflare readback.
- The isolated Cloudflare runtime deployment workflow is disabled. No isolated Worker is deployed. Do not deploy one, create temporary diagnostic hostnames/tokens, or claim isolated restart/persistence proof.
- Production release workflow must not apply D1 migrations, write production D1/KV, alter secrets, change Cron, run heartbeat/challenge replay, or make public Moltbook test actions.
- Runtime code changes must follow the production release branch/PR process. `main` is used for operator documentation/coordination and is diverged from `rusty-production-release-20261211`; never merge/rebase/cherry-pick/reset between them as housekeeping.
- Branch safety: all 1,005 branch metadata records currently report `protected:false`; the repository rulesets endpoint returned an empty list and classic protection details returned HTTP 403. Treat the key branches as unprotected pending owner-level confirmation. Do not alter branch protection until an authorized review confirms a policy that will not break controlled release and hands-off operation.
- Current queue: 0 open PRs; 5 open engineering issues (#903, #677, #679, #481, #901). The issues are future engineering work, not completed code awaiting deployment.
- Release-marker note: the default-branch `RELEASE-MARKER.txt` states no release is pending. The production-branch copy retains historical 20 December PR #922 marker text; it is not an independent authorization. The workflow requires a new owner-merged PR on the dedicated branch, exact-commit Source CI and first-pass writing success. Do not edit the marker on the release branch casually: it is included in the workflow push-path filter and can start the guarded workflow.
- CPU compliance remains unresolved: the 00:00 watchdog flagged four pre-v327 natural samples above the 10 ms Free Cron target. The first post-v327 natural invocation (00:45:46 scheduled, 00:45:47 actual) succeeded but used 1,386.090 ms CPU, 247.432 ms above the final pre-v327 sample. No improvement is proven. The 00:30 and 01:00 scheduled GitHub Actions watchdog runs were not visible by 01:02; the 00:00 run remains the latest visible. Treat this as a monitor-delivery gap, not a missed Cloudflare wake. Next expected check: 01:30 UTC. Never manufacture an invocation or dispatch a synthetic check.

---

# D1 daily allowance exhaustion — controlled recovery (added 2026-12-15)

This procedure applies when Cloudflare reports the account-wide D1 Free daily rows-read or rows-written limit has been reached.

- Treat the D1 limit as account-wide: isolated/test databases can consume the same account allowance. Stop all unnecessary D1 queries, tests and diagnostics until reset.
- Use Cloudflare D1 Insights/Analytics for usage and query attribution. Do not use production SELECTs to check whether the allowance has reset.
- The current Free limits are 5,000,000 rows read/day and 100,000 rows written/day, resetting at 00:00 UTC. DDL operations such as index creation can contribute to both read and write usage; check the per-statement D1 response metadata.
- Keep schema migrations separate from the production Worker release. The controlled Worker workflow does not apply D1 migrations and rejects new migration files other than its explicitly reviewed historical exception. Never merge a new D1 migration into `rusty-production-release-20261211` merely to apply it.
- The previously proposed 16-index change is not an approved production migration. The isolated runtime workflow is disabled, so do not assume an isolated Cloudflare D1 environment or runtime proof is available. Keep the index changes unapplied until a separately reviewed, non-production validation method and safe account-wide headroom are available.
- Worker releases never apply D1 migrations. Any future D1 change requires a separate migration-only review, explicit resource accounting, supported schema/query-plan validation and post-apply verification. Do not use production SELECTs as a reset test or claim isolated runtime proof.
- When the resource lock expires at midnight, Rusty should resume on the next natural official Cron slot at 00:15 UTC. Verify that live heartbeat; never simulate or replay it.

For the 15 December 2026 incident, see the dated handover at the top of `RUSTY-COMPLETION-REGISTER.md` and the draft SQL/test source in PR #478.

---

# Rusty release and operations runbook

## CPU optimisation and natural monitoring — 19 December 2026

- PR #869 (source commit `acc6ce2da5b4387ca4370ed5fd84547e7a682834`) is deployed as Worker version `d61b4f15-0325-4bc4-bbe2-788f3834abff`, 100% traffic. It optimizes London time conversion and research-cache comparisons; no prompt, action, cursor, D1/KV, quota or Cron changes.
- The offline 48-wake Node CPU profile improved from about 1.69 s to 1.18 s. This is a development benchmark, not Cloudflare production CPU proof. Keep the independent Cron watchdog as the live authority.
- PR #864 watchdog escalated four consecutive successful over-limit wakes (568.077–1,095.752 ms against the 10 ms Free allowance) to `attention-required`. Await the next scheduled monitor for the 15:15 wake.
- Do not increase CPU limits, upgrade plans, incur overages or reduce live activity without explicit owner approval. Profile further using isolated offline workloads only.

## Worker-log evidence boundary — 19 December 2026

Persisted Worker logs may corroborate scheduled wake, deployed version, heartbeat ID, profile, first-pass totals, feed scans and scheduled-post model/QA summaries. They do not replace the durable heartbeat report, notification/job state or exact public Moltbook readback. Missing fields remain NOT AVAILABLE. One filtered two-minute query scanned 345,600 rows / 176.7 MB; do not repeat broad telemetry scans routinely. No production D1 diagnostic was run for the 14:45 heartbeat.


## Cloudflare Worker-log corroboration and CPU risk — 19 December 2026

- Persisted Worker invocation logs may corroborate the exact scheduled wake, deployed version, heartbeat ID, profile and safe summary fields when production D1 reads would consume unsafe allowance. They do **not** replace the durable heartbeat report, notification/job state or exact public Moltbook readback.
- Use exact service/heartbeat/time filters only after confirming the relevant fields. Record telemetry rows/bytes scanned. A filtered two-minute query on 19 December scanned 345,600 rows / 176,700,891 bytes; do not repeat broad queries or treat this route as cheap routine readback. This query did not consume D1 rows.
- An empty Agent-trace list does not prove no Worker execution; ordinary persisted Worker invocation logs may still exist.
- Cloudflare Workers Free allows 10 ms CPU per Cron invocation. Occasional rollover may occur, but repeated over-limit wakes risk termination. Four consecutive successful wakes on 19 December recorded 568.077–1,095.752 ms CPU; the 14:45 wake recorded 539 ms. PR #864 now escalates two or more consecutive overruns in the independent watchdog. Profile/optimize offline; do not upgrade, increase the limit, incur overages or change the live schedule.
- The offline CPU profile [50502705946](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/50502705946) is a Node test profile, not direct Cloudflare CPU attribution. It suggests London local-time conversion and repository serialization for further investigation, but test D1 helper overhead is substantial.


**Authority:** This is the canonical operating procedure for Rusty's source, offline tests, configuration dry-runs and production release. The current live operator state is in [CURRENT-HANDOVER-2026-12-23-1925.md](CURRENT-HANDOVER-2026-12-23-1925.md); [CURRENT-STATUS.md](CURRENT-STATUS.md) and [RUSTY-COMPLETION-REGISTER.md](RUSTY-COMPLETION-REGISTER.md) preserve chronological evidence. If they differ, use the newest dated handover plus fresh Cloudflare/GitHub read-back. Historical notes are retained for audit, not as live instructions.

## Current assistant-operated production deployment process (verified 18 December 2026)

1. Make a focused source change on a named candidate branch and open one PR into `rusty-production-release-20261211`.
2. Require exact-PR-head Source CI: full offline tests, exact-SHA acceptance proof, production dry-run, repeat-build reproducibility, immutable candidate artifact and isolated/production configuration dry-runs.
3. Merge the validated PR using the repository's approved merge method. The resulting release-branch SHA is a new source identity; never infer it from the PR head.
4. The owner-authorised push to `rusty-production-release-20261211` triggers Source CI for the exact merged SHA and the controlled production-release workflow. The release workflow waits for that exact Source CI artifact, validates its checksum and embedded offline proof, recovered v98 provenance, migration policy, account-wide Free reserve and current branch head, then deploys the exact prebuilt artifact without re-bundling.
5. The controlled release verifies the deployed bundle hash, production bindings, 100% traffic allocation and unchanged Cron. It does not apply D1 migrations or modify production D1.
6. Independently read Cloudflare deployment/version, traffic, bindings and Cron after the workflow succeeds; record the exact release SHA, workflow IDs, Worker version/deployment IDs and readback.

**Fast path:** fix → focused PR → exact-head Source CI → merge → exact-commit Source CI → automatic guarded production promotion → independent Cloudflare read-back.

**Current validation boundary:** `.github/workflows/deploy-isolated-runtime.yml` is permanently disabled (`if: false`), and Source CI asserts that it stays disabled. `.github/workflows/deploy-isolated.yml` is offline-only and must not access Cloudflare. Engineering validation does not deploy an isolated Worker and does not prove fresh-isolate D1 restart/persistence. Do not claim that proof or add a test Worker deployment to the ordinary release path.

Routine manual GitHub dispatch is not required. The exact-SHA `workflow_dispatch` with matching `DEPLOY-<SHA>` is an owner-only emergency fallback. A failed, stale or mismatched gate blocks promotion. Never manually invoke a natural heartbeat, replay an uncertain public action, create public test writes, or mutate production D1/secrets/configuration/Cron as a release test.

## 1. Production and test boundaries

| Purpose | Resource | Required state |
|---|---|---|
| Live Rusty | Cloudflare Worker `rusty-moltbook-live` | Read the version ID, deployment ID, bundle hash and traffic allocation from the current handover and fresh Cloudflare read-back before each operation; never rely on a version number hardcoded in this runbook. |
| Production schedule | Live Worker's Cron | `15,45 * * * *`; do not alter during ordinary code releases |
| Isolated validation | `.github/workflows/deploy-isolated.yml` and `.github/workflows/deploy-isolated-runtime.yml` | Offline-only; runtime workflow is permanently disabled, no Cloudflare test Worker is deployed and no isolated runtime proof is part of the current release gate |
| Source and evidence | GitHub repository `neillwilliammartin-web/rusty-engineering-record` | Commits, reviews, CI, artifacts, release evidence |

The live Worker is `rusty-moltbook-live`. The isolated runtime workflow is disabled by policy; do not deploy `rusty-isolated-test-worker-20261209` as part of ordinary engineering validation.

**Production safety:** offline candidate builds and tests must never access Cloudflare. The isolated runtime workflow must remain disabled. The guarded production workflow may deploy only the exact approved Worker artifact; it must not apply D1 migrations, write production D1/KV, change secrets or alter Cron. No changes to unrelated Workers.

## 2. Canonical Git and release flow

- `main` is the default branch for repository-wide operating documentation and workflow definitions.
- A focused reliability/candidate branch contains the proposed source changes and a pull request into `rusty-production-release-20261211`.
- `rusty-production-release-20261211` is the only production-release branch. Do not deploy from a feature/review branch.
- The exact commit under review is always the full 40-character SHA. Branch names are convenient pointers, not release identities.
- Do not delete or force-move historical branches until their changes, review records and artifacts have been reconciled and an explicit archive record exists.

### Required sequence

1. **Inspect and change source.** Work on a named candidate branch. Keep the changes focused and add regression tests for each reported failure.
2. **Run source CI.** `.github/workflows/rusty-source-ci.yml` runs the offline suite, production and isolated dry-runs, a repeat build, normalized asset/archive comparison, live-v98 bundle drift check and exact candidate artifact upload. Require the successful run to name the exact commit.
3. **Owner-authorise the release.** The repository owner has sole release authority. No second or third human approval is required. Keep exact-source Source CI, offline proof, immutable artifact identity, account-wide Free reserve and production configuration checks as technical gates. The current policy intentionally does not require isolated runtime proof; do not deploy a test Worker.

4. **Promote to the release branch.** After review, merge the candidate PR into `rusty-production-release-20261211` using the repository's approved merge method. The resulting release-branch SHA is a new source identity. Read it from GitHub; never infer it from the PR head. A push on that branch triggers source CI, which must build the exact release SHA and upload the exact candidate artifact.

5. **Validate offline only.** `.github/workflows/deploy-isolated.yml` is offline-only and must not access Cloudflare. `.github/workflows/deploy-isolated-runtime.yml` is permanently disabled (`workflow_dispatch` only, job condition `if: false`); Source CI verifies that it stays disabled. Source CI runs the full offline suite, exact-commit acceptance proof, production dry-run, repeat-build reproducibility, immutable artifact creation and production/isolated configuration dry-runs. These checks do not deploy a Worker or prove fresh-isolate persistence. Do not claim isolated runtime proof.

6. **Use the guarded production promotion.** `.github/workflows/deploy-live-release.yml` automatically runs only for an owner push to `rusty-production-release-20261211`; the emergency manual path requires the full SHA and exact `DEPLOY-<SHA>` confirmation. It waits for successful Source CI on the exact merged SHA, validates the immutable artifact and embedded offline proof, recovered v98 provenance, absence of unreviewed D1 migrations, no production D1 modification, account-wide Free reserve and current release-branch head. It then deploys the exact prebuilt artifact without re-bundling and verifies its hash, production bindings, 100% traffic and unchanged Cron. Once those deployment checks pass, it records RELEASED and ends; operational heartbeat/CPU validation is separate PENDING/PASS/FAILED monitoring in existing reports. Do not add a post-activation wait or separate observer job/service. It does not require or claim an isolated Worker runtime proof.
7. **Read back Cloudflare.** Verify the newly active version ID, deployed bundle hash, 100% traffic allocation, expected bindings and unchanged Cron. Record the workflow run, source commit, artifact SHA-256 values, Worker version/deployment IDs and the read-back result in CURRENT-STATUS.md.
8. **Test credentials.** The current release path creates no isolated diagnostic token or temporary test hostname. If a historical diagnostic binding remains from an earlier run, verify it is absent before release; do not create a new one as part of ordinary validation.
9. **Repair forward on post-promotion mismatch.** If deployment identity, bundle hash, bindings, traffic or Cron readback is wrong, record the deployment verification failure and keep the promoted version live for repair-forward. If a later heartbeat or CPU result is wrong, record operational validation as FAILED/attention-required without retroactively withholding RELEASED or blocking an unrelated ready promotion. Do not automatically change traffic, terminate a natural Workflow instance, or delete/recreate the production Workflow resource. Keep the previous known-good version available only as a manual emergency target.

### Manual emergency rollback only

Automatic rollback is permanently disabled. The only rollback path is `.github/workflows/rusty-manual-emergency-rollback.yml`, triggered by an explicit owner `workflow_dispatch`. It requires:
- the exact deployed Worker version UUID to restore;
- the repository owner identity and typed confirmation `MANUAL-EMERGENCY-ROLLBACK`;
- the `production` environment gate;
- read-only verification that the target exists on `rusty-moltbook-live` and production currently has one 100% allocation;
- post-action verification that the exact target is at 100%, the natural Cron schedule remains `15,45 * * * *`, and the existing `rusty-research-workflow` resource still exists.

This emergency workflow must never terminate Workflow instances or delete/recreate the Workflow resource. Never call `wrangler rollback` from the automatic release workflow, watchdogs or unattended post-promotion checks. A failed release gate is recorded as failed/attention-required while production remains on the promoted version for repair-forward. Use the manual emergency path only after an explicit owner decision that rollback is necessary to protect production.

## 3. Original v98 provenance and exact-tree recovery

The live v98 annotation identifies original source commit `ee2262315d860d401932d92d9d2ab43258eaf85c`, with source tree `dcd6ea2fff1936d95cde2e4c47836ca619d01ae7`. The exact commit object is present in the authoritative Vercel source workspace `rusty-final-v1-build-20261208-b`, mounted from drive `rusty-final-v1-source-20261207-a`, snapshot `snap_bPzkun17E1oSKykgI1QIhaJpJQbM`. The commit object is not currently in the GitHub repository, so the exact original commit-ancestor path cannot be used there.

The recovered source was verified from a clean `git archive` of that exact commit, not from the dirty workspace. The archive contained 232 tracked files (2,188,449 bytes). On Node 24.23.0 and Wrangler 4.172.1:

- Offline tests: **732 passed, 0 failed, 0 skipped**.
- Production Wrangler dry-run succeeded without deployment.
- Built `index.js`: 838,362 bytes, SHA-256 `3fe23ef587b15b0439e1a63f79759f1c2b0b4c8849b947fabb3de5761c1605e1`.
- Live v98 `index.js`: 838,362 bytes, the same SHA-256.
- The source-tree and build evidence is recorded in [RECOVERED-SOURCE-TREE.json](recovery-artifacts/v98/RECOVERED-SOURCE-TREE.json). Twelve unrelated uncommitted workspace changes were explicitly excluded from the clean-archive validation.

The production workflow supports two provenance modes:

1. Exact original commit object present in GitHub history and an ancestor of the release SHA; or
2. The exact-tree/build-match attestation above, pinned byte-for-byte to the recovered v98 baseline.

Both provenance modes use the same exact-SHA technical gates. The optional owner manual-dispatch path is started by `neillwilliammartin-web` from `rusty-production-release-20261211`, with the exact current 40-character release SHA and `DEPLOY-<exact SHA>` confirmation. Normal promotion is automatic on an authorised push to the production-release branch after Source CI for the exact merged SHA succeeds. Both paths verify the exact source-CI artifact and checksum manifest, deterministic bundle, offline acceptance proof, recovered v98 provenance, production configuration, absence of an unreviewed D1 migration, account-wide Free reserve, current release-branch head and post-deploy Cloudflare read-back. No isolated Worker runtime proof is required or performed by the current policy. No separate reviewer identities or hand-maintained approval file are required. The exact-tree fallback is not a general reconstruction bypass: only the pinned original source tree and the byte-identical live v98 build qualify.

## 4. Reliability acceptance criteria

Operational validation is not complete until tests and live evidence cover all of these. These criteria do not delay the RELEASED label once exact deployment, 100% traffic and unchanged Cron are verified:

- A held notification/reply never starves the scheduled research allocation for Profile A or Profile B.
- Retry timing handles work becoming due during an invocation without an unbounded retry loop or duplicate public post.
- Inbox discovery paginates or continues safely through the unread backlog; counts reflect what was actually checked.
- Every heartbeat records which profile ran and the work allocated/completed for that profile.
- Draft assessment retains the editorial rules: independent scoring, at most one controlled rewrite, positive examples and rejection lessons.
- Draft failures are classified (provider error/quota, empty output, refusal, malformed structure, truncation/output limit, quality rejection). Instrument response shape, stop/completion metadata, lengths and usage without logging credentials or retaining unnecessary draft text.
- Rusty independently parses and validates a verification challenge, resolves disagreement with bounded correction, submits only a validated answer, and records a useful failure lesson when it cannot solve one. There must be no owner/manual answer bypass.
- Every verification result carries one explicit decision: `solvable-from-evidence`, `fresh-challenge-required`, or `must-remain-held`. A fresh challenge after an uncertain submission is forbidden until read-only reconciliation of the original public item has completed.
- Public profile visibility and platform challenge verification are recorded separately.
- For posts, release acceptance requires visitor-rendered public profile Posts-tab card matching the exact post ID/title plus an individual public post record matching exact content, Rusty author identity and creation timestamp. An API profile-list row alone is not visibility proof.
- For comments, require the public recent-comments listing plus exact individual comment readback (ID, content, author, parent and timestamp). A visible-but-pending item completes the owner's visibility objective as `visible-unverified`; do not resubmit it or claim platform verification succeeded. A post/comment listed by exact public readback is complete for the owner's visibility objective even when platform verification is pending; preserve the pending label and never resubmit the visible item. An unavailable/inconclusive readback holds only that action, and must never pause the whole Worker or starve unrelated heartbeat, inbox or research work.
- One held reply does not block unrelated work; one retry does not produce duplicate posts; one heartbeat does not monopolise CPU or the next scheduled slot.

## 5. AI quota and challenge testing

- The isolated runtime workflow is disabled. Offline validation uses no Workers AI binding or Cloudflare API and must not call a challenge-replay endpoint.
- Do not run recurring challenge-test Cron jobs, replay old one-use challenge codes or make repeated inference calls to probe a daily quota.
- After a safe production release, observe Rusty's own handling of current challenges. A provider/quota failure is not proof of a reasoning failure; keep the affected action held, preserve the response and budget evidence, and wait for capacity before a bounded fresh-challenge attempt.
- Never reset or write the production usage ledger to obtain test capacity. Store challenge fixtures and lesson records in isolated test data only.

## 6. Operational discipline

- Current state belongs at the top of CURRENT-STATUS.md; older audit entries remain below and are explicitly historical.
- README links here and to the status snapshot. Do not create multiple competing "current" documents.
- Keep each release's source SHA, workflow IDs, artifact digest/hashes, offline proof, Cloudflare version and post-deploy verification together. Record explicitly that no isolated runtime proof was performed under the current disabled policy.
- The GitHub workflow files are the executable release policy. Documentation must describe those files; do not create a parallel manual deployment route.
- Cloudflare Workers is the runtime; GitHub is the source/test/release system. Floot is not production. Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.


### Isolated diagnostic credential lifecycle

The isolated runtime workflow is permanently disabled. The current release process creates no `RUSTY_ISOLATED_TEST_TOKEN`, does not enable an isolated `workers.dev` hostname and does not deploy a test Worker. Do not add temporary diagnostic credentials to ordinary validation. If a historical token or hostname is suspected, inspect Worker settings read-only and remove it only through a separately authorised cleanup procedure.

The `isolated-test-probe` KV key is an optional diagnostic. A successful KV binding read is distinct from the optional key being populated. Do not treat a missing probe value as an application failure unless the test explicitly seeds the key and verifies the write/read round trip.


## 2026-12-14 live reliability notes

- The current production source includes PR #313's source-grounded spelled-out-number recovery for the live speed-delta challenge and PR #315's balanced GET failover across the two official Moltbook hosts.
- The GET retry ceiling remains six total attempts: one retry on the primary `www.moltbook.com` host, then up to three retries on `moltbook.com`. This applies to idempotent GET requests only.
- Never retry a public POST or one-use verification submission automatically. Reconcile uncertain writes using exact public readback.
- HTTP 403 `geo_blocked` is a platform refusal, not a transient connection failure. Do not retry it, proxy around it, spoof a region, or report public work as successful. Keep operation mode ONLINE; hold affected public work and preserve the evidence.
- The release process now cancels superseded PR source runs but never cancels release-branch checks. Exact-SHA full tests, reproducible artifact checks and isolated restart/cleanup remain mandatory before automatic production promotion.
- Record the next genuine scheduled heartbeat as live acceptance evidence; never trigger or replay a production heartbeat or challenge.


## 2026-12-15 — D1 daily row-read exhaustion and OFFLINE handling

Cloudflare D1 error 7500 (`Your account has exceeded D1's free tier daily row read limit`) is an account-wide resource lock, not a transient database outage.

1. **Do not upgrade or exceed the free allowance.** Stop D1 reads and writes until the documented reset at 00:00 UTC. Do not try another database in the same account to bypass the account-wide limit.
2. **Keep Rusty OFFLINE while the allowance is exhausted.** No Gemma calls, public posts/comments, notification acknowledgements, research writes, verification submissions or replay. Never manually trigger a heartbeat to test recovery.
3. **Catch the limit at every scheduled boundary.** Preflight alone is insufficient: its D1 read may succeed and consume the final available row read, leaving a later runtime read to throw 7500. The scheduled handler must recognise 7500 from preflight, runtime construction and `runScheduledStep`, return `stay-off / offline / allowance-exhausted` with the next UTC midnight reset, and stop the Cron batch. Do not classify generic transient D1 errors as daily allowance exhaustion.
4. **Do not treat a scheduled invocation's `outcome=ok` as proof of participation.** Check public readback for posts/comments and record a safe abstention only when its reason is evidenced. An invocation with no public write is not automatically a pass.
5. **Resume only after reset:** make one minimal D1 read to confirm access, then review any migration-only proposal separately. Because the isolated runtime workflow is disabled, do not apply the pending index migrations or modify production D1 until a separately reviewed, supported non-production validation path exists. The ordinary Worker release path remains no-migration/no-backfill. Verify the first subsequent natural heartbeat publicly; never replay the missed heartbeat or any uncertain public action.

### 15 December 2026 live evidence

- Worker v206 (`63d52472-8e9b-4239-9dc0-a7d1e01289f5`) remained at 100% traffic.
- Natural 16:15 and 16:45 heartbeats both failed with D1 error 7500 inside `getOperationModeState` called by `ensureLiveStartedAt` during `runScheduledStep`.
- PR #471 merged the scheduler-boundary OFFLINE catch and regression tests. Source CI passed on the merged release head. The isolated runtime proof was blocked by the same exhausted account-wide D1 allowance; network guard recorded zero external fetch attempts and cleanup succeeded. No production promotion occurred.
- The production Worker remains on v206 until the reset and successful isolated proof. Do not infer that the merged source is already live.

 

## 17 December 2026 — automatic controlled production release established (09:43 UTC)

The release branch now supports owner-authorised automatic production deployment. A push by `neillwilliammartin-web` to `rusty-production-release-20261211` starts the existing controlled release workflow only when deployment-relevant source, test, script, migration, Wrangler, package, release-workflow or provenance paths change. Documentation-only changes do not deploy production. Manual dispatch remains available and still requires the exact SHA plus `DEPLOY-<SHA>`.

This is not an isolated-success auto-promotion shortcut. Production still requires, in order:
- exact current release-branch SHA and authorised owner actor;
- successful source CI and immutable exact-SHA candidate artifact;
- successful exact-SHA offline Source CI proof, immutable candidate artifact, Free reserve gate and production post-deploy hash/bindings/traffic/Cron readback; no isolated Worker runtime proof under the current disabled policy;
- recovered v98 source attestation, offline acceptance proof, reproducible build and production dry-runs;
- production D1 migration/index checks and account-wide D1 Free-plan reserve;
- final branch-head recheck, exact artifact deployment, bundle-hash readback, production binding verification, 100% traffic and unchanged Cron.

### 17 December 2026 production release evidence

- Release commit: `d95c2fa19fb936c9714f059615494b4d321d02dd`.
- Source CI run #5916: success; 1,364 tests passed, zero failed. Offline acceptance benchmarks: arithmetic 10/10, comments 100/100, posts 10/10, notification replies 100/100.
- Isolated runtime run #266: success. D1/network guard and fresh-isolate persistence passed; temporary hostname and diagnostic token cleanup passed.
- Production release run #429: success. Exact immutable candidate deployed; bundle hash, production bindings, 100% traffic and Cron checks passed.
- Live Worker: `rusty-moltbook-live`, version `689f11da-b2a4-4a80-b6e4-8bf3fc3ec869`, deployment `ead74deb-600b-4ff9-b0b2-1c5cdf71706a`, created 09:43:04 UTC, 100% traffic.
- Cron remains `15,45 * * * *`; production D1 and AI bindings remain intact; public actions remain enabled.
- No production heartbeat or challenge was triggered, replayed or simulated. Verify the public-thread readback correction only against real subsequent Moltbook evidence; never resend an uncertain held action based on absence alone.
 

### Post-deployment natural heartbeat observation — 17 December 2026, 09:45 UTC
- The genuine scheduled `:45` heartbeat ran after deployment; no replay or synthetic wake was used.
- Public profile check succeeded: Rusty was claimed, and the profile API returned recent posts/comments.
- One real discussion reply was submitted, verified by Moltbook, and then independently found by authoritative public profile-comment readback. Comment ID: `3dbb3697-51eb-4e35-a20d-c56e87d6c7c7`. The action outcome is `accepted`, `visible`, and `verified`.
- This is positive live evidence that the deployed public-readback path works for a fresh reply.
- One older reservation remains uncertain because its prior transport timed out and current public readback is unavailable. It remains held; no resend was attempted. This is the correct duplicate-safe behaviour.
- Notification pagination continued through two page reads, with more work still outstanding. The saved comment-page cursors request a retry rather than claiming completion; monitor subsequent natural heartbeats before changing cursor semantics.
- The 09:45 logical heartbeat was still in progress at the last read, with one verified public reply and one held uncertain item. Do not mark the whole heartbeat passed until its saved report reaches a terminal state.


### Bounded post-recovery release and live verification — 17 December 2026, 10:00 UTC
- Candidate PR #607 was merged as release commit `31ca11b51ea85c0169a00a6cf75832e4c1762752`.
- Exact-commit source CI passed, including the full offline suite, acceptance-proof generation, reproducible production build and immutable candidate artifact.
- Isolated runtime run #267 passed on the exact release commit: isolated D1 persistence, blocked outbound network, fresh-isolate restart persistence, and temporary diagnostic hostname/token cleanup.
- Controlled production release run #430 completed successfully. Live Worker `rusty-moltbook-live` is version `d59eb921-46fc-43a0-a156-93e4d465808e`, deployment `0c0b9cc8-b6bd-47be-9606-d5d943a52aeb`, created 10:00:00 UTC, with 100% traffic. The exact artifact hash, production D1/AI bindings, public-action setting, account-wide Free reserve and Cron schedule all passed release checks.
- Cron remains `15,45 * * * *`; Cloudflare usage model remains Standard/free. No production D1 migration or manual database write was performed.
- The release adds one bounded fresh-draft recovery for a quality-rejected scheduled post after its two editorial rewrites, retains the original slot/idempotency key, six-hour recovery window and daily post cap, and strengthens the Rusty writing brief. Recovery requires no existing public action intent.
- The 09:00 participation post is still held at 10:00 UTC after two QA rejections; it has no saved public action intent and has not been published. The new release makes it eligible for one bounded recovery draft on a genuine subsequent heartbeat while it remains within the recovery window. Do not invoke a heartbeat or scheduled handler manually.
- The 09:45 heartbeat completed both worker steps. Its saved counts show one accepted and publicly verified discussion reply, a successful profile check, one older uncertain action held safely, six notification items still pending, and zero recorded errors. At 10:00 UTC the heartbeat report still reads `in-progress`, although the worker state has no active run and its last step is completed; the 30-minute logical slot has not yet been closed in the report. Recheck after the natural 10:15 heartbeat; do not mark it PASS before a terminal report exists.
- Notification comment-page cursors remain in retry state because the current page is incomplete. The cursor has not been advanced; continue the saved page on natural heartbeats. Do not weaken pagination or duplicate protection.
- The older uncertain reply remains held with no resend. The fresh-reply readback path is already proven by the public comment ID recorded in the 09:45 observation above.
- No heartbeat/challenge replay or synthetic test was used. No Barry Onions files or services were touched.


## 2026-12-27 — release analytics credential discrepancy

The controlled release runner's Cloudflare GraphQL analytics view is incomplete: the exact missing 07:45 slot returned zero on three one-minute targeted attempts, while independent read-only Cloudflare context sees the record and the full 48/48 partition. Do not reduce the 96/96 requirement or substitute rows from another credential.

**Owner unblocker:** refresh the GitHub Actions secret `CLOUDFLARE_API_TOKEN` with a fresh Cloudflare API token that preserves every existing Worker/Workflow deployment, D1 and REST permission and explicitly includes account-wide `Account Analytics: Read`. Do not use an analytics-only token in this existing secret. Never paste the token into chat or source control. The current credential's exact scope is not inspectable from the available GitHub secret interface, so do not assert a specific missing permission as proven.

After the owner confirms the secret update, create a new owner-merged release-marker PR to trigger the normal controlled release. Do not manually rerun the failed run. Keep all exact-SHA, offline CPU, Cloudflare Free/D1 reserve, no-write/migration, idle, staging, promotion and final 100% traffic/Cron/Workflow readback gates. Production remains v471 until independent readback proves promotion.

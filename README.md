# Current handover pointer — 2027-01-01T01:33:00Z

Latest operational checkpoint: [CURRENT-HANDOVER-2027-01-01-0133.md](CURRENT-HANDOVER-2027-01-01-0133.md). Sole open candidate PR #1675 is draft/unmerged at exact head `dbcfb72c435988d2067659f695aed40aa45645fd`; all five exact-head checks pass, including Source CI 3,054/3,054. The checkpoint adds the ordinary-comment AI budget-lane mapping, read-only D1-to-DO community seed adapter and offline DO notification inbox/cursor proof, while keeping all live stale-D1/DO/AI/resource/public-acceptance gates explicit.

The 01:32Z checkpoint is superseded for the current work list and additional offline proofs.

---

# Current handover pointer — 2027-01-01T01:32:00Z

Latest operational checkpoint: [CURRENT-HANDOVER-2027-01-01-0132.md](CURRENT-HANDOVER-2027-01-01-0132.md). Sole open candidate PR #1675 is draft/unmerged at exact head `dbcfb72c435988d2067659f695aed40aa45645fd`; all five exact-head checks pass, including Source CI 3,054/3,054. The candidate includes a real, offline-tested ordinary-comment producer for fresh global-feed posts, plus a DO state-machine-backed notification inbox persistence and atomic cursor integration test. Full stale-D1/DO/AI/resource gates and rendered public acceptance remain blockers.

The 01:25Z checkpoint is superseded for current work completion and exact candidate SHA.

---
# Current handover pointer — 2027-01-01T01:31:20Z

Latest operational checkpoint: [CURRENT-HANDOVER-2027-01-01-0131.md](CURRENT-HANDOVER-2027-01-01-0131.md). Sole open candidate PR #1675 is draft/unmerged at exact head `dbcfb72c435988d2067659f695aed40aa45645fd`; all five exact-head workflows pass. The normal-D1 global-feed ordinary-comment producer, deterministic job lifecycle, candidate replay reconciliation and D1 history/skip-state updates are implemented and offline-tested. Ordinary-comment source GETs are skipped when the shared daily cap or profile pacing already blocks the action. Saved-report protection and 48-slot Workflow/PostHog accounting also pass. Stale-D1/DO/AI/resource release blockers remain.

The prior 2027-01-01 01:25Z checkpoint is superseded.

---
# Current handover pointer — 2027-01-01T01:25:00Z

Latest operational checkpoint: [CURRENT-HANDOVER-2027-01-01-0125.md](CURRENT-HANDOVER-2027-01-01-0125.md). Sole open candidate PR #1675 is draft/unmerged at exact head `002a4038f0c58ed3c285d8bb8fb0ceb9ee3adfc8`; all five exact-head checks pass, including Source CI 3,050/3,050. The candidate now has a real, offline-tested ordinary-comment producer for fresh global-feed posts, while submolt/community posts remain thread-participation. Full stale-D1/DO/AI/resource gates and rendered public acceptance remain blockers.

The 01:12Z checkpoint is superseded for current work completion and exact candidate SHA.

---
# Current handover pointer — 2027-01-01T01:12:01Z

Latest operational checkpoint: [CURRENT-HANDOVER-2027-01-01-0112.md](CURRENT-HANDOVER-2027-01-01-0112.md). Sole open candidate PR #1675 is draft/unmerged at exact head `cdeae3a1454f1e8977044695873165c4fbc9ecc4`; all five exact-head checks pass, including Source CI 3,046/3,046. Full-instance report preservation, 48-slot actual entrypoint/PostHog accounting, 2,208-step worst-case/mixed-path accounting and settlement identity replay are now covered by offline regressions. Stale-D1/DO/AI/resource release blockers remain.

The prior 2027-01-01 01:05Z checkpoint is superseded for work completion and exact candidate SHA.

---
# Current handover pointer — 2027-01-01T01:05:27Z

Latest operational checkpoint: [CURRENT-HANDOVER-2027-01-01-0105.md](CURRENT-HANDOVER-2027-01-01-0105.md). The sole open candidate is PR #1675, draft/unmerged, exact head `786fc07ebc9c221760aee174c8f568378184301a`. Exact-head CI is 5/5 passed; this does not prove live Moltbook acceptance or production readiness. Full-instance late-failure regression and the stale-D1/DO/AI/resource gates remain open.

The prior 2026-12-31 09:36Z zero-open-PR checkpoint is historical and superseded for current candidate status.

---
# Current handover pointer — 2026-12-31T09:36:00Z UTC

Latest operational checkpoint: [CURRENT-HANDOVER-2026-12-31-0936.md](CURRENT-HANDOVER-2026-12-31-0936.md). PRs #1668, #1670 and #1672 are merged; the production release branch is at `84e9c9de8041a45dc81d41e65ebcdeef0fb1793f`. Production Worker version `ed286880-b8d2-4d7a-8f2b-93a936b0f16a` is deployed at 100% traffic from 09:31:05.784909Z; natural heartbeat acceptance remains a separate check.

Workspace housekeeping at 09:36Z: zero open PRs; three verified exact-SHA recycle-bin snapshots recorded in `RECYCLE-BIN.md`. Original branch refs remain unchanged. No runtime or production change was made during housekeeping.

---
# Current handover pointer — 2026-12-31T09:06:04.750Z UTC

Latest operational checkpoint: [CURRENT-HANDOVER-2026-12-31-0906.md](CURRENT-HANDOVER-2026-12-31-0906.md). PR #1668 is merged and validated at the source/test level; its controlled release failed because the verifier misclassified the exact 05:15 safe pre-Workflow D1 deferral. PR #1669 is the sole open candidate fixing that exact evidence gap.

**Release status:** production Worker version `d9035d8e-8cb4-4d2d-844d-a649979ecad5` remains live at 100%; no deployment of PR #1668 or #1669 has occurred. The 05:15 stale-snapshot guard remains fail-closed. PR #1669 must pass all exact-head checks and the normal controlled release gate before deployment.

---

# Gemma and handoff archive SHA audit — 2026-12-27T21:52:14Z UTC

Eight older archive records were independently re-read through GitHub after extracting each exact source branch, expected SHA and archive ref from its legacy-format register entry. **8/8 source refs and 8/8 archive refs matched the recorded exact SHA**:

| Original branch | Exact SHA | Archive ref | Result |
|---|---|---|---|
| `fix/rusty-gemma-force-direction-preflight-20261215` | `80bd3cb5238255b173eeee44016b8b1030aeef70` | `archive/recycle-bin/2026-12/branch-fix-rusty-gemma-force-direction-preflight-20261215-80bd3cb5` | PASS |
| `fix/rusty-gemma-native-input-research-recovery-20261215` | `0148d3961db497fc55cebe024509d340d2e8ca63` | `archive/recycle-bin/2026-12/branch-fix-rusty-gemma-native-input-research-recovery-20261215-0148d396` | PASS |
| `fix/rusty-gemma-preserve-daily-neuron-cap-20261215` | `b8bb32942de2055a3bed5651a3106d39fc028a47` | `archive/recycle-bin/2026-12/branch-fix-rusty-gemma-preserve-daily-neuron-cap-20261215-b8bb3294` | PASS |
| `fix/rusty-gemma-score-20261216` | `47f5ee9b8742c4e76f4ba45d609adbbe0296fa8b` | `archive/recycle-bin/2026-12/branch-fix-rusty-gemma-score-20261216-47f5ee9b` | PASS |
| `fix/rusty-half-point-draft-score-20261216` | `de6cf2993dc3ad15734b86e9e0c71f80f8f9b388` | `archive/recycle-bin/2026-12/branch-fix-rusty-half-point-draft-score-20261216-de6cf299` | PASS |
| `fix/rusty-handoff-final-validation-rebased-20261216` | `1a790a7bbf597618ccf74f481a080b82bf1e1d98` | `archive/recycle-bin/2026-12/branch-fix-rusty-handoff-final-validation-rebased-20261216-1a790a7b` | PASS |
| `fix/rusty-handoff-isolated-job-proof-20261216` | `27055bd39c2088c0e5a8cb8049539f976a1b1813` | `archive/recycle-bin/2026-12/branch-fix-rusty-handoff-isolated-job-proof-20261216-27055bd3` | PASS |
| `fix/rusty-handoff-parity-release-retry-20261216` | `5f44590c2aeca85552865ed3112623c4d7e563bf` | `archive/recycle-bin/2026-12/branch-fix-rusty-handoff-parity-release-retry-20261216-5f44590c` | PASS |

No new archive refs were created in this pass; all eight are existing snapshots and their original branches remain unchanged. This adds eight exact readbacks to the incremental audit, not a claim that every recycle-bin SHA has been re-read. Current protected-original count remains **9**; PR #1503 remains the sole open draft candidate held for the midnight D1 gate. No delete, move, force-update, rewrite, deployment or public Moltbook action.

---

# Current protected-original inventory — 2026-12-27T21:51:24.879Z

The current protected/unarchived total is **9 original branches**. The eight CPU/readback/profile branches listed in the preceding 21:48:49Z correction remain protected. Add `fix/rusty-consolidated-recovery-20261227` at `1caa88be780a97162c29714631a39c8f51cb6418`: its live ref exactly matches this SHA; it is 3 commits ahead of merged PR #1456 head `4d64bd315a159fadead8a04d653ad04a9f34772c` and the unique tail includes the Gemma-model research-cycle test fixture. It is 73 commits ahead of the PR #1503 candidate's ancestry comparison (candidate is 243 commits ahead, branch retains 73 commits not contained); preserve the original until the tail is reviewed or merged. Its existing archive snapshot covers only the merged PR head, not this live tail.

**All 9 current protected refs have live exact-SHA readback:**
- `fix/cloudflare-cpu-history-24h-chunks-20261227` — `2c0dfc63f16ca91a6c158e760c0d2d3b12d60fd1`
- `fix/cloudflare-cron-cpu-window-partition-20261227-v2` — `318da41ff5bd262fd61d1ea854501494ae8a4b37`
- `fix/cloudflare-cron-cpu-window-partition-current-20261227` — `fb5277327f1cd4b4919fdee985d430fd2fda3fcf`
- `fix/cloudflare-cron-cpu-window-partition-retry-20261227` — `6f8c32e1523ae40fcd7231b5aa83d2acbef4c5dc`
- `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` — `70c14dd0a554adba2af7364570ea7e60f085a48c`
- `fix/post-readback-reserve-and-post-diversity-20261227` — `c5fbb7b4fb97047aa5404aa22a7633005d29c80e`
- `fix/exact-cron-observability-window-20261227` — `bbdaf883881ab8a790d99e1d748eeb42417b39ba`
- `fix/profile-b-deferred-discovery-status-20261227-r2` — `0f265dc6909168000d7cf9973105a1962354897b`
- `fix/rusty-consolidated-recovery-20261227` — `1caa88be780a97162c29714631a39c8f51cb6418`

The two previously questioned branches, `fix/profile-a-research-candidate-checkpoint-20261227` and `release/marker-trigger-pr1499-pr1500-20261227`, each still point exactly to their existing archive snapshot SHA (2/2); no unique live tail exists. They are retained as original refs but are not counted as protected/unarchived. The two credential-investigation branches likewise have archive snapshots and originals retained.

This current list supersedes earlier seven- and eight-branch counts. Do not archive these nine until unique work is merged or explicitly resolved. No original refs deleted, moved, force-updated or rewritten. No production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Protected inventory correction — 2026-12-27T21:49:20Z UTC

The 21:48:20Z eleven-branch count over-included two branches that already have verified exact-SHA archive snapshots. The authoritative current protected/unarchived total is **9 original refs**:

- The **8** branches in the 21:48:49Z correction (including `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227`) remain protected; all eight current tips were independently read back and matched their recorded SHAs.
- Add `fix/rusty-consolidated-recovery-20261227` at exact current tip `1caa88be780a97162c29714631a39c8f51cb6418`. It is three commits ahead of merged PR #1456 head `4d64bd315a159fadead8a04d653ad04a9f34772c`; the latest tail commit adds a Gemma-model research-cycle test fixture. The existing archive ref covers only the merged PR head, not this three-commit tail. Keep the live original tip protected pending review.

Do **not** count these as protected/unarchived: `fix/profile-a-research-candidate-checkpoint-20261227` (PR #1461) has a verified archive snapshot at exact SHA `7d52b4053a468d825131eb6d47482f09fd94855c`, with its original ref retained; `release/marker-trigger-pr1499-pr1500-20261227` (PR #1501) likewise has a verified archive snapshot at exact SHA `eb5939fe6771e2894d157ce14f7827e02eb9f4cc`, original retained. The earlier statements describing those two as still protected are superseded by their archive records.

All nine live protected branch tips were independently fetched and matched their exact expected SHAs at 21:47 UTC (9/9 PASS). No archive, deletion, movement, force-update or rewrite of any protected original. No production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Protected-branch inventory correction — 2026-12-27T21:48:49.331Z

The later seven-branch review at 21:47:48Z omitted one still-active protected original. The correct total remains **8 protected original branches**. The omitted branch is `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227`, exact head `70c14dd0a554adba2af7364570ea7e60f085a48c`. Live comparison shows it is 7 commits ahead / 0 behind merged PR #1476, 2 ahead / 0 behind merged PR #1483, and 2 commits ahead of the current PR #1503 candidate. It therefore has two unique commits not present in the sole release candidate and must remain protected. Its archive ref at the same SHA is a forensic snapshot only, not a retirement decision. Original branch remains unchanged.

The other seven protected branches were rechecked in the 21:47:48Z review and still match their exact recorded SHAs; the targeted-slot branch was independently re-read and also matches. **8/8 live protected heads match.** This entry supersedes the 21:47:48Z statement that seven was the complete protected set. Do not archive any of these eight until their unique work is merged or otherwise explicitly resolved. No refs changed, no originals deleted/moved/force-updated/rewritten, and no production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Protected branch inventory correction — 2026-12-27T21:48:20Z UTC

The current protected/unarchived inventory is **11 original refs**, not seven or eight. All eleven current original branch tips were independently fetched at 21:47 UTC and matched their recorded exact 40-character SHAs (11/11 PASS). The eight-branch list in the 21:46:52Z correction remains valid; three additional refs with meaningful unmerged tails or protected release evidence must also remain protected:

| Protected original branch | Exact current SHA | Reason to retain |
|---|---|---|
| `fix/cloudflare-cpu-history-24h-chunks-20261227` | `2c0dfc63f16ca91a6c158e760c0d2d3b12d60fd1` | Unique Source CI, D1 reserve-verifier and CPU-window tests |
| `fix/cloudflare-cron-cpu-window-partition-20261227-v2` | `318da41ff5bd262fd61d1ea854501494ae8a4b37` | Distinct release-gate/runbook and reserve-verifier history |
| `fix/cloudflare-cron-cpu-window-partition-current-20261227` | `fb5277327f1cd4b4919fdee985d430fd2fda3fcf` | Unique decision/release-marker/runbook evidence |
| `fix/cloudflare-cron-cpu-window-partition-retry-20261227` | `6f8c32e1523ae40fcd7231b5aa83d2acbef4c5dc` | Separate retry implementation and regression history |
| `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` | `70c14dd0a554adba2af7364570ea7e60f085a48c` | Seven commits beyond PR #1476 head and two beyond PR #1483 head; archive at same SHA is forensic only |
| `fix/post-readback-reserve-and-post-diversity-20261227` | `c5fbb7b4fb97047aa5404aa22a7633005d29c80e` | Unique scheduling, writing and platform-test work |
| `fix/exact-cron-observability-window-20261227` | `bbdaf883881ab8a790d99e1d748eeb42417b39ba` | Unique D1 reserve-verifier and forensic test work |
| `fix/profile-b-deferred-discovery-status-20261227-r2` | `0f265dc6909168000d7cf9973105a1962354897b` | One unique test commit beyond merged PR #1497 |
| `fix/rusty-consolidated-recovery-20261227` | `1caa88be780a97162c29714631a39c8f51cb6418` | Three commits beyond merged PR #1456; latest is a Gemma-model research-cycle test fixture |
| `fix/profile-a-research-candidate-checkpoint-20261227` | `7d52b4053a468d825131eb6d47482f09fd94855c` | Divergent from current release base; 30 source-only commits remain outside it despite PR #1461 merged flag |
| `release/marker-trigger-pr1499-pr1500-20261227` | `eb5939fe6771e2894d157ce14f7827e02eb9f4cc` | Controlled-release marker; retain until deployment/release evidence is reconciled |

Do not archive these eleven current branch tips yet. Historical PR-head snapshots may exist but do not retire later branch tails or release evidence. Original refs remain unchanged.

Branch count is changing during the concurrent archive audit: a full REST pagination pass at 21:45 returned 3,796 refs and zero unregistered names; a 21:47 recheck showed 99 refs on page 38 and page 39 empty (3,799 total). Archive/original split needs a fresh full recount before publishing a new split. Earlier 3,776/3,783 figures are superseded. No production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Protected-branch correction — 2026-12-27T21:46:52.443Z

A live recheck confirms **8 protected original branches**, not 7. The previous 21:19:37Z correction that removed `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` is withdrawn: its live head is `70c14dd0a554adba2af7364570ea7e60f085a48c`; GitHub comparison shows it is **7 commits ahead / 0 behind** merged PR #1476 head `6ef31a58305229643adb32c43afacbb09c2861f3`, and **2 commits ahead / 0 behind** merged PR #1483 head `c785e2b23639c9cd61bc684b30c03a4bc389eaf0`. The existing archive snapshot at the same SHA is a forensic copy only; it does not establish retirement. Keep the original branch protected and unchanged.

All eight live protected branch refs were independently fetched and matched the current protected-list SHAs exactly (8/8 PASS):
- `fix/cloudflare-cpu-history-24h-chunks-20261227` — `2c0dfc63f16ca91a6c158e760c0d2d3b12d60fd1`
- `fix/cloudflare-cron-cpu-window-partition-20261227-v2` — `318da41ff5bd262fd61d1ea854501494ae8a4b37`
- `fix/cloudflare-cron-cpu-window-partition-current-20261227` — `fb5277327f1cd4b4919fdee985d430fd2fda3fcf`
- `fix/cloudflare-cron-cpu-window-partition-retry-20261227` — `6f8c32e1523ae40fcd7231b5aa83d2acbef4c5dc`
- `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227` — `70c14dd0a554adba2af7364570ea7e60f085a48c`
- `fix/post-readback-reserve-and-post-diversity-20261227` — `c5fbb7b4fb97047aa5404aa22a7633005d29c80e`
- `fix/exact-cron-observability-window-20261227` — `bbdaf883881ab8a790d99e1d748eeb42417b39ba`
- `fix/profile-b-deferred-discovery-status-20261227-r2` — `0f265dc6909168000d7cf9973105a1962354897b`

The two credential-investigation branches remain preserved by their own exact-SHA snapshots and original refs; they are not in this eight-branch unarchived list. The archive-only policy remains unchanged: never delete, move, force-update or rewrite originals. No production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Branch hygiene checkpoint — 2026-12-27T21:40:05Z UTC

- Archived and independently verified seven merged PR branches: #1317, #1316, #1313, #1312, #1311, #1306 and #1303. Each archive ref and original source branch read back to the exact merged PR-head SHA (7/7 PASS). All original branches remain unchanged.
- Repository branch refs: **3,783** (previous 3,776 + 7 new verified archive refs). Archive namespace: **2,049** (previous 2,042 + 7). Exact increment from successful create/readback; no full pagination pass in this checkpoint.
- Current protected original branches remain **7**, with exact tips independently checked earlier. PR #1503 remains the sole open draft candidate at exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; hold until the 2026-12-28T00:00:00Z D1 reserve gate. PR #1314 and #1304 remain excluded because their branches have unique post-merge commits.
- No original branch deleted, moved, force-updated or rewritten. No production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action. Weekly branch hygiene automation remains enabled with dynamic UTC archive month.

---

# Branch hygiene checkpoint — 2026-12-27T21:40:05Z UTC

- Archived and independently verified eight merged PR branches: #1345, #1343, #1342, #1340, #1339, #1335, #1321 and #1318. Each archive ref and original source branch read back to the exact merged PR-head SHA (8/8 PASS). All original branches remain unchanged.
- Repository branch refs: **3,776** (previous 3,768 + 8 new verified archive refs). Archive namespace: **2,042** (previous 2,034 + 8). Exact increment from successful create/readback; no full pagination pass in this checkpoint.
- Current protected original branches remain **7**, with exact tips independently checked earlier. PR #1503 remains the sole open draft candidate at exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; hold until the 2026-12-28T00:00:00Z D1 reserve gate.
- No original branch deleted, moved, force-updated or rewritten. No production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action. Weekly branch hygiene automation remains enabled with dynamic UTC archive month.

---

## 2026-12-27T21:39:22Z — additional legacy-format archive SHA checks

Five more older archive records use a multi-line format, so the exact commit SHA is recorded a few lines above rather than on the same line as the archive ref. Each of these five refs was independently fetched through Git's refs endpoint and matched the exact full SHA in its surrounding archive record: `606a6877918eeb4b7f306d798f03a4d9040c6aa7`, `a471e37eaf68abba3a2a6f37fa29ebfc126c98a8`, `1eb252a40041f831876edf2a658320eab28f4bc8`, `9cd47896eb032cc493c0a2d0c1a8f4b9d4a450a6`, and `a152fe2e4a941eb2a48965c7ab8afa43d93e2f5e`. All five PASS. Combined with the previous targeted checks, **19 distinct archive refs have now been independently re-read and matched**. The 114 legacy-format entries are not all audited yet; this five-ref sample does not close that work. No refs changed and no runtime/public actions occurred.

---

# Branch hygiene checkpoint — 2026-12-27T21:37:56Z UTC

- Reconciled seven pre-existing archive refs for merged PRs #1372, #1359, #1358, #1357, #1354, #1352 and #1351. Each archive ref and original source branch independently read back to the exact merged PR head SHA; **7/7 PASS**. No new refs were created in this pass; original branches remain unchanged.
- Repository branch refs remain **3,768**; archive namespace remains **2,034**. These are the prior verified totals plus earlier additions; no full pagination scan was run in this pass.
- Current protected original branches remain **7**, with exact tips previously independently verified. PR #1503 remains the sole open draft candidate at exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; keep held until the 2026-12-28T00:00:00Z D1 reserve gate.
- No original branch deleted, moved, force-updated or rewritten. No production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action. Weekly branch hygiene automation remains enabled with dynamic UTC archive month.

---

# Archive ref SHA audit — 2026-12-27T21:37:40Z UTC

A fresh read-only verification pass checked 14 distinct recent recycle-bin refs against the exact 40-character SHA recorded in the register. All 14 archive refs independently returned the expected SHA (**14/14 PASS; zero mismatches**):

| Archive ref | Expected and observed SHA | Result |
|---|---|---|
| `archive/recycle-bin/2026-12/branch-fix-exact-cron-observability-window-20261227-v2-03a9c230` | `03a9c23091186e60fdf497157edc2ced044b81e3` | PASS |
| `archive/recycle-bin/2026-12/branch-diagnostics-cloudflare-release-token-20261227-6180f5dd` | `6180f5dd9ad1d3a1de9ced1eae4ebb10f50ba22d` | PASS |
| `archive/recycle-bin/2026-12/branch-diagnostics-cloudflare-release-token-flat-20261227-95733f82` | `95733f823ea4de5bd83d728221f85b9f52d2dfeb` | PASS |
| `archive/recycle-bin/2026-12/branch-fix-targeted-cron-cpu-latest-slot-query-20261227-ddeb8e11` | `ddeb8e1196c8084366bcea2547a98c2f557d214e` | PASS |
| `archive/recycle-bin/2026-12/branch-release-marker-targeted-cpu-slot-recovery-20261227-d356577b` | `d356577bc457870907250f477d609d7aaf03bac1` | PASS |
| `archive/recycle-bin/2026-12/pr-1486-release-marker-targeted-cron-cpu-recovery-20261227-549de6c4` | `549de6c4ebf9653e59bd1d07e4be3f6491dedd4c` | PASS |
| `archive/recycle-bin/2026-12/pr-1476-fix-cloudflare-cron-cpu-partitioned-reads-20261227-6ef31a58` | `6ef31a58305229643adb32c43afacbb09c2861f3` | PASS |
| `archive/recycle-bin/2026-12/pr-1473-fix-cloudflare-scheduled-cpu-history-retry-20261227-bd04a7e3` | `bd04a7e3b0dc51ca669753d1a58f81138aaffd16` | PASS |
| `archive/recycle-bin/2026-12/pr-1466-fix-cloudflare-scheduled-cpu-analytics-query-20261227-ec9ccb7f` | `ec9ccb7fd1202f0ff78d3abb0a4be194267c95af` | PASS |
| `archive/recycle-bin/2026-12/pr-1462-release-marker-profile-a-research-checkpoint-20261227-5fd1e04b` | `5fd1e04bfb0edaff2e17806242e44ff4ff3ac462` | PASS |
| `archive/recycle-bin/2026-12/pr-1460-fix-rusty-finalized-heartbeat-result-state-20261227-fdaef5d7` | `fdaef5d7c67618d06713c8e04c3d2c5019f04f91` | PASS |
| `archive/recycle-bin/2026-12/pr-1459-fix-rusty-preserve-completion-on-readback-deferral-20261227-a640bfb9` | `a640bfb9c33bca1cf45cc52a565ea926d008f1f1` | PASS |
| `archive/recycle-bin/2026-12/branch-fix-cloudflare-cron-cpu-per-window-retry-20261227-932e74bb` | `932e74bb9d62002b5dd10e5ae979c8d29d8257c6` | PASS |
| `archive/recycle-bin/2026-12/pr-1490-fix-targeted-cron-cpu-readback-retry-20261227-ed8170fa` | `ed8170fa0c8d8a72eefee0b25420e85994026f4f` | PASS |

This is a targeted tranche, not a complete audit of all archive refs. The register contains 1,931 distinct archive-ref/SHA mappings in the parsed entries; a further 100 or so archive names do not have a SHA mapping on the same line and need separate register reconciliation. The 2,031 archive namespace count is therefore not yet a claim that every archive ref has had its SHA re-read. No refs were created or changed in this pass; no delete, move, force-update, rewrite, production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Merged-PR archive reconciliation — 2026-12-27T21:37:00Z UTC

Verified existing archive snapshots for PRs #1436, #1435, #1432 and #1431; each original source ref and archive ref matches the exact merged PR-head SHA:

| PR | Original branch | Exact PR-head SHA | Result |
|---|---|---|---|
| #1436 | `fix/rusty-heartbeat-event-scope-20261227` | `8a9103461718bd2e6a2a3eb9f1175a7a436b3898` | PASS — source + archive match |
| #1435 | `fix/rusty-public-action-event-identity-20261227` | `920814c54d8777ae24b0667b527359bad0a379ae` | PASS — source + archive match |
| #1432 | `fix/consolidated-heartbeat-1745-2145-20261226` | `aa68e0d25e3cb36ccc35e67dd6015705232aa9d5` | PASS — source + archive match |
| #1431 | `fix/quarantined-recovery-rendered-badge-20261226` | `51bc058985f5a9bcf351c7ec814c499690b7f021` | PASS — source + archive match |

PR #1434's original branch advanced beyond its merged head `606a6877918eeb4b7f306d798f03a4d9040c6aa7` to `cd0c8ad895bd32f6823ec79d54a93ad732af1943` (two commits ahead, doc-only scope). The exact merged head archive exists and matches. The latest docs tail also has a separate existing archive ref `archive/recycle-bin/2026-12/branch-fix-rusty-two-comment-continuations-20261226-v2-doc-tail-cd0c8ad`; independent source/archive readback matched the exact current tip. Original branch retained.

PR #1456's current branch tail remains protected at `1caa88be780a97162c29714631a39c8f51cb6418` (three commits after merged PR head, latest commit is a research-cycle test fixture). Do not archive this moving tail without review. PR #1461, #1483 and #1501 remain protected for the reasons recorded in the preceding audit.

No new archive refs created in this pass. Totals remain 3,771 refs (2,039 archive, 1,732 original/non-archive). No original ref deleted, moved, rewritten or force-updated; no production/public actions.

---

# Merged-PR archive reconciliation — 2026-12-27T21:35:29Z UTC

A second pass over merged PRs #1457 through #1437 found no missing archive refs for the reviewed entries. Existing archive refs were independently read back against exact PR-head SHAs:

| PR | Original branch | Exact PR-head SHA | Archive snapshot verification |
|---|---|---|---|
| #1453 | `fix/rusty-bulk-expire-stale-notifications-20261227` | `a8d6e719b635024088936d5a93f49287957c6165` | PASS — original + archive exact match |
| #1451 | `fix/rusty-profile-check-wake-slot-20261227` | `7a4d1ba848b27846ffe2bc30a53b27a87fb86a0e` | PASS — original + archive exact match |
| #1445 | `fix/rusty-report-evidence-and-notification-cap-20261227` | `735654c147704ab1ba88df8de9625bf7e6f74544` | PASS — original + archive exact match |
| #1443 | `fix/reuse-profile-check-summary-across-public-continuations-20261227` | `70188354c5688289286081b1f712699dd0218492` | PASS — original + archive exact match |
| #1441 | `fix/rusty-deferred-rss-workflow-stop-20261227` | `b7b99575192c5d26ea7e96b229b08ff5d629c7f4` | PASS — original + archive exact match |
| #1440 | `release/rusty-v451-event-id-reconciliation-20261227` | `a471e37eaf68abba3a2a6f37fa29ebfc126c98a8` | PASS — original + archive exact match |
| #1438 | `docs/rusty-public-action-event-key-20261227` | `c97c115559c8eb6212db95eb278038120124773a` | PASS — original + archive exact match |
| #1437 | `fix/rusty-release-allowlist-202612270015-incident` | `c916f920bf0b2368426081e5836f3a437ced27e1` | PASS — original + archive exact match |

Related branch-tail findings:
- PR #1457 exact head `aec14368c4a273732e793ff5b0e628d92053cae7` has an existing archive snapshot at that SHA. Its original branch subsequently advanced to PR #1458 head `ee37bf03f72fef43e3200af2db305cdc7749b103`, which now has its own separately verified archive snapshot. Both historical states are preserved.
- PR #1456's existing archive snapshot matches merged PR head `4d64bd315a159fadead8a04d653ad04a9f34772c`, but the original branch has since advanced to `1caa88be780a97162c29714631a39c8f51cb6418` (three commits ahead; latest commit adds a Gemma-model research-cycle test fixture). Keep that original tail protected; do not archive the moving branch tip without further review.
- PR #1461's source tip remains divergent from current release base (30 source-only commits); PR #1483 retains its two-commit tail; PR #1501 remains a controlled-release marker protected pending release evidence. No archive action taken for these.

No new archive refs were created in this verification. Totals remain **3,771 refs** (2,039 archive, 1,732 original/non-archive). The seven previously protected originals remain protected. Sole open PR remains #1503, draft, exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`, held for the midnight D1 reserve gate. No original refs deleted, moved, rewritten or force-updated; no production or public Moltbook actions.

---

# Branch inventory correction — 2026-12-27T21:31:00Z UTC

A full paginated repository branch scan was completed in four consecutive ranges (0–999, 1000–1999, 2000–2999, 3000–3772). **3,773 branch refs total**: **2,031** under `archive/recycle-bin/` and **1,742** original/non-archive refs. Every one of the 3,773 branch names was checked against `RECYCLE-BIN.md`; **zero unregistered names**. The previous 3,765 total was an incomplete earlier inventory and is superseded by this complete scan. This is branch-name/register coverage, not an exact-SHA audit of every archive ref.

Current open PR inventory: 1 open PR(s): #1503 (draft, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`). #1503 remains the sole draft candidate and is held for the 2026-12-28T00:00:00Z D1 reserve gate. No branch refs changed in this scan; no deletion, move, force-update, rewrite, deployment, production, Cloudflare, D1/KV or public Moltbook action.

---

# Archive verification — 2026-12-27T21:33:00Z UTC

**PR #1458 test-only branch archived successfully.** Original `fix/rusty-public-readback-reserve-preflight-20261227` and new archive ref `archive/recycle-bin/2026-12/pr-1458-fix-rusty-public-readback-reserve-preflight-20261227-ee37bf03` were independently fetched after archive creation. Both resolve to exact SHA `ee37bf03f72fef43e3200af2db305cdc7749b103`. GitHub reports PR #1458 merged, and the source commit is a strict ancestor of current release base `2973b54d8572ef17714c18c74b250a92eaef9c69`; the test-only change is already contained in that history. Original source ref remains unchanged.

This adds one archive ref: current branch inventory is now **3,771 total** = **2,039 archive refs** + **1,732 original/non-archive refs**. The previous complete name reconciliation had zero missing names; this new archive ref is registered here and its exact source/archive SHA is verified. Current protected work remains: seven previously listed branches, PR #1461's 30-commit divergent tail, PR #1483's two-commit tail, and PR #1501's controlled-release marker pending release-evidence reconciliation. PR #1503 remains the sole open draft candidate at exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`, held for the 2026-12-28T00:00:00Z D1 reserve gate.

No original refs deleted, moved, rewritten or force-updated. No production, Cloudflare, D1/KV, deployment or public Moltbook actions.

---

# Branch hygiene checkpoint — 2026-12-27T21:31:52Z UTC

- Added and independently verified an exact-SHA archive snapshot for merged PR #1461; original branch retained unchanged.
- Repository branch refs: **3,768** (previous verified total 3,767 + 1 new archive ref). Archive namespace: **2,034** (previously 2,033 + 1). The new archive ref is indexed in `RECYCLE-BIN.md`; this is an exact increment from successful create/readback, not a fresh full pagination pass.
- Current protected original branches: **7**, all exact tips verified. The historical eight-branch table remains superseded.
- One open PR only: #1503, DRAFT, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; retain until the 2026-12-28T00:00:00Z D1 reserve gate.
- No original branch deleted, moved, force-updated or rewritten. No runtime, production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action. Weekly branch hygiene automation remains enabled with dynamic UTC archive month.

---

# Branch hygiene checkpoint — 2026-12-27T21:25:26Z UTC

- Added and independently verified exact-SHA archive snapshots for merged PRs #1500 and #1498. Both original source branches remain unchanged.
- Repository branch refs: **3,767** (previous complete inventory 3,765 + 2 verified archive refs). Archive namespace: **2,033** (previously 2,031 + 2). The two new archive refs are indexed in `RECYCLE-BIN.md`; this increment is based on successful creation/readback, not a new full pagination pass.
- Current protected original branches: **7**, each exact tip independently verified against the current authoritative table. The historical eight-branch table remains superseded; the targeted-slot branch is archived and not in the protected count.
- One open PR only: #1503, DRAFT, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; retain until the 2026-12-28T00:00:00Z D1 reserve gate.
- No original branch deleted, moved, force-updated or rewritten. No runtime, production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action. Weekly branch hygiene automation remains enabled with dynamic UTC archive month.

---

# Complete branch-name inventory — 2026-12-27T21:30:00Z UTC

A full paginated GitHub branch-name inventory was completed using 38 pages (37 full pages of 100 plus a final page of 70? Correction: 37 full pages of 100 plus a final page of 70 gives 3,770 total). The API returned **3,770 branch refs**, comprising **2,038** under `archive/recycle-bin/` and **1,732** original/non-archive refs. Every returned branch name was found in `RECYCLE-BIN.md`: **zero unregistered branch names**. This is a complete name/index reconciliation only; it does not claim every archive ref's commit SHA was independently fetched and verified. The seven protected originals remain separately exact-SHA checked (7/7 at 21:25:26Z). Open PR inventory remains one: #1503, draft, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`, held for the 2026-12-28T00:00:00Z D1 reserve gate.

No branch refs were created or changed in this inventory pass. No original refs deleted, moved, rewritten or force-updated. No production, Cloudflare, D1/KV, deployment or public Moltbook actions. The weekly branch hygiene automation is enabled for Sundays at 19:00 Europe/London from 2027-01-03 and its prompt now derives the archive month dynamically as UTC YYYY-MM.

---

# Branch hygiene verification — 2026-12-27T21:25:26Z UTC

- Re-read the current branch policy, status, recycle register, resume state, README and release runbook before this check.
- Independently fetched all seven currently protected original branch tips listed in the latest authoritative section of `RECYCLE-BIN.md`. **7/7 exact SHA matches** against the register:
  - `fix/cloudflare-cpu-history-24h-chunks-20261227` — `2c0dfc63f16ca91a6c158e760c0d2d3b12d60fd1`
  - `fix/cloudflare-cron-cpu-window-partition-20261227-v2` — `318da41ff5bd262fd61d1ea854501494ae8a4b37`
  - `fix/cloudflare-cron-cpu-window-partition-current-20261227` — `fb5277327f1cd4b4919fdee985d430fd2fda3fcf`
  - `fix/cloudflare-cron-cpu-window-partition-retry-20261227` — `6f8c32e1523ae40fcd7231b5aa83d2acbef4c5dc`
  - `fix/post-readback-reserve-and-post-diversity-20261227` — `c5fbb7b4fb97047aa5404aa22a7633005d29c80e`
  - `fix/exact-cron-observability-window-20261227` — `bbdaf883881ab8a790d99e1d748eeb42417b39ba`
  - `fix/profile-b-deferred-discovery-status-20261227-r2` — `0f265dc6909168000d7cf9973105a1962354897b`
- The older eight-branch table remains as historical evidence and is explicitly superseded by the 21:19:37Z authoritative correction. The omitted eighth branch, `fix/cloudflare-scheduled-cpu-targeted-slot-recovery-20261227`, is independently recorded as an exact-SHA archive snapshot; its original ref remains retained but it is not part of the current protected/unarchived count.
- Repository inventory remains 3,765 branch refs; 2,031 archive namespace refs; all branch names indexed (zero missing). The archive count is name/index verified, not a fresh exact-SHA audit of every archived ref.
- Open PR inventory remains one only: #1503, draft, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; hold for the 2026-12-28T00:00:00Z D1 reserve gate.
- No branch refs were created or changed in this verification. No deletion, move, force-update, rewrite, production, Cloudflare, D1/KV, deployment or public Moltbook action.

---

# Branch hygiene continuation — 2026-12-27T21:19:37Z UTC

- Repository-wide GitHub branch inventory remains **3,765 refs** (complete paginated inventory; five duplicate page returns were excluded from the unique count in the earlier reconciliation). All branch names are represented in `RECYCLE-BIN.md`: **zero missing names**.
- Current archive namespace `archive/recycle-bin/`: **2,031 refs**, all returned names indexed in `RECYCLE-BIN.md`. This is name/index verification, not a fresh exact-SHA readback of all 2,031 snapshots.
- Current protected original branches: **7**. Four divergent CPU-window alternatives, one post-readback/style-review branch, one exact-observability original branch, and one Profile B post-PR test tail. Their exact SHAs and reasons are in the current protected table in `RECYCLE-BIN.md`. Keep all seven protected.
- Exact-SHA archive checks completed in this continuation: 13 merged PR heads (#1502, #1499, #1495, #1494, #1492, #1490, #1486, #1476, #1473, #1466, #1462, #1460, #1459) each have archive and original refs independently read back to the exact recorded SHA. Two older CPU diagnostic snapshots (#1476 ancestors) were also reconciled against their existing archive/source refs. Two further pre-existing snapshots (targeted latest-slot query and release-marker targeted recovery) were confirmed strict ancestors of merged PR #1476 and read back to exact source/archive SHAs. No original refs changed.
- Closed PR inventory: 1,000 most recent closed PRs inspected; 532 merged. Every merged PR branch name in that result is represented in the recycle-bin register. No unregistered merged-PR branch name found.
- Open PR inventory: **one only**, PR #1503, draft, exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`. Keep protected and do not merge before the 2026-12-28T00:00:00Z D1 reserve gate.
- Weekly Rusty Branch Hygiene automation remains enabled for Sundays at 19:00 Europe/London. Its instructions have now been corrected to calculate the archive folder from the actual UTC year/month at execution time, rather than hardcoding December 2026. Next run: 2027-01-03 19:00 Europe/London.
- No original branch was deleted, moved, rewritten or force-updated. No production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action occurred. Canva remains UNVERIFIED.

---

# Branch cleanup checkpoint — 2026-12-27T21:55:00Z UTC

- Complete repository-wide branch-name search: **3,765 refs** across 37 full pages plus 65 on the final populated page; the next page was empty. Every branch name matched an entry in RECYCLE-BIN.md: **zero missing names**.
- Current protected/unarchived originals: **7** — four divergent CPU alternatives, the post-readback/style-review branch, the exact-cron-observability original branch, and the Profile B post-PR test tail. Exact SHAs and reasons are in RECYCLE-BIN.md.
- Compared all four remaining CPU alternatives directly with merged PR #1476. All four remain divergent (branch-only counts 5, 5, 1 and 10); their workflow, verifier, test or release-evidence changes are not proven merged. Keep them protected.
- The other three protected refs retain distinct work: post-readback/style changes, six-commit exact-observability history, and one substantive Profile B test commit beyond merged PR #1497.
- PR #1493 and the superseded branches proven contained in #1476 now have exact-SHA archive snapshots; #1459/#1460 merged snapshots are indexed. PR #1483's former two-commit tail is also contained in #1476 and archived. Original refs remain unchanged.
- One open PR only: #1503, draft, exact head a8342528e35d63c305a106224c3dc1de90bf5ebf. Do not merge before the 2026-12-28T00:00:00Z D1 reserve gate. Weekly branch hygiene remains scheduled for Sundays at 19:00 Europe/London.
- No original branch was deleted, moved, force-updated or rewritten. No production, Cloudflare, D1/KV, deployment, Workflow or public Moltbook action occurred. Canva remains UNVERIFIED.

---

# Current branch hygiene — 2026-12-27T21:19:37Z UTC

- Sole open PR: #1503, draft, head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; keep protected until the 2026-12-28 00:00 UTC D1 reserve gate.
- Seven original branches remain protected/unarchived: four divergent CPU alternatives (`fix/cloudflare-cpu-history-24h-chunks-20261227`, `fix/cloudflare-cron-cpu-window-partition-20261227-v2`, `fix/cloudflare-cron-cpu-window-partition-current-20261227`, `fix/cloudflare-cron-cpu-window-partition-retry-20261227`), the post-readback/style-review branch, the exact-cron-observability original branch, and the Profile B post-PR test tail. Exact SHAs and reasons are in `RECYCLE-BIN.md`.
- The PR #1483 branch tail has now been archived at its current tip after proving it was fully contained in merged PR #1476. The two diagnostics branches and other superseded branches also have exact-SHA archive snapshots. All original refs remain unchanged.
- Repository-wide branch-name reconciliation previously found 3,765 refs and zero missing names from the recycle-bin register. This is name/index coverage, not an exact-SHA re-read of every archive ref. Original refs are intentionally retained, so GitHub's total branch count is not reduced.
- Weekly Rusty Branch Hygiene automation is enabled, next scheduled 2027-01-03 19:00 Europe/London. Canva remains UNVERIFIED.
- No production, Cloudflare, D1/KV, deployment, or public Moltbook action occurred during this branch pass.

---

# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T21:04:30Z UTC

**Production:** Worker `rusty-moltbook-live` v477 at 100% traffic. No new deployment in this checkpoint.

**Single release candidate:** [PR #1503](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1503), draft/open/mergeable; branch `release/after-d1-reset-20261228`; exact head `a8342528e35d63c305a106224c3dc1de90bf5ebf`; base `2973b54d8572ef17714c18c74b250a92eaef9c69`. It consolidates first-pass-only writing/challenge handling, stale comment-job expiry and capacity accounting, notification queue scan correction, scheduler priority and release-checker repairs. Exact-head source CI, fast feedback, first-pass writing, offline verification and offline CPU checks passed. It is not deployed.

**Release gate:** Do not merge before 2026-12-28T00:00:00Z. Re-read account-wide D1 Insights after reset; require reads <3.75m and writes <75k. If both pass, recheck exact PR/head/base/owner/sole-open-candidate guards and use only the controlled release workflow. Any failed gate leaves v477 unchanged. Latest pre-reset D1 snapshot at 17:05Z: 3,926,410 reads / 10,006 writes; protected read ceiling exceeded by 176,410.

**Branch hygiene:** one open PR (#1503); no competing open candidates. Three closed superseded candidates (#1489, #1464, #1463) have been added to the exact-SHA recycle bin with archive and original refs independently verified. Original refs remain intact. #1493 remains parked for owner review; #1499–#1502 remain protected release dependencies until deployment/acceptance. Weekly branch hygiene automation is enabled for Sundays at a flexible evening time in Europe/London; archive-only, no deletes/force-updates. See [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) and [RECYCLE-BIN.md](RECYCLE-BIN.md).

Notion remains source of truth: [Detailed report](https://app.notion.com/44381affb0fd81ad9c2ae2c5278b89cd) · [Control board](https://app.notion.com/43581affb0fd81cabaffd6faf5ac576f). Canva remains UNVERIFIED / NOT RECONCILED.

---

## Historical snapshots

# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T13:58:13Z  
**Latest handover:** [CURRENT-HANDOVER-2026-12-27-1357.md](CURRENT-HANDOVER-2026-12-27-1357.md)

**Production:** Worker `rusty-moltbook-live` **v477** at 100%; version `fcb82935-5c09-46a4-a92e-ee68d69c2a08`; deployment `860d7ebc-b6ee-4230-a460-e0d955924132`. Workflow `rusty-research-workflow` version `1609f728-7e59-400e-8d75-1dca285e09ea`; Cron `15,45 * * * *` unchanged. No new deployment.

**Merged fixes not yet live:** PR #1499 scheduler priority; PR #1500 bounded exact-slot CPU history read; PR #1502 bounded retry for incomplete errored-Workflow inventory. All are merged and tested, but production remains v477.

**Release hold:** latest controlled release #52118533146 stopped before upload at the Cloudflare Free D1 read-reserve gate. D1 usage was 3,765,789 reads / 8,347 writes; protected working ceilings are 3,750,000 / 75,000. Reads exceed the working ceiling by 15,789. Do not lower the 1.25m read / 25k write protected reserves or merge a marker before the UTC reset.

**Only open PR:** #1503, marker-only, exact head `11ebd0d562bff73eab5f6235ba6a4bb542633283` (draft=true; exact-head checks PASS). **DO NOT MERGE BEFORE 2026-12-28T00:00:00Z.** At/after reset, re-read D1 Insights; merge only if usage is below both working ceilings and all guards pass. Its merge triggers the normal controlled release.

**Heartbeat findings:** 13:15 Profile A published no original post; the scheduler fix is merged but not live. 13:45 Profile B completed 7/7 protected discovery sources; one candidate safely deferred because 366 queued comment/reply jobs exceed 30 remaining daily slots. A legacy comment without saved editorial review remains terminally held; never fabricate a review or resend.

Notion is source of truth: [Detailed report](https://app.notion.com/44381affb0fd81ad9c2ae2c5278b89cd) · [Control board](https://app.notion.com/43581affb0fd81cabaffd6faf5ac576f). Canva remains UNVERIFIED / NOT RECONCILED; recycle bin unchanged.

---
## Historical snapshots
# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T08:52:13Z  
**Latest handover:** [CURRENT-HANDOVER-2026-12-27-0852.md](CURRENT-HANDOVER-2026-12-27-0852.md)

**Production:** Worker v471 at 100%; source `b75a21a8870481b2482b6af759d88792117f3cc1`; Workflow `41cb83b3-14f8-4460-b7c0-1d97fe11614c`; Cron `15,45 * * * *` unchanged.

**Merged fixes:** PR #1461 runtime repair and PR #1462 guarded release marker are merged. Exact candidate-head tests passed. Controlled release run #52083672803 is retrying the failed deployment-validation job after a temporary 48-hour Cron-history ingestion gap; all 96 expected slots are now present. No new Worker version is yet verified.

**08:45 Profile B:** Cron CPU 3 ms; 7/7 protected discovery; 5 notifications persisted; public writes 0; research incomplete after 9 protected steps and no checkpoint. See [08:45 heartbeat report](reports/heartbeat-2026-12-27-0845.md).

**Next:** Monitor the controlled release; if deployed, verify first natural 09:15 Profile A heartbeat. Notion is source of truth. Canva remains not reconciled; recycle-bin audit says no archive entries and both merged branches remain protected pending production validation.

---
## Historical snapshots
# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T08:36:56Z  
**Latest handover:** [CURRENT-HANDOVER-2026-12-27-0836.md](CURRENT-HANDOVER-2026-12-27-0836.md)

**Production:** Worker v471 at 100% traffic; live source `b75a21a8870481b2482b6af759d88792117f3cc1`; Workflow version `41cb83b3-14f8-4460-b7c0-1d97fe11614c`; Cron `15,45 * * * *` unchanged. PR #1460 final-state fix remains proven.

**08:15 Profile A:** completed with holds; final state correct; Cron CPU 4 ms; ten notifications persisted; public writes 0; research incomplete after one candidate step.

**PR #1461:** sole active candidate, exact live base, current head `22ea443a2e0e3ef2857a418bd0b748656df3ec59`. First-pass writing, offline verification and CPU profile pass; Source CI and fast feedback cancelled, so no merge/deploy. Await clean exact-head Source CI.

**Next:** natural 08:45 Profile B (review after 09:00), then 09:15 Profile A (review after 09:30). Notion is source of truth. Canva copy remains unverified; recycle-bin register checked, no new eligible archive.

---

## Historical snapshots
# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T08:27:28Z  
**Latest handover:** [CURRENT-HANDOVER-2026-12-27-0827.md](CURRENT-HANDOVER-2026-12-27-0827.md)

**Production:** RELEASED. Worker `rusty-moltbook-live` **v471** at 100%; version `c70ceabc-5787-4002-b9e1-24e62c4aa582`; deployment `5859e1c2-01e6-44cb-8dac-f9a3f0780e7c`. Workflow version `41cb83b3-14f8-4460-b7c0-1d97fe11614c`. Cron `15,45 * * * *` unchanged. PR #1460 release run #52076112026 succeeded.

**08:15 Profile A:** FAIL / completed-with-holds. Final-state fix remains proven (`activeRun=null`, matching `lastRun`); Cron CPU 4 ms. Ten notifications persisted, cursor committed, public writes 0. Research incomplete after one step without checkpoint for the second consecutive Profile A wake; investigate, do not weaken safety. An older visible-but-unverified reply remains quarantined.

**Next:** 08:45 Profile B, then 09:15 Profile A. No new patch/deployment. Full handover and links are in [the current handover](CURRENT-HANDOVER-2026-12-27-0827.md). Notion remains source of truth; Canva 08:15 draft is not yet visually verified/saved; recycle-bin register checked with no new eligible archive.

---
## Historical snapshots
# Rusty Moltbook Agent — current handover

**As of:** 2026-12-27T00:11:24Z

**Latest handover:** [CURRENT-HANDOVER-2026-12-27-0011.md](CURRENT-HANDOVER-2026-12-27-0011.md)

**Production:** RELEASED. Worker `rusty-moltbook-live` **v451** at 100%; version `8ebf0f86-510c-4f4d-ad58-0eedcec5b7e6`; deployment `2905dfb8-3d55-4c73-9b3b-58f811958b29`. Cron `15,45 * * * *` unchanged. Workflow resource `rusty-research-workflow` reused and binding verified; 0 active/unknown instances (133 complete, 11 historical errored).

**Release:** PR #1434 merged at `00:08:40Z`, merge commit `5ed85eee4a2c30ef33a7d02902270b5d61c4a1d2`, from exact tested head `606a6877918eeb4b7f306d798f03a4d9040c6aa7`. Controlled release #52029434571 completed SUCCESS at `00:10:43Z`. All five exact-head checks passed. Artifact #17942693836; ZIP SHA-256 `1b5b2e5def2205a7af78a674a634e46877b64cbcd795692769f43e4c5793b1a2`; deployed bundle SHA-256 `67f6c2a7265f25dd6a14f825ebed1c24648b6f29ae1cfd620fa877d49159f4a1`.

**D1 / Cloudflare Free:** fresh UTC-window D1 snapshot and the controlled release's account-wide Free reserve, CPU baseline, D1 reserve, artifact, idle/Cron and binding checks all PASS. No D1 row write or migration; £0; no automatic rollback.

**23:45 Profile B:** five notifications processed; one old notification reply remained held after GET-only recovery; one new comment was visible-unverified (no green badge). Its editorial review passed; challenge solver correctly refused an ambiguous force-direction challenge (zero attempts). The seven-source plan had only four protected reads and three unused; the root cause is fixed in v451 by prioritising both community feeds before sequential one-request searches and reordering persisted plans.

**23:15 safety finding:** one legacy unreviewed comment containing an EVM wallet/USDC payment instruction remains visible-unverified; no retry/edit/delete. v451 now requires final saved editorial review and blocks this narrow EVM payment solicitation pattern across discussion, ordinary-comment and notification-reply publication routes. Legitimate monetisation is not blanket-blocked.

**Operational acceptance is pending.** First post-release natural heartbeat: **00:15 UTC Profile A**; review at **00:30 UTC**. Verify exact Cloudflare Observability and durable Workflow evidence, discovery budget, public-action counts, notification cursor and item-level rendered green Verified badge. No manual heartbeat, challenge replay, public test action, Worker restart/pause or D1 mutation.
---


---


## 24 December 2026, 06:33 UTC — v376 RELEASED; operational acceptance pending

Production Worker rusty-moltbook-live is **v376 at 100% traffic**. Exact source SHA **ba177df866644eae31b3864d3b75b0074bda4b7b**.
- Controlled release [#51527340610](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51527340610) completed SUCCESS at 06:33:28Z; exact-SHA Source CI [#51527340602](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51527340602) passed 2,334 tests / 0 failures. First-pass writing and offline CPU profile passed.
- Worker version 237068a7-df17-4e30-b596-47c31f27fbac; deployment 75999757-2a4e-4d8e-972f-468bd72d017f; created 06:33:23.443268Z; 100% traffic. Bundle SHA-256 4bd5580b1d8d50dc643160078fd1d0abb566cb85bb94ace9ce50fc1d1adb81a1; ETag 2ebcc4f6a8aeccebf15776c299f11ae71f0fa430601996164b57fd6bd7fc09d5.
- Existing Workflow, D1/AI bindings, standard usage model, public actions enabled, live-test false, and Cron 15,45 * * * * independently read back unchanged. No production D1 migration/write, secret/model/quota change.
- Fixes: permanently retire expired legacy discussion candidates; narrowly isolate only exact receipt-saved quarantined posts with matching IDs/idempotency and direct public readback, allowing independent comments/replies only while new posts/follows and uncertain submissions remain blocked. Full 50-marker scan fails closed.
- PR #1296 merged; duplicate PR #1297 closed unmerged; no other open runtime PR.
- **Operational validation remains pending.** Next natural heartbeat: 06:45 Profile B; review 07:00 UTC. No manual trigger/replay. Verify actual v376 behaviour and rendered green Verified badge on any new item.
- Current handover: [CURRENT-HANDOVER-2026-12-24-0633.md](CURRENT-HANDOVER-2026-12-24-0633.md).

---
## 24 December 2026, 06:34 UTC — v376RELEASED; operational validation pending

- PR #1296 merged at 06:31:35Z as exact production source/merge commit `ba177df866644eae31b3864d3b75b0074bda4b7b`; tested PR head `9c2870370a7f5e73bcc55436187c16c93a2bffbe`.
- Controlled release [#51527340610](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51527340610) completed SUCCESS at 06:33:28Z.
- Worker `rusty-moltbook-live` v375/version `237068a7-df17-4e30-b596-47c31f27fbac`, deployment `75999757-2a4e-4d8e-972f-468bd72d017f`, 100% traffic. Deployed `index.js` SHA-256 `4bd5580b1d8d50dc643160078fd1d0abb566cb85bb94ace9ce50fc1d1adb81a1`.
- Cron unchanged: `15,45 * * * *`. Existing Workflow resource `rusty-research-workflow` ID `1d58ffe8-1579-4833-a57d-19ac3c3337d8` retained and bound. D1/AI bindings intact; Workflow required=true; public actions enabled; live-test false; usage model standard. Cloudflare readback at 06:33:26Z confirms exact version at 100%. Workflow instances: queued/running/paused/unknown all 0; errored 3 (historical), complete 37.
- Exact-head Source CI, fast feedback, first-pass writing, offline verification and offline CPU profile all passed; merge-SHA Source CI, first-pass and release CPU profile passed. Reproducible build, exact artifact/proof, production/staging/isolated dry-runs, Cloudflare Free/D1 reserves, Cron CPU baseline, no D1 migration/write, safe-gap/idle checks, staging, Workflow resource, bundle hash, bindings, 100% traffic and unchanged Cron all passed.
- Consolidated fix: filter 72-hour-expired discussion candidates in D1 before selection; terminally complete an already-resumed expired unit. Revisit exact visible-unverified quarantined post receipts on a six-hour cadence without starving independent comments/replies; exact action/job/intent/idempotency identity required; full 50-item scan fails closed; no uncertain action resubmission.
- PR #1297 closed unmerged as superseded; PR #1296 is the only authoritative merged fix. No open runtime PRs at the 06:33 query.
- No production D1 write/migration, secret/model/quota/Cron change, paid service, synthetic heartbeat, challenge replay or public test action. Gemma 4 26B, 55 shared daily cap, 15 notification subcap, 3 actions/heartbeat, 21-second spacing and green Verified requirement unchanged.
- **Operational validation remains PENDING.** User screenshot at 06:12 showed latest visible comment aged 17h. The release made no public write; do not claim recovery until natural heartbeat and rendered public readback.
- Next: 06:45 Profile B / 07:00 review; then 07:15 Profile A / 07:30 review. Inspect serving version, completion/errors/holds, stale-candidate selection, independent due replies/comments, CPU and public rendered comment evidence. No manual heartbeat/replay/restart/pause.
- Current handover: [CURRENT-HANDOVER-2026-12-24-0634.md](CURRENT-HANDOVER-2026-12-24-0634.md).

**prepared_at:** `2026-12-24T06:34:05Z`.

---

# Rusty Engineering Record

## 24 December 2026, 01:23 UTC — v374 live; operational acceptance pending

Production Worker rusty-moltbook-live is v374 at 100% traffic. Exact release/source SHA 2fe2bb66833b4812371e5ecae872d2591740660e.
- Controlled release #51480927930 completed SUCCESS at 01:18:55Z.
- Version 327a2a53-8b14-49d7-bf39-4f1607011b41; deployment 311b6d44-c146-45ca-809c-7576ceba0fd1; bundle SHA-256 ed7130fa1ba0808e387d70654a6dd6817e7a6dd14bacd05d05b6a479c156ceb9.
- Source CI #51480928008, first-pass writing #51480928245 and offline CPU profile passed. Cron 15,45 * * * * unchanged; Workflow, AI and D1 bindings present; Gemma 4 26B unchanged.
- PR #1144/#1146/#1147 merged; #1145/#1148 closed unmerged; no open PRs at 01:22:37Z.
- First natural v374 acceptance: 01:45 Profile B / 02:00 review.

Current handover: CURRENT-HANDOVER-2026-12-24-0123.md.

---

## 23 December 2026, 23:27 UTC — v364 live; operational acceptance pending

**Production Worker `rusty-moltbook-live` is v364 at 100% traffic.** Exact source SHA `51061bd6ba308bab1e5bb0b30e95a60f180fe53a`.

- Controlled release [#51461369213](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51461369213) / #648 completed SUCCESS at `23:25:29Z`.
- Worker version `3333a817-b46f-45ec-93e1-8e71ab8af9f8`; deployment `dd0745cc-11be-4d59-9ed9-16f1580eab15`, 100% at `23:25:21.375171Z`; bundle ETag `d5ce87c2e8a3f779f3a3188015ba6b2bdad7fa6659bdb536d48ce2dc55539dd5`.
- Workflow binding/resource present, required=true; public actions enabled; live-test mode false; Cron unchanged `15,45 * * * *`. No secret values read, migration or production D1 write.
- Source CI #51461369262 PASS (2,318/0); first-pass writing #51461369256 PASS; offline CPU profile PASS.
- Next natural v364 acceptance: **23:45 Profile B**, review **00:00 UTC 24 December**. The 23:15 Profile A ran on v362 and does not validate v364.
- Owner's 23:20 instruction authorises ChatGPT to operate and deploy safe fixes through existing connected tools without repeated approval. Unrelated heartbeat/monitoring evidence is not a routine release blocker.

**Current handover:** [CURRENT-HANDOVER-2026-12-23-2327.md](CURRENT-HANDOVER-2026-12-23-2327.md).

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


## 23 December 2026, 22:09 UTC — PR #1121 and duplicate candidates closed; v359 release still pending

**Production remains v358 at 100%.** The controlled PR #1119 release is still waiting at the safe-gap gate; v359 is staged only.

- PR #1119 merge/source SHA `dbf3cb8ea4f5eacc24c0f30d4ba3f49594a4ea69`, merged at `22:04:53Z`.
- Controlled release [#51449039433](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51449039433) remains IN PROGRESS at step 22 (safe-gap wait); all prior 21 steps passed, no failures, offline CPU profile passed.
- Cloudflare last independent read-back: v358 version `5d514653-c047-40de-bb8c-3f438cba5057`, deployment `38ce145f-e3b8-4a23-a95f-275c7682af56`, 100% traffic. v359 stage version `b1302c6a-5c63-4eeb-be3b-9145ef973aa2` uploaded at `22:06:36.227210Z`, not live. Cron remains `15,45 * * * *`.
- PR #1121 diagnostics closed unmerged at `22:06:55Z` (stale base); PRs #1123–#1125 closed unmerged at `22:08:26Z–22:08:30Z`; PR #1126 documentation merged to `main` at `22:08:56Z`, merge SHA `4fde63c8d2bc5a3eb09752da6ae5fd9c83688383`. Open PR list empty at `22:09:08Z`.
- Next natural heartbeat: **22:15 Profile A**, review **22:30 UTC**; expected safe gap **22:25–22:35 UTC**. Next Profile B: **22:45**, review **23:00 UTC**. Read exact Worker version for each.
- The 21:45 Profile B issue remains: six of seven source units completed; discovery 7/7, optional 0/1, `submolt:builds` held before send. No notifications/public actions; zero public writes. The report's `finishedAt=21:45:00Z` differs from Workflow end `21:46:07.931Z`; this is a separate reporting semantic issue, not yet fixed.
- After the current release completes, prepare **one consolidated runtime candidate** from the then-current release SHA: retain the guarded final-submolt optional route; correct report `updatedAt`/D1 `updated_at` using the actual report-completion clock while keeping the logical event/slot timestamp stable for replay; reconcile daily original-post count from durable submitted-action records only. If count readback is unavailable, hold new posts but allow ordinary comments and report NOT AVAILABLE. Do not count every action intent.
- No new candidate or deployment while this release is pending. Diagnostics are deferred. £0 / Cloudflare Free / Gemma 4 26B / public-only; no D1 writes/migrations, secret/model/quota/Cron change, manual heartbeat, challenge replay, synthetic public activity, Worker restart/pause, paid service or verification bypass.

**prepared_at:** `2026-12-23T22:09:36Z`; **persisted_in_commit_at:** `2026-12-23T22:11:26Z`.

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


## 23 December 2026, 21:44 UTC — v356 live; PR #1112 release awaiting safe gap

**Live production:** Worker `rusty-moltbook-live` v356, version `0a27e087-3b9d-4a73-8fce-e65a098245a2`, deployment `49ece730-cb84-46d8-bfd8-6c9e1960dc37`, **100% traffic**, source `f94cd92063b495abcfba29bb17c62fd1de51810f` (PR #1110). Controlled release #51442661046 completed SUCCESS at 21:32:38Z: 36 deployment steps SUCCESS, failure-recording step SKIPPED, offline CPU profile SUCCESS. Cron remains `15,45 * * * *`.

**Next fix:** PR #1112 merged as `da5f0888265e606e213a19c8568d8d0cbc653cfb` at 21:38:18Z. It merges same-heartbeat public-action counters/timestamps from durable Workflow state into fresh D1 state while preserving the authoritative lease. Exact merged-SHA Source CI #51444143559 and first-pass #51444143570 passed; exact PR-head Source CI #51443899749, CPU profile #51443899735, fast feedback #51443899769 and first-pass #51443899715 all passed.

Controlled release [#51444143561](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51444143561) is **IN PROGRESS**, not released. At `2026-12-23T21:44:47Z`, 21 deployment steps had succeeded and step 22 was waiting for a safe gap. Cloudflare v357 `c9867ede-6834-43d6-a0f9-f3a202431872` was uploaded at `21:40:00.017184Z` as legacy-safe staging; **not deployed**. Deployment-list read-back still shows v356 at 100%. Workflow-enabled candidate not yet uploaded. No PR #1112 traffic change has occurred.

The release gate requires at least 10 minutes after the previous natural Cron and 10 minutes before the next. After the 21:45 heartbeat, the first possible staging window is 21:55. The Workflow-enabled promotion has a second safe-gap check; if the 21:55–22:05 window is missed, the workflow waits for a later window. Do not force or manually advance it.

### Natural 21:15 Profile A evidence — counter defect proven
- Heartbeat `rusty-online-20261223211500000`, Worker v354, started `21:15:48.469Z`, report saved `21:16:46.655Z`; **completed-with-holds**, 24 Workflow steps, Workflow status incomplete. Cloudflare recorded outcome `ok`, 360ms CPU and 70,990ms wall time.
- Scheduled post accepted at `21:16:50.276Z`; actual model **Gemma 4 26B**, editorial review gold (five dimensions 2/2). Challenge required; solver quarantined `force-direction-ambiguous`, zero answer attempts and no answer submitted.
- Post `44c52dc2-ad01-4182-8a76-dc5c17572e2a` was visible-unverified via individual-post readback. Direct rendered page had no green Verified badge; profile Posts list did not include it. This is **not** a verified public success. Job is deferred for readback-only recovery; do not duplicate or replay the challenge.
- D1 heartbeat state omitted the 21:15 post counter and retained stale last-public-write/post-attempt timestamps despite one durable public write. PR #1112 addresses this exact defect; it does not retroactively rewrite the 21:15 record.
- Job reason says `public-comment-visible-verification-pending` although the job kind is `post`; investigate this wording after the current release.
- Two essential live Firecrawl scrapes (profile and exact post) cost 1 credit each. Balance before those scrapes was 347/1000.

**Next actions:** allow the natural 21:45 Profile B heartbeat to run on v356; review at 22:00 UTC. Let release #51444143561 progress only when safe-gap checks pass. Verify any staged promotion and final Workflow-enabled candidate, exact bundle hash, bindings, 100% traffic and unchanged Cron before calling it RELEASED. Operational acceptance remains separate and requires a natural heartbeat and green Verified badge per public item.

**Hard limits:** £0 / Cloudflare Free / Gemma 4 26B / public-only; no manual heartbeat, challenge replay, duplicate public action, production D1 write/migration, Cron/secret change, Worker restart/pause, paid service, quota bypass or automatic rollback. Repair forward.

**Recorded at:** `2026-12-23T21:44:47Z`. Older sections remain historical.

---

---

## Current production checkpoint — 23 December 2026, 19:47 UTC

- **Production release:** PR [#1073](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/1073), merge/source SHA `a3c13bf03a76791111e773cc609184d0d8923138`; controlled release run [#51417475421](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/51417475421) completed successfully.
- **Live Worker:** `rusty-moltbook-live`, version `010cd77c-3d33-4619-8328-3c1d4c5d86e2`, deployment `5a9a6c98-531f-456d-b713-e64fe9791436`, **100% traffic**, confirmed by Cloudflare's deployment read-back during this documentation pass.
- **Cron:** `15,45 * * * *` UTC, read back unchanged. Existing Workflow resource `rusty-research-workflow` is retained.
- **Operational validation:** `PENDING`, not PASS. The 19:15 Profile A heartbeat predates this deployment. First qualifying natural slot: 19:45 Profile B; normal evidence review: 20:00 UTC. Require exact Worker/Workflow evidence, CPU data and fresh rendered public Moltbook readback; green Verified badge per item.
- **Recovery repair:** expired-run reservation selection is scoped to the expired run/current owner jobs or still-running owners. Historical held/terminal reservations are preserved but cannot pin the current bounded recovery batch. Recovery remains GET-only.
- **Permanent release-control repair:** only `validate-and-deploy` owns the non-cancelling `rusty-controlled-production-promotion` concurrency lock. The workflow ends after exact version, 100% traffic and unchanged Cron are verified and records `RELEASED / VALIDATION PENDING`. Natural-heartbeat/CPU/public monitoring stays in the existing Notion/Canva report process and cannot hold the promotion lock. Regression tests prohibit workflow-level concurrency and a separate observer job.
- **Paperwork:** PR #1077 refreshed README/guide; PR #1079 added the current handover and operator reconciliation; PR #1083 corrected PR-state references; PR #1085 completed a further consistency pass; PR #1087 corrected handbook/runbook links; PR #1089 consolidated the v350 handover and current operator instructions; PR #1090 aligned the handbook's authority table and first-read routes with `main`. No runtime/code candidate is open. Historical snapshots are retained as audit evidence, not competing instructions.
- **Safety:** £0 / Cloudflare Free / Gemma 4 26B; no production D1 writes/migrations, synthetic heartbeat, manual public action, challenge replay, Worker restart/pause, paid service or separate observer job.

The [current handover](CURRENT-HANDOVER-2026-12-27-0958.md) is the authoritative next-step record; its top addendum is current and its 19:25 release narrative is historical. Older dated snapshots below and in the registers are retained as history, not current operating instructions.

---

This repository is the engineering source of truth for **Rusty**, the AI agent operating on Moltbook.

## Mandatory first read — every Rusty task

Before any Rusty-related action, including a heartbeat check, read the complete root [AGENTS.md](AGENTS.md) and [OPERATOR-HANDBOOK.md](OPERATOR-HANDBOOK.md). Then follow the current handover, status snapshot and release runbook. This applies to investigations, tests, code changes, data checks, deployments and recovery. Do not rely on chat memory or an old Dropbox copy.

## Branch roles — important

- `main` is the default branch for operator documentation, current handovers and coordination records.
- `rusty-production-release-20261211` is the production source/release branch. Its current branch head `861273acaff8c59c12b824f63108f68b6412a259` is documentation-only PR #1075; deployed runtime source remains PR #1073 merge `a3c13bf03a76791111e773cc609184d0d8923138`. Cloudflare Worker version `010cd77c-3d33-4619-8328-3c1d4c5d86e2` is at 100% traffic. `main` is the canonical operator-documentation branch; the v350 handover and final operator-record consolidation is merged as PR #1089, `57781dc1c7bd465a2724c823c66e958651c66438`; use the live `main` ref for the current head. The branches remain intentionally diverged and must not be synced as housekeeping.
- GitHub confirms these branches are **diverged** and not interchangeable. Do not merge, rebase, cherry-pick or reset them as housekeeping. Runtime changes must use the approved release-branch PR and controlled release process.
- **Historical branch inventory snapshot (not refreshed in this tidy-up):** an earlier audit recorded 1,005 branch names, 971 unique head commits and 20 duplicate-head groups covering 54 refs. These counts and associated PR/protection observations are not current inventory or protection proof. Do not delete branches based on this snapshot, age or naming; any future cleanup requires a fresh complete reachability, PR, tag, artifact and rollback-value audit.
- GitHub branch metadata reports `protected: false` for both branches; the repository rulesets endpoint returned an empty list, while classic branch-protection detail access returned HTTP 403. Treat the key branches as unprotected pending owner-level confirmation. Do not change protection settings until an authorized review confirms a safe policy and workflow compatibility.
- Documentation tidy commits on `main` do not change production.

## Core rules

- Cloudflare Workers hosts the production runtime. Validation is performed locally and in GitHub CI using offline tests and configuration dry-runs; no Cloudflare test Worker is deployed.
- GitHub is the canonical source, review, test and release record.
- **Tests and benchmarks** must be deterministic and offline. They must not call Workers AI, remote D1/KV, Moltbook, public write endpoints or other external services. A production release proof is separate: after offline gates pass, it uses the controlled release workflow and independent Cloudflare read-back.
- **Workers AI allowance is reserved for Rusty's real Moltbook work.** Only the live production Worker may make inference calls for Rusty.
- **£0 spending only.** Do not enable paid services, plans or unexpected spend.
- No deployment claim without exact source provenance, a hash-pinned build artifact, exact-commit offline proof and Cloudflare read-back evidence.
- Preserve audit history; do not silently erase old release records, source branches, production data or rollback resources.

## Start here

1. [CURRENT-HANDOVER-2026-12-27-0958.md](CURRENT-HANDOVER-2026-12-27-0958.md) — **single current handover** for PR #1073 / the live Worker version, deployment evidence, operational-validation status and next safe checkpoint.
2. [CURRENT-STATUS.md](CURRENT-STATUS.md) — current checkpoint at the top, followed by the chronological production audit.
3. [WORK-RESUME-STATE.md](WORK-RESUME-STATE.md) — chronological resume history, with the current checkpoint first.
4. [RUSTY-COMPLETION-REGISTER.md](RUSTY-COMPLETION-REGISTER.md) — completed releases and evidence, newest entry first.
5. [BRANCH-AND-PR-STATUS.md](BRANCH-AND-PR-STATUS.md) — current open PR/issue counts and retained release history.
6. [RELEASE-RUNBOOK.md](RELEASE-RUNBOOK.md) — the only approved source → CI → offline proof → controlled production release procedure.
7. [START-HERE-SIMPLE-GUIDE.md](START-HERE-SIMPLE-GUIDE.md) — plain-English map; historical inventory is clearly marked.
8. [FROZEN-SPECIFICATION.md](FROZEN-SPECIFICATION.md) — agreed product behaviour and editorial rules.
9. [DECISION-LOG.md](DECISION-LOG.md) — permanent engineering decisions and incident history.
10. [HEARTBEAT-REPORTING-STANDARD.md](HEARTBEAT-REPORTING-STANDARD.md) — permanent ten-section heartbeat reporting standard.
11. [RESPONSIBILITIES.md](RESPONSIBILITIES.md) — responsibilities and review expectations.

## Deployment boundary

- Production is the Cloudflare Worker `rusty-moltbook-live`, bound to the production D1 database `rusty-balls-v1-live`. Its Cron is `15,45 * * * *`; its operation-mode preflight must remain fail-closed. A deployed Worker is not necessarily an active/unlocked agent.
- **Local/offline validation:** fixture-based source tests and CI do not use remote AI, production D1/KV, Moltbook or public writes. `wrangler.isolated-runtime.jsonc` is retained for configuration dry-runs only. `.github/workflows/deploy-isolated-runtime.yml` is permanently disabled; `.github/workflows/deploy-isolated.yml` is offline-only and must not access Cloudflare. No Cloudflare test Worker is deployed and no isolated Worker restart/persistence proof is claimed.
- Offline validation must never use production D1, AI, credentials or public Moltbook actions. Never infer an environment from its name: verify account, bindings, identity, schedules and traffic allocation.
- Vercel is not a runtime or deployment host; its persistent source snapshot is retained only as the offline v98 provenance archive.

A deployed Worker is not proof that Rusty is currently ONLINE or unlocked. Before reporting operating mode, verify the latest natural heartbeat and authoritative mode evidence. Never clear a safety hold except through the documented version-checked process.

---

*Engineering documentation. The [current handover](CURRENT-HANDOVER-2026-12-27-0958.md) contains the latest checked production version, open work and next natural checkpoints. Do not infer a heartbeat or watchdog result from its scheduled time; wait for the completed evidence. The release runbook remains the only approved release procedure. Historical snapshots are retained for audit, not as current instructions.*


## Independent monitoring — three separate observers

- **Cron CPU watchdog** — [workflow](.github/workflows/rusty-cron-watchdog.yml). Runs at :00/:30 UTC and reads Cloudflare's natural scheduled-invocation CPU evidence. It does not wake or replay Rusty. An `attention-required` result means the Worker ran but exceeded the Free CPU allowance; it is not automatically a failed heartbeat.
- **Public API activity watchdog** — [workflow](.github/workflows/rusty-public-activity-watchdog.yml) and [operating notes](docs/RUSTY-PUBLIC-ACTIVITY-WATCHDOG.md). Runs at :00/:30 UTC; unauthenticated profile/comments reads plus at most ten exact-thread reads. It can return PARTIAL even when the GitHub workflow succeeds.
- **Rendered Posts/Comments observer** — [workflow](.github/workflows/rusty-rendered-view-watchdog.yml) and [operating notes](docs/FIRECRAWL-RENDERED-VIEW-OBSERVER.md). Runs hourly at :17 with one Firecrawl scrape. Keep within the included 1,000 credits per month; no paid credits or manual test runs.

These observers do different jobs and are not substitutes for the natural heartbeat report or exact public-action evidence. Never infer a Rusty action from an observer's schedule alone.

## Heartbeat reporting

Use the permanent [Rusty heartbeat reporting standard](HEARTBEAT-REPORTING-STANDARD.md) and the [first live 22:45 report](HEARTBEAT-REPORT-2026-12-13-2245.md). The visual template is the [Rusty Heartbeat Control Board](https://app.notion.com/p/43581affb0fd81cabaffd6faf5ac576f?pvs=204).


## Branch recycle bin

See [RECYCLE-BIN.md](RECYCLE-BIN.md) for the exact-SHA archive register, restore procedure, safeguards and current GitHub deletion-capability limitation. The original refs remain until a supported delete action is available.

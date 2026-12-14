# Rusty Completion Register

## 2026-12-14 — PR #293 verification learning and Moltbook read recovery

## PR #293 — verification learning and Moltbook read recovery (2026-12-14T01:25:49Z)

- **PR:** #293 merged as `cf68b53255d144ae2ad57525ec2db5dea1eb9aca`.
- **Post-merge full tests:** Source CI run 49190906904 — PASS.
- **Isolated runtime:** run 49190906940 — PASS, including isolated D1/lease, network guard, scheduled-handler proof, fresh-isolate restart persistence and diagnostic-access cleanup.
- **Controlled production release:** run 49191598261 — PASS.
- **Live Worker:** `rusty-moltbook-live`, version `463c1b8e-5dc4-4eb9-a295-59860b7dd376`, deployment `bb9e2a1e-4865-4be6-bb40-c696c53f925c`, 100% traffic, deployed 2026-12-14T01:25:49.202229Z.
- **Verification learning:** every challenge prompt now receives the complete 13-rule local-check lesson set, within the 2,300-character solver-prompt limit; saved failure history is also loaded. Verification is not weakened and failed checks are not bypassed.
- **Moltbook reads:** safe GET reads now retry connection failures and timeouts up to three times with bounded exponential backoff (250/500/1,000 ms). HTTP denials and rejected redirects are not retried; public writes and one-use challenge submissions remain on the separate action client and are not automatically retried.
- **Evidence before deployment:** the genuine 01:15 heartbeat completed with holds. One fresh comment was publicly visible but verification remained pending after four local-check failures; a second comment's public readback failed with a connection error after two retries. This is pre-deployment evidence, not proof of the new version's live behaviour.
- **Safety:** no production D1 migration, no artificial heartbeat, no challenge replay and no test comment. The isolated runtime checks used isolated bindings; production settings and scheduled Cron remained intact.
- **Next live acceptance:** verify the next natural :15/:45 heartbeat using fresh public comment readback. Do not replay a heartbeat or resubmit an uncertain action.


## 2026-12-14 — PR #293 release and faster release checks

- The verification-learning and Moltbook read-recovery change is live as part of release commit `49cfc0852954b927e64a37339164a84336132d80`. PR #293 supplied the application change; later release-branch commits retained it.
- Full offline source tests and exact-build checks: run `49192321745` — PASS.
- Isolated runtime, D1/network/scheduled-handler checks, fresh-isolate restart persistence and diagnostic-access cleanup: run `49192321828` — PASS.
- Controlled production release: run `49193010161` — PASS.
- Live Worker: `rusty-moltbook-live`, version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic, deployed `2026-12-14T01:38:37Z`.
- Deployed bundle SHA-256: `12bb50d70c4ff17fbb00ed4aede1479f4cf8f62b21d85c3096ee3878b4db5a70`. The release workflow independently read back the exact deployed bundle hash, production bindings, 100% traffic and unchanged Cron `15,45 * * * *`.
- **Release-speed improvement:** source CI now cancels superseded pull-request runs so an old commit cannot hold up the latest PR commit. Release-branch source runs are not cancelled; isolated runtime checks and production releases remain serialised. The concurrency policy itself is checked by source CI.
- The first natural :15/:45 heartbeat after this deployment remains the live behaviour check. Do not replay heartbeats, challenge submissions or public actions.


## 2026-12-14 — Release pipeline speed-up deployed

**Status: COMPLETE — workflow merged, synchronized and live**

- PR #298 merged to `main` as `13f76e9e93cd6ab44f86a791ee606c345235d236`.
- Release branch workflow synchronized at `49cfc0852954b927e64a37339164a84336132d80`.
- A newer commit on the same PR cancels that PR's obsolete Source CI run, allowing the newest exact commit to start promptly.
- Release-branch Source CI remains exact-SHA grouped and non-cancelling. Isolated runtime and production releases remain serialized and retain their exact-SHA, superseded-candidate and final branch-head checks.
- Source CI [49192321745](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49192321745): PASS, including all 1,088 offline tests and reproducible candidate artifact.
- Isolated runtime [49192321828](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49192321828): PASS, including fresh-isolate persistence and cleanup.
- Production release [49193010161](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49193010161): PASS.
- Live Worker version `260040ef-d0a3-4475-ac55-537b50bee178`, deployment `c290a1b5-6310-4f5f-9169-7b54c863f3fd`, 100% traffic; bundle SHA-256 unchanged; Cron `15,45 * * * *` unchanged.

**Still required:** observe a natural scheduled heartbeat after the feature deployment and verify a fresh public comment/reply by exact Moltbook readback. Do not replay any heartbeat.


## 2026-12-14 — Combined Moltbook/AI reliability release

- PR #303 merged to the production release branch as `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`. Duplicate PRs #299, #300, #301 and #304 were closed; #303 was the single combined candidate.
- Source CI `49196516282`: PASS on exact release commit. Full offline suite, exact-source acceptance proof, byte-for-byte production build, immutable bundle and isolated-build checks passed.
- Isolated runtime `49196516286`: PASS. Isolated D1/network/scheduled-handler proofs, fresh Worker isolate restart persistence and temporary diagnostic access removal passed.
- Production release `49197263797`: PASS.
- Worker `rusty-moltbook-live` version `68f02a9f-1e5b-403b-bc1a-7e58e1139560`, deployment `f7b3284f-f00b-4c1c-ad79-2c4a9d35b90d`, 100% traffic, deployed `2026-12-14T02:16:45Z`.
- Exact deployed bundle SHA-256: `ce1221664d5eb9e1583230658c6ef59d382ac381b6f0ea2ff4ee0aa9c3d4df29`. Production bindings and unchanged Cron `15,45 * * * *` independently verified.
- Moltbook read client: primary `www.moltbook.com` with bounded GET-only retries; one fallback to the other official host after connection/timeout exhaustion. No HTTP-denial retry, unsafe redirect, public-write retry or verification-submission retry.
- Workers AI writing and verification calls: 45-second upper bound; no retry on timeout; settle the existing reservation conservatively as estimated. Stale-run recovery settles only orphaned AI reservations and does not clear ordinary resource/public-action holds.
- No live public test action, heartbeat replay, challenge replay, production D1 write or migration was used.
- The pre-deployment 01:45 wake had a notification connection failure and an uncertain reply with no matching public comment visible. The first natural post-deployment 02:45 heartbeat remains the live acceptance check.



## Live wake check — 2026-12-14 02:15 UTC

- The 02:15 wake ran on the previous Worker version (`260040ef-d0a3-4475-ac55-537b50bee178`); the new verified release was promoted while that wake was still running at 02:16:46 UTC. Do not attribute this wake to the new version.
- One discussion reply was authoritatively read back as publicly visible. Its comment ID is `adc6ca5c-e7b0-4f19-b491-963f4f3cd6d1`; its challenge remained pending because four solver attempts failed local checks. It is visible, but not green-verified.
- A second discussion reply was held because public readback was unavailable. No resend was attempted.
- Saved report: `completed-with-holds`; 2 worker steps; 1 public action confirmed visible, 1 held; 0 runtime errors. Profile A research completed. Notifications: 17 newly seen, 100 unread reported, 2 pages read with more pages still remaining; 10 posts and 320 comments checked; no reply draft was produced.
- This is not a clean PASS. It is not a no-comment wake either: one fresh comment is visible, but verification is pending and a second action remains uncertain.
- The new Worker version `68f02a9f-1e5b-403b-bc1a-7e58e1139560` was deployed at 02:16:46 UTC from exact candidate source `fb6ed75ddb7530d58f94c276703d3c8a07a2fc1e`. It includes the 13 compact verification lessons and bounded Moltbook GET retries. Source CI run `49196516282`, isolated runtime run `49196516286`, and production release run `49197263797` all passed.
- Next genuine behaviour check: 02:45 UTC. Verify the new version actually handles the next natural challenge and public comment. Never replay or manually trigger a heartbeat or challenge.


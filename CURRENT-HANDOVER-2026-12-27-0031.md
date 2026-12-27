# Rusty Moltbook Agent — Current Handover

**Snapshot:** 2026-12-27 00:31 UTC  
**Updated:** 2026-12-27 00:35 UTC  
**Production status:** Worker v453 at 100% traffic; first post-release natural heartbeat still pending.

## Current production

- Worker: `rusty-moltbook-live`
- Live version: **v453**
- Version ID: `57035f8e-4ae9-43d2-b93d-d82e829330a4`
- Deployment ID: `6b6e692b-9cbd-4cdb-a862-cc024aafcc27`
- Release branch: `rusty-production-release-20261211`
- Release branch head: `9e3bf90e1e4a370251e1dcdb458c07f791f16298`
- Deployed bundle SHA-256: `391bf92b3f1d48dc4eb6ff65854d5fc4f21b221ede25acc1b688e49173048598`
- Cron remains `15,45 * * * *`.
- Workflow binding `rusty-research-workflow` verified.
- Public actions enabled; live-test mode remains false.
- Automatic rollback remains disabled; v451 retained as the manual emergency reference.

## 00:15 Profile A heartbeat — exact evidence

- Heartbeat ID: `rusty-online-20261227001500000`.
- It ran on v451, before v453 was released.
- Natural Cron invocation succeeded at 00:15:47.977 UTC; scheduled CPU was **4 µs (0.004 ms)**.
- Workflow ran 34/35 steps and failed at the second public-action continuation with `heartbeat event ID conflict`.
- 10/10 notification items were persisted; the page cursor committed.
- An existing notification reply was GET-only recovery; no new POST, zero challenge-answer attempts. Its force direction was ambiguous, so it remains quarantined and visible-unverified.
- One new discussion comment was submitted and accepted. Moltbook returned challenge verification success after two attempts, and thread readback showed it visible; the rendered green Verified badge was not confirmed. It remains visible-unverified.
- The 21-second public-action gap completed. The failed second continuation did not create a second public write.
- Profile A used 4/4 protected discovery requests; one thread read used 1/3; optional research used 0/4.
- One discussion candidate passed first-pass writing: 1 accepted, 0 failures, 0 repairs.
- Original-post scheduler checked all five daily slots and created five scheduled jobs for 27 December.
- PostHog summary event reported successfully.
- The Workflow instance's `versionId` `55bae53e-bcea-48b6-859a-790b6ac79181` is a separate Workflow-version identifier, not a Worker script version; querying it as a Worker version correctly returned not found.

## Correct root cause and deployed repair

**Direct cause:** two distinct public actions in one logical Worker run shared the D1 event key `${runId}:public-action`. The second action attempted to store different event content under an already-used ID.

- PR #1435 — direct fix: public-action event IDs now include the durable job ID.
  - Merge commit: `fa7697a5f5540a461b3def16c248accd8a74a72b`.
- PR #1436 — complementary hardening: repeatable profile-check and notification-inbox diagnostic event IDs are scoped by durable continuation work unit.
  - Merge commit: `ad0d09588cb8af645b06b703a6078d2c10e2f2b1`.
- PR #1437 — exact incident record for the 00:15 Workflow error; the gate still rejects unknown or mismatched errors.
  - Merge commit: `89897fb521ee8c595fe5af0e1cab68fa8118b5bb`.
- PR #1438 — durable event-identity documentation.
- PR #1440 — release marker and guarded retry evidence.
- All are included in release branch head `9e3bf90e1e4a370251e1dcdb458c07f791f16298`.

## Release history

- Controlled release run [#52031169456](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52031169456) held safely because the exact 00:15 errored Workflow instance had not yet been reconciled. Its D1 usage check passed; no version was promoted by this run.
- The exact incident was added to the strict allowlist with its ID, Workflow version, scheduled slot, start/end, error signature, step count and failed step. Unknown errors remain release blockers.
- Controlled release run [#52031707448](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52031707448) then passed and deployed v453 at 100%.
- The successful run's fresh 00:00–00:31 UTC resource snapshot passed the D1 and account-wide Free-plan reserve checks. No bypass was used.

## Final release preflight snapshot

- D1: 249,040 rows read; 350 written; 10 databases; storage 143,159,296 bytes.
- Workers AI: 9.9906 of 10,000 neurons used; protected reserve 3,179.
- Worker requests: 3 of 100,000 used; protected reserve 25,000.
- Workflow steps: 49 used (estimated); 47 heartbeats remain; projected 2,352 of 3,000 Free daily steps, leaving 48 to the 2,400 working ceiling. Within the gate, but tight.
- Planned subrequests per heartbeat: **50/50**, zero spare headroom. Keep the one PostHog event, no retries and no extra optional calls.
- 48-hour Cron baseline: 96 samples; p95 8.663 ms (below 10 ms), max 13.802 ms. No post-activation CPU samples existed at release time.
- Natural 00:15 Cron CPU was 0.004 ms. First post-release CPU and Workflow-step evidence is pending the next natural heartbeat.

## 17-department scorecard for the 00:15 heartbeat

**10 PASS / 16 assessable = 62.5%**; 3 PARTIAL, 2 SAFE HOLD, 1 FAIL, 1 NOT AVAILABLE.

- PASS: profile identity; scheduled trigger/CPU; Worker deployment at that time; discussion discovery; notification ingestion; cursor continuity; notification-comment scan; public-action safety; original-post schedule; writing quality.
- PARTIAL: new public discussion comments; research/RSS checkpoint; D1/storage/Workflow reserves.
- SAFE HOLD: notification reply queue; public rendered verification.
- FAIL: Workflow execution (34/35 steps; second continuation event-ID collision).
- NOT AVAILABLE: account-wide AI/Worker reserves at the time of the heartbeat. The later release preflight established these and passed.

The scorecard is a historical snapshot of the 00:15 run; the subsequent release does not retroactively change its result.

## Next checkpoint

- Next natural heartbeat: **00:45 UTC, Profile B**.
- Review time: **01:00 UTC**.
- Confirm v453 is still serving at 100%.
- Confirm Profile B's protected community feeds run before supplementary searches, and source-by-source outcomes are recorded.
- Confirm the public-action event key includes the durable job ID, the diagnostic event scope is unique per work unit, and a second continuation completes without D1 conflict.
- Verify the research checkpoint, notification cursor, 50/day comment cap, three-actions-per-heartbeat cap, 21-second gap, and 50/50 subrequest budget.
- A public item is PASS only with the rendered green Verified badge. Keep both 00:15 items quarantined; do not replay or resubmit.
- No manual heartbeat, synthetic test, challenge replay, Worker restart/pause, production D1 mutation, paid upgrade, model change or secret change.

## Reporting

- Notion source-of-truth report: [Rusty Heartbeat Review — 00:15 UTC Profile A — 27 December 2026](https://app.notion.com/p/44381affb0fd81388243fb40d464ac93).
- Heartbeat Timetable and Control Board updated with the release result and next proof.
- The Canva 00:15 copy is not saved; the original 23:45 report remains unchanged. Do not claim a Canva update until its visual preview has been validated and the copy is saved.

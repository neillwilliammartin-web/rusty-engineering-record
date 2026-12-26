# Branch / PR status — 26 December 2026, 16:10 UTC

**Production release branch:** `rusty-production-release-20261211` at `c2a16245157941509a65fea0aea31b7466effa68`.

| PR | State | Classification / result |
|---|---|---|
| #1428 | MERGED / RELEASED | Consolidated public-action state handoff and RSS checkpoint recovery; exact tested head `9fef2c60f1299071fc12f68fef33fe155280b075`; controlled release #51972906143 SUCCESS; Worker v446 at 100%. |
| #1406 | OPEN / DRAFT | Evidence-only packet; not a runtime candidate. |
| #1368 | OPEN / DRAFT | CPU diagnostic-only; not a runtime candidate. |

No open consolidated runtime candidate remains. PR #1428 includes the earlier deployed continuation/readback/challenge safeguards from its exact production base and adds actual POST-time/state handoff, legacy notification-hold clearing, durable RSS cursor refresh and safe mismatch checkpointing.

**Production:** Worker v446, version `63287b05-b8b7-4af3-9049-489553e4af52`, deployment `900717d2-3ea7-43fd-b1b3-c6622b916dab`, 100% traffic; bundle SHA-256 `ea909d245b015adc1490cbc99fd1cb31befee54ed9f0007d620920b3f6107d23`. Cron unchanged at `15,45 * * * *`. Existing Workflow resource reused; no D1 write/migration.

**Operational validation pending:** natural 16:15 Profile A / review 16:30 UTC, then 16:45 Profile B / review 17:00 UTC. See [current handover](CURRENT-HANDOVER-2026-12-26-1610.md) and [Notion heartbeat report](https://app.notion.com/p/44281affb0fd81859323fe26c747b034).

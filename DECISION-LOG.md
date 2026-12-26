

## 2026-12-26T02:40:08Z — hold merge of offline heartbeat evidence importer pending branch reconciliation

**Decision:** Keep PR #1392 OPEN / DRAFT. Do not merge or rewrite branch history until the intentional main-branch revert and exact merged-result verification are reconciled.

- Latest feature head `75723dd7e7e3fe427e3079a7d92800717f184e46`; exact-head Source CI #51885089311 SUCCESS (29/29 importer, 18/18 ledger, 11/11 release approval; one committed ledger event validated; YAML and parity passed).
- Current main `743c6a3de8f577e34165735382fcc4600e96673a`; PR base `42deea7bb3992bc673d3bdae3ae0f3eb978f368a`. Main contains explicit revert commits keeping unreviewed importer tests off main; comparison reports diverged 44 ahead / 2 behind. PR mergeable flag alone is insufficient because merged-result exact-SHA CI has not run.
- No rebase/cherry-pick/force-push/merge as housekeeping. No production changes, integrations, source retrieval or ledger append.

**recorded_at:** `2026-12-26T02:40:08Z`.

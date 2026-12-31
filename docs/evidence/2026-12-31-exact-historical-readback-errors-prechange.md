# Exact historical readback-recovery failures — pre-change audit

**Recorded:** 2026-12-31T04:49:06.682Z UTC  
**Release branch head:** `b84acca5e54403cfa4328eaba6f87824f24fee52`  
**Latest failed controlled release:** [52903604236](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52903604236)

## Verified evidence

The controlled release performed read-only Cloudflare Workflow inventory and exact detail reads. It again identified exactly five errored instances on pre-fix Workflow version `48986623-1e17-47c2-87a5-c4cc902e58e3`. All five have the exact error `RangeError: Workflow request-budget lane is exhausted: readback-recovery`; all have binding triggers, valid heartbeat IDs/scheduled times/profile, exact start/end timestamps and step counts. None has a failed Workflow step. The checker reports `allowlistMatch=false` for all five, so it correctly stops before upload/staging/promotion.

The exact identities and metadata are recorded in the latest release job log. The instances are:
- `rusty-online-20261231041500000` — Profile A, 37 steps.
- `rusty-online-20261231014500000` — Profile B, 35 steps.
- `rusty-online-20261230214500000` — Profile B, 34 steps.
- `rusty-online-20261230184500000` — Profile B, 20 steps.
- `rusty-online-20261230164500000` — Profile B, 33 steps.

## Root cause and fix already merged

PR #1649 merged as `b84acca5e54403cfa4328eaba6f87824f24fee52`. It preserves the exact pre-network `WORKER_SUBREQUEST_BUDGET_EXHAUSTED && notSent === true` signal through the nested primary comment-readback catch and the outer `readPublic()` boundary. The heartbeat engine then marks that blocked readback as not performed, so the envelope does not charge an additional recovery request that never reached the network. Ordinary network/readback errors remain safely unavailable; potentially-sent requests are still charged.

Exact source CI run 52903604222 passed; first-pass writing run 52903604186 passed; offline CPU profile passed. The controlled release reran against the merged fix but stopped only because these five pre-fix errors remain in Cloudflare's retained errored-instance inventory and are not yet individually registered in the exact historical allowlist.

## Decision

Add five identity-specific historical records, each matching every Cloudflare field exactly and tied to the merged fix commit. Preserve the 8-request readback-recovery lane and 49-request total. The reserve verifier must continue charging each historical errored instance at the full 49-step conservative allowance. Do not add a broad error-message exception, remove or downgrade the failures, suppress their resource accounting, or change any runtime/public-action limit.

This is not a claim that the five runs succeeded. They remain failed historical Workflow instances. Exact identity verification only permits the controlled release to proceed with a fix in place; any new instance ID or changed detail remains an immediate fail-closed blocker.

## Safety

The latest release run stopped before Worker upload, staging, Workflow mutation, Cron/binding change or traffic promotion. No production state changed. No D1 operation/migration, manual Workflow dispatch, synthetic heartbeat, challenge replay, public Moltbook action, direct Cloudflare query, secret/model/plan change or automatic rollback occurred.

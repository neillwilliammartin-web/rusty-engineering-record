# Readback budget exhaustion propagation — pre-change audit

**Recorded:** 2026-12-31T04:42:03Z UTC  
**Production release branch before change:** `rusty-production-release-20261211`  
**Exact branch head:** `40615a164d5d3e04744e029c3a73cced23044aac`  
**Failed controlled release:** [run 52902416794](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/52902416794), job `163780523638`.

## Verified production evidence

The controlled release's read-only Workflow inventory/detail check identified five errored instances. All five were on Workflow version `48986623-1e17-47c2-87a5-c4cc902e58e3`, all had the same `RangeError`, and none reported a failed step:

| Instance | Scheduled UTC | Profile | Workflow steps |
|---|---|---:|---:|
| `rusty-online-20261231041500000` | 2026-12-31 04:15 | A | 37 |
| `rusty-online-20261231014500000` | 2026-12-31 01:45 | B | 35 |
| `rusty-online-20261230214500000` | 2026-12-30 21:45 | B | 34 |
| `rusty-online-20261230184500000` | 2026-12-30 18:45 | B | 20 |
| `rusty-online-20261230164500000` | 2026-12-30 16:45 | B | 33 |

Exact error for each: `Workflow request-budget lane is exhausted: readback-recovery`.

## Root cause confirmed from source

- `src/worker/runtime-factory.js` creates a dedicated bounded `readback-recovery` fetch pool. Its budget wrapper rejects a request before calling fetch with `code=WORKER_SUBREQUEST_BUDGET_EXHAUSTED` and `notSent=true` when the lane is exhausted.
- `src/platform/moltbook-heartbeat-platform.js` correctly rethrows that hard budget signal from nested readback helpers, but its outer `readPublic()` catch currently swallows it and returns a generic `public-readback-failed` result containing only an error code. The `notSent` signal is lost.
- `src/application/heartbeat-engine.js` already handles the not-sent exception correctly: it sets `readbackPerformed=false`, so the Workflow envelope does not charge an additional recovery request that never reached the network.
- Because the platform swallowed the not-sent error, the engine incorrectly leaves `readbackPerformed=true`. The Workflow coordinator then tries to charge one more `readback-recovery` lane unit and throws the observed `RangeError` when the lane is already full.
- Existing regression test `tests/worker/public-action-workflow-coordinator.test.js` already proves that a propagated not-sent budget error must leave the lane at its exact limit, hold the uncertain action, and never issue a POST. The missing coverage is the platform boundary that swallowed the error.
- PR #1611 did not modify the platform/engine readback propagation path, so deploying it alone would not repair these failures.

## Planned narrow fix

In the outer `moltbook-heartbeat-platform.readPublic()` catch, rethrow only the exact internal signal `code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' && notSent === true`. Continue converting all ordinary readback/network failures to safe unavailable evidence. Do not rethrow budget errors whose request may have been sent.

Add a platform regression test proving a not-sent readback budget error is propagated unchanged. Rely on the existing workflow-coordinator regression to prove the engine then records `readbackPerformed=false`, leaves the lane at its exact limit, holds the uncertain action and sends no public write.

## Safety and release decision

- Do not raise the 8-request recovery lane, change the 49-request total, bypass the lane, mark any failed run successful, or add these five errors to the historical allowlist.
- The five instances remain recorded as failed. A corrected Worker release cannot erase them; it can only prevent this same accounting bug on future natural heartbeats.
- The previous release attempt stopped before artifact upload/staging/activation/traffic changes. Production is unchanged by that attempt.
- The next release must pass all existing exact-head checks and the controlled production reserve/CPU/Workflow/quiet-window/artifact/staging/100%-traffic gates. Natural Cron heartbeats only; no manual dispatch or synthetic replay.

No direct Cloudflare query, D1 read/write/migration, Worker/Workflow/Cron mutation, public Moltbook action, secret/model/quota change, paid resource or automatic rollback is performed by this repository change.
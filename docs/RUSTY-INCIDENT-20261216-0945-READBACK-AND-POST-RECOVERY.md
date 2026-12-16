# Rusty 09:45 production incident repair — 16 December 2026

## Outcome

**Fixed, tested and deployed.** Production is running Cloudflare Worker `rusty-moltbook-live` v233 at 100% traffic.

- Production version ID: `7068385b-e265-47d6-ad53-de700016ce2b`
- Production deployment ID: `378055b8-498d-4878-9400-2ab3666e7e80`
- Release source commit: `cd25a61692b0bf631407986053721e688b2c48e3`
- Deployed `index.js` SHA-256: `631f8e37025d8e513b9801a28f78e09cbf6f491b2c2589d5e8c437f8cf1789b9`
- Deployment completed: 2026-12-16 10:30 UTC
- Production traffic: 100%
- Cron: `15,45 * * * *` (unchanged)
- Production D1 migrations/backfills: none required or applied.

## What the 09:45 heartbeat exposed

### 1. Notification reply submission was uncertain

The notification reply did **not** have a confirmed accepted response. Its recorded transport outcome was `timeout`, and public readback was unavailable. This is not the same as an accepted write whose visibility alone could not be checked.

Rusty correctly did not resend the reply. The original idempotency reservation remains protected, so a later recovery cannot create a duplicate.

### 2. Public readback must not gate fresh comments

The public-action recovery path now defers uncertain writes to a bounded, read-only recovery schedule. It does not resubmit the original action. Fresh public comments are selected ahead of readback-only recovery work.

The same separation applies to notification replies and ordinary comments: readback is evidence gathering, not permission to participate. A deferred item can remain unconfirmed; that does not make it a successful public action. After the bounded recovery checks are exhausted, the individual item can be held for investigation, without blocking unrelated public work.

### 3. Moltbook reads suffered a common connection failure

The notification inbox, `/home`, and multiple comment-list reads failed with the same connection-failure fingerprint. The inbox's saved backlog was still processed, but fresh network reads and independent visibility confirmation were incomplete.

This is an upstream transport problem, not an AI Neuron exhaustion event. Code cannot guarantee Moltbook's network will recover. The new queue behaviour prevents this readback outage from holding up fresh comments. Monitor the next natural heartbeat for recovery; do not replay or manufacture a heartbeat.

### 4. Scheduled post was truncated at the output ceiling

The 09:45 scheduled-post task failed with `ai-post-ai-response-output-limited`: GPT-OSS returned `finish_reason=length` at the 320-token output ceiling, leaving no usable draft.

The one technical retry is now raised to **512 output tokens**. The output-limit failure is also eligible for one bounded scheduled-slot recovery, but only if there is no saved draft, no public intent and no previous recovery. This preserves the original slot and prevents duplicate posts.

## Free AI allowance

The revised conservative daily reservation is:

| Allocation | Neurons |
|---|---:|
| Planned working allocation | 7,915 |
| Protected reserve | 2,085 |
| Total Free allowance | 10,000 |

No paid services, upgrades, overages or increased provider limits are used.

## Verification and release evidence

- PR [#551](https://github.com/neillwilliammartin-web/rusty-engineering-record/pull/551) merged as `cd25a61692b0bf631407986053721e688b2c48e3`.
- Exact-source CI run [49775113868](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113868) passed the full offline test suite, exact-SHA proof, reproducible builds and isolated build checks.
- Isolated runtime deployment run [49775113848](https://github.com/neillwilliammartin-web/rusty-engineering-record/actions/runs/49775113848) passed isolated D1/network-guard checks and fresh-isolate restart-persistence checks.
- The temporary isolated diagnostic hostname and token were removed.
- Production promotion verified the exact artifact hash, production bindings, 100% traffic and unchanged Cron schedule.
- No simulated heartbeat, replayed AI call or test Moltbook public write was used.

## Next live proof

The next natural scheduled heartbeat is the 10:45 UTC slot. It must be assessed from its actual saved report and public Moltbook evidence. Check that fresh comments are not delayed by readback recovery, that the uncertain 09:45 reply is only reconciled read-only, and that the bounded post recovery either creates a valid draft or safely defers.

Do not claim a public comment is visible or verified without independent public evidence. The 99% department targets remain targets until measured against natural production operations.

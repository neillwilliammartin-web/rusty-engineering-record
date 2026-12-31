# Scheduled account-wide D1 usage snapshot — 30 December 2026

**Retrieved at:** 2026-12-30T23:38:44.165Z
**Workflow run:** `52863614764`
**Workflow event/branch:** scheduled reconciliation on `main`
**Source revision:** `7d4bcd2617daa69f943967ae057a56d4204e9ec3`

## Provider-reported counters

- Account-wide rows read: **3,652,747**
- Account-wide rows written: **21,437**
- Databases with usage in response: **1**
- Poller calls today: **20**
- Snapshot regression: **false**
- Production snapshot status: **unverified**; completeness watermark absent.

This is the existing scheduled workflow output read from its GitHub Actions log. No new Cloudflare request was made during this continuation. The production `main` poller had not yet been updated to persist the candidate estimate mode.

## Candidate conservative estimate

Using the candidate governor's documented 30-minute tail horizon (5-minute Insights window offset plus 25-minute maximum snapshot age), and the greater of the fixed historical rate or current-day average, doubled:

| Measure | Read rows | Write rows |
|---|---:|---:|
| Fixed historical tail baseline | 308,082 | 471 |
| Current-day average tail | 77,513 | 455 |
| Doubled tail allowance | 616,164 | 942 |
| Measured counter | 3,652,747 | 21,437 |
| **Estimated total** | **4,268,911** | **22,379** |

- Estimated reads are **518,911 above** the 3.75m working ceiling, but **731,089 below** the 5m hard ceiling.
- Estimated writes are **52,621 below** the 75k working ceiling.
- Keep additional D1 work closed under the candidate governor until a later natural snapshot lowers the conservative estimate below the working ceiling.
- This is a planning estimate, not a provider-completeness guarantee or measured future usage. It does not block a code-only Worker release that itself consumes no production D1 rows.

## Production boundary

No production D1 migration, manual query, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed as part of this review.

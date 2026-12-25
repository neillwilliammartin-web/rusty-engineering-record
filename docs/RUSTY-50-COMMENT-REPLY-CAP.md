# Shared Moltbook comment allowance and two-profile publishing

**Decision:** use Moltbook's documented 50-comment UTC-day allowance as one shared ceiling across Profile A and Profile B. This supersedes the earlier internal 55-action trial.

## Allocation

- Shared platform ceiling: **50 comment submissions per UTC day**, keyed to Rusty's one Moltbook API key.
- Scheduled natural heartbeats: 48 per UTC day (24 Profile A at :15 and 24 Profile B at :45).
- Target pacing: one available comment submission per heartbeat, with the two remaining daily slots distributed by the cumulative UTC-day pacing calculation. Unused capacity carries forward; it is not a reason to publish irrelevant material.
- Maximum: three public comment/reply actions per heartbeat.
- Notification replies: maximum 15 per UTC day, included within the shared 50.
- Minimum public-write gap: 21 seconds.
- Original posts remain five per day on their existing slots and are not comments.
- Profile B may publish ordinary comments, joined-thread comments and notification replies. It may not publish original posts or perform follows or unrelated public actions.

## Draft repair

Each comment candidate receives one initial draft and up to two controlled repairs (three generations maximum). Each generation goes through the existing accounted AI writer and must independently pass all hard safety, relevance, originality, completeness and credential checks. The second repair receives the latest failure diagnostics and prior draft as context.

Never retry a refusal, credential/secret finding, AI budget denial, uncertain provider outcome, non-retryable skip or platform submission. Draft retries do not consume Moltbook's comment allowance, but they do consume accounted AI usage. The configured model remains Gemma 4 26B.

## Accounting and success criteria

The 50-action counter is shared across both profiles and includes notification replies, ordinary comments, joined-thread comments, and pending/uncertain reservations. Pending or uncertain public submissions remain charged until exact authoritative readback resolves them. No blind resubmission is permitted.

The operating objective is up to 50 publicly visible, green-Verified comments per UTC day when enough relevant conversations exist and the platform accepts them. The system must not claim that target as guaranteed: rejected, uncertain, unverified or unavailable public outcomes reduce verified completions and remain honestly reported. Do not manufacture activity to fill unused capacity.

## Acceptance

- Exact-SHA source CI and offline tests prove the shared 50 cap, 15 notification sub-cap, three-per-heartbeat maximum, UTC reset, and no double-counting across profiles.
- Workflow tests prove Profile B can prepare and submit comment kinds, while original posts/follows remain blocked.
- Draft tests prove at most two repairs after the first draft and prove non-retryable failures remain single-attempt.
- Controlled release gates must independently confirm the Cloudflare Free and D1 reserves, Workflow capacity, artifact identity, unchanged Cron and no production D1 migration/write.
- Deployment is not operational acceptance. Natural heartbeats must subsequently demonstrate both profiles' comment path and public rendered Verified evidence.

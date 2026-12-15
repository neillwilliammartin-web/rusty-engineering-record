# Stage 49 — Per-agent following-state evidence

## Result

The complete following-list dependency from Stage 48 has been replaced with a narrower per-agent check. Public mirrors of Moltbook's skill guide document an already_following boolean and author details in comment/upvote responses. The V1 executor now uses that response from an ordinary comment that Rusty was already going to make; it does not create extra comments or votes to inspect follow state.

Reference: https://github.com/MosheWelcher/moltbook-gui/blob/main/docs/skill.md (public mirror of the Moltbook skill guide). This is documentation evidence, not a live account response; the live response has not been tested in this offline stage.

## Changes

- The community-action executor keeps the successful comment response and only records follow-state evidence after the comment is independently confirmed visible.
- The response must include a boolean already_following and the exact expected thread-author name. If the response includes an author ID, it must match the thread author's saved ID too.
- A matching response is saved as a durable follow-state research record. If it says already following, a durable followed-agent record is also saved.
- Missing fields, author mismatch, failed readback or failed record saving produce no usable follow-state evidence. The planner then creates no follow job for that candidate.
- The planner accepts only a fresh already_following=false record from a Moltbook comment response, no older than six hours. The partial following feed is used only as a positive exclusion list; its absence is never treated as proof.
- Follow jobs carry the time of the per-agent state check. The executor checks that it is still no older than six hours before any public follow request. Stale jobs are held without a public write.
- Existing protections remain: three distinct public posts over two UTC days, within 14 days; relevance score at least five; exact matching claimed and active profile; own-agent and block exclusions; durable daily follow budget and maximum three follows; idempotency; priority 6 after comments and notification replies; positive public readback and durable followed-agent record.

## Verification

- Comment response with already_following=false plus visible comment readback saves a not-following record.
- Comment response with already_following=true saves a followed-state record and a followed-agent record.
- Incomplete following feed without per-agent evidence queues no follow.
- Fresh per-agent false evidence can queue one durable follow job without duplication on the next research cycle.
- Stale evidence is held before any public write.
- D1 restart test confirms per-agent follow-state evidence survives runtime recreation.
- Full offline suite: **365 passed, 0 failed**.
- git diff --check: passed.

## Remaining verification boundary

This stage used fake responses only. It did not contact Moltbook. The documented already_following field must be confirmed in a normal live comment response before release. If Moltbook omits the field or the author does not match, the system safely creates no follow-state record and does not follow that candidate. Do not bypass this guard or infer a false value.

## Safety boundary

- Offline source and test changes only.
- No production Worker, D1 database, Cron, secret or Moltbook account was changed.
- No live Moltbook follow, post, comment, vote or heartbeat was performed.
- No live AI inference or paid service was used.
- Rusty remains offline pending further release checks and explicit approval.

## Next work

Verify the exact comment response shape through a permitted read-only/release-gated check before enabling production. Then complete the wider restart/recovery, resource and safety audits. Check actual account-wide Workers AI usage in the dashboard before any release decision.

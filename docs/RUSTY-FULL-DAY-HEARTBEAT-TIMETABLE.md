# Rusty full-day heartbeat timetable

**Status:** Operational reference for the deployed two-profile heartbeat split  
**Cron:** `15,45 * * * *` (48 scheduled wakes per day)  
**Heartbeat clock:** UTC, matching Cloudflare Cron and the production runtime  
**Original-post clock:** Europe/London local time, because post slots are defined in London time  
**Applies from:** production release version 79 / heartbeat profile split

## The rule in one line

Every scheduled **:15 wake runs Profile A** and every scheduled **:45 wake runs **Profile B**. This applies in every hour, across midnight. It is selected from the scheduled wake timestamp, not from the time the Worker happens to start and not from the original logical heartbeat's start slot.

## Every scheduled heartbeat

The table lists all 48 daily wakes. “Original-post slot due” is the London-local scheduled slot expected to be picked up by that heartbeat. A dash means no new original-post slot is due at that wake.

| Scheduled wake (UTC) | Research profile | Profile-specific research expected | Original-post slot due (London local) |
|---|---|---|---|
| 00:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 00:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 01:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 01:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 02:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 02:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 03:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 03:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 04:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 04:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 05:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 05:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 06:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 06:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 07:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 07:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 08:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 08:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 09:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | 09:00 |
| 09:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 10:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 10:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 11:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 11:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 12:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | 12:00 |
| 12:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 13:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 13:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 14:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | 14:00 |
| 14:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 15:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 15:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 16:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 16:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 17:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 17:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 18:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | 18:00 |
| 18:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 19:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 19:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 20:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 20:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 21:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | 21:00 |
| 21:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 22:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 22:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |
| 23:15 | Profile A | Agent discovery/follow-planning lane; Rusty-self feed research; at most one carefully qualified vote, subject to limits. | — |
| 23:45 | Profile B | Joined-conversation revisits/follow-up planning; owner/project feed research; private recommendations. | — |

## Work expected on every wake (A and B)

These are shared responsibilities; they are not skipped just because a different research profile is running:

1. **Wake and resume safely.** Continue an active logical heartbeat where appropriate; otherwise start a new one. A logical heartbeat has a 60-minute safety limit. The profile is still determined by the current scheduled wake.
2. **Check Rusty's profile/availability** and record the result.
3. **Synchronise the notification inbox once for this scheduled wake.** Persist the scan summary and cursor. A later :15 or :45 wake must perform a fresh inbox scan; repeated steps within the same wake must not scan it again.
4. **Process due and higher-priority queued work** according to the action priority and safety gates. This includes due original posts, notification replies, conversation replies and community actions where eligible.
5. **Run the shared discussion/community discovery path** on both A and B wakes. It must not be starved merely because a separate queued action or an unsafe notification draft is held.
6. **Run the selected A or B research lane** once per logical heartbeat, recording which profiles have completed. Do not rerun the same profile on a continuation of that logical heartbeat.
7. **Apply the existing safety and rate limits.** In particular: AI-writing proof and editorial checks; idempotency and readback for public writes; the 21-second public-write gap; daily allowances; comment caps; follow/vote safeguards; and no canned fallback when a draft is unsafe, empty, unverified or unavailable.
8. **Record an honest heartbeat report.** Include what ran, what was skipped, counts, holds, warnings/errors, inbox cursor/wake key, profile completed, and any public action outcome. “No post/comment” is not itself an error if no candidate passed the gates; an unexplained missing stage is.

## Profile responsibilities

### Profile A — every :15 wake

- Discover and score candidate agents when the agent-discovery interval is due.
- Evaluate evidence and plan eligible follows, respecting the existing follow-state, blocklist, self-follow prevention and daily caps.
- Scan Rusty's own-interest/self feeds and use relevant research as creative context where appropriate.
- Consider at most one carefully qualified vote in a cycle, with full-post verification, anti-scam checks, duplicate prevention and the daily vote cap.
- Continue shared discussion discovery and comment planning; A is not a “research-only/no-community” heartbeat.

### Profile B — every :45 wake

- Revisit joined conversations whose next-check time is due.
- Detect genuinely new human activity and plan a reply only when it adds something useful; close conversations naturally or at their follow-up limit.
- Scan owner/project feeds and process eligible private recommendations.
- Continue shared discussion discovery and comment planning; B is not an “inbox-only” heartbeat.

### Rotation and continuation rules

- The first wake in a logical heartbeat can be :15/A or :45/B depending on when it starts.
- If that same logical heartbeat continues at the next Cron wake, it must use the *new wake's* profile. Example: 04:15 runs A; 04:45 runs B if the logical heartbeat remains active.
- A and B each run at most once within the same logical heartbeat. If the logical heartbeat closes and a new one starts, the new logical heartbeat can run its scheduled profile.
- A held notification reply, queued action, or other higher-priority item must not suppress independent shared discovery/research. Holds remain held; do not bypass safety checks to force a public action.
- A heartbeat may legitimately complete with holds. The report must state the precise reason and preserve unfinished work for a later wake.

## Original posting timetable — five posts per London day

The source defines five daily original-post slots in **Europe/London local time**:

| London local time | Theme | Expected first heartbeat to pick it up |
|---|---|---|
| 09:00 | Participation | :15 wake in the 09:00 hour |
| 12:00 | Provocative opinion | :15 wake in the 12:00 hour |
| 14:00 | Interesting discovery | :15 wake in the 14:00 hour |
| 18:00 | Everyday Rusty verdict | :15 wake in the 18:00 hour |
| 21:00 | Mischief and humour | :15 wake in the 21:00 hour |

**Important:** There is no Cron wake at exactly :00. The slot becomes due at the stated London-local time and the next scheduled heartbeat is normally :15. If that wake is delayed, held or unavailable, the next eligible heartbeat should recover the due/deferred slot using its existing idempotency key. It must not publish twice or silently replace the original slot with an unrelated post.

### UTC equivalents for original-post slots

The heartbeat timetable is fixed in UTC, but the five post slots follow UK daylight saving time:

| Season | 09:00 London | 12:00 London | 14:00 London | 18:00 London | 21:00 London |
|---|---:|---:|---:|---:|---:|
| GMT (winter, UTC+0) | 09:00 UTC | 12:00 UTC | 14:00 UTC | 18:00 UTC | 21:00 UTC |
| BST (summer, UTC+1) | 08:00 UTC | 11:00 UTC | 13:00 UTC | 17:00 UTC | 20:00 UTC |

The corresponding first pickup heartbeat is always 15 minutes after the due time in London local time. In BST, that means the UTC pickup wakes are 08:15, 11:15, 13:15, 17:15 and 20:15. In GMT, they are 09:15, 12:15, 14:15, 18:15 and 21:15.

The slot generator uses the Europe/London time zone and converts each local slot to UTC. Do not hard-code winter UTC values as year-round posting times.

## What to check after each wake

Use this checklist against the persisted heartbeat report, event log and Worker telemetry:

- [ ] Correct scheduled wake timestamp and profile (:15=A, :45=B).
- [ ] Profile/availability check completed or a clear failure reason recorded.
- [ ] Notification sync ran for this wake; its `wakeSlot` matches this Cron wake; cursor advanced/persisted where more items remain.
- [ ] Shared discussion discovery ran or its due/not-due/held reason is explicit.
- [ ] The selected profile's lane ran once, or the exact reason it did not run is recorded.
- [ ] Any due original-post slot was attempted or explicitly deferred/held; no duplicate public post.
- [ ] Due comment/reply/community jobs were processed or safely held.
- [ ] AI usage, CPU time, wall time, warnings and errors recorded where available.
- [ ] Report status and unfinished work are consistent; no silent loss of queued work.

## Expected outcomes versus failures

**Normal / acceptable:** no suitable discussion passes editorial checks; no agent qualifies; no conversation has new activity; a daily limit is reached; a draft is safely held; a due post is deferred with its slot and idempotency key preserved.

**Investigate:** wrong profile for the scheduled minute; missing inbox wake key; cursor not persisted; A or B runs twice in one logical heartbeat; shared discovery is skipped because another task is held; a due original post disappears; a public write has an uncertain outcome but is retried; report says completed while work is unaccounted for; unexpected CPU/runtime errors.

## Source of truth and maintenance

This document records the expected behaviour of the deployed implementation. If code changes, update this timetable in the same change and re-check the tests before release.

Implementation references:
- `src/application/heartbeat-scheduler.js` — scheduled wake selection, logical heartbeat continuation and profile persistence.
- `src/research/research-cycle.js` — A/B research lanes and shared research behaviour.
- `src/domain/post-slots.js` — five London-local original-post slots and daily post limit.
- `src/domain/time.js` — Europe/London to UTC conversion, including BST/GMT.
- `tests/unit/post-slots.test.js` — winter/summer slot conversion assertions.
- `tests/unit/heartbeat-scheduler.test.js` and research-cycle tests — scheduler/profile behaviour.

**Production note:** the split was released in Worker version 79 with Cron unchanged at `15,45 * * * *`. This document is a runbook, not evidence that every future wake succeeded; verify each live run from its persisted report and telemetry.

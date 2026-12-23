import { createFakeClock, createFakePlatform, createFakeStorage } from './fakes.js';
import { createLimitTable } from '../../src/domain/limits.js';
import { createResourceLedger, getBudgetDecision } from '../../src/domain/resource-ledger.js';

export function createHarness({ now, visibleIds = [], apiOnlyPostIds = [], saveIntent = true } = {}) {
  const clock = createFakeClock(now);
  const events = [];
  const platform = createFakePlatform();
  platform.readbacks.push(...visibleIds);
  const submit = platform.submit.bind(platform);
  const readPublic = platform.readPublic.bind(platform);
  const apiOnlyPostIdSet = new Set(apiOnlyPostIds);
  const checkPublicProfile = platform.checkPublicProfile.bind(platform);
  platform.checkPublicProfile = async () => {
    events.push('profile-check');
    return checkPublicProfile();
  };
  platform.submit = async (action) => { events.push('submit'); return submit(action); };
  platform.readPublic = async (id, intent, submission) => {
    events.push('readback');
    const result = await readPublic(id, intent, submission);
    // Visible posts model the full public proof required for a green result:
    // author-filtered API listing plus the exact rendered Posts-tab badge.
    // Tests that need the weaker API-only case opt in with apiOnlyPostIds.
    if (result?.visible !== true) return result;
    if (intent?.kind === 'post') {
      if (apiOnlyPostIdSet.has(id)) {
        return {
          ...result,
          profileListed: true,
          renderedListed: null,
          profileReadbackSource: 'anonymous-public-profile-api-only',
          renderedVerificationStatus: 'unknown',
          renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: false, verified: false },
          readbackSource: 'anonymous-public-individual-post-api'
        };
      }
      return {
        ...result,
        profileListed: true,
        renderedListed: true,
        profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: true, verified: true },
        readbackSource: 'anonymous-public-individual-post-api'
      };
    }
    if (['ordinary-comment', 'notification-reply', 'thread-participation'].includes(intent?.kind)) {
      return {
        ...result,
        threadListed: true,
        readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', commentId: result.remoteId,
          found: true, verified: true
        }
      };
    }
    return result;
  };

  const storage = createFakeStorage();
  const save = storage.saveIntent.bind(storage);
  const record = storage.recordOutcome.bind(storage);
  const update = storage.updateJob.bind(storage);
  storage.saveIntent = async (intent) => {
    events.push('save-intent');
    return saveIntent ? save(intent) : false;
  };
  storage.recordOutcome = async (outcome) => { events.push('record-outcome'); return record(outcome); };
  storage.getPublicOutcome = async (id) => [...storage.outcomes].reverse().find(item => item.actionId === id) ?? null;
  storage.updateJob = async (job) => { events.push('update-job'); return update(job); };

  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 8_659, emergencyReserve: 1_341 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });
  const ledger = createResourceLedger(limits, { clock });
  // The heartbeat now checks the durable shared 50-action budget before any
  // comment/reply. Unit harnesses model the ordinary/notification ledger and
  // an empty joined-discussion reservation bucket unless a test overrides it.
  storage.getBudgetSnapshot = async (bucket, at) => getBudgetDecision(ledger, bucket, at);
  storage.getCommunityActionBudgetSnapshot = async () => ({
    buckets: { ordinary_comment: { committed: 0 } }
  });
  const nextHeartbeatAt = new Date(Date.parse(now) + 15 * 60_000).toISOString();
  const heartbeatState = {
    activeRun: null,
    recoveryAlarm: nextHeartbeatAt,
    nextHeartbeatAt,
    lastRun: null,
    lastPublicWriteAt: null,
    lastPostAttemptAt: null,
    lastPostJobHeartbeatId: null,
    postCountByUtcDate: {},
    postCountReadbackStatusByUtcDate: {},
    holds: []
  };
  storage.getSubmittedPostAttemptCountForUtcDate = async (utcDate) => ({
    status: 'available',
    count: heartbeatState.postCountByUtcDate[utcDate] ?? 0,
    submittedCount: heartbeatState.postCountByUtcDate[utcDate] ?? 0,
    invalidStartedAtCount: 0,
    nextUtcDate: new Date(Date.parse(utcDate + 'T00:00:00.000Z') + 86_400_000).toISOString().slice(0, 10),
    nextUtcDateCount: 0
  });
  return { clock, events, platform, storage, ledger, heartbeatState, ports: { clock, platform, storage, ledger } };
}

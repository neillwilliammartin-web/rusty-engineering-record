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
    const exactRemoteId = typeof result.remoteId === 'string' && result.remoteId
      ? result.remoteId : id;
    if (intent?.kind === 'post') {
      if (apiOnlyPostIdSet.has(id)) {
        return {
          ...result,
          remoteId: exactRemoteId,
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
        remoteId: exactRemoteId,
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
        remoteId: exactRemoteId,
        threadListed: true,
        readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
        renderedVerificationStatus: 'verified',
        renderedBadgeEvidence: {
          source: 'public-post-page-html', commentId: exactRemoteId,
          found: true, verified: true
        }
      };
    }
    return result;
  };

  const storage = createFakeStorage();
  const submissionMarkers = new Map();
  storage.savePublicActionPreparation = async (actionId, preparedAt, usageReservationId = null, heartbeatId = null, communityReservationId = null) => {
    const current = submissionMarkers.get(actionId);
    if (current) return { status: current.state === 'prepared' ? 'already-prepared' : current.state, submission: structuredClone(current) };
    const marker = { actionId, preparedAt, usageReservationId, heartbeatId, communityReservationId, state: 'prepared' };
    submissionMarkers.set(actionId, marker);
    return { status: 'prepared', submission: structuredClone(marker) };
  };
  storage.getPublicActionSubmission = async actionId => {
    const marker = submissionMarkers.get(actionId);
    return marker ? structuredClone(marker) : null;
  };
  storage.beginPublicActionSubmission = async (actionId) => {
    const marker = submissionMarkers.get(actionId);
    if (!marker || marker.state !== 'prepared') return { status: marker?.state ?? 'not-found' };
    marker.state = 'started';
    return { status: 'started', submission: structuredClone(marker) };
  };
  storage.savePublicActionSubmissionReceipt = async (actionId, receipt) => {
    const marker = submissionMarkers.get(actionId);
    if (!marker || marker.state !== 'started') return false;
    marker.state = 'receipt-saved';
    marker.receipt = structuredClone(receipt);
    return true;
  };
  storage.completePublicActionSubmissionReadback = async (actionId, resolution) => {
    const marker = submissionMarkers.get(actionId);
    if (!marker) return { status: 'not-found' };
    if (marker.state === 'readback-saved') return { status: 'already-completed', submission: structuredClone(marker) };
    if (!['started', 'receipt-saved'].includes(marker.state)) return { status: 'conflict' };
    if (resolution.state === 'uncertain') return { status: 'pending', submission: structuredClone(marker) };
    marker.state = 'readback-saved';
    marker.resolutionState = resolution.state;
    return { status: 'completed', submission: structuredClone(marker) };
  };
  storage.getNotificationCommentPageState = async () => null;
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
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });
  const ledger = createResourceLedger(limits, { clock });
  // The heartbeat now checks the durable shared 50-action budget before any
  // comment/reply. Unit harnesses model the ordinary/notification ledger and
  // an empty joined-discussion reservation bucket unless a test overrides it.
  storage.getBudgetSnapshot = async (bucket, at) => getBudgetDecision(ledger, bucket, at);
  storage.getCommunityActionBudgetSnapshot = async () => ({
    buckets: { ordinary_comment: { committed: 0, pending: 0, uncertain: 0 } }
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
    holds: []
  };
  return { clock, events, platform, storage, ledger, heartbeatState, ports: { clock, platform, storage, ledger } };
}

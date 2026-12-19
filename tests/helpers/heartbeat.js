import { createFakeClock, createFakePlatform, createFakeStorage } from './fakes.js';
import { createLimitTable } from '../../src/domain/limits.js';
import { createResourceLedger, getBudgetDecision } from '../../src/domain/resource-ledger.js';

export function createHarness({ now, visibleIds = [], saveIntent = true } = {}) {
  const clock = createFakeClock(now);
  const events = [];
  const platform = createFakePlatform();
  platform.readbacks.push(...visibleIds);
  const submit = platform.submit.bind(platform);
  const readPublic = platform.readPublic.bind(platform);
  const checkPublicProfile = platform.checkPublicProfile.bind(platform);
  platform.checkPublicProfile = async () => {
    events.push('profile-check');
    return checkPublicProfile();
  };
  platform.submit = async (action) => { events.push('submit'); return submit(action); };
  platform.readPublic = async (id, intent, submission) => {
    events.push('readback');
    const result = await readPublic(id, intent, submission);
    // A visible fake post models an author-filtered public Posts API list
    // response. Tests may override this to exercise direct-link-only cases.
    return intent?.kind === 'post' && result?.visible === true
      ? { ...result, profileListed: true, renderedListed: null,
          profileReadbackSource: 'public-profile-api-only-fallback',
          readbackSource: 'test-public-profile-api-and-individual-readback' }
      : result;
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
    ordinaryComments: { dailyLimit: 45, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 45 }
  });
  const ledger = createResourceLedger(limits, { clock });
  // The heartbeat now checks the durable shared 45-action budget before any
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
    holds: []
  };
  return { clock, events, platform, storage, ledger, heartbeatState, ports: { clock, platform, storage, ledger } };
}

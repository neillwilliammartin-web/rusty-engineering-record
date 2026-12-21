import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createJob } from '../../src/domain/jobs.js';
import { createD1 } from '../helpers/d1.js';
import { createFakeClock } from '../helpers/fakes.js';

const AGENT_ID = '00000000-0000-4000-8000-000000000001';

test('exhausting verification-check AI allowance does not stop notification writing or the D1 heartbeat', async () => {
  const db = createD1();
  const now = '2026-12-09T00:15:00.000Z';
  const clock = createFakeClock(now);
  const platformWrites = [];
  const platform = {
    async checkPublicProfile() {
      return { available: true, profileName: 'rustybollocks', publicRecentPostsCount: 0, publicRecentCommentsCount: 0 };
    },
    async submit(action) {
      platformWrites.push(action);
      return { accepted: true, actionId: action.id };
    },
    async readPublic(actionId) {
      return { available: true, visible: true, verified: true, verificationStatus: 'verified', remoteId: 'public-' + actionId };
    }
  };
  const runtime = createRustyWorkerRuntime({
    DB: db,
    MOLTBOOK_API_KEY: 'offline-test-key',
    MOLTBOOK_AGENT_NAME: 'rustybollocks',
    MOLTBOOK_AGENT_ID: AGENT_ID,
    MOLTBOOK_DEFAULT_SUBMOLT: 'general',
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'true',
    RUSTY_ISOLATED_NO_NETWORK: 'true',
    AI: { async run() { return { response: 'That memory note needs its source timestamp, mate; otherwise nobody can tell which version is current.', usage: { neurons: 18.25 } }; } }
  }, {
    clock,
    fetchImpl: async () => { throw new Error('offline test must not use network'); },
    enforceEditorialScore: false,
    platformOverride: platform,
    notificationsOverride: {
      async sync() { return { available: true, notificationsSeen: 0, replyJobsCreated: 0, pendingWork: [], warnings: [] }; }
    },
    researchOverride: { async runCycle() { return { warnings: [] }; } }
  });

  const verificationBudget = await runtime.repository.getBudgetSnapshot('aiVerificationChecks', now);
  const verificationAllowance = verificationBudget.dailyLimit;
  assert.ok(verificationAllowance > 0);
  const verificationReservation = await runtime.repository.reserveUsage(
    'aiVerificationChecks', verificationAllowance, 'verification-budget-exhaustion-seed', now
  );
  assert.equal(verificationReservation.ok, true);
  const settledVerification = await runtime.repository.settleUsage(verificationReservation.reservation.id, verificationAllowance, { usageSource: 'measured' });
  assert.equal(settledVerification.actual, verificationAllowance);

  const notificationDraft = await runtime.writing.draftComment({
    kind: 'comment',
    purpose: 'notification-reply',
    subject: 'A question about the project',
    context: 'The notification asks which saved agent-memory version is current and whether it includes a source timestamp.',
    sourceText: 'The thread says the saved agent-memory note needs a source timestamp so the team can identify the current version.'
  });
  assert.equal(notificationDraft.accepted, true, 'notification replies use their own AI allowance');
  assert.equal(notificationDraft.neurons, 18.25);

  const comment = createJob({
    id: 'ordinary-comment-after-verification-cap',
    idempotencyKey: 'ordinary-comment:after-verification-cap',
    priority: 2,
    reason: 'verify unrelated lanes remain active after verification allowance is exhausted',
    kind: 'ordinary-comment',
    sourceId: 'source-post-after-verification-cap',
    createdAt: now,
    scheduledAt: now,
    payload: { postId: 'source-post-after-verification-cap', text: 'A useful ordinary comment after the verification lane reaches its daily cap.' }
  });
  await runtime.repository.saveJob(comment);
  const result = await runtime.runScheduledStep({ runId: 'verification-budget-isolation' });

  const savedJob = await runtime.repository.getJob(comment.id);
  const modeRow = await db.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='operation_mode' AND record_id='singleton'"
  ).first();
  const mode = JSON.parse(modeRow.payload_json);
  const verificationBudgetAfter = await runtime.repository.getBudgetSnapshot('aiVerificationChecks', now);
  const notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);

  assert.equal(verificationBudgetAfter.status, 'exhausted', JSON.stringify(verificationBudgetAfter));
  assert.equal(notificationBudget.status, 'available');
  assert.equal(savedJob.state, 'completed', 'ordinary comments must remain eligible');
  assert.equal(platformWrites.length, 1);
  assert.equal(result.ran, true);
  assert.notEqual(result.heartbeatStatus, 'allowance-exhausted');
  assert.equal(mode.mode, 'online', 'one exhausted child bucket must not switch the whole Worker off');
});

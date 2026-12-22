test('main research Workflow keeps Profile B read-only when public-action repository markers are available', async () => {
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const events = [];
  const factory = (env, options) => {
    const instance = runtime.factory(env, options);
    instance.repository = {
      async getHeartbeatState() {
        return { activeRun: null, lastPublicWriteAt: null };
      },
      async listPendingPublicActionSubmissions(limit) {
        events.push(['pending-submissions', limit]);
        return [];
      },
      async listDueJobs() {
        events.push(['due-public-jobs']);
        throw new Error('Profile B must not select a new public action');
      },
      async getJob() { throw new Error('no due public action should load a job'); },
      async getPublicActionIntent() { throw new Error('no due public action should load an intent'); },
      async getPublicActionSubmission() { return null; },
      async updateJob() { return true; }
    };
    instance.ports.storage ??= {};
    instance.ports.storage.beginPublicActionSubmission = async () => ({ status: 'started' });
    instance.ports.storage.savePublicActionSubmissionReceipt = async () => true;
    instance.ports.storage.getPublicOutcome = async () => null;
    instance.ports.storage.recordOutcome = async () => true;
    instance.ports.storage.settleUsage = async () => true;
    instance.ports.storage.savePublicActionPreparation = async () => ({ status: 'prepared' });
    instance.ports.storage.getPendingUsageReservationForJob = async () => ({ status: 'not-found', reservation: null });
    instance.ports.storage.markUsageUncertain = async () => true;
    instance.ports.clock = { now: () => scheduledAt };
    return instance;
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId, scheduledAt, workProfile: 'b' } },
    step,
    env: {},
    runtimeFactory: factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.publicActionStatus, 'profile-b-read-only');
  assert.equal(outcome.publicActionWrites, 0);
  assert.equal(outcome.heartbeatCompletionStatus, 'not-pending');
  assert.deepEqual(events, [['pending-submissions', 1]]);
  assert.ok(step.calls.some(call => call.name.includes(':public-write:')));
  assert.equal(outcome.envelope.phase, 'complete');
});

test('main research Workflow invokes the durable public-action lane for Profile A', async () => {
  const profileAScheduledAt = '2026-12-21T20:15:00.000Z';
  const profileAHeartbeatId = 'rusty-online-20261221201500000';
  const step = durableStepStore();
  const runtime = runtimeFactoryCalls();
  const events = [];
  const factory = (env, options) => {
    const instance = runtime.factory(env, options);
    instance.repository = {
      async getHeartbeatState() {
        return {
          activeRun: { runId: profileAHeartbeatId, startedAt: profileAScheduledAt, leaseExpiresAt: '2026-12-21T20:45:00.000Z' },
          lastPublicWriteAt: null
        };
      },
      async listPendingPublicActionSubmissions(limit) {
        events.push(['pending-submissions', limit]);
        return [];
      },
      async listDueJobs() {
        events.push(['due-public-jobs']);
        return [];
      },
      async getJob() { throw new Error('no due public action should load a job'); },
      async getPublicActionIntent() { throw new Error('no due public action should load an intent'); },
      async getPublicActionSubmission() { return null; },
      async updateJob() { return true; }
    };
    instance.ports.storage ??= {};
    instance.ports.storage.beginPublicActionSubmission = async () => ({ status: 'started' });
    instance.ports.storage.savePublicActionSubmissionReceipt = async () => true;
    instance.ports.storage.getPublicOutcome = async () => null;
    instance.ports.storage.recordOutcome = async () => true;
    instance.ports.storage.settleUsage = async () => true;
    instance.ports.storage.savePublicActionPreparation = async () => ({ status: 'prepared' });
    instance.ports.storage.getPendingUsageReservationForJob = async () => ({ status: 'not-found', reservation: null });
    instance.ports.storage.markUsageUncertain = async () => true;
    instance.ports.clock = { now: () => '2026-12-21T20:16:00.000Z' };
    return instance;
  };

  const outcome = await runResearchWorkflowInstance({
    event: { payload: { heartbeatId: profileAHeartbeatId, scheduledAt: profileAScheduledAt, workProfile: 'a' } },
    step,
    env: {},
    runtimeFactory: factory
  });

  assert.equal(outcome.status, 'complete');
  assert.equal(outcome.publicActionStatus, 'no-due-public-action');
  assert.equal(outcome.publicActionWrites, 0);
  assert.deepEqual(events, [['pending-submissions', 1], ['due-public-jobs']]);
  assert.ok(step.calls.some(call => call.name.includes(':public-write:')));
  assert.equal(outcome.envelope.phase, 'complete');
});


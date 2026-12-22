import {
  completeHeartbeatAfterResearch,
  reconcileUncertainPublicAction,
  runHeartbeat
} from '../application/heartbeat-engine.js';
import { createPublicActionSubmissionReceipt } from '../domain/public-action-submission.js';
import { createRustyWorkerRuntime } from './runtime-factory.js';
import {
  advanceHeartbeatWorkflowEnvelope,
  createHeartbeatWorkflowEnvelope,
  getHeartbeatWorkflowStepName,
  getHeartbeatWorkflowStepOptions,
  validateHeartbeatWorkflowEnvelope
} from './workflow-envelope.js';

const MAX_HEARTBEAT_MS = 30 * 60_000;

function validNow(value) {
  const time = typeof value === 'string' ? Date.parse(value) : NaN;
  if (!Number.isFinite(time)) throw new TypeError('public-action Workflow requires a valid current timestamp');
  return new Date(time).toISOString();
}

function safeJob(job) {
  if (!job || typeof job.id !== 'string' || typeof job.kind !== 'string') return null;
  return Object.freeze({
    id: job.id,
    kind: job.kind,
    state: typeof job.state === 'string' ? job.state : 'unknown',
    reason: typeof job.reason === 'string' ? job.reason.slice(0, 160) : null,
    nextAttemptAt: typeof job.nextAttemptAt === 'string' ? job.nextAttemptAt : null
  });
}

function runtimeFor(runtimeFactory, env, envelope) {
  const runtime = runtimeFactory(env, {
    workProfile: envelope.workProfile,
    budgetScopeId: envelope.scopeId,
    subrequestBudgetSnapshot: envelope.subrequestBudgetSnapshot
  });
  if (!runtime?.repository || !runtime?.ports ||
      typeof runtime.ports.clock?.now !== 'function' ||
      typeof runtime.repository.getHeartbeatState !== 'function') {
    throw new TypeError('public-action Workflow runtime is missing heartbeat repository support');
  }
  return runtime;
}

/**
 * Run the existing policy-controlled heartbeat selector and one public write.
 * Intent persistence, usage reservation, action ordering, challenge handling
 * and the three-write/21-second limits remain in heartbeat-engine. The API GET
 * is deferred to the next durable step and automatic Workflow retries stay off.
 */
export async function runPublicActionSubmissionStep({
  step,
  envelope,
  env,
  notificationSyncSummary = null,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function' || typeof runtimeFactory !== 'function') {
    throw new TypeError('public-action submission requires durable step.do and a runtime factory');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  if (current.workUnit !== null ||
      !['notification-page', 'notification-reply', 'public-write'].includes(current.phase)) {
    throw new TypeError('public-action submission must follow completed notification work');
  }
  if (current.stepCount >= 45 || current.publicWrites >= 3) {
    return Object.freeze({ status: 'step-or-public-write-ceiling', envelope: current, heartbeatState: null,
      pendingHeartbeatCompletion: null, job: null, receipt: null });
  }
  const active = createHeartbeatWorkflowEnvelope({
    ...current,
    phase: 'public-write',
    workUnit: { kind: 'public-action', recordId: 'next-due' }
  });
  const stepName = getHeartbeatWorkflowStepName(active);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFor(runtimeFactory, env, current);
    const now = validNow(runtime.ports.clock.now());
    const heartbeatState = await runtime.repository.getHeartbeatState();
    if (typeof runtime.repository.listDueJobs !== 'function') {
      throw new TypeError('public-action Workflow due-job selector is unavailable');
    }
    const jobs = await runtime.repository.listDueJobs(now, 500);
    if (!heartbeatState || !Array.isArray(jobs)) {
      throw new TypeError('public-action Workflow could not load durable heartbeat state and due jobs');
    }
    const deadlineAt = new Date(Date.parse(current.scheduledAt) + MAX_HEARTBEAT_MS).toISOString();
    const result = await runHeartbeat({
      runId: current.heartbeatId,
      logicalHeartbeatId: current.heartbeatId,
      leaseMs: MAX_HEARTBEAT_MS,
      deadlineAt,
      jobs,
      heartbeatState,
      isContinuation: true,
      notificationSyncSummary: notificationSyncSummary ?? {
        available: false,
        durableBacklogAvailable: false
      },
      deferResearchToCoordinator: true,
      deferPublicReadback: true
    }, runtime.ports);
    const job = safeJob(result.job);
    const updatedHeartbeatState = await runtime.repository.getHeartbeatState();
    let receipt = null;
    let actionId = null;
    if (job && typeof runtime.repository.listPublicActionStatesForJobs === 'function') {
      const states = await runtime.repository.listPublicActionStatesForJobs([job.id]);
      const state = Array.isArray(states) ? states.find(item => item.jobId === job.id) : null;
      if (state?.intent && state?.outcome) {
        actionId = typeof state.intent.id === 'string' ? state.intent.id : null;
        receipt = createPublicActionSubmissionReceipt({
          transportOutcome: state.outcome.transportOutcome,
          submissionResult: state.outcome.submissionEvidence
        });
      }
    }
    return {
      status: result.status,
      job,
      actionId,
      receipt,
      resolution: result.resolution ?? null,
      transportOutcome: result.transportOutcome ?? null,
      publicReadback: result.publicReadback ?? null,
      publicWrites: result.publicWrites ?? 0,
      readbackOnlyRecovery: result.readbackOnlyRecovery === true,
      lastPublicWriteAt: updatedHeartbeatState?.lastPublicWriteAt ?? null,
      pendingHeartbeatCompletion: result.pendingHeartbeatCompletion ?? null,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });
  if (!persisted || typeof persisted.status !== 'string' ||
      !persisted.subrequestBudgetSnapshot ||
      (persisted.pendingHeartbeatCompletion !== null &&
        typeof persisted.pendingHeartbeatCompletion !== 'object')) {
    throw new TypeError('durable public-action submission checkpoint is invalid');
  }
  const needsReadback = persisted.publicWrites > 0 && persisted.resolution?.state === 'uncertain' &&
    persisted.job?.id;
  const next = advanceHeartbeatWorkflowEnvelope(active, {
    phase: needsReadback ? 'public-readback' : 'notification-page',
    workUnit: needsReadback ? { kind: 'public-readback', recordId: persisted.job.id } : null,
    cursor: current.cursor,
    completedWorkUnit: true,
    publicWrites: current.publicWrites + Math.min(1, persisted.publicWrites),
    lastPublicWriteAt: persisted.lastPublicWriteAt ?? current.lastPublicWriteAt,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({ ...persisted, envelope: next, stepName });
}

/** GET-only recovery for the exact job and saved public-action intent. */
export async function runPublicActionReadbackStep({
  step,
  envelope,
  env,
  heartbeatState,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function' || typeof runtimeFactory !== 'function') {
    throw new TypeError('public-action readback requires durable step.do and a runtime factory');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  if (current.phase !== 'public-readback' || current.workUnit?.kind !== 'public-readback') {
    throw new TypeError('public-action readback requires its selected durable work unit');
  }
  const jobId = current.workUnit.recordId;
  const stepName = getHeartbeatWorkflowStepName(current);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFor(runtimeFactory, env, current);
    if (typeof runtime.repository.getJob !== 'function' ||
        typeof runtime.repository.listPublicActionStatesForJobs !== 'function') {
      throw new TypeError('public-action readback repository methods are unavailable');
    }
    const job = await runtime.repository.getJob(jobId);
    const states = await runtime.repository.listPublicActionStatesForJobs([jobId]);
    const state = Array.isArray(states) ? states.find(item => item.jobId === jobId) : null;
    if (!job || !state?.intent || !state?.outcome) {
      return { status: 'evidence-unavailable', job: safeJob(job), subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot() };
    }
    const now = validNow(runtime.ports.clock.now());
    const currentHeartbeatState = await runtime.repository.getHeartbeatState();
    const outcome = await reconcileUncertainPublicAction({
      jobs: [job],
      heartbeatState: currentHeartbeatState ?? heartbeatState ?? null,
      logicalHeartbeatId: current.heartbeatId
    }, runtime.ports, job, state.intent, state.outcome, now, Date.parse(now));
    return {
      status: outcome?.status ?? 'not-required',
      job: safeJob(outcome?.job ?? job),
      resolution: outcome?.resolution ?? null,
      publicReadback: outcome?.publicReadback ?? null,
      readbackOnlyRecovery: outcome?.readbackOnlyRecovery === true,
      nextAttemptAt: outcome?.nextAttemptAt ?? null,
      subrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot()
    };
  });
  if (!persisted || typeof persisted.status !== 'string' || !persisted.subrequestBudgetSnapshot) {
    throw new TypeError('durable public-action readback checkpoint is invalid');
  }
  const next = advanceHeartbeatWorkflowEnvelope(current, {
    phase: 'notification-page',
    workUnit: null,
    cursor: current.cursor,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: persisted.subrequestBudgetSnapshot
  });
  return Object.freeze({ ...persisted, envelope: next, stepName });
}

/** Finalise the heartbeat only after the Workflow research lane has returned. */
export async function runPublicActionHeartbeatCompletionStep({
  step,
  envelope,
  env,
  heartbeatState,
  pendingHeartbeatCompletion,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  if (!step || typeof step.do !== 'function' || typeof runtimeFactory !== 'function') {
    throw new TypeError('heartbeat completion requires durable step.do and a runtime factory');
  }
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  if (!heartbeatState || !pendingHeartbeatCompletion) {
    return Object.freeze({ status: 'not-pending', envelope: current });
  }
  const active = createHeartbeatWorkflowEnvelope({ ...current, phase: 'report', workUnit: null });
  const stepName = getHeartbeatWorkflowStepName(active);
  const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
    const runtime = runtimeFor(runtimeFactory, env, current);
    const currentHeartbeatState = await runtime.repository.getHeartbeatState();
    const result = await completeHeartbeatAfterResearch({
      runId: current.heartbeatId,
      heartbeatState: currentHeartbeatState,
      pendingHeartbeatCompletion,
      researchPhaseInvokedThisStep: true
    }, runtime.ports, { pendingHeartbeatCompletion });
    return { status: result.status, heartbeatFinishedAt: result.heartbeatFinishedAt ?? pendingHeartbeatCompletion.finishedAt };
  });
  if (!persisted || typeof persisted.status !== 'string') {
    throw new TypeError('heartbeat completion checkpoint is invalid');
  }
  const next = advanceHeartbeatWorkflowEnvelope(active, {
    phase: 'complete',
    workUnit: null,
    cursor: current.cursor,
    completedWorkUnit: true,
    subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
  });
  return Object.freeze({ ...persisted, envelope: next, stepName });
}

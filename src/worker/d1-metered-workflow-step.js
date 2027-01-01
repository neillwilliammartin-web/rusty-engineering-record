import {
  canAdmitHeartbeatWorkflowStep,
  classifyHeartbeatWorkflowStepRole
} from './workflow-step-admission.js';

const ENVELOPE_KIND = 'rusty-d1-usage-step-result';
const ENVELOPE_VERSION = 1;
const PRE_EXECUTION_HOLD_KIND = 'rusty-d1-pre-execution-hold';
const PRE_EXECUTION_HOLD_REASONS = new Set([
  'd1-account-usage-snapshot-stale',
  'd1-governor-heartbeat-read-budget-exhausted',
  'd1-governor-heartbeat-write-budget-exhausted',
  'd1-governor-step-read-budget-exhausted',
  'd1-governor-step-write-budget-exhausted',
  'workflow-step-budget-exhausted'
]);

function validMeter(meter) {
  return meter && typeof meter.reset === 'function' &&
    typeof meter.snapshot === 'function' &&
    typeof meter.addSnapshot === 'function' &&
    typeof meter.recordUnknown === 'function';
}

function stepCostContext(stepName) {
  const value = typeof stepName === 'string' ? stepName : '';
  const parts = value.split(':');
  if (parts.length >= 4 && /^\d+$/u.test(parts[1])) {
    let workUnitKind = parts[3].split(':')[0];
    try { workUnitKind = decodeURIComponent(workUnitKind); } catch { workUnitKind = 'unknown'; }
    return { phase: parts[2], workUnitKind: workUnitKind === 'no-unit' ? 'none' : workUnitKind };
  }
  if (parts[0] === 'rusty-research' && parts.length >= 3) {
    return { phase: parts[2], workUnitKind: 'none' };
  }
  if (value === 'rusty-d1-governor-settle-v1') return { phase: 'settlement', workUnitKind: 'none' };
  return { phase: 'unknown', workUnitKind: 'none' };
}

function makeEnvelope(value, usage) {
  return {
    kind: ENVELOPE_KIND,
    version: ENVELOPE_VERSION,
    hasValue: value !== undefined,
    ...(value !== undefined ? { value } : {}),
    usage
  };
}

function isEnvelope(value) {
  return value !== null && typeof value === 'object' &&
    !Array.isArray(value) && value.kind === ENVELOPE_KIND;
}

function validPreExecutionHold(value) {
  return value !== null && typeof value === 'object' &&
    !Array.isArray(value) && value.kind === PRE_EXECUTION_HOLD_KIND &&
    value.version === 1 && PRE_EXECUTION_HOLD_REASONS.has(value.hold?.reason) &&
    value.hold?.version === 1 &&
    typeof value.hold.stepName === 'string' &&
    typeof value.hold.stepClass === 'string';
}

function createPreExecutionHoldSignal(hold) {
  const error = new Error('A protected budget or Workflow step limit held this durable step before its business callback started.');
  error.name = hold.reason === 'workflow-step-budget-exhausted'
    ? 'WorkflowStepBudgetHoldError' : 'D1WorkflowStepBudgetHoldError';
  error.code = hold.reason;
  Object.defineProperty(error, 'd1PreExecutionHold', {
    value: hold,
    enumerable: false
  });
  return error;
}

/**
 * Wrap Cloudflare Workflow step.do callbacks without changing the result seen
 * by business logic. Each durable step result carries only its content-free
 * D1 usage snapshot, so replay can account for the original D1 work without
 * executing the callback a second time.
 */
export function createD1MeteredWorkflowStep(step, stepMeter, aggregateMeter, { beforeStep = null, onStepResult = null } = {}) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('durable Workflow step.do is required');
  }
  if (!validMeter(stepMeter) || !validMeter(aggregateMeter)) {
    throw new TypeError('per-step and aggregate D1 usage meters are required');
  }

  // Workflow step methods are RPC receiver functions; Cloudflare does not expose Function.bind on them.
  // Keep the receiver by invoking the method through the step object on every call.
  const originalDo = (...args) => step.do(...args);

  if (beforeStep !== null && typeof beforeStep !== 'function') {
    throw new TypeError('D1 pre-execution step guard must be a function');
  }
  if (onStepResult !== null && typeof onStepResult !== 'function') {
    throw new TypeError('D1 Workflow step result observer must be a function');
  }
  const observeStepResult = (value, stepName, stepOrdinal) => {
    if (!onStepResult) return;
    try { onStepResult(value, { stepName, stepOrdinal }); } catch {
      // Checkpoint observation must never change the durable step's result.
    }
  };

  // Count each unique durable step name once in deterministic replay order.
  // Repeated calls with the same name reuse the same Workflow step identity.
  // This counter is local to one Workflow execution and requires no D1 write.
  let stepOrdinal = 0;
  let reportPhaseCount = 0;
  let failureReportCount = 0;
  let settlementCount = 0;
  const stepIdentities = new Map();
  const rememberStepIdentity = (stepName, roleOverride = null) => {
    let identity = stepIdentities.get(stepName);
    if (identity) return identity;
    stepOrdinal += 1;
    const stepRole = roleOverride ?? classifyHeartbeatWorkflowStepRole(stepName, {
      reportPhaseCount,
      failureReportCount,
      settlementCount
    });
    identity = Object.freeze({ stepOrdinal, stepRole });
    stepIdentities.set(stepName, identity);
    if (stepRole === 'report-or-completion' || stepRole === 'final-report') {
      reportPhaseCount += 1;
    }
    if (stepRole === 'failure-report') failureReportCount += 1;
    if (stepRole.startsWith('settlement-')) settlementCount += 1;
    return identity;
  };
  const meteredDo = async (...args) => {
    const stepName = args[0];
    const identity = rememberStepIdentity(stepName);
    const currentStepOrdinal = identity.stepOrdinal;
    const stepRole = identity.stepRole;
    const callbackIndex = args.length - 1;
    const callback = args[callbackIndex];
    if (typeof callback !== 'function') {
      return originalDo(...args);
    }

    // A replay may return a stored envelope without invoking the callback.
    // Start with a clean per-step meter so stale counters cannot leak across
    // different step identities in the same Workflow execution.
    stepMeter.reset();
    stepMeter.setContext?.(stepCostContext(stepName));
    let callbackExecuted = false;
    const wrappedCallback = async (...callbackArgs) => {
      // This runs only for a new durable step, never for a replayed result.
      // A denied guard throws before any business callback or public action.
      if (beforeStep) {
        try {
          await beforeStep({ stepName, stepOrdinal: currentStepOrdinal, stepRole, stepMeter, aggregateMeter });
        } catch (error) {
          const hold = error?.d1PreExecutionHold;
          if (hold?.version === 1 && hold.reason === error.code &&
              PRE_EXECUTION_HOLD_REASONS.has(hold.reason) &&
              typeof hold.stepName === 'string' &&
              typeof hold.stepClass === 'string') {
            // Store the denial as a successful, replayable step result. The
            // local signal is thrown only after step.do returns, outside the
            // Workflow engine boundary, so custom Error fields cannot be lost.
            const usage = stepMeter.snapshot({ includeQueryCosts: true });
            aggregateMeter.addSnapshot(usage);
            callbackExecuted = true;
            return makeEnvelope({
              kind: PRE_EXECUTION_HOLD_KIND,
              version: 1,
              hold: {
                version: 1,
                reason: hold.reason,
                stepName: hold.stepName,
                stepClass: hold.stepClass
              }
            }, usage);
          }
          // Guard reads are real D1 usage too. Preserve them even when the
          // guard denies the business callback before it starts.
          aggregateMeter.addSnapshot(stepMeter.snapshot({ includeQueryCosts: true }));
          throw error;
        }
      }
      callbackExecuted = true;
      try {
        const value = await callback(...callbackArgs);
        const usage = stepMeter.snapshot({ includeQueryCosts: true });
        aggregateMeter.addSnapshot(usage);
        return makeEnvelope(value, usage);
      } catch (error) {
        // Preserve every successful query before a failed step. If the failed
        // D1 operation had no metadata, its meter snapshot is already unknown.
        aggregateMeter.addSnapshot(stepMeter.snapshot({ includeQueryCosts: true }));
        throw error;
      }
    };

    const forwarded = [...args];
    forwarded[callbackIndex] = wrappedCallback;
    const result = await originalDo(...forwarded);

    if (isEnvelope(result)) {
      if (result.version === ENVELOPE_VERSION) {
        if (!callbackExecuted) aggregateMeter.addSnapshot(result.usage);
      } else {
        aggregateMeter.recordUnknown();
      }
      if (result.hasValue === true) {
        if (validPreExecutionHold(result.value)) {
          throw createPreExecutionHoldSignal(result.value.hold);
        }
        observeStepResult(result.value, stepName, currentStepOrdinal);
        return result.value;
      }
      if (result.hasValue === false) {
        observeStepResult(undefined, stepName, currentStepOrdinal);
        return undefined;
      }
      aggregateMeter.recordUnknown();
      observeStepResult(result.value, stepName, currentStepOrdinal);
      return result.value;
    }

    // Old Workflow executions may replay a pre-metering raw result. Preserve
    // it for business logic, but never pretend its D1 cost was zero.
    if (!callbackExecuted) aggregateMeter.recordUnknown();
    observeStepResult(result, stepName, currentStepOrdinal);
    return result;
  };

  const originalSleep = (...args) => step.sleep(...args);
  const observedSleepStepNames = new Set();
  const meteredSleep = async (...args) => {
    const stepName = args[0];
    let identity = stepIdentities.get(stepName);
    if (!identity) {
      const candidateOrdinal = stepOrdinal + 1;
      const classifiedRole = classifyHeartbeatWorkflowStepRole(stepName, {
        reportPhaseCount,
        failureReportCount,
        settlementCount
      });
      // Generic durable sleeps still consume a work slot. Only the known
      // public-action pacing sleep receives its dedicated role/reserve.
      const stepRole = classifiedRole === 'unknown' ? 'work' : classifiedRole;
      if (!canAdmitHeartbeatWorkflowStep({ stepOrdinal: candidateOrdinal, role: stepRole })) {
        throw createPreExecutionHoldSignal({
          version: 1,
          reason: 'workflow-step-budget-exhausted',
          stepName: typeof stepName === 'string' ? stepName : 'unknown',
          stepClass: stepRole
        });
      }
      identity = rememberStepIdentity(stepName, stepRole);
    }
    const observeSleep = status => {
      if (observedSleepStepNames.has(stepName)) return;
      observedSleepStepNames.add(stepName);
      observeStepResult({ kind: 'rusty-workflow-sleep-checkpoint', status }, stepName, identity.stepOrdinal);
    };
    try {
      const result = await originalSleep(...args);
      observeSleep('completed');
      return result;
    } catch (error) {
      observeSleep('failed');
      throw error;
    }
  };

  return new Proxy(step, {
    get(target, property) {
      if (property === 'do') return meteredDo;
      if (property === 'sleep' && typeof target.sleep === 'function') return meteredSleep;
      const value = Reflect.get(target, property, target);
      return typeof value === 'function'
        ? (...args) => target[property](...args)
        : value;
    }
  });
}

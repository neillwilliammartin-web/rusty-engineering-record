const MAX_DURABLE_STEPS_PER_HEARTBEAT = 45;

export function classifyHeartbeatWorkflowStepRole(stepName, {
  reportPhaseCount = 0,
  failureReportCount = 0,
  settlementCount = 0
} = {}) {
  if (typeof stepName !== 'string' || !stepName.trim()) return 'unknown';
  if (stepName.startsWith('public-action-minimum-gap:')) return 'pacing-sleep';
  if (stepName === 'rusty-d1-governor-settle-v1') {
    if (!Number.isSafeInteger(settlementCount) || settlementCount < 0 ||
        !Number.isSafeInteger(failureReportCount) || failureReportCount < 0) return 'unknown';
    if (settlementCount > 0) return 'settlement-retry';
    return failureReportCount > 0 ? 'settlement-after-failure' : 'settlement-first';
  }
  if (stepName === 'rusty-heartbeat-initialize-v1') return 'initialization';
  if (stepName === 'rusty-heartbeat-finalize-v1') return 'final-report';

  if (stepName.startsWith('rusty-research:')) {
    const parts = stepName.split(':');
    if (parts.length !== 3 || !parts[1]) return 'unknown';
    switch (parts[2]) {
      case 'initialize': return 'initialization';
      case 'status-only': return 'status-only';
      case 'failure-report': return 'failure-report';
      case 'budget-hold-report': return 'budget-hold-report';
      default: return 'unknown';
    }
  }

  const parts = stepName.split(':');
  if (parts.length < 4 || !/^\d+$/u.test(parts[1])) return 'unknown';
  let phase;
  try {
    phase = decodeURIComponent(parts[2]);
  } catch {
    return 'unknown';
  }
  switch (phase) {
    case 'public-write': return 'public-action-preparation';
    case 'public-submit': return 'public-submit';
    case 'public-readback': return 'public-readback';
    case 'report':
      if (!Number.isSafeInteger(reportPhaseCount) || reportPhaseCount < 0) return 'unknown';
      return reportPhaseCount === 0 ? 'report-or-completion' : 'final-report';
    case 'complete': return 'completion';
    default: return 'work';
  }
}

export function canAdmitHeartbeatWorkflowStep({ stepOrdinal, role } = {}) {
  if (!Number.isSafeInteger(stepOrdinal) || stepOrdinal < 1 ||
      stepOrdinal > MAX_DURABLE_STEPS_PER_HEARTBEAT) return false;
  switch (role) {
    case 'initialization': return stepOrdinal === 1;
    case 'work': return stepOrdinal <= 39;
    case 'public-action-preparation': return stepOrdinal <= 36;
    case 'pacing-sleep': return stepOrdinal <= 37;
    case 'public-submit': return stepOrdinal <= 38;
    case 'public-readback': return stepOrdinal <= 39;
    case 'report-or-completion': return stepOrdinal <= 40;
    case 'final-report': return stepOrdinal <= 41;
    case 'budget-hold-report': return stepOrdinal <= 43;
    case 'failure-report': return stepOrdinal <= 44;
    case 'settlement-first': return stepOrdinal <= 42;
    case 'settlement-after-failure':
    case 'settlement-retry': return stepOrdinal <= 45;
    case 'completion': return stepOrdinal <= 40;
    case 'status-only': return stepOrdinal === 1;
    default: return false;
  }
}

export const HEARTBEAT_DURABLE_STEP_ADMISSION_LIMITS = Object.freeze({
  maxDurableStepsPerHeartbeat: MAX_DURABLE_STEPS_PER_HEARTBEAT,
  maxEnvelopeStepsPerHeartbeat: 42,
  maxFailureReportStepsPerHeartbeat: 1,
  maxSettlementStepsPerHeartbeat: 2,
  maxPostHogStepsPerHeartbeat: 1,
  maxDailySteps: 2_208,
  dailyWorkingSteps: 2_250,
  dailyHeadroom: 42
});

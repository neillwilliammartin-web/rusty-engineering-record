import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAdmitHeartbeatWorkflowStep,
  classifyHeartbeatWorkflowStepRole,
  HEARTBEAT_DURABLE_STEP_ADMISSION_LIMITS
} from '../../src/worker/workflow-step-admission.js';

test('classifies exact special Workflow steps and normal envelope phases', () => {
  assert.equal(classifyHeartbeatWorkflowStepRole(
    'rusty-research:rusty-online-20270101111500000:initialize'
  ), 'initialization');
  assert.equal(classifyHeartbeatWorkflowStepRole(
    'rusty-research:rusty-online-20270101111500000:status-only'
  ), 'status-only');
  assert.equal(classifyHeartbeatWorkflowStepRole(
    'rusty-research:rusty-online-20270101111500000:failure-report'
  ), 'failure-report');
  assert.equal(classifyHeartbeatWorkflowStepRole(
    'rusty-research:rusty-online-20270101111500000:budget-hold-report'
  ), 'budget-hold-report');
  assert.equal(classifyHeartbeatWorkflowStepRole('rusty-d1-governor-settle-v1'), 'settlement-first');
  assert.equal(classifyHeartbeatWorkflowStepRole('rusty-d1-governor-settle-v1', {
    failureReportCount: 1
  }), 'settlement-after-failure');
  assert.equal(classifyHeartbeatWorkflowStepRole('rusty-d1-governor-settle-v1', {
    settlementCount: 1
  }), 'unknown', 'a second distinct settlement identity must fail closed');

  const prefix = 'rusty-online-20270101111500000:';
  assert.equal(classifyHeartbeatWorkflowStepRole(prefix + '12:discussion-discovery:discussion-source'), 'work');
  assert.equal(classifyHeartbeatWorkflowStepRole(prefix + '13:public-write:public-action'), 'public-action-preparation');
  assert.equal(classifyHeartbeatWorkflowStepRole('public-action-minimum-gap:heartbeat-1:1'), 'pacing-sleep');
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 37, role: 'pacing-sleep' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 38, role: 'pacing-sleep' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 36, role: 'public-action-preparation' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 37, role: 'public-action-preparation' }), false);
  assert.equal(classifyHeartbeatWorkflowStepRole(prefix + '14:public-submit:public-action'), 'public-submit');
  assert.equal(classifyHeartbeatWorkflowStepRole(prefix + '15:public-readback:public-readback'), 'public-readback');
  assert.equal(classifyHeartbeatWorkflowStepRole(prefix + '16:report:no-unit', { reportPhaseCount: 0 }), 'report-or-completion');
  assert.equal(classifyHeartbeatWorkflowStepRole(prefix + '17:report:no-unit', { reportPhaseCount: 1 }), 'final-report');
  assert.equal(classifyHeartbeatWorkflowStepRole(prefix + '18:report:no-unit', { reportPhaseCount: 2 }), 'final-report');
  assert.equal(classifyHeartbeatWorkflowStepRole('not-a-durable-step'), 'unknown');
  assert.equal(classifyHeartbeatWorkflowStepRole(prefix + 'x:report:no-unit'), 'unknown');
});

test('step admission reserves readback, report fallback and settlement before public submission', () => {
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 38, role: 'public-submit' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 39, role: 'public-submit' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 39, role: 'public-readback' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 40, role: 'public-readback' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 39, role: 'work' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 40, role: 'work' }), false);
});

test('step admission reserves report, failure-report and settlement capacity', () => {
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 40, role: 'report-or-completion' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 41, role: 'report-or-completion' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 41, role: 'final-report' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 42, role: 'final-report' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 43, role: 'budget-hold-report' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 44, role: 'budget-hold-report' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 44, role: 'failure-report' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 45, role: 'failure-report' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 42, role: 'settlement-first' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 43, role: 'settlement-first' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 45, role: 'settlement-after-failure' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 46, role: 'settlement-after-failure' }), false);
});

test('initialisation and status-only steps are limited to the first durable step', () => {
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 1, role: 'initialization' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 2, role: 'initialization' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 1, role: 'status-only' }), true);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 2, role: 'status-only' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 1, role: 'unknown' }), false);
  assert.equal(canAdmitHeartbeatWorkflowStep({ stepOrdinal: 0, role: 'work' }), false);
});

test('worst-case per-slot accounting fits the daily working ceiling', () => {
  const limits = HEARTBEAT_DURABLE_STEP_ADMISSION_LIMITS;
  assert.equal(limits.maxEnvelopeStepsPerHeartbeat +
    limits.maxFailureReportStepsPerHeartbeat +
    limits.maxSettlementStepsPerHeartbeat, limits.maxDurableStepsPerHeartbeat);
  assert.equal(limits.maxDurableStepsPerHeartbeat +
    limits.maxPostHogStepsPerHeartbeat, 46);
  assert.equal(limits.maxDailySteps, 46 * 48);
  assert.equal(limits.dailyWorkingSteps - limits.maxDailySteps, limits.dailyHeadroom);
  assert.equal(limits.maxDailySteps <= limits.dailyWorkingSteps, true);
});

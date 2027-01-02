const HEARTBEATS_PER_DAY = 48;
const SHARDS_PER_DAY = 3;
const HEARTBEATS_PER_SHARD = HEARTBEATS_PER_DAY / SHARDS_PER_DAY;
const MAX_STEPS_PER_HEARTBEAT = 44;
const WAIT_STEPS_PER_SHARD = 16;
const SHARD_OVERHEAD_STEPS = 4;
const FREE_DAILY_STEPS = 3_000;
const DAILY_WORKING_STEPS = 2_250;
const FREE_INSTANCE_STEPS = 1_024;
const PUBLIC_ACTION_COMPLETION_STEPS = 4;

function positiveInteger(value, field) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error('invalid-' + field);
  }
  return value;
}

export function calculateDailyWorkflowStepEnvelope({
  heartbeatSteps = Array(HEARTBEATS_PER_DAY).fill(MAX_STEPS_PER_HEARTBEAT),
  waitStepsPerShard = WAIT_STEPS_PER_SHARD,
  overheadStepsPerShard = SHARD_OVERHEAD_STEPS,
  dailyWorkingLimit = DAILY_WORKING_STEPS,
  instanceLimit = FREE_INSTANCE_STEPS,
} = {}) {
  if (!Array.isArray(heartbeatSteps) || heartbeatSteps.length !== HEARTBEATS_PER_DAY) {
    throw new Error('invalid-heartbeat-step-counts');
  }
  if (heartbeatSteps.some((count) =>
    !Number.isSafeInteger(count) || count < 0 || count > MAX_STEPS_PER_HEARTBEAT
  )) {
    throw new Error('heartbeat-step-cap-exceeded');
  }

  positiveInteger(waitStepsPerShard, 'wait-steps-per-shard');
  positiveInteger(overheadStepsPerShard, 'shard-overhead-steps');
  positiveInteger(dailyWorkingLimit, 'daily-working-limit');
  positiveInteger(instanceLimit, 'instance-step-limit');
  if (dailyWorkingLimit > DAILY_WORKING_STEPS) {
    throw new Error('daily-working-limit-exceeds-free-reserve');
  }
  if (instanceLimit > FREE_INSTANCE_STEPS) {
    throw new Error('instance-step-limit-exceeds-free-limit');
  }

  const shards = Array.from({ length: SHARDS_PER_DAY }, (_, index) => {
    const start = index * HEARTBEATS_PER_SHARD;
    const workSteps = heartbeatSteps
      .slice(start, start + HEARTBEATS_PER_SHARD)
      .reduce((total, count) => total + count, 0);
    const totalSteps = workSteps + waitStepsPerShard + overheadStepsPerShard;
    return {
      shard: ['am', 'midday', 'pm'][index],
      heartbeatCount: HEARTBEATS_PER_SHARD,
      workSteps,
      waitSteps: waitStepsPerShard,
      overheadSteps: overheadStepsPerShard,
      totalSteps,
      headroom: instanceLimit - totalSteps,
      withinInstanceLimit: totalSteps <= instanceLimit,
    };
  });

  const totalSteps = shards.reduce((total, shard) => total + shard.totalSteps, 0);
  return {
    heartbeatCount: HEARTBEATS_PER_DAY,
    maxStepsPerHeartbeat: MAX_STEPS_PER_HEARTBEAT,
    freeDailySteps: FREE_DAILY_STEPS,
    dailyWorkingLimit,
    instanceLimit,
    shards,
    totalSteps,
    dailyHeadroom: dailyWorkingLimit - totalSteps,
    withinDailyWorkingLimit: totalSteps <= dailyWorkingLimit,
    withinInstanceLimits: shards.every((shard) => shard.withinInstanceLimit),
    withinAllLimits:
      totalSteps <= dailyWorkingLimit &&
      shards.every((shard) => shard.withinInstanceLimit),
  };
}

export function canStartPublicAction({ stepsRemaining, requiredSteps = PUBLIC_ACTION_COMPLETION_STEPS } = {}) {
  positiveInteger(stepsRemaining, 'steps-remaining');
  positiveInteger(requiredSteps, 'required-steps');
  if (requiredSteps < PUBLIC_ACTION_COMPLETION_STEPS) {
    throw new Error('public-action-completion-reserve-too-small');
  }
  return stepsRemaining >= requiredSteps;
}

export const DAILY_WORKFLOW_STEP_LIMITS = Object.freeze({
  heartbeatCount: HEARTBEATS_PER_DAY,
  shardsPerDay: SHARDS_PER_DAY,
  heartbeatsPerShard: HEARTBEATS_PER_SHARD,
  maxStepsPerHeartbeat: MAX_STEPS_PER_HEARTBEAT,
  waitStepsPerShard: WAIT_STEPS_PER_SHARD,
  shardOverheadSteps: SHARD_OVERHEAD_STEPS,
  freeDailySteps: FREE_DAILY_STEPS,
  dailyWorkingSteps: DAILY_WORKING_STEPS,
  freeInstanceSteps: FREE_INSTANCE_STEPS,
  publicActionCompletionSteps: PUBLIC_ACTION_COMPLETION_STEPS,
});

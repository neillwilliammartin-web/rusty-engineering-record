import { createScheduledHandler } from './scheduled-handler.js';
import { getD1DailyResource } from '../persistence/d1-resource-errors.js';
import { D1_DAILY_ROW_READ_RESOURCE, D1_DAILY_ROW_WRITE_RESOURCE, isAccountWideD1ReadLock } from '../application/operation-mode.js';
import { createD1QueryCatalogue, createD1UsageMeter, createMeteredD1Database } from '../persistence/d1-usage-meter.js';
import { D1_DAILY_GOVERNOR_LIMITS, createD1DailyGovernor, createD1DailyGovernorQueryCatalogueEntries, D1DailyGovernorError } from '../persistence/d1-daily-governor.js';

export async function createReleaseRuntime(env, { runtimeFactory, workProfile = 'all', d1UsageMeter = null } = {}) {
  const factory = runtimeFactory ??
    (await import('./runtime-factory.js')).createRustyWorkerRuntime;
  const options = { enforceEditorialScore: true, workProfile };
  if (d1UsageMeter) Object.defineProperty(options, 'd1UsageMeter', { value: d1UsageMeter, enumerable: false });
  return factory(env, options);
}

function nextUtcMidnight(nowMs) {
  const current = new Date(nowMs);
  return new Date(Date.UTC(
    current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate() + 1, 0, 0, 0, 0
  )).toISOString();
}

function activeDailyAllowanceLock(state, nowMs) {
  if (state?.stopReason !== 'allowance-exhausted' || !isAccountWideD1ReadLock(state.resource)) return null;
  const resetMs = Date.parse(state.offUntil ?? '');
  const stoppedAtMs = [state.stoppedAt, state.pausedAt]
    .map(value => Date.parse(value ?? ''))
    .find(Number.isFinite);
  // The lock timestamp is authoritative. A stale or malformed offUntil must
  // never unlock a current-day resource exhaustion early.
  const resetAt = Number.isFinite(stoppedAtMs)
    ? nextUtcMidnight(stoppedAtMs)
    : Number.isFinite(resetMs) ? new Date(resetMs).toISOString() : null;
  // Let the scheduler normalize and persist a bounded fallback reset when an
  // explicit exhaustion marker has lost both timestamps.
  if (!resetAt) return null;
  if (Date.parse(resetAt) <= nowMs) return null;
  const resource = state.resource.trim();
  const rowWrite = resource === D1_DAILY_ROW_WRITE_RESOURCE;
  const resetTime = resetAt.slice(11, 16);
  return {
    resource,
    resetAt,
    errorCode: rowWrite ? 'RST-RES-004' : 'RST-RES-001',
    errorDescription: rowWrite
      ? `Rusty has used all of today's free database saves. He will be back at ${resetTime} UTC.`
      : `Rusty has used all of today's free database reads. He will be back at ${resetTime} UTC.`,
    errorCategory: 'resource',
    severity: 'warning',
    retryable: false
  };
}

function d1DailyLimitPreflight(nowMs, resource) {
  const rowWrite = resource === D1_DAILY_ROW_WRITE_RESOURCE;
  if (rowWrite) {
    return {
      skip: true,
      result: {
        ran: false,
        action: 'stop-current-wake',
        operationMode: 'online',
        heartbeatStatus: 'failed',
        publicWrites: 0,
        reason: 'Cloudflare D1 daily row-write allowance exhausted during operation-mode preflight',
        errorCode: 'RST-RES-004',
        errorDescription: "Rusty has used all of today's free database saves. This wake has stopped; Rusty remains online.",
        errorCategory: 'resource',
        severity: 'warning',
        retryable: false,
        resource
      }
    };
  }
  const resetAt = nextUtcMidnight(nowMs);
  return {
    skip: true,
    result: {
      ran: false,
      action: 'stay-off',
      operationMode: 'offline',
      heartbeatStatus: 'allowance-exhausted',
      publicWrites: 0,
      reason: 'Cloudflare D1 daily row-read allowance exhausted',
      errorCode: 'RST-RES-001',
      errorDescription: "Rusty has used all of today's free database reads. He will come back after midnight.",
      errorCategory: 'resource',
      severity: 'warning',
      retryable: false,
      offUntil: resetAt,
      resourceLock: { resource: D1_DAILY_ROW_READ_RESOURCE, resetAt }
    }
  };
}

/**
 * Only a positively recorded daily resource exhaustion can skip a scheduled
 * run. A stale pause, malformed row, or transient D1 read failure must not
 * manufacture an OFFLINE state.
 */
function unavailablePreflight(reason, errorCode = 'RST-DB-002', errorDescription = 'Rusty could not load the saved details he needs to carry on.') {
  return {
    skip: true,
    result: {
      ran: false,
      action: 'wait-for-operation-mode',
      operationMode: 'online',
      heartbeatStatus: 'preflight-unavailable',
      publicWrites: 0,
      reason,
      errorCode,
      errorDescription,
      errorCategory: errorCode === 'RST-CFG-001' ? 'configuration' : 'storage',
      severity: 'error',
      retryable: true
    }
  };
}

export async function readOperationModePreflight({ env, now = Date.now(), scheduledTime = null, d1UsageMeter = null } = {}) {
  const nowMs = typeof now === 'number' ? now : Date.parse(now);
  if (!Number.isFinite(nowMs)) return null;
  const db = env?.DB;
  if (!db || typeof db.prepare !== 'function') return unavailablePreflight('operation-mode-preflight-database-unavailable', 'RST-CFG-001', 'A required Rusty setting or connection is missing or wrong.');
  const usageMeter = d1UsageMeter ?? createD1UsageMeter();
  usageMeter.setCostBudget?.({
    maxRowsRead: D1_DAILY_GOVERNOR_LIMITS.preflightRowsReadReserve,
    maxRowsWritten: D1_DAILY_GOVERNOR_LIMITS.preflightRowsWrittenReserve
  });
  try {
    const queryCatalogue = createD1QueryCatalogue([
      ...createD1DailyGovernorQueryCatalogueEntries(),
      {
        id: 'operation-mode-preflight',
        sql: 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1',
        validateBindings: values => values.length === 2 &&
          values[0] === 'operation_mode' && values[1] === 'singleton'
      }
    ], { requireCostBounds: true });
    const meteredDb = createMeteredD1Database(db, usageMeter, { queryCatalogue });
    const preflightRead = await meteredDb.prepareAdmitted(
      'operation-mode-preflight', 'operation_mode', 'singleton'
    ).all();
    const row = preflightRead?.results?.[0] ?? null;
    if (!row?.payload_json) return unavailablePreflight('operation-mode-state-not-found');
    const state = JSON.parse(row.payload_json);
    const resourceLock = activeDailyAllowanceLock(state, nowMs);
    if (resourceLock) {
      return {
        skip: true,
      result: {
        ran: false,
        action: 'stay-off',
        operationMode: 'offline',
        heartbeatStatus: 'allowance-exhausted',
        publicWrites: 0,
        reason: `${resourceLock.resource} exhausted`,
        offUntil: resourceLock.resetAt,
        errorCode: resourceLock.errorCode,
        errorDescription: resourceLock.errorDescription,
        errorCategory: resourceLock.errorCategory,
        severity: resourceLock.severity,
        retryable: resourceLock.retryable,
        resourceLock
      }
      };
    }
    if (env?.RUSTY_D1_DAILY_GOVERNOR_REQUIRED !== 'true') return null;
    if (env?.RUSTY_WORKFLOW_REQUIRED === 'true' &&
        (!env?.RUSTY_RESEARCH_WORKFLOW ||
         typeof env.RUSTY_RESEARCH_WORKFLOW.create !== 'function' ||
         typeof env.RUSTY_RESEARCH_WORKFLOW.get !== 'function')) {
      return unavailablePreflight('workflow-binding-unavailable');
    }
    const scheduledMs = typeof scheduledTime === 'number' ? scheduledTime : Date.parse(scheduledTime ?? '');
    if (!Number.isFinite(scheduledMs)) {
      throw new D1DailyGovernorError('d1-governor-slot-invalid', 'The natural heartbeat time is missing from D1 preflight.');
    }
    const scheduledAt = new Date(Math.floor(scheduledMs / 60_000) * 60_000).toISOString();
    const heartbeatId = 'rusty-online-' + scheduledAt.replace(/[-:.TZ]/gu, '');
    const reservationResult = await createD1DailyGovernor(meteredDb, { queryCatalogue }).reserveHeartbeat({
      heartbeatId,
      scheduledAt,
      now: new Date(nowMs).toISOString()
    });
    return { d1Reservation: reservationResult.reservation };
  } catch (error) {
    // Only Cloudflare's exact daily row-read or row-write message proves
    // allowance exhaustion. Numeric D1 error 7500 alone is a generic D1 error.
    if (error instanceof D1DailyGovernorError) {
      return {
        skip: true,
        result: {
          ran: false,
          action: 'stay-off',
          operationMode: 'online',
          heartbeatStatus: 'd1-budget-deferred',
          publicWrites: 0,
          reason: error.code,
          errorCode: 'RST-RES-006',
          errorDescription: 'Rusty held this heartbeat before normal work to protect the account-wide D1 Free allowance.',
          ...(error.d1ReportPoolAdmission
            ? { d1ReportPoolAdmission: error.d1ReportPoolAdmission } : {}),
          errorCategory: 'resource',
          severity: 'warning',
          retryable: true
        }
      };
    }
    const resourceType = getD1DailyResource(error);
    if (resourceType) {
      const resource = resourceType === 'write'
        ? D1_DAILY_ROW_WRITE_RESOURCE : D1_DAILY_ROW_READ_RESOURCE;
      return d1DailyLimitPreflight(nowMs, resource);
    }
    return unavailablePreflight('operation-mode-preflight-read-failed');
  }
}

export function createWorker({
  createRuntime = createReleaseRuntime,
  logger = console,
  preflight = createRuntime === createReleaseRuntime ? readOperationModePreflight : null
} = {}) {
  const scheduled = createScheduledHandler({ createRuntime, logger, preflight });
  return Object.freeze({
    scheduled(controller, env, context) {
      const execution = Promise.resolve().then(() => scheduled(controller, env));
      if (typeof context?.waitUntil === 'function') {
        const report = (result, error) => import('./posthog-telemetry.js')
          .then(({ createPostHogHeartbeatReporter }) =>
            createPostHogHeartbeatReporter()({
              env,
              result,
              error,
              scheduledTime: controller?.scheduledTime
            })
          )
          .catch(() => false);
        const telemetry = execution.then(
          result => (result?.workflowInstanceId ||
            result?.action === 'workflow-started' ||
            result?.action === 'workflow-already-exists')
            ? false
            : report(result, null),
          error => report(null, error)
        ).catch(() => false);
        try {
          context.waitUntil(telemetry);
        } catch {
          // Telemetry must never affect the scheduled heartbeat.
        }
      }
      return execution;
    }
  });
}

export default createWorker();

// Keep the old shared Durable Object namespace attached while its archived
// records remain owned by existing diagnostic Workers. Its former live
// heartbeat path stays retired and does not perform background work.
export class RustyCoordination {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async fetch() {
    return new Response('OLD LIVE RUSTY RETIRED — archived state preserved', {
      status: 410,
      headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' }
    });
  }

  async alarm() {
    return;
  }
}

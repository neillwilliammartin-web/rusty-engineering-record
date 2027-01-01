import { verifyD1ActivitySnapshot } from './d1-activity-snapshot.js';
import { reconcileD1AiReservationLedger } from './d1-ai-reservation-mapping.js';

function sourceReservationRows(snapshot) {
  return snapshot.usageReservations.pages.flatMap(page => page.rows);
}

/**
 * Collect complete per-day Activity-Control AI ledger reads for every day
 * represented in a verified D1 activity snapshot, then run read-only parity.
 *
 * listAiReservationsForDay must implement the day-scoped DO RPC contract and
 * return the complete validated result for that day. This helper does not
 * access storage or invoke a production binding itself.
 */
export async function collectAndReconcileD1AiReservations(snapshot, listAiReservationsForDay) {
  if (typeof listAiReservationsForDay !== 'function') {
    throw new TypeError('day-scoped AI reservation reader is required');
  }

  const verified = await verifyD1ActivitySnapshot(snapshot);
  const sourceDays = sourceReservationRows(snapshot).map(row => row.day_utc);
  if (sourceDays.some(day => typeof day !== 'string' ||
      !/^\\d{4}-\\d{2}-\\d{2}$/u.test(day) ||
      !Number.isFinite(Date.parse(day + 'T00:00:00.000Z')) ||
      new Date(Date.parse(day + 'T00:00:00.000Z')).toISOString().slice(0, 10) !== day)) {
    throw new Error('source AI reservation day is invalid');
  }

  // Query every UTC day in the covered interval, not just days with D1 rows.
  // This detects target-only DO reservations on a day where D1 has no row.
  const startMs = Math.min(Date.parse(verified.dayUtc + 'T00:00:00.000Z'),
    ...sourceDays.map(day => Date.parse(day + 'T00:00:00.000Z')));
  const endMs = Math.max(Date.parse(verified.dayUtc + 'T00:00:00.000Z'),
    ...sourceDays.map(day => Date.parse(day + 'T00:00:00.000Z')));
  const dayCount = Math.floor((endMs - startMs) / 86_400_000) + 1;
  if (dayCount > 3_660) {
    throw new Error('AI reservation reconciliation day range exceeds the bounded collection window');
  }
  const orderedDays = Array.from({ length: dayCount }, (_, index) =>
    new Date(startMs + index * 86_400_000).toISOString().slice(0, 10));
  const targetReservations = [];
  const targetIds = new Set();

  for (const dayUtc of orderedDays) {
    const records = await listAiReservationsForDay(dayUtc);
    if (!Array.isArray(records) || records.length > 189) {
      throw new Error('AI reservation day read is missing or exceeds the daily limit: ' + dayUtc);
    }
    for (const record of records) {
      if (!record || typeof record !== 'object' || Array.isArray(record) ||
          record.dayUtc !== dayUtc) {
        throw new Error('AI reservation day response does not match request: ' + dayUtc);
      }
      if (typeof record.reservationId !== 'string' || !record.reservationId) {
        throw new Error('AI reservation day response has invalid identity: ' + dayUtc);
      }
      if (targetIds.has(record.reservationId)) {
        throw new Error('AI reservation identity appears in multiple day reads: ' + record.reservationId);
      }
      targetIds.add(record.reservationId);
      targetReservations.push(record);
      if (targetReservations.length > 10_000) {
        throw new Error('AI reservation multi-day union exceeds the bounded collection limit');
      }
    }
  }

  const reconciliation = await reconcileD1AiReservationLedger(snapshot, targetReservations);
  return Object.freeze({
    status: reconciliation.status,
    days: Object.freeze(orderedDays),
    dayReadCount: orderedDays.length,
    targetReservationCount: targetReservations.length,
    reconciliation,
    createsAuthority: false,
    grantsAiAllowance: false,
    createsClaimableActions: false
  });
}

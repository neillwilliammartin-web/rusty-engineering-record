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
  const days = new Set([verified.dayUtc]);
  for (const row of sourceReservationRows(snapshot)) {
    if (typeof row.day_utc !== 'string' || !row.day_utc) {
      throw new Error('source AI reservation day is invalid');
    }
    days.add(row.day_utc);
  }

  const orderedDays = [...days].sort();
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

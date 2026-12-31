import { RustyActivityControlStateMachine } from './state-machine.js';

// This class is intentionally not bound to the live Worker and its budget
// verifier is permanently closed until an authoritative account-wide SQLite
// usage signal and a safe 25% reserve calculation exist.
export class RustyActivityControl {
  constructor(ctx) {
    this.machine = new RustyActivityControlStateMachine(ctx.storage, {
      verifyBudgetGrant: () => false
    });
  }

  seedDay(input) {
    return this.machine.seedDay(input);
  }

  claimAction(input) {
    return this.machine.claimAction(input);
  }

  recordActionResult(input) {
    return this.machine.recordActionResult(input);
  }

  // Narrow Durable Object RPC delegates for the AI writer adapter. These
  // methods do not open the production seed/budget gate or expose HTTP routes.
  seedAiAllowance(input) {
    return this.machine.seedAiAllowance(input);
  }

  reserveUsage(bucket, estimatedNeurons, reservationId, at) {
    return this.machine.reserveUsage(bucket, estimatedNeurons, reservationId, at);
  }

  settleUsage(reservationId, actualNeurons, options) {
    return this.machine.settleUsage(reservationId, actualNeurons, options);
  }

  getAiQuotaLock(dayUtc) {
    return this.machine.getAiQuotaLock(dayUtc);
  }

  saveAiQuotaLock(lock) {
    return this.machine.saveAiQuotaLock(lock);
  }

  listRecentPublicComments(limit) {
    return this.machine.listRecentPublicComments(limit);
  }

  getDayStatus() {
    return this.machine.getDayStatus();
  }

  seedAiAllowance(input) {
    return this.machine.seedAiAllowance(input);
  }

  reserveUsage(bucket, estimatedNeurons, reservationId, at) {
    return this.machine.reserveUsage(bucket, estimatedNeurons, reservationId, at);
  }

  settleUsage(reservationId, actualNeurons, options) {
    return this.machine.settleUsage(reservationId, actualNeurons, options);
  }

  getAiQuotaLock(dayUtc) {
    return this.machine.getAiQuotaLock(dayUtc);
  }

  saveAiQuotaLock(lock) {
    return this.machine.saveAiQuotaLock(lock);
  }

  listRecentPublicComments(limit) {
    return this.machine.listRecentPublicComments(limit);
  }
}

export default {
  fetch() {
    return new Response('Not found', {
      status: 404,
      headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' }
    });
  }
};

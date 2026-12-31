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

  getDayStatus() {
    return this.machine.getDayStatus();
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

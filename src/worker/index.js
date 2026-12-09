import { createRustyWorkerRuntime } from './runtime-factory.js';
import { createScheduledHandler } from './scheduled-handler.js';

export async function createReleaseRuntime(env, { runtimeFactory = createRustyWorkerRuntime } = {}) {
  const runtime = runtimeFactory(env);
  if (env.RUSTY_LIVE_TEST_MODE === 'true') {
    const state = await runtime.repository.getOperationModeState();
    // Start the five-minute test only once. The saved observationEndedAt marker
    // prevents the test flag from restarting observation after midnight.
    if (state.mode === 'normal' && !state.observationStartedAt && !state.observationEndedAt) {
      await runtime.startObservation({ intervalMs: 5 * 60_000 });
    }
  }
  return runtime;
}

export function createWorker({ createRuntime = createReleaseRuntime, logger = console } = {}) {
  return Object.freeze({
    scheduled: createScheduledHandler({ createRuntime, logger })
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

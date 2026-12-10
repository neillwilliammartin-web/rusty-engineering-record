async function createReleaseRuntime(env, { runtimeFactory = createRustyWorkerRuntime } = {}) {
  const runtime = runtimeFactory(env);
  if (env.RUSTY_LIVE_TEST_MODE === "true") {
    const state = await runtime.repository.getOperationModeState();
    if (state.mode === "normal" && !state.observationStartedAt && !state.observationEndedAt) {
      await runtime.startObservation({ intervalMs: 5 * 6e4 });
    }
  }
  return runtime;
}
__name(createReleaseRuntime, "createReleaseRuntime");
function createWorker({ createRuntime = createReleaseRuntime, logger = console } = {}) {
  return Object.freeze({
    scheduled: createScheduledHandler({ createRuntime, logger })
  });
}
__name(createWorker, "createWorker");
var index_default = createWorker();
var RustyCoordination = class {
  static {
    __name(this, "RustyCoordination");
  }
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }
  async fetch() {
    return new Response("OLD LIVE RUSTY RETIRED \u2014 archived state preserved", {
      status: 410,
      headers: { "content-type": "text/plain", "cache-control": "no-store" }
    });
  }
  async alarm() {
    return;
  }
};
export {
  RustyCoordination,
  createReleaseRuntime,
  createWorker,
  index_default as default
};
//# sourceMappingURL=index.js.map
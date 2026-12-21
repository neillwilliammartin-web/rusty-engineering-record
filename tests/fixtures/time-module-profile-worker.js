export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return Response.json({ ok: true, runtime: 'local-workerd' });
    }
    if (url.pathname === '/entrypoint-profile') {
      const importStarted = performance.now();
      const entrypoint = await import('../../src/worker/index.js');
      const importMs = performance.now() - importStarted;
      return Response.json({
        runtime: 'local-workerd',
        importMs,
        scheduledHandlerReady: typeof entrypoint.default?.scheduled === 'function'
      });
    }
    if (url.pathname === '/runtime-profile') {
      const importStarted = performance.now();
      const runtimeModule = await import('../../src/worker/runtime-factory.js');
      const importMs = performance.now() - importStarted;
      let prepareCalls = 0;
      let queryCalls = 0;
      const DB = {
        prepare() {
          prepareCalls += 1;
          return {
            bind() { return this; },
            async first() { queryCalls += 1; return null; },
            async all() { queryCalls += 1; return { results: [] }; },
            async run() { queryCalls += 1; return { meta: { changes: 0 } }; }
          };
        },
        async batch() { queryCalls += 1; return []; }
      };
      const env = {
        DB,
        MOLTBOOK_API_KEY: 'test-only-not-a-real-key',
        MOLTBOOK_AGENT_NAME: 'rustybollocks',
        MOLTBOOK_AGENT_ID: 'b682038d-a0c4-4db3-bda4-79bb7a103918',
        MOLTBOOK_DEFAULT_SUBMOLT: 'general',
        RUSTY_PUBLIC_ACTIONS_ENABLED: 'false'
      };
      const createStarted = performance.now();
      const runtime = runtimeModule.createRustyWorkerRuntime(env, { enforceEditorialScore: false });
      const createMs = performance.now() - createStarted;
      return Response.json({
        runtime: 'local-workerd',
        importMs,
        createMs,
        prepareCalls,
        queryCalls,
        runtimeReady: typeof runtime?.runScheduledStep === 'function',
        portCount: Object.keys(runtime?.ports ?? {}).length
      });
    }
    if (url.pathname !== '/profile') {
      return new Response('Not found', { status: 404 });
    }

    const importStarted = performance.now();
    const time = await import('../../src/domain/time.js');
    const importMs = performance.now() - importStarted;

    const dateStarted = performance.now();
    const londonDate = time.getLondonDate('2026-06-07T23:30:00.000Z');
    const dateMs = performance.now() - dateStarted;

    const slotStarted = performance.now();
    const normalSlot = time.getUtcInstantForLondonSlot('2026-03-29', 9, 0);
    const springGap = time.getUtcInstantForLondonSlot('2026-03-29', 1, 30);
    const autumnRepeat = time.getUtcInstantForLondonSlot('2026-10-25', 1, 30);
    const slotMs = performance.now() - slotStarted;

    return Response.json({
      runtime: 'local-workerd',
      importMs,
      dateMs,
      slotMs,
      londonDate,
      normalSlot,
      springGap,
      autumnRepeat
    });
  }
};

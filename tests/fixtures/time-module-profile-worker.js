export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return Response.json({ ok: true, runtime: 'local-workerd' });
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

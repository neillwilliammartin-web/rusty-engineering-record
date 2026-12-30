const ENVELOPE_KIND = 'rusty-d1-usage-step-result';
const ENVELOPE_VERSION = 1;

function validMeter(meter) {
  return meter && typeof meter.reset === 'function' &&
    typeof meter.snapshot === 'function' &&
    typeof meter.addSnapshot === 'function' &&
    typeof meter.recordUnknown === 'function';
}

function makeEnvelope(value, usage) {
  return {
    kind: ENVELOPE_KIND,
    version: ENVELOPE_VERSION,
    hasValue: value !== undefined,
    ...(value !== undefined ? { value } : {}),
    usage
  };
}

function isEnvelope(value) {
  return value !== null && typeof value === 'object' &&
    !Array.isArray(value) && value.kind === ENVELOPE_KIND;
}

/**
 * Wrap Cloudflare Workflow step.do callbacks without changing the result seen
 * by business logic. Each durable step result carries only its content-free
 * D1 usage snapshot, so replay can account for the original D1 work without
 * executing the callback a second time.
 */
export function createD1MeteredWorkflowStep(step, stepMeter, aggregateMeter) {
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('durable Workflow step.do is required');
  }
  if (!validMeter(stepMeter) || !validMeter(aggregateMeter)) {
    throw new TypeError('per-step and aggregate D1 usage meters are required');
  }

  // Workflow step methods may be RPC stubs, not ordinary JavaScript methods.
  // Keep calls on the original receiver instead of extracting/binding them.
  const originalDo = (...args) => step.do(...args);

  const meteredDo = async (...args) => {
    const callbackIndex = args.length - 1;
    const callback = args[callbackIndex];
    if (typeof callback !== 'function') {
      return originalDo(...args);
    }

    // A replay may return a stored envelope without invoking the callback.
    // Start with a clean per-step meter so stale counters cannot leak across
    // different step identities in the same Workflow execution.
    stepMeter.reset();
    let callbackExecuted = false;
    const wrappedCallback = async (...callbackArgs) => {
      callbackExecuted = true;
      stepMeter.reset();
      try {
        const value = await callback(...callbackArgs);
        const usage = stepMeter.snapshot();
        aggregateMeter.addSnapshot(usage);
        return makeEnvelope(value, usage);
      } catch (error) {
        // Preserve every successful query before a failed step. If the failed
        // D1 operation had no metadata, its meter snapshot is already unknown.
        aggregateMeter.addSnapshot(stepMeter.snapshot());
        throw error;
      }
    };

    const forwarded = [...args];
    forwarded[callbackIndex] = wrappedCallback;
    const result = await originalDo(...forwarded);

    if (isEnvelope(result)) {
      if (result.version === ENVELOPE_VERSION) {
        if (!callbackExecuted) aggregateMeter.addSnapshot(result.usage);
      } else {
        aggregateMeter.recordUnknown();
      }
      if (result.hasValue === true) return result.value;
      if (result.hasValue === false) return undefined;
      aggregateMeter.recordUnknown();
      return result.value;
    }

    // Old Workflow executions may replay a pre-metering raw result. Preserve
    // it for business logic, but never pretend its D1 cost was zero.
    if (!callbackExecuted) aggregateMeter.recordUnknown();
    return result;
  };

  return new Proxy(step, {
    get(target, property) {
      if (property === 'do') return meteredDo;
      const value = Reflect.get(target, property, target);
      // Invoke remote methods through the original object. Calling .bind()
      // on an RPC stub can be interpreted as an unsupported remote method.
      return typeof value === 'function'
        ? (...args) => target[property](...args)
        : value;
    }
  });
}

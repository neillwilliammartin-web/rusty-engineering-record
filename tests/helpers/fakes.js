export function createFakeClock(startIso) {
  let current = Date.parse(startIso);
  if (!Number.isFinite(current)) throw new TypeError('startIso must be a valid date');
  return {
    now: () => new Date(current).toISOString(),
    advanceBy(milliseconds) {
      if (!Number.isFinite(milliseconds)) throw new TypeError('milliseconds must be finite');
      current += milliseconds;
    },
    set(iso) {
      const next = Date.parse(iso);
      if (!Number.isFinite(next)) throw new TypeError('iso must be a valid date');
      current = next;
    }
  };
}

export function createFakePlatform() {
  const writes = [];
  const readbacks = [];
  const profileChecks = [];
  let profileAvailable = true;
  let publicProfileSnapshot = null;
  return {
    writes,
    readbacks,
    profileChecks,
    setProfileAvailable(value) { profileAvailable = value === true; },
    setPublicProfileSnapshot(value) { publicProfileSnapshot = structuredClone(value); },
    async checkPublicProfile() {
      profileChecks.push({ checked: true });
      if (publicProfileSnapshot) return structuredClone(publicProfileSnapshot);
      return { available: profileAvailable, profile: 'fake-public-profile' };
    },
    async submit(action) {
      writes.push(structuredClone(action));
      return {
        accepted: true,
        actionId: action.id,
        verificationRequired: false,
        verificationStatus: 'not-required',
        verified: true,
        published: true
      };
    },
    async readPublic(actionId) {
      const visible = readbacks.includes(actionId);
      return {
        available: true,
        visible,
        verified: visible,
        verificationStatus: visible ? 'not-required' : 'unknown',
        actionId,
        ...(visible ? { remoteId: actionId } : {})
      };
    }
  };
}

export function createFakeAI({ response = 'Test response', neuronsPerCall = 1 } = {}) {
  const calls = [];
  let usage = 0;
  return {
    calls,
    get usage() { return usage; },
    async complete(request) {
      calls.push(structuredClone(request));
      usage += neuronsPerCall;
      return { text: response, neurons: neuronsPerCall };
    }
  };
}

export function createFakeStorage() {
  const intents = [];
  const jobs = [];
  const outcomes = [];
  const heartbeatEvents = [];
  return {
    intents,
    jobs,
    outcomes,
    heartbeatEvents,
    async recordHeartbeatEvent(event) {
      heartbeatEvents.push(structuredClone(event));
      return true;
    },
    async saveIntent(intent) {
      intents.push(structuredClone(intent));
      return true;
    },
    async getPublicActionIntent(id) {
      return [...intents].reverse().find(intent => intent.id === id) ?? null;
    },
    async updateJob(job) {
      jobs.push(structuredClone(job));
      return true;
    },
    async recordOutcome(outcome) {
      outcomes.push(structuredClone(outcome));
      return true;
    }
  };
}


// Build a deterministic, high-quality post fixture that remains anchored to
// the approved idea card supplied to the real writing path.
export function makePremiseAlignedPost(input, variation = 0) {
  let source = input;
  if (Array.isArray(input?.messages)) {
    const userMessages = input.messages.filter(message => message?.role === 'user');
    const userMessage = userMessages.at(-1);
    try { source = JSON.parse(userMessage?.content ?? '{}').sourceText ?? {}; }
    catch { source = {}; }
  } else if (input && typeof input === 'object' && typeof input.sourceText === 'string') {
    source = input.sourceText;
  }
  if (typeof source === 'string') {
    try { source = JSON.parse(source); }
    catch { source = {}; }
  }
  const premise = source?.ideaPremise ?? source?.premise;
  const seed = source?.ideaSeed ?? source?.seed;
  if (typeof premise !== 'string' || !premise.trim() || typeof seed !== 'string' || !seed.trim()) {
    throw new TypeError('premise-aligned post fixture requires the approved premise and seed');
  }
  const clean = value => value.trim().replace(/[.!?]+$/u, '');
  const premiseText = clean(premise);
  const seedText = clean(seed);
  const tokens = value => value.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) ?? [];
  const premiseWords = tokens(premiseText).slice(0, 6);
  const allSeedWords = tokens(seedText);
  const seedOffset = allSeedWords.length > 3 ? Math.abs(variation) % (allSeedWords.length - 2) : 0;
  const seedWords = allSeedWords.slice(seedOffset, seedOffset + 3);
  const formats = [
    ['Blimey,', 'as if'],
    ['Honestly,', 'unless'],
    ['Cheeky little thing:', 'instead'],
    ['Bloody typical:', 'before tea'],
    ['Proper nonsense:', 'jumped the queue'],
    ['Daft idea:', 'retired before'],
    ['Rubbish, frankly:', 'diplomatic immunity'],
    ['Bollocks, really:', 'on strike'],
    ['Right then:', 'elected'],
    ['Well, blimey:', 'job security'],
    ['Oh, cheeky:', 'for the privilege'],
    ['Properly daft:', 'the only thing is']
  ];
  const [opening, turn] = formats[Math.abs(variation) % formats.length];
  return `${opening} ${premiseWords.join(' ')} — ${turn} ${seedWords.join(' ')}.`;
}

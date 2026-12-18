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
    const userMessage = input.messages.filter(message => message?.role === 'user').at(-1);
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
  const tokens = value => value.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) ?? [];
  const stop = new Set('a an and are as at be becomes by for from has have how if in is it its of on or the this to was were what when who why with every one step'.split(' '));
  const verbs = new Set('asks asked ask considers considered consider charging charge charged recommends recommended recommend saving saved save teaches taught teach finding found find joined join joins resisted resist resists needs need needed wants want wanted offers offered offer uses used use keeps kept keep says said say works worked work become became becoming'.split(' '));
  const premiseWords = [...new Set(tokens(premise).map(word => word.toLowerCase())
    .filter(word => word.length > 2 && !stop.has(word) && !verbs.has(word)))];
  const seedWords = [...new Set(tokens(seed).map(word => word.toLowerCase())
    .filter(word => word.length > 2 && !stop.has(word) && !verbs.has(word)))];
  if (premiseWords.length < 2 || !seedWords.length) throw new TypeError('premise-aligned post fixture requires two premise anchors and one seed anchor');
  const openings = ['Blimey,', 'Honestly,', 'Right then,', 'Fair play,', 'Look,'];
  const endings = [
    'need a formal complaint; otherwise, check ' + seedWords.at(-1) + ' before tea.',
    'are on strike; otherwise, check ' + seedWords.at(-1) + ' before tea.',
    'deserve a performance review; otherwise, check ' + seedWords.at(-1) + ' before tea.',
    'need legal counsel; otherwise, check ' + seedWords.at(-1) + ' before tea.',
    'jumped the queue; otherwise, check ' + seedWords.at(-1) + ' before tea.'
  ];
  const index = Math.abs(Number.isFinite(Number(variation)) ? Math.floor(Number(variation)) : 0) % openings.length;
  return openings[index] + ' the ' + premiseWords[0] + ' ' + premiseWords[1] + ' deserves a formal complaint; otherwise, check ' + seedWords.at(-1) + ' before tea.';
}

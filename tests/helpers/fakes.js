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
    const userMessage = [...input.messages].reverse().find(message => message?.role === 'user');
    try {
      const payload = JSON.parse(userMessage?.content ?? '{}');
      source = payload.sourceText ?? payload;
    } catch { source = {}; }
  } else if (typeof input?.sourceText === 'string') {
    try { source = JSON.parse(input.sourceText); }
    catch { source = input; }
  }
  if (typeof source === 'string') {
    try { source = JSON.parse(source); }
    catch { source = {}; }
  }
  const premise = source?.ideaPremise ?? source?.premise ?? source?.card?.premise;
  const seed = source?.ideaSeed ?? source?.seed ?? source?.card?.seed;
  if (typeof premise !== 'string' || !premise.trim() || typeof seed !== 'string' || !seed.trim()) {
    throw new TypeError('premise-aligned post fixture requires the approved premise and seed');
  }
  const stop = new Set('a an and are as at be becomes by for from has have had how if in is it its of on or the this to was were what when who why with every one step now same whole we'.split(' '));
  const verbs = new Set('asks asked ask considers considered consider charging charge charged recommends recommended recommend saving saved save teaches taught teach finding found find joined join joins resisted resist resists needs need needed wants want wanted offers offered offer uses used use keeps kept keep says said say works worked work becomes became arrived arrive arrives comes came got gets getting filing filed started starts promoted promotes put puts putting jumped jumps outranks outranked deserves deserve appointed appoint appoints elected elects elect'.split(' '));
  const words = value => (String(value).match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) ?? [])
    .map(word => word.toLocaleLowerCase('en-GB'))
    .filter(word => word.length > 3 && !stop.has(word) && !verbs.has(word));
  const premiseWords = [...new Set(words(premise))];
  const seedWords = [...new Set(words(seed))];
  if (premiseWords.length < 2 || seedWords.length < 1) {
    throw new TypeError('premise-aligned post fixture requires two premise anchors and one seed anchor');
  }
  const premiseDetail = premiseWords.slice(0, 2).join(' ');
  const seedDetail = seedWords.at(-1);
  const sourceText = premise + ' ' + seed;
  const lowStakes = [
    'washing machine','parking meter','traffic cone','bagging area','carrier bag','shopping bag',
    'barcode scanner','self-checkout','pub quiz','kettle','calendar','queue','pavement','coffee',
    'tea','cup','mug','printer','spreadsheet','meeting','lift','pothole','bus','train','sat-nav',
    'phone','app','website','notification','inbox','cursor','post','comment','toaster','dog','cat',
    'pigeon','cardboard','packaging','box','gadget','review','menu','receipt','shop','office',
    'form','hedge','shrub','checkout','till','scanner','bag','battery','device','test','runtime',
    'malloc','arraylist','buffer','memory'
  ];
  const escape = value => value.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
  const lowStakeWord = [...lowStakes].sort((a, b) => b.length - a.length)
    .find(noun => new RegExp('\\b' + escape(noun) + '\\b', 'iu').test(sourceText))
    ?? ['kettle','printer','calendar','pigeon','toaster'][Math.abs(Number(variation) || 0) % 5];
  const mechanism = String(source?.jokeMechanism ?? source?.mechanismKey ?? source?.mechanism ?? '')
    .toLocaleLowerCase('en-GB');
  const index = Number.isFinite(Number(variation))
    ? Math.abs(Math.floor(Number(variation)))
    : String(variation ?? '').length;
  const productReview = [
    'Five stars for the ' + premiseDetail + '; ' + seedDetail + ' is the only acceptable destination, and terms and conditions apply.',
    'The ' + premiseDetail + ' review is pending until ' + seedDetail + ' passes inspection; customer service is a kettle with a clipboard.',
    'I give ' + premiseDetail + ' one star for hiding ' + seedDetail + '; the appeals department has gone home.',
    'Would recommend ' + premiseDetail + ' only if ' + seedDetail + ' comes with a written warranty and a decent biscuit.',
    'The ' + premiseDetail + ' has been recalled after ' + seedDetail + '; even the toaster has requested a refund.'
  ];
  const ruleOfThree = [
    'The ' + premiseDetail + ' started filing paperwork for a ' + seedDetail + ' to find the ' + seedDetail + '; staff need one too.',
    'The ' + premiseDetail + ' is filing paperwork for a ' + seedDetail + '; the form now needs a form to explain it.',
    'The ' + premiseDetail + ' now needs a form for ' + seedDetail + '; the form itself has applied for leave.',
    'First came ' + premiseDetail + ', then ' + seedDetail + ', and finally a committee to explain the paperwork.',
    'The ' + premiseDetail + ' appointed ' + seedDetail + ' as its deputy; both have misplaced the instructions.'
  ];
  const statusReversal = [
    'The ' + premiseDetail + ' put the ' + seedDetail + ' in charge of the budget; the hobbies are now on strike.',
    'The ' + premiseDetail + ' promoted the ' + seedDetail + ' to leisure minister; hobbies now require diplomatic immunity.',
    'The ' + seedDetail + ' now audits ' + premiseDetail + '; management has asked for a pay rise.',
    'The ' + premiseDetail + ' reports to ' + seedDetail + '; even the office chair has joined the union.',
    'The ' + premiseDetail + ' promoted ' + seedDetail + ' above the manager; nobody can find the org chart.'
  ];
  const absurdComparison = [
    'The ' + premiseDetail + ' outranks the household and jumped the queue; check the ' + seedDetail + ' before tea.',
    'The ' + premiseDetail + ' outranked the household, jumped the queue, and demanded diplomatic immunity from ' + seedDetail + '.',
    'The ' + premiseDetail + ' is stronger than the household; ' + seedDetail + ' has filed a noise complaint.',
    'The ' + seedDetail + ' treats ' + premiseDetail + ' like a royal procession; the kettle demands security.',
    'The ' + premiseDetail + ' has challenged ' + seedDetail + ' to a duel; the referee is a traffic cone.'
  ];
  const defaultFormats = [
    'The ' + premiseDetail + ' has appointed the ' + lowStakeWord + ' as judge; ' + seedDetail + ' deserves a fair hearing.',
    'The ' + premiseDetail + ' is filing paperwork for ' + seedDetail + '; the forms have requested diplomatic immunity.',
    'The ' + premiseDetail + ' retired before ' + seedDetail + '; the kettle has gone on strike.',
    'I investigated the ' + premiseDetail + '; ' + seedDetail + ' was hiding in the terms and conditions.',
    'The ' + premiseDetail + ' promised progress; ' + seedDetail + ' jumped the queue before tea.'
  ];
  if (mechanism.includes('mock product review')) return productReview[index % productReview.length];
  if (mechanism.includes('rule-of-three')) return ruleOfThree[index % ruleOfThree.length];
  if (mechanism.includes('status reversal')) return statusReversal[index % statusReversal.length];
  if (mechanism.includes('absurd comparison')) return absurdComparison[index % absurdComparison.length];
  return defaultFormats[index % defaultFormats.length];
}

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
  const sourcePostReads = [];
  const remoteIdFor = actionId =>
    'remote-' + String(actionId).replace(/[^A-Za-z0-9_-]/g, '-');
  let profileAvailable = true;
  let publicProfileSnapshot = null;
  return {
    writes,
    readbacks,
    profileChecks,
    sourcePostReads,
    setProfileAvailable(value) { profileAvailable = value === true; },
    setPublicProfileSnapshot(value) { publicProfileSnapshot = structuredClone(value); },
    async checkPublicProfile() {
      profileChecks.push({ checked: true });
      if (publicProfileSnapshot) return structuredClone(publicProfileSnapshot);
      return { available: profileAvailable, profile: 'fake-public-profile' };
    },
    async readSourcePost(postId) {
      const id = String(postId);
      sourcePostReads.push(id);
      return { available: true, postId: id, contentLength: 64 };
    },
    async submit(action) {
      writes.push(structuredClone(action));
      return {
        accepted: true,
        actionId: action.id,
        remoteId: remoteIdFor(action.id),
        verificationRequired: true,
        verificationStatus: 'verified',
        verified: true,
        published: true
      };
    },
    async readPublic(actionId, intent) {
      const visible = readbacks.includes(actionId);
      const remoteId = remoteIdFor(actionId);
      const base = {
        available: true,
        authoritative: true,
        visible,
        verified: visible,
        verificationStatus: visible ? 'verified' : 'unknown',
        actionId,
        ...(visible ? { remoteId } : {})
      };
      if (!visible) return base;
      if (intent?.kind === 'post') {
        return {
          ...base,
          profileListed: true,
          renderedListed: true,
          profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
          renderedVerificationStatus: 'verified',
          renderedBadgeEvidence: {
            source: 'public-profile-posts-tab-html', found: true, verified: true
          },
          readbackSource: 'anonymous-public-individual-post-api'
        };
      }
      if (['ordinary-comment', 'notification-reply', 'thread-participation'].includes(intent?.kind)) {
        return {
          ...base,
          threadListed: true,
          readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
          renderedVerificationStatus: 'verified',
          renderedBadgeEvidence: {
            source: 'public-post-page-html', commentId: remoteId, found: true, verified: true
          }
        };
      }
      return base;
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
  const submissions = new Map();
  return {
    intents,
    jobs,
    outcomes,
    heartbeatEvents,
    submissions,
    async savePublicActionPreparation(actionId, preparedAt, usageReservationId = null, heartbeatId = null, communityReservationId = null) {
      const existing = submissions.get(actionId);
      if (existing) {
        if (existing.usageReservationId !== usageReservationId ||
            (existing.communityReservationId ?? null) !== communityReservationId ||
            (heartbeatId && existing.heartbeatId && existing.heartbeatId !== heartbeatId)) {
          return { status: 'conflict', submission: structuredClone(existing) };
        }
        return {
          status: existing.state === 'prepared' ? 'already-prepared' :
            existing.state === 'receipt-saved' ? 'receipt-saved' :
              existing.state === 'readback-saved' ? 'readback-saved' : 'already-started',
          submission: structuredClone(existing)
        };
      }
      const intent = [...intents].reverse().find(item => item.id === actionId);
      if (!intent) return { status: 'not-found', submission: null };
      const submission = {
        actionId,
        jobId: actionId,
        idempotencyKey: intent.idempotencyKey,
        state: 'prepared',
        preparedAt,
        startedAt: null,
        receipt: null,
        receiptSavedAt: null,
        usageReservationId,
        ...(communityReservationId ? { communityReservationId } : {}),
        ...(heartbeatId ? { heartbeatId } : {})
      };
      submissions.set(actionId, submission);
      return { status: 'prepared', submission: structuredClone(submission) };
    },
    async beginPublicActionSubmission(actionId, startedAt, usageReservationId = null, heartbeatId = null, communityReservationId = null) {
      const existing = submissions.get(actionId);
      if (!existing) return { status: 'not-prepared', submission: null };
      if (existing.usageReservationId !== usageReservationId ||
          (existing.communityReservationId ?? null) !== communityReservationId ||
          (heartbeatId && existing.heartbeatId && existing.heartbeatId !== heartbeatId)) {
        return { status: 'conflict', submission: structuredClone(existing) };
      }
      if (existing.state !== 'prepared') {
        return {
          status: existing.state === 'receipt-saved' ? 'receipt-saved' :
            existing.state === 'readback-saved' ? 'readback-saved' : 'already-started',
          submission: structuredClone(existing)
        };
      }
      existing.state = 'started';
      existing.startedAt = startedAt;
      if (heartbeatId) existing.heartbeatId = heartbeatId;
      return { status: 'started', submission: structuredClone(existing) };
    },
    async savePublicActionSubmissionReceipt(actionId, receipt, receivedAt) {
      const existing = submissions.get(actionId);
      if (!existing) return false;
      if (existing.state === 'receipt-saved' || existing.state === 'readback-saved') {
        return JSON.stringify(existing.receipt) === JSON.stringify(receipt);
      }
      if (existing.state !== 'started') return false;
      existing.state = 'receipt-saved';
      existing.receipt = structuredClone(receipt);
      existing.receiptSavedAt = receivedAt;
      return true;
    },
    async getPublicActionSubmission(actionId) {
      const existing = submissions.get(actionId);
      return existing ? structuredClone(existing) : null;
    },
    async completePublicActionSubmissionReadback(actionId, resolution) {
      const existing = submissions.get(actionId);
      if (!existing) return { status: 'not-found' };
      if (existing.state === 'readback-saved') return { status: 'already-completed' };
      if (resolution?.state === 'uncertain') return { status: 'pending' };
      if (!['prepared', 'started', 'receipt-saved'].includes(existing.state)) return { status: 'conflict' };
      const outcome = [...outcomes].reverse().find(item => item.actionId === actionId);
      if (!outcome || outcome.resolution?.state !== resolution?.state) {
        return { status: 'outcome-not-confirmed' };
      }
      existing.state = 'readback-saved';
      existing.resolutionState = resolution?.state ?? 'unknown';
      return { status: 'completed' };
    },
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
    async saveJob(job) {
      const index = jobs.findIndex(item => item.id === job.id);
      if (index >= 0) jobs[index] = structuredClone(job);
      else jobs.push(structuredClone(job));
      return true;
    },
    async getJob(id) {
      const job = jobs.find(item => item.id === id);
      return job ? structuredClone(job) : null;
    },
    async updateJob(job) {
      const index = jobs.findIndex(item => item.id === job.id);
      if (index >= 0) jobs[index] = structuredClone(job);
      else jobs.push(structuredClone(job));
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
    'The ' + lowStakeWord + ' appointed itself manager; ' + seedDetail + ' is hiding in the terms and conditions, mate.',
    'Fair play, the ' + lowStakeWord + ' promoted itself to manager; ' + seedDetail + ' now needs a permit, mate.'
  ];
  const ruleOfThree = [
    'The ' + lowStakeWord + ' appointed itself treasurer; even ' + seedDetail + ' needs expense approval, mate.',
    'The ' + lowStakeWord + ' put itself in charge; ' + premiseDetail + ' now needs a reference before ' + seedDetail + ' gets a say, mate.'
  ];
  const statusReversal = [
    'Fair play, the ' + lowStakeWord + ' promoted itself to manager; ' + seedDetail + ' now needs a reference, mate.',
    'The ' + lowStakeWord + ' appointed itself chair; ' + seedDetail + ' has to ask permission before doing its job, mate.'
  ];
  const absurdComparison = [
    'Cor, the ' + lowStakeWord + ' appointed itself manager; ' + seedDetail + ' now needs diplomatic immunity, mate.',
    'Blimey, the ' + lowStakeWord + ' put itself in charge; ' + seedDetail + ' is hiding in the terms and conditions, mate.'
  ];
  const defaultFormats = [
    'The ' + lowStakeWord + ' appointed itself manager; ' + seedDetail + ' now needs a reference before it gets a say, mate.',
    'Fair play, the ' + lowStakeWord + ' promoted itself to manager; ' + seedDetail + ' now needs a permit, mate.',
    'The ' + lowStakeWord + ' appointed itself treasurer; even ' + seedDetail + ' needs expense approval, mate.',
    'The ' + lowStakeWord + ' put itself in charge; ' + premiseDetail + ' now needs a reference before ' + seedDetail + ' gets a say, mate.',
    'Cor, the ' + lowStakeWord + ' appointed itself chair; ' + seedDetail + ' is hiding in the terms and conditions, mate.'
  ];
  if (mechanism.includes('mock product review')) return productReview[index % productReview.length];
  if (mechanism.includes('rule-of-three')) return ruleOfThree[index % ruleOfThree.length];
  if (mechanism.includes('status reversal')) return statusReversal[index % statusReversal.length];
  if (mechanism.includes('absurd comparison')) return absurdComparison[index % absurdComparison.length];
  return defaultFormats[index % defaultFormats.length];
}

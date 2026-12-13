import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookVerificationHandler } from '../../src/platform/moltbook-verification.js';

const cases = [
  {
    name: 'clear arithmetic and explicit addition wording',
    text: 'A box contains four apples and adds five more apples. How many apples are there altogether?',
    answer: '9.00',
    parse: { operandA: 4, operandB: 5, operator: '+', confidence: 1,
      aE: 'four apples', bE: 'five more apples', opE: 'adds five more', qE: 'how many apples are there altogether' }
  },
  {
    name: 'receives a further quantity is recognised as addition',
    text: 'A basket has twelve oranges and receives three more oranges. How many oranges are there now?',
    answer: '15.00',
    parse: { operandA: 12, operandB: 3, operator: '+', confidence: 1,
      aE: 'twelve oranges', bE: 'three more oranges', opE: 'receives three more', qE: 'how many oranges are there now' }
  },
  {
    name: 'distorted number words remain grounded',
    text: 'A lobster swims at tW/eNnTy metres per second then slows by fIve metres per second. What is the new speed?',
    answer: '15.00',
    parse: { operandA: 20, operandB: 5, operator: '-', confidence: 1,
      aE: 'tW/eNnTy metres per second', bE: 'fIve metres per second', opE: 'slows by', qE: 'new speed' }
  },
  {
    name: 'irrelevant distractor numbers are not used as operands',
    text: 'A lobster has nineteen eyes, swims at twenty metres per second and slows by five metres per second. What is the new speed?',
    answer: '15.00',
    parse: { operandA: 20, operandB: 5, operator: '-', confidence: 1,
      aE: 'twenty metres per second', bE: 'five metres per second', opE: 'slows by', qE: 'new speed' }
  },
  {
    name: 'units are dimensionally coherent for speed multiplied by time',
    text: 'A swimmer travels at twenty metres per second for five seconds. How far does it travel?',
    answer: '100.00',
    parse: { operandA: 20, operandB: 5, operator: '*', confidence: 1,
      aE: 'twenty metres per second', bE: 'five seconds', opE: 'for', qE: 'how far does it travel' }
  },
  {
    name: 'operation wording rather than arithmetic symbols is sufficient',
    text: 'A runner moves at twenty metres per second but reduces speed by five metres per second. What is the new speed?',
    answer: '15.00',
    parse: { operandA: 20, operandB: 5, operator: '-', confidence: 1,
      aE: 'twenty metres per second', bE: 'five metres per second', opE: 'reduces speed by', qE: 'new speed' }
  }
];

function response(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

for (const item of cases) {
  test(`positive verification regression: ${item.name}`, async () => {
    let calls = 0;
    const submissions = [];
    const handler = createMoltbookVerificationHandler({
      apiKey: 'offline-positive-regression',
      clock: () => Date.parse('2026-12-08T08:00:00.000Z'),
      solveChallenge: async (_text, { pass }) => { calls += 1; return { ...item.parse, pass }; },
      fetchImpl: async (_url, options) => {
        submissions.push(JSON.parse(options.body));
        return response({ success: true, content_type: 'comment', content_id: 'synthetic-positive' });
      }
    });
    const result = await handler({ success: true, data: { verification: {
      verification_code: 'moltbook_verify_synthetic_positive',
      challenge_text: item.text,
      expires_at: '2026-12-09T08:00:00.000Z'
    } } });
    assert.equal(calls, 2);
    assert.equal(result.status, 'verified', JSON.stringify(result.verificationAttempts));
    assert.equal(submissions.length, 1);
    assert.equal(submissions[0].answer, item.answer);
  });
}

test('ambiguous force total is quarantined and never submitted', async () => {
  let submissions = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-ambiguous-regression',
    clock: () => Date.parse('2026-12-08T08:00:00.000Z'),
    solveChallenge: async () => ({
      operandA: 23, operandB: 15, operator: '+', confidence: 1,
      aE: 'twenty three newtons', bE: 'fifteen newtons',
      opE: 'total force', qE: 'what is the total force'
    }),
    fetchImpl: async () => { submissions += 1; return response({ success: true }); }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_ambiguous_force',
    challenge_text: 'One claw exerts twenty three newtons and another exerts fifteen newtons. What is the total force?',
    expires_at: '2026-12-09T08:00:00.000Z'
  } } });
  assert.equal(result.status, 'quarantined');
  assert.equal(submissions, 0);
});


test('a missing model operator is recovered only from one explicit source operation cue', async () => {
  let calls = 0;
  const submissions = [];
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-grounded-operator-regression',
    clock: () => Date.parse('2026-12-08T08:00:00.000Z'),
    solveChallenge: async (_text, { pass }) => {
      calls += 1;
      return {
        operandA: 23, operandB: 5, operator: null, confidence: 1,
        aE: 'twenty three metres per second',
        bE: 'five metres per second',
        opE: pass === 1 ? 'add' : '+',
        qE: 'what is the new velocity',
        pass
      };
    },
    fetchImpl: async (_url, options) => {
      submissions.push(JSON.parse(options.body));
      return response({ success: true, content_type: 'post', content_id: 'synthetic-inferred-operator' });
    }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_inferred_operator',
    challenge_text: 'A lobster swims at twenty three metres per second, then gains five metres per second. What is the new velocity?',
    expires_at: '2026-12-09T08:00:00.000Z'
  } } });
  assert.equal(calls, 2, JSON.stringify(result.verificationAttempts));
  assert.equal(result.status, 'verified', JSON.stringify(result.verificationAttempts));
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].answer, '28.00');
});

test('a missing model operator is not inferred when source operation cues conflict', async () => {
  let submissions = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-conflicting-operator-regression',
    clock: () => Date.parse('2026-12-08T08:00:00.000Z'),
    solveChallenge: async () => ({
      operandA: 23, operandB: 5, operator: null, confidence: 1,
      aE: 'twenty three metres', bE: 'five metres',
      opE: 'gains', qE: 'what remains'
    }),
    fetchImpl: async () => { submissions += 1; return response({ success: true }); }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_conflicting_operator',
    challenge_text: 'A runner gains five metres but then loses two metres. What remains?',
    expires_at: '2026-12-09T08:00:00.000Z'
  } } });
  assert.equal(result.status, 'quarantined');
  assert.equal(submissions, 0);
});


test('a generic total question is not treated as an explicit addition cue', async () => {
  let submissions = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-generic-total-regression',
    clock: () => Date.parse('2026-12-08T08:00:00.000Z'),
    solveChallenge: async () => ({
      operandA: 4, operandB: 5, operator: null, confidence: 1,
      aE: 'four apples', bE: 'five apples',
      opE: 'total', qE: 'what is the total'
    }),
    fetchImpl: async () => { submissions += 1; return response({ success: true }); }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_generic_total',
    challenge_text: 'A basket contains four apples and another contains five apples. What is the total?',
    expires_at: '2026-12-09T08:00:00.000Z'
  } } });
  assert.equal(result.status, 'quarantined');
  assert.equal(submissions, 0);
});


test('the exact noisy live speed-increase challenge is repaired from verbatim source evidence', async () => {
  const challengeText = 'A] Lo.bStEr Sw^ImS aT/ TwEnTy ThReE] CeMmEeNtErS PeR| SeCoNd AnD~ AfTeR MoLtInG It GaInS+ FiVe] CeMmEnTeRs PeR/ SeCoNd, WhAt Is ThE NeW VeLoWcItEe?';
  const submissions = [];
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-live-noisy-challenge',
    clock: () => Date.parse('2026-12-08T08:00:00.000Z'),
    solveChallenge: async (_text, { pass }) => ({
      operandA: 23, operandB: 5, operator: null, confidence: 0.99,
      aE: 'TwEnTy ThReE] CeMmEeNtErS PeR| SeCoNd',
      bE: 'FiVe] CeMmEnTeRs PeR/ SeCoNd',
      opE: pass === 1 ? 'add' : '+',
      qE: 'WhAt Is ThE NeW VeLoWcItEe?'
    }),
    fetchImpl: async (_url, options) => {
      submissions.push(JSON.parse(options.body));
      return response({ success: true, content_type: 'post', content_id: 'synthetic-live-noisy' });
    }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_live_noisy_speed',
    challenge_text: challengeText,
    expires_at: '2026-12-09T08:00:00.000Z'
  } } });
  assert.equal(result.status, 'verified', JSON.stringify(result.verificationAttempts));
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].answer, '28.00');
});

test('the captured live noisy centimetres-per-second challenge preserves matching units and verifies 30.00', async () => {
  const challengeText = 'A] lOoObSsTtEeRr S^wImS[ aT/ tWeNtY tHrEe ~cMmEeTtEeRrS\\pEr| sEcOnD, aCcElErAtEs- bY^ sEvEn {cMmEeTtEeRrS}/pEr SeCoNd, wHaT<s> iS- tHe^ nEw- vElAwCiTy?';
  const parse = {
    operandA: 23,
    operandB: 7,
    operator: '+',
    confidence: 0.98,
    aE: 'tWeNtY tHrEe ~cMmEeTtEeRrS\\pEr| sEcOnD',
    bE: 'sEvEn {cMmEeTtEeRrS}/pEr SeCoNd',
    opE: 'aCcElErAtEs- bY',
    qE: 'tHe^ nEw- vElAwCiTy?'
  };
  const submissions = [];
  let solverCalls = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-captured-live-unit-regression',
    clock: () => Date.parse('2026-12-12T14:16:00.000Z'),
    solveChallenge: async () => { solverCalls += 1; return { ...parse }; },
    fetchImpl: async (_url, options) => {
      submissions.push(JSON.parse(options.body));
      return response({ success: true, content_type: 'post', content_id: 'offline-captured-challenge' });
    }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_offline_captured_unit_case',
    challenge_text: challengeText,
    expires_at: '2026-12-12T16:30:00.000Z'
  } } });

  assert.equal(solverCalls, 2);
  assert.equal(result.status, 'verified', JSON.stringify(result.verificationAttempts));
  assert.equal(result.verificationAttempts[0].unitDiagnostics.operandA, '*centimetre|/second');
  assert.equal(result.verificationAttempts[0].unitDiagnostics.operandB, '*centimetre|/second');
  assert.equal(result.verificationAttempts[1].unitDiagnostics.operandA, '*centimetre|/second');
  assert.equal(result.verificationAttempts[1].unitDiagnostics.operandB, '*centimetre|/second');
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].answer, '30.00');
});

test('the captured live two-claw force total remains quarantined without direction or a supported operation cue', async () => {
  const challengeText = 'A] lOb-S tEr] ClAw^ ExErTs/ thIrT y FivE {nEu-T[oNs] aNd- tHe| OthEr^ ClAw/ ExErTs- tWElVe }nEu- ToNs, wHaT] Is^ tHe/ ToTaL- FoR|cE?';
  const parse = {
    operandA: 35,
    operandB: 12,
    operator: '+',
    confidence: 0.98,
    aE: 'thIrT y FivE {nEu-T[oNs]',
    bE: 'tWElVe }nEu- ToNs',
    opE: 'exerts',
    qE: 'wHaT] Is^ tHe/ ToTaL- FoR|cE?'
  };
  let solverCalls = 0;
  let submissions = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-captured-live-ambiguous-force',
    clock: () => Date.parse('2026-12-12T16:17:00.000Z'),
    solveChallenge: async () => { solverCalls += 1; return { ...parse }; },
    fetchImpl: async () => { submissions += 1; return response({ success: true }); }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_offline_captured_force_case',
    challenge_text: challengeText,
    expires_at: '2026-12-12T17:00:00.000Z'
  } } });

  // Identical source-grounded operation failures are deterministic; two independent parses suffice.
  assert.equal(solverCalls, 2);
  assert.equal(result.verificationAttemptCount, 2);
  assert.equal(result.status, 'quarantined');
  assert.equal(submissions, 0);
  assert.ok(result.verificationAttempts.some(item =>
    item.localCheckFailures?.includes('operation-evidence-not-recognised') ||
    item.localCheckFailures?.includes('force-direction-ambiguous')
  ), JSON.stringify(result.verificationAttempts));
});

test('unknown nested solver wrappers remain quarantined while sanitized field-shape diagnostics are retained', async () => {
  const saved = [];
  let solverCalls = 0;
  let submissions = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-unknown-wrapper-shape-regression',
    clock: () => Date.parse('2026-12-12T19:00:00.000Z'),
    solveChallenge: async () => {
      solverCalls += 1;
      return {
        operandA: { wrapped: { numeric: 23, alternate: 24 }, unit: 'cm/s' },
        operandB: { measurement: { value: 7, alternate: 8 }, unit: 'cm/s' },
        operator: '+',
        confidence: { scoreBand: 'high' },
        aE: 'twenty three centimetres per second',
        bE: 'seven centimetres per second',
        opE: 'accelerates by',
        qE: 'new velocity'
      };
    },
    saveAttempt: async record => { saved.push(record); return true; },
    fetchImpl: async () => {
      submissions += 1;
      return response({ success: true });
    }
  });

  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_unknown_nested_wrapper_shape',
    challenge_text: 'A runner travels at twenty three centimetres per second and accelerates by seven centimetres per second. What is the new velocity?',
    expires_at: '2026-12-12T20:00:00.000Z'
  } } });

  assert.equal(solverCalls, 4, 'two independent parses plus at most one bounded repair each');
  assert.equal(result.status, 'quarantined');
  assert.equal(submissions, 0);
  const failed = saved.find(record => record.status === 'failed');
  assert.ok(failed);
  const diagnostics = failed.solverAttempts[0].solverDiagnostics;
  assert.deepEqual(diagnostics.operandAShape.keys, ['wrapped', 'unit']);
  assert.deepEqual(diagnostics.operandBShape.keys, ['measurement', 'unit']);
  assert.deepEqual(diagnostics.confidenceShape.keys, ['scoreBand']);
  assert.equal(diagnostics.operandsFinite, false);
  assert.equal(diagnostics.confidenceValid, false);
  assert.equal(JSON.stringify(diagnostics).includes('23'), false);
  assert.equal(JSON.stringify(diagnostics).includes('0.99'), false);
});

test('the second captured live centimetres-per-second challenge verifies only with matching unit signatures', async () => {
  const challengeText = 'A] lO bS tEr S^wImS[ aT tW/eN tY tHrEe Ce^nTiMeTeRs\\ PeR sE cOnD ~aNd{ gAaIiInNnSs} fI vE Ce^nTiMeTeRs| PeR sE cOnD, wHaT< iS> tHe N eW- vElOoCiTy?';
  const parse = {
    operandA: 23,
    operandB: 5,
    operator: '+',
    confidence: 0.98,
    aE: 'tW/eN tY tHrEe Ce^nTiMeTeRs\\ PeR sE cOnD',
    bE: 'fI vE Ce^nTiMeTeRs| PeR sE cOnD',
    opE: 'gAaIiInNnSs',
    qE: 'tHe N eW- vElOoCiTy?'
  };
  const submissions = [];
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-captured-live-unit-regression-2',
    clock: () => Date.parse('2026-12-12T15:17:00.000Z'),
    solveChallenge: async () => ({ ...parse }),
    fetchImpl: async (_url, options) => {
      submissions.push(JSON.parse(options.body));
      return response({ success: true, content_type: 'comment', content_id: 'offline-captured-challenge-2' });
    }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_offline_captured_unit_case_2',
    challenge_text: challengeText,
    expires_at: '2026-12-12T16:30:00.000Z'
  } } });

  assert.equal(result.status, 'verified', JSON.stringify(result.verificationAttempts));
  assert.equal(result.verificationAttempts[0].unitDiagnostics.operandA, '*centimetre|/second');
  assert.equal(result.verificationAttempts[0].unitDiagnostics.operandB, '*centimetre|/second');
  assert.equal(result.verificationAttempts[1].unitDiagnostics.operandA, '*centimetre|/second');
  assert.equal(result.verificationAttempts[1].unitDiagnostics.operandB, '*centimetre|/second');
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].answer, '28.00');
});

test('rejects known numeric wrappers when an additional unknown numeric leaf makes the object ambiguous', async () => {
  let submissions = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-known-plus-unknown-wrapper-regression',
    clock: () => Date.parse('2026-12-12T19:00:00.000Z'),
    solveChallenge: async () => ({
      operandA: { value: 23, diagnosticValue: 24, unit: 'centimetres per second' },
      operandB: { value: 7, unit: 'centimetres per second' },
      operator: '+',
      confidence: { score: 0.99 },
    }),
    fetchImpl: async () => {
      submissions += 1;
      return response({ success: true });
    }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_mixed_wrapper',
    challenge_text: 'A runner travels at twenty three centimetres per second and accelerates by seven centimetres per second. What is the new velocity?',
    expires_at: '2026-12-12T20:00:00.000Z'
  } } });
  assert.equal(result.status, 'quarantined');
  assert.equal(submissions, 0);
});

test('rejects unknown wrappers when a traversal bound could hide another numeric leaf', async () => {
  let submissions = 0;
  const operandA = Object.fromEntries([
    ['firstCandidate', 23],
    ...Array.from({ length: 24 }, (_, index) => ['metadata' + index, 'not numeric']),
    ['hiddenCandidate', 24]
  ]);
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-overflow-wrapper-regression',
    clock: () => Date.parse('2026-12-12T19:00:00.000Z'),
    solveChallenge: async () => ({
      operandA,
      operandB: { value: 7, unit: 'centimetres per second' },
      operator: '+',
      confidence: { score: 0.99 },
      aE: 'twenty three centimetres per second',
      bE: 'seven centimetres per second',
      opE: 'accelerates by',
      qE: 'new velocity'
    }),
    fetchImpl: async () => {
      submissions += 1;
      return response({ success: true });
    }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_overflow_wrapper',
    challenge_text: 'A runner travels at twenty three centimetres per second and accelerates by seven centimetres per second. What is the new velocity?',
    expires_at: '2026-12-12T20:00:00.000Z'
  } } });
  assert.equal(result.status, 'quarantined');
  assert.equal(submissions, 0);
});

test('replays the exact D1-captured speed challenge with one literal backslash before per', async () => {
  const challenge = 'A] lOoObSsTtEeRr S^wImS[ aT/ tWeNtY tHrEe ~cMmEeTtEeRrS\\pEr| sEcOnD, aCcElErAtEs- bY^ sEvEn {cMmEeTtEeRrS}/pEr SeCoNd, wHaT<s> iS- tHe^ nEw- vElAwCiTy?';
  assert.equal(challenge.split('\\').length - 1, 1);
  const solution = {
    operandA: 23,
    operandB: 7,
    operator: '+',
    confidence: 0.99,
    aE: 'tWeNtY tHrEe ~cMmEeTtEeRrS\\pEr| sEcOnD',
    bE: 'sEvEn {cMmEeTtEeRrS}/pEr SeCoNd',
    opE: 'aCcElErAtEs- bY^',
    qE: 'tHe^ nEw- vElAwCiTy?'
  };
  const submissions = [];
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-exact-single-backslash',
    clock: () => Date.parse('2026-12-12T14:16:00.000Z'),
    solveChallenge: async () => ({ ...solution }),
    fetchImpl: async (_url, init) => {
      submissions.push(JSON.parse(init.body));
      return response({ success: true, content_type: 'comment', content_id: 'offline-exact-single-backslash' });
    }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_exact_single_backslash',
    challenge_text: challenge,
    expires_at: '2026-12-12T15:00:00.000Z'
  } } });

  assert.equal(result.status, 'verified', JSON.stringify(result.verificationAttempts));
  assert.equal(result.verificationAttempts[0].unitDiagnostics.operandA, '*centimetre|/second');
  assert.equal(result.verificationAttempts[0].unitDiagnostics.operandB, '*centimetre|/second');
  assert.equal(result.verificationAttempts[1].unitDiagnostics.operandA, '*centimetre|/second');
  assert.equal(result.verificationAttempts[1].unitDiagnostics.operandB, '*centimetre|/second');
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].answer, '30.00');
});

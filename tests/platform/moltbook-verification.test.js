import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildVerificationLearningGuidance, createMoltbookVerificationHandler, createWorkersAiChallengeSolver, extractMoltbookVerificationChallenge, isMoltbookVerificationRequired } from '../../src/platform/moltbook-verification.js';
const c={verification_code:'moltbook_verify_abc123',challenge_text:'A lobster swims at twenty metres per second then slows by five metres per second. What is the new speed?',expires_at:'2026-12-08T02:00:00Z'};
const s={operandA:20,operator:'-',operandB:5,confidence:1,aE:'twenty metres per second',bE:'five metres per second',opE:'slows by',qE:'new speed',interpretation:'The swimmer slows by five metres per second.'};
const response=(body,status=200)=>({ok:status>=200&&status<300,status,text:async()=>JSON.stringify(body)});
test('extracts challenge and treats absent challenge as none',()=>{
 assert.equal(extractMoltbookVerificationChallenge({data:{verification:c}}).verificationCode,c.verification_code);
 assert.equal(extractMoltbookVerificationChallenge({data:{id:'p1'}}),null);
});
test('no challenge uses no AI and makes no HTTP call',async()=>{
 let n=0; const h=createMoltbookVerificationHandler({apiKey:'k',solveChallenge:async()=>{n++},fetchImpl:async()=>{n++}});
 assert.deepEqual(await h({data:{id:'p1'}}),{status:'not-required',verified:true}); assert.equal(n,0);
});
test('requires two matching confident parses and submits exactly one answer',async()=>{
 const calls=[];let n=0;
 const h=createMoltbookVerificationHandler({apiKey:'k',clock:()=>Date.parse('2026-12-08T01:59:00Z'),
 solveChallenge:async()=>{n++;return s;},fetchImpl:async(url,options)=>{calls.push({url:new URL(url),options});return response({success:true,content_type:'post',content_id:'p1'});}});
 const out=await h({success:true,data:{verification:c}});
 assert.equal(out.status,'verified');assert.equal(n,2);assert.equal(calls.length,1);
 assert.equal(calls[0].url.hostname,'www.moltbook.com');assert.equal(calls[0].url.pathname,'/api/v1/verify');
 assert.deepEqual(JSON.parse(calls[0].options.body),{verification_code:c.verification_code,answer:'15.00'});
});
test('derives missing evidence only from a uniquely grounded speed puzzle', async () => {
  const challenge = {
    ...c,
    challenge_text: 'A] L o^bSt-Er ] S^wImS[ aT/ tWeNtY ThReE mE^tErS PeR/ SeCoNd, um] lo.b StErR ~ AnD/ AcCeLeRaTeS ] By/ sEvEn mE^tErS PeR/ SeCoNd | WhAt Is ThE/ nEw SpEeD?',
    expires_at: '2026-12-10T01:51:50.993236Z'
  };
  const missingEvidence = {
    operandA: 23, operator: '+', operandB: 7, confidence: 0.99,
    aE: null, bE: null, opE: null, qE: null
  };
  let saved = null;
  let writes = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-10T01:47:00Z'),
    saveAttempt: async record => { saved = record; return true; },
    solveChallenge: async () => missingEvidence,
    fetchImpl: async () => { writes += 1; return response({ success: true, content_type: 'comment', content_id: 'speed-comment-1' }); }
  });
  const out = await handler({ success: true, data: { verification: challenge } }, {
    actionId: 'derived-speed-evidence', kind: 'notification-reply'
  });
  assert.equal(out.status, 'verified', JSON.stringify(out));
  assert.equal(Object.hasOwn(out, 'verificationAnswerSubmitted'), false);
  assert.equal(writes, 1);
  assert.equal(saved.solverAttempts.length, 2);
  assert.equal(saved.solverAttempts[0].acceptedByLocalChecks, true);
  assert.equal(saved.solverAttempts[0].evidenceDerivedFromSource, true);
  assert.equal(saved.solverAttempts[0].evidence.operandA, 'twentythree');
  assert.equal(saved.solverAttempts[0].evidence.operandB, 'seven');
  assert.equal(saved.solverAttempts[0].evidence.operation, 'acceleratesby');
});

test('source-derived evidence never bypasses ambiguous force direction', async () => {
  const challenge = {
    ...c,
    challenge_text: 'A] L o^bSt-Er C lAw-FoRcE Is T wEnTy-T hReE NeWtOnS, A nOtHeR C lAw AdDs F iVe NeWtOnS— W hAt Is T oTaL FoRcE? / umm lxObqstwer',
    expires_at: '2026-12-10T01:51:05.764491Z'
  };
  const missingEvidence = {
    operandA: 23, operator: '+', operandB: 5, confidence: 0.99,
    aE: null, bE: null, opE: null, qE: null
  };
  let writes = 0;
  let saved = null;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-10T01:47:00Z'),
    saveAttempt: async record => { saved = record; return true; },
    solveChallenge: async () => missingEvidence,
    fetchImpl: async () => { writes += 1; return response({ success: true }); }
  });
  const out = await handler({ success: true, data: { verification: challenge } });
  assert.equal(out.status, 'quarantined');
  assert.equal(out.reason, 'challenge-solution-failed-local-checks');
  assert.equal(writes, 0);
  assert.equal(saved.solverAttempts[0].evidenceDerivedFromSource, true);
  assert.ok(saved.solverAttempts[0].localCheckFailures.includes('force-direction-ambiguous'));
  assert.equal(Object.hasOwn(saved, 'answerSubmitted'), false);
});

test('quarantines disagreement, low confidence, expired or missing solver without HTTP',async()=>{
 const cases=[
  [s,{...s,operandA:21},c.expires_at,'challenge-solution-failed-local-checks'],
  [{...s,confidence:.8},s,c.expires_at,'challenge-solution-failed-local-checks'],
  [s,s,'2026-12-08T01:59:00Z','challenge-expired-or-expiry-unknown']
 ];
 for(const [a,b,expires,reason] of cases){let writes=0,i=0;
  const h=createMoltbookVerificationHandler({apiKey:'k',clock:()=>Date.parse('2026-12-08T01:58:56Z'),
   solveChallenge:async()=>[a,b][i++],fetchImpl:async()=>{writes++;return response({success:true});}});
  const out=await h({data:{verification:{...c,expires_at:expires}}});
  assert.equal(out.status,'quarantined');assert.equal(out.reason,reason);assert.equal(writes,0);
 }
});
test('a rejected answer and feedback are saved for the next independent solve', async () => {
  const priorFailure = {
    status: 'failed',
    challengeText: 'A box has six marbles and two are removed. How many remain?',
    answerSubmitted: '8.00',
    reason: 'moltbook-rejected-verification',
    platformFeedback: { hint: 'The answer should use subtraction.' }
  };
  const solverContexts = [];
  const writes = [];
  let saved = null;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-08T01:59:00Z'),
    loadLearning: async () => [priorFailure],
    saveAttempt: async record => { saved = record; return true; },
    solveChallenge: async (_text, context) => { solverContexts.push(context); return s; },
    fetchImpl: async (_url, options) => {
      writes.push(JSON.parse(options.body));
      return response({ success: false, error: 'incorrect_answer', hint: 'Check the operation.' }, 400);
    }
  });
  const out = await handler({ success: true, data: { verification: c } }, {
    actionId: 'challenge-action-22', kind: 'post'
  });
  assert.equal(out.status, 'failed');
  assert.equal(out.verificationRequired, true);
  assert.equal(Object.hasOwn(out, 'verificationAnswerSubmitted'), false);
  assert.equal(out.verificationAttemptCount, 2);
  assert.equal(out.learningRecordSaved, true);
  assert.equal(saved.actionId, 'challenge-action-22');
  assert.equal(Object.hasOwn(saved, 'answerSubmitted'), false);
  assert.equal(saved.reason, 'moltbook-rejected-verification');
  assert.equal(saved.platformFeedback.hint, 'Check the operation.');
  assert.equal(saved.solverAttempts.length, 2);
  assert.equal(Object.hasOwn(saved, 'verificationCode'), false);
  assert.equal(writes.length, 1, 'a rejected answer must not be blindly retried');
  assert.equal(solverContexts.length, 2);
  assert.equal(solverContexts[0].previousFailures[0].reason, 'moltbook-rejected-verification');
  assert.equal(solverContexts[1].previousFailures[0].platformFeedback.hint, 'The answer should use subtraction.');
});

test('the solver prompt warns against repeating an answer from a recorded failure', async () => {
  let prompt = '';
  const solver = createWorkersAiChallengeSolver({
    async run(_model, request) {
      prompt = request.messages[0].content;
      return { response: JSON.stringify(s) };
    }
  });
  await solver(c.challenge_text, {
    pass: 1,
    previousFailures: [{
      challengeText: 'Six marbles and two removed',
      answerSubmitted: null,
      reason: 'challenge-solution-failed-local-checks',
      solverAttempts: [{ candidateAnswer: '99.00', acceptedByLocalChecks: false }],
      platformFeedback: { hint: 'The candidate answer failed the local evidence check.' }
    }]
  });
  assert.equal(prompt.includes('99.00'), false);
  assert.match(prompt, /local evidence checks/u);
  assert.match(prompt, /Never guess an operation/u);
});

test('an explicit verification-required flag without a challenge is held and recorded', async () => {
  let saved = null;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-08T01:59:00Z'),
    saveAttempt: async record => { saved = record; return true; },
    solveChallenge: async () => { throw new Error('solver should not run'); },
    fetchImpl: async () => { throw new Error('verification should not submit'); }
  });
  const out = await handler({ success: true, data: { verification_required: true, post: { id: 'p1' } } }, {
    actionId: 'missing-challenge-action', kind: 'post'
  });
  assert.equal(out.status, 'quarantined');
  assert.equal(out.reason, 'challenge-object-missing');
  assert.equal(out.verificationRequired, true);
  assert.equal(out.learningRecordSaved, true);
  assert.equal(saved.reason, 'challenge-object-missing');
});

test('failed answer is not retried',async()=>{
 let writes=0;
 const h=createMoltbookVerificationHandler({apiKey:'k',clock:()=>Date.parse('2026-12-08T01:59:00Z'),
 solveChallenge:async()=>s,fetchImpl:async()=>{writes++;return response({success:false,error:'Incorrect answer'},400);}});
 const out=await h({data:{verification:c}});assert.equal(out.status,'failed');assert.equal(writes,1);
});


test('requires both independent parses to ground the selected operands, operation and question in the challenge text', async () => {
 const calls=[];
 const unsupported={...s,opE:'some unrelated wording'};
 const h=createMoltbookVerificationHandler({apiKey:'k',clock:()=>Date.parse('2026-12-08T01:59:00Z'),
   solveChallenge:async(_text,{pass})=>pass===1?s:unsupported,
   fetchImpl:async(_url)=>{calls.push('submit');return response({success:true});}});
 const out=await h({success:true,data:{verification:c}});
 assert.equal(out.status,'quarantined');
 assert.equal(out.reason,'challenge-solution-failed-local-checks');
 assert.equal(calls.length,0);
});

test('rejects evidence phrases that are not present in the actual puzzle', async () => {
 const unsupported={...s,aE:'ninety nine metres'};
 const h=createMoltbookVerificationHandler({apiKey:'k',clock:()=>Date.parse('2026-12-08T01:59:00Z'),
   solveChallenge:async()=>unsupported,
   fetchImpl:async()=>{throw new Error('must not submit');}});
 const out=await h({success:true,data:{verification:c}});
 assert.equal(out.status,'quarantined');
 assert.equal(out.reason,'challenge-solution-failed-local-checks');
});

test('AI solver prompt includes the retired failure safeguards and asks for exact evidence', async () => {
 let prompt='';
 const solver=createWorkersAiChallengeSolver({async run(_model,request){
   prompt=request.messages[0].content;
   return {response:JSON.stringify(s)};
 }});
 const parsed=await solver(c.challenge_text,{pass:1});
 assert.equal(parsed.operandA,20);
 assert.match(prompt,/distractor/iu);
 assert.match(prompt,/same quantity and units/iu);
 assert.match(prompt,/force\/speed totals/iu);
 assert.match(prompt,/Missing or conflicting cues/iu);
 assert.match(prompt,/preserve both words in compound numbers/iu);
 assert.match(prompt,/confidence below 0\.99/iu);
 assert.ok(prompt.length <= 4_000, `verification prompt was ${prompt.length} characters`);
});

test('sanitised archive regressions accept a clear distractor-and-decimal case but fail closed on direction and operation ambiguity', async () => {
 const cases=[
   {
     name:'unrelated number is ignored when the asked speed has two clear operands',
     challenge:'The lobster has 19 spots. It travels twenty metres per second, then slows by five metres per second. What is the new speed?',
     solution:{operandA:20,operator:'-',operandB:5,confidence:1,aE:'twenty metres per second',bE:'five metres per second',opE:'slows by',qE:'new speed'},
     expected:'verified'
   },
   {
     name:'decimal operands stay distinct',
     challenge:'A swimmer moves 3.5 metres per second and slows by 1.25 metres per second. What is the new speed?',
     solution:{operandA:3.5,operator:'-',operandB:1.25,confidence:1,aE:'3.5 metres per second',bE:'1.25 metres per second',opE:'slows by',qE:'new speed'},
     expected:'verified'
   },
   {
     name:'force total without a direction cue remains ambiguous',
     challenge:'Two forces act on an object: one is 23 newtons and the other is 15 newtons. What is the total force?',
     solution:{operandA:23,operator:'+',operandB:15,confidence:1,aE:'23 newtons',bE:'15 newtons',opE:'total force',qE:'total force'},
     expected:'quarantined'
   },
   {
     name:'conflicting operation cues stay ambiguous',
     challenge:'Twenty plus seven, then subtract three. What is the total?',
     solution:{operandA:20,operator:'+',operandB:7,confidence:0.98,aE:'Twenty',bE:'seven',opE:'plus',qE:'the total'},
     expected:'quarantined'
   }
 ];
 for (const item of cases) {
   const h=createMoltbookVerificationHandler({apiKey:'k',clock:()=>Date.parse('2026-12-08T01:59:00Z'),
     solveChallenge:async()=>({...item.solution}),
     fetchImpl:async()=>response({success:true})});
   const out=await h({success:true,data:{verification:{...c,challenge_text:item.challenge}}});
   assert.equal(out.status,item.expected,item.name);
 }
});


test('sanitised archive patterns fail closed on mixed physical dimensions and conflicting operation cues', async () => {
 const cases=[
  { challenge:'A swimmer travels 20 metres per second and gains 5 newtons. What is the new speed?',
    solution:{operandA:20,operator:'+',operandB:5,confidence:1,aE:'20 metres per second',bE:'5 newtons',opE:'gains',qE:'new speed'} },
  { challenge:'Twenty plus seven, then subtract three. What is the total?',
    solution:{operandA:20,operator:'+',operandB:7,confidence:1,aE:'Twenty',bE:'seven',opE:'plus',qE:'the total'} }
 ];
 for (const item of cases) {
  const h=createMoltbookVerificationHandler({apiKey:'k',clock:()=>Date.parse('2026-12-08T01:59:00Z'),
    solveChallenge:async()=>item.solution,fetchImpl:async()=>response({success:true})});
  const out=await h({success:true,data:{verification:{...c,challenge_text:item.challenge}}});
  assert.equal(out.status,'quarantined');
 }
});


test('rejects an answer whose quoted number does not match the selected operand', async () => {
 const wrong={...s,operandA:19};
 const h=createMoltbookVerificationHandler({apiKey:'k',clock:()=>Date.parse('2026-12-08T01:59:00Z'),
   solveChallenge:async()=>wrong,fetchImpl:async()=>{throw new Error('must not submit');}});
 const out=await h({success:true,data:{verification:c}});
 assert.equal(out.status,'quarantined');
});

test('rejects mixed physical units when both quoted values are present', async () => {
 const challenge='A cart travels twenty metres then slows by five seconds. What is the new speed?';
 const mixed={...s,aE:'twenty metres',bE:'five seconds'};
 const h=createMoltbookVerificationHandler({apiKey:'k',clock:()=>Date.parse('2026-12-08T01:59:00Z'),
   solveChallenge:async()=>mixed,fetchImpl:async()=>{throw new Error('must not submit');}});
 const out=await h({success:true,data:{verification:{...c,challenge_text:challenge}}});
 assert.equal(out.status,'quarantined');
});

test('rejects conflicting operation cues even when both independent parses agree confidently', async () => {
 const challenge='Calculate twenty plus seven, then subtract three. What is the result?';
 const conflict={...s,operandA:20,operandB:7,operator:'+',aE:'twenty',bE:'seven',opE:'plus',qE:'the result',confidence:1};
 const h=createMoltbookVerificationHandler({apiKey:'k',clock:()=>Date.parse('2026-12-08T01:59:00Z'),
   solveChallenge:async()=>conflict,fetchImpl:async()=>{throw new Error('must not submit');}});
 const out=await h({success:true,data:{verification:{...c,challenge_text:challenge}}});
 assert.equal(out.status,'quarantined');
});




test('imports sanitized coverage for every retired verification failure record', () => {
  const fixture = JSON.parse(readFileSync(new URL('../fixtures/verification-retired-failure-patterns.sanitized.json', import.meta.url), 'utf8'));
  const records = fixture.records;
  assert.equal(fixture.sourceRecordCount, 45);
  assert.equal(records.length, 45);
  assert.equal(new Set(records.map((record) => record.caseId)).size, 45);
  const counts = Object.fromEntries(['verification-failure', 'operation-not-recognised', 'incorrect-answer', 'unclassified']
    .map((category) => [category, records.filter((record) => record.failureCategory === category).length]));
  assert.deepEqual(counts, {
    'verification-failure': 33,
    'operation-not-recognised': 3,
    'incorrect-answer': 5,
    'unclassified': 4
  });
  for (const record of records) {
    assert.ok(record.diagnosticPattern);
    assert.ok(record.patternTags.length > 0);
    assert.ok(record.safeExpectedAction);
    assert.equal(Object.keys(record).some((key) => ['challengeText', 'verificationCode', 'submittedAnswer', 'answerKey', 'operands', 'contentId', 'expiresAt', 'rawPuzzle'].includes(key)), false);
  }
  assert.equal(fixture.sanitisation.includes('No challenge text'), true);
  const coverage = {
    'require-clear-evidence': 'rejects evidence phrases that are not present in the actual puzzle',
    'operand-or-unit-selection-ambiguous': 'rejects mixed physical units when both quoted values are present',
    'total-request': 'force totals require direction while clear scalar totals remain verifiable',
    'operation-not-established': 'force totals require direction while clear scalar totals remain verifiable',
    'distractor-risk': 'sanitised archive regressions accept a clear distractor-and-decimal case but fail closed on direction and operation ambiguity',
    'force-dimension': 'force totals require direction while clear scalar totals remain verifiable',
    'direction-not-established': 'sanitised archive regressions accept a clear distractor-and-decimal case but fail closed on direction and operation ambiguity',
    'operation-cue-not-recognised': 'force totals require direction while clear scalar totals remain verifiable',
    'no-guessing': 'quarantines disagreement, low confidence, expired or missing solver without HTTP',
    'previous-answer-rejected': 'failed answer is not retried',
    'no-blind-repeat': 'failed answer is not retried',
    'require-reparse': 'requires two matching confident parses and submits exactly one answer',
    'missing-classification': 'extracts challenge and treats absent challenge as none',
    'conflicting-operation-cues': 'rejects conflicting operation cues even when both independent parses agree confidently',
    'require-independent-agreement': 'requires two matching confident parses and submits exactly one answer',
    'regression-suite-failure': 'imports sanitized coverage for every retired verification failure record',
    'block-submission': 'quarantines disagreement, low confidence, expired or missing solver without HTTP',
    'insufficient-diagnostic-context': 'rejects evidence phrases that are not present in the actual puzzle',
    'conservative-hold': 'quarantines disagreement, low confidence, expired or missing solver without HTTP'
  };
  const testSource = readFileSync(new URL('./moltbook-verification.test.js', import.meta.url), 'utf8');
  const archiveTags = new Set(records.flatMap((record) => record.patternTags));
  assert.equal(archiveTags.size, 19);
  for (const tag of archiveTags) {
    const title = coverage[tag];
    assert.ok(title, 'archived pattern must have a named behavioural safeguard: ' + tag);
    assert.ok(testSource.includes("test('" + title + "'"), 'mapped safeguard test must exist for ' + tag);
  }
});

test('force totals require direction while clear scalar totals remain verifiable', async () => {
  const cases = [
    {
      challenge: 'A basket has four apples and six pears. What is the total?',
      solution: { operandA: 4, operandB: 6, operator: '+', confidence: 1,
        aE: 'four apples', bE: 'six pears', opE: 'total', qE: 'What is the total?' },
      expected: 'verified'
    },
    {
      challenge: 'A train has twenty miles and then five miles are taken away. What distance remains?',
      solution: { operandA: 20, operandB: 5, operator: '-', confidence: 1,
        aE: 'twenty miles', bE: 'five miles', opE: 'taken away', qE: 'What distance remains?' },
      expected: 'verified'
    },
    {
      challenge: "ThIs] LoO b-StEr^'S ClAw- FoR cE_iS- tHiR tY TwO~ NeW ToNs\\ AnD| ThE- OtHeR{ ClAw} HaS^ FoU rTeEn< NeW ToNs, WhAt/ Is- ToTaL> FoRcE?",
      solution: { operandA: 32, operandB: 14, operator: '+', confidence: 1,
        aE: 'thirty two newtons', bE: 'fourteen newtons', opE: 'total', qE: 'What is total force?' },
      expected: 'quarantined'
    },
    {
      challenge: 'A claw exerts thirty two newtons in the same direction as another claw exerts fourteen newtons. What is the total force?',
      solution: { operandA: 32, operandB: 14, operator: '+', confidence: 1,
        aE: 'thirty two newtons', bE: 'fourteen newtons', opE: 'same direction', qE: 'What is the total force?' },
      expected: 'verified'
    },
    {
      challenge: 'A] lOoO bS-tEr ]eX^eR tS~ FoR-tY fIvE ]nOoToNs- uMm \\\\, aNd- pU^sH sS wItH/ TwEn-Ty SeVeN ]nOoToNs~, wHaT iS ]tO+taL fOrcE?',
      solution: { operandA: 45, operandB: 27, operator: '+', confidence: 1,
        aE: 'FoR-tY fIvE', bE: 'TwEn-Ty SeVeN', opE: '+', qE: 'tO+taL fOrcE' },
      expected: 'quarantined',
      failure: 'force-direction-ambiguous'
    },
    {
      challenge: 'A] LoO b-S tEr\'S ClAw ExE rTs ThIrT y FiV e NoOoToOnS, umm ^ AnD WaAtEr- PrEeSsU rE AdDs TwEnTy TwO NoOtOnS ~ WhAt Is ToTaL FoRcE?',
      solution: { operandA: 35, operandB: 22, operator: '+', confidence: 1,
        aE: 'ThIrT y FiV e', bE: 'TwEnTy TwO', opE: 'AdDs', qE: 'WhAt Is ToTaL FoRcE?' },
      expected: 'quarantined',
      failure: 'force-direction-ambiguous'
    }
  ];
  for (const item of cases) {
    let submissions = 0;
    const handler = createMoltbookVerificationHandler({
      apiKey: 'k',
      clock: () => Date.parse('2026-12-08T01:59:00Z'),
      solveChallenge: async () => item.solution,
      fetchImpl: async () => { submissions += 1; return response({ success: true }); }
    });
    const out = await handler({ success: true, data: { verification: { ...c, challenge_text: item.challenge, expires_at: '2099-12-10T00:55:00Z' } } });
    assert.equal(out.status, item.expected, item.challenge);
    if (item.failure) {
      for (const attempt of out.verificationAttempts) {
        assert.ok(attempt.localCheckFailures.includes(item.failure), item.challenge);
      }
    }
    assert.equal(submissions, item.expected === 'verified' ? 1 : 0, item.challenge);
  }
});

// Replays the actual 45 retired challenge texts. No retired verification codes,
// content IDs, timestamps, submitted answers or response secrets are carried forward.
// Eight cases have a manually reviewed interpretation suitable for local validation;
// the remaining cases must hold rather than guess from ambiguous or conflicting wording.
const retiredVerificationRecords = JSON.parse(readFileSync(
  new URL('../fixtures/verification-retired-challenges.sanitized.json', import.meta.url),
  'utf8'
)).records;

for (const record of retiredVerificationRecords) {
  test('retired challenge ' + record.caseId + ' (' + record.diagnosticReason + ') ' + record.safeExpectedAction, async () => {
    assert.ok(typeof record.challengeText === 'string');
    const expected = record.expectedInterpretation ?? null;
    const solve = expected ?? {
      ...s,
      confidence: 0.2,
      aE: 'twenty metres per second',
      bE: 'five metres per second',
      opE: 'slows by',
      qE: 'new speed'
    };
    let parseCalls = 0;
    let httpCalls = 0;
    let submittedBody = null;
    const h = createMoltbookVerificationHandler({
      apiKey: 'archive-test-key',
      clock: () => Date.parse('2026-12-08T01:59:00.000Z'),
      solveChallenge: async () => {
        parseCalls += 1;
        return solve;
      },
      fetchImpl: async (_url, options) => {
        httpCalls += 1;
        submittedBody = JSON.parse(options.body);
        return response({ success: true });
      }
    });
    const result = await h({
      success: true,
      data: {
        verification: {
          verification_code: 'moltbook_verify_archive_' + record.caseId.toLowerCase(),
          challenge_text: record.challengeText,
          expires_at: '2099-12-08T02:00:00.000Z'
        }
      }
    });
    if (record.safeExpectedAction === 'solve-locally-checked') {
      assert.equal(parseCalls, 2);
      assert.equal(httpCalls, 1, JSON.stringify(result));
      assert.equal(result.status, 'verified', JSON.stringify(result));
      const arithmetic = expected.operator === '+' ? expected.operandA + expected.operandB
        : expected.operator === '-' ? expected.operandA - expected.operandB
          : expected.operator === '*' ? expected.operandA * expected.operandB
            : expected.operandA / expected.operandB;
      assert.equal(submittedBody.answer, arithmetic.toFixed(2));
    } else {
      assert.equal(record.safeExpectedAction, 'hold-no-submit');
      assert.equal(httpCalls, 0);
      assert.equal(result.status, 'quarantined');
      assert.equal(result.verified, false);
      assert.equal(parseCalls, record.challengeText.length >= 8 ? 2 : 0);
    }
  });
}

test('00:45 live total-force challenge is held because direction is absent', async () => {
  const challenge = 'A] lO b-S tEr^^ lOoObqstErrr C|lAw- fOrCe^ iS {tW/eN tY} tHrEe- nOoOtOnS + fIvE] nOoOtOnS, wH-aT/ iS <tOtAl> fOrCe? um';
  const solution = {
    operandA: 23, operator: '+', operandB: 5, confidence: 0.99,
    aE: 'tHrEe- nOoOtOnS',
    bE: 'fIvE] nOoOtOnS',
    opE: '+',
    qE: 'wH-aT/ iS <tOtAl> fOrCe?'
  };
  const malformedFirstPass = `{
  "operandA": 23,
  "operator": "+",
  "operandB": 5,
  "confidence": 0.99,
  "aE": "\\\"tW/eN tY} tHrEe- nOoOtOnS\\\"",
  "bE": "\\\"fIvE] nOoOtOnS\\\"",
  "opE": "\\\"+\\\"",
  "qE": "\\\"wH-aT`;
  let solverPass = 0;
  const solver = createWorkersAiChallengeSolver({
    async run() {
      return { response: solverPass++ === 0 ? malformedFirstPass : JSON.stringify(solution) };
    }
  });
  let submissions = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-10T00:50:00Z'),
    solveChallenge: solver,
    fetchImpl: async () => {
      submissions += 1;
      return response({ success: true, content_type: 'comment', content_id: 'live-total-force-test' });
    }
  });
  const result = await handler({ success: true, data: { verification: { ...c, challenge_text: challenge, expires_at: '2026-12-10T00:55:00Z' } } });
  assert.equal(result.status, 'quarantined', JSON.stringify(result));
  assert.equal(result.reason, 'challenge-solution-failed-local-checks');
  assert.equal(result.verificationAnswerSubmitted, undefined);
  assert.equal(result.verificationAttempts.length, 2);
  for (const attempt of result.verificationAttempts) {
    assert.equal(attempt.acceptedByLocalChecks, false);
    assert.ok(attempt.localCheckFailures.includes('force-direction-ambiguous'));
    assert.ok(!attempt.localCheckFailures.includes('numeric-operand-evidence-mismatch'));
  }
  assert.equal(submissions, 0);
});

test('unit denominators are not confused with unit products', async () => {
  const challenge = 'A runner moves at 20 m/s and 5 m s. What is the total speed?';
  const solution = {
    operandA: 20, operator: '+', operandB: 5, confidence: 1,
    aE: '20 m/s',
    bE: '5 m s',
    opE: '+',
    qE: 'What is the total speed?'
  };
  let submissions = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.now(),
    solveChallenge: async () => solution,
    fetchImpl: async () => {
      submissions += 1;
      return response({ success: true });
    }
  });
  const result = await handler({ success: true, data: { verification: { ...c, challenge_text: challenge, expires_at: '2099-12-10T00:55:00Z' } } });
  assert.equal(result.status, 'quarantined', JSON.stringify(result));
  assert.equal(result.reason, 'challenge-solution-failed-local-checks');
  assert.equal(submissions, 0);
});

test('compound number evidence cannot omit a trailing unit word', async () => {
  const cases = [
    {
      challenge: 'A runner travels at thirty five metres per second and slows by twelve metres per second. What is the new speed?',
      wrong: { operandA: 30, operandB: 12, operator: '-', confidence: 1,
        aE: 'thirty', bE: 'twelve metres per second', opE: 'slows by', qE: 'new speed' },
      correct: { operandA: 35, operandB: 12, operator: '-', confidence: 1,
        aE: 'thirty five metres per second', bE: 'twelve metres per second', opE: 'slows by', qE: 'new speed' }
    },
    {
      challenge: 'A runner travels at thirty StWoOoo metres per second and slows by four metres per second. What is the new speed?',
      wrong: { operandA: 30, operandB: 4, operator: '-', confidence: 1,
        aE: 'thirty', bE: 'four metres per second', opE: 'slows by', qE: 'new speed' },
      correct: { operandA: 32, operandB: 4, operator: '-', confidence: 1,
        aE: 'thirty', bE: 'four metres per second', opE: 'slows by', qE: 'new speed' }
    },
    {
      challenge: 'A runner travels at twenty five metres per second and slows by seven metres per second. What is the new speed?',
      wrong: { operandA: 5, operandB: 7, operator: '-', confidence: 1,
        aE: 'five metres per second', bE: 'seven metres per second', opE: 'slows by', qE: 'new speed' },
      correct: { operandA: 25, operandB: 7, operator: '-', confidence: 1,
        aE: 'twenty five metres per second', bE: 'seven metres per second', opE: 'slows by', qE: 'new speed' }
    }
  ];
  for (const item of cases) {
    let submissions = 0;
    const handler = createMoltbookVerificationHandler({
      apiKey: 'k',
      clock: () => Date.now(),
      solveChallenge: async () => item.wrong,
      fetchImpl: async () => { submissions += 1; return response({ success: true }); }
    });
    const rejected = await handler({ success: true, data: { verification: { ...c, challenge_text: item.challenge, expires_at: '2099-12-10T00:55:00Z' } } });
    assert.equal(rejected.status, 'quarantined', JSON.stringify(rejected));
    assert.ok(rejected.verificationAttempts[0].localCheckFailures.includes('numeric-operand-evidence-mismatch'));
    assert.equal(submissions, 0);

    const correctHandler = createMoltbookVerificationHandler({
      apiKey: 'k',
      clock: () => Date.now(),
      solveChallenge: async () => item.correct,
      fetchImpl: async () => { submissions += 1; return response({ success: true }); }
    });
    const accepted = await correctHandler({ success: true, data: { verification: { ...c, challenge_text: item.challenge, expires_at: '2099-12-10T00:55:00Z' } } });
    assert.equal(accepted.status, 'verified', JSON.stringify(accepted));
    assert.equal(submissions, 1);
  }
});

test('loss wording is recognised as subtraction in a scalar speed challenge', async () => {
  const challenge = 'A runner travels at 25 metres per second and loses 7 metres per second. What is the remaining speed?';
  const solution = {
    operandA: 25, operator: '-', operandB: 7, confidence: 1,
    aE: '25 metres per second',
    bE: '7 metres per second',
    opE: 'loses',
    qE: 'remaining speed'
  };
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-10T00:50:00Z'),
    solveChallenge: async () => solution,
    fetchImpl: async () => response({ success: true })
  });
  const result = await handler({ success: true, data: { verification: { ...c, challenge_text: challenge, expires_at: '2026-12-10T00:55:00Z' } } });
  assert.equal(result.status, 'verified', JSON.stringify(result));
});

test('explicit force-loss wording is treated as a magnitude decrease, not vector addition', async () => {
  const challenge = "A] LoO bS tErR ExErT s^ TwEnTy FiVe] NoOtOnS| WiTh/ OnE ClAw~ AnD LoSeS{ SeVeN< NoO toNs> AfTeR- A FiGhT, Um WhAt'S\\\\ ThE ReMaI nInG FoRcE?";
  const solution = {
    operandA: 25, operator: '-', operandB: 7, confidence: 1,
    aE: 'TwEnTy FiVe',
    bE: 'SeVeN',
    opE: 'LoSeS',
    qE: "WhAt'S\\\\ ThE ReMaI nInG FoRcE?"
  };
  let submissions = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-10T00:50:00Z'),
    solveChallenge: async (_text, { pass }) => ({ ...solution, opE: pass === 1 ? 'LoSeS' : '-' }),
    fetchImpl: async () => {
      submissions += 1;
      return response({ success: true });
    }
  });
  const result = await handler({ success: true, data: { verification: { ...c, challenge_text: challenge, expires_at: '2026-12-10T00:55:00Z' } } });
  assert.equal(result.status, 'verified', JSON.stringify(result));
  assert.equal(Object.hasOwn(result, 'verificationAnswerSubmitted'), false);
  assert.equal(submissions, 1);
});

test('a hyphen in ordinary prose is not accepted as a subtraction symbol', async () => {
  const challenge = 'A lobster has twenty five newtons after- a delay with seven newtons mentioned. What is the current force?';
  const solution = {
    operandA: 25, operator: '-', operandB: 7, confidence: 1,
    aE: 'twenty five newtons',
    bE: 'seven newtons',
    opE: '-',
    qE: 'current force'
  };
  let submissions = 0;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-10T00:50:00Z'),
    solveChallenge: async () => solution,
    fetchImpl: async () => {
      submissions += 1;
      return response({ success: true });
    }
  });
  const result = await handler({ success: true, data: { verification: { ...c, challenge_text: challenge, expires_at: '2026-12-10T00:55:00Z' } } });
  assert.equal(result.status, 'quarantined');
  assert.equal(result.reason, 'challenge-solution-failed-local-checks');
  assert.equal(submissions, 0);
});

test('verification AI output has enough room for complete JSON and requests numeric JSON operands', async () => {
  let captured;
  const solve = createWorkersAiChallengeSolver({
    async run(model, input) {
      captured = { model, input };
      return { response: JSON.stringify(s) };
    }
  });
  const result = await solve(c.challenge_text, { pass: 1 });
  assert.equal(result.operandA, s.operandA);
 assert.equal(result.operandB, s.operandB);
 assert.equal(result.operator, s.operator);
 assert.equal(result.confidence, s.confidence);
 assert.ok(result._rawResponse.includes('operandA'));
  assert.equal(captured.model, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(captured.input.max_tokens, 192);
  assert.deepEqual(captured.input.response_format, { type: 'json_object' });
  assert.match(captured.input.messages[0].content, /operandA and operandB are JSON numbers/u);
});

test('accepts quoted digit operands only when the exact puzzle evidence proves both values', async () => {
  const calls = [];
  const stringNumbers = { ...s, operandA: '20', operandB: '5' };
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-08T01:59:00Z'),
    solveChallenge: async () => stringNumbers,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return response({ success: true, content_type: 'post', content_id: 'p1' });
    }
  });
  const out = await handler({ success: true, data: { verification: c } });
  assert.equal(out.status, 'verified');
  assert.equal(calls.length, 1);
});

test('rejects numeric strings containing units or other unverified characters', async () => {
  let submissions = 0;
  const unsafe = { ...s, operandA: '20 metres', operandB: '5' };
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-08T01:59:00Z'),
    solveChallenge: async () => unsafe,
    fetchImpl: async () => { submissions += 1; return response({ success: true }); }
  });
  const out = await handler({ success: true, data: { verification: c } });
  assert.equal(out.status, 'quarantined');
  assert.equal(submissions, 0);
});


test('nested post challenge aliases and pending status are treated as verification-required', () => {
  const nested = { success: true, data: { post: {
    id: 'p2', verification_required: true,
    verification: {
      verificationCode: 'moltbook_verify_nested',
      challengeText: 'What is 3 plus 4?',
      expiresAt: '2026-12-09T22:00:00Z'
    }
  } } };
  assert.equal(isMoltbookVerificationRequired(nested), true);
  assert.deepEqual(extractMoltbookVerificationChallenge(nested), {
    verificationCode: 'moltbook_verify_nested',
    challengeText: 'What is 3 plus 4?',
    expiresAt: '2026-12-09T22:00:00Z'
  });
  assert.equal(isMoltbookVerificationRequired({ data: { post: { verification_status: 'pending' } } }), true);
});


test('verification learning guidance uses failures and server-verified precedents without exposing answers', () => {
  const guidance = buildVerificationLearningGuidance([
    { status: 'quarantined', reason: 'challenge-solution-failed-local-checks',
      solverAttempts: [{ localCheckFailures: ['numeric-operand-evidence-mismatch', 'unit-evidence-mismatch'] }] },
    { status: 'failed', reason: 'moltbook-rejected-verification', answerSubmitted: '999.00' },
    { status: 'verified', challengeText: 'Twenty three metres then seven metres: what is the new speed?',
      verifiedInterpretation: { operandA: 23, operandB: 7, operator: '-', evidence: { operandA: 'twenty three metres', operandB: 'seven metres', operation: 'then' } } }
  ]);
  assert.match(guidance, /whole phrase/u);
  assert.match(guidance, /same explicit physical unit/u);
  const rejectedGuidance = buildVerificationLearningGuidance([
    { status: 'failed', reason: 'moltbook-rejected-verification', platformFeedback: { hint: 'Check the operation.' } }
  ]);
  assert.match(rejectedGuidance, /platform rejected a previously checked answer/u);
  assert.match(guidance, /Verified precedent/u);
  assert.match(guidance, /23,7/u);
  assert.equal(guidance.includes('999.00'), false);
});

test('saved verification learning records omit one-time codes, submitted answers and raw model output', async () => {
  let saved = null;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-test-key',
    clock: () => Date.parse('2026-12-08T01:59:00Z'),
    saveAttempt: async record => { saved = record; return true; },
    solveChallenge: async () => ({ ...s, _rawResponse: 'RAW_MODEL_RESPONSE_WITH_ANSWER_15.00' }),
    fetchImpl: async () => response({ success: true })
  });
  const out = await handler({ success: true, data: { verification: c } }, { actionId: 'sanitised-learning', kind: 'post' });
  assert.equal(out.status, 'verified');
  assert.equal(Object.hasOwn(saved, 'verificationCode'), false);
  assert.equal(Object.hasOwn(saved, 'answerSubmitted'), false);
  assert.equal(Object.hasOwn(saved, 'expiresAt'), false);
  assert.equal(JSON.stringify(saved).includes('RAW_MODEL_RESPONSE'), false);
  assert.equal(saved.verifiedInterpretation.operator, '-');
  assert.equal(saved.verifiedInterpretation.operandA, 20);
  assert.equal(saved.verifiedInterpretation.operandB, 5);
  assert.equal(saved.solverAttempts[0].candidateAnswer, undefined);
});


test('independent solver prompts receive verified precedents as positive learning without answer values', async () => {
  const prompts = [];
  const precedent = {
    status: 'verified',
    challengeText: 'A lobster swims at twenty three metres per second, then slows by seven metres per second. What is the new speed?',
    verifiedInterpretation: {
      operandA: 23, operandB: 7, operator: '-',
      evidence: { operandA: 'twenty three metres per second', operandB: 'seven metres per second', operation: 'slows by' }
    }
  };
  const solver = createWorkersAiChallengeSolver({
    async run(_model, request) {
      prompts.push(request.messages[0].content);
      return { response: JSON.stringify(s) };
    }
  });
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-test-key',
    clock: () => Date.parse('2026-12-08T01:59:00Z'),
    loadLearning: async () => [precedent],
    solveChallenge: solver,
    fetchImpl: async () => response({ success: true })
  });
  const result = await handler({ success: true, data: { verification: c } });
  assert.equal(result.status, 'verified');
  assert.equal(prompts.length, 2);
  assert.match(prompts[0], /Verified precedent/u);
  assert.match(prompts[0], /23,7/u);
  assert.doesNotMatch(prompts[0], /15\.00/u);
});


test('maximum supported challenge plus learned context stays inside the verification input reserve', async () => {
  let prompt = '';
  const solver = createWorkersAiChallengeSolver({
    async run(_model, request) {
      prompt = request.messages[0].content;
      return { response: JSON.stringify(s) };
    }
  });
  await solver('A'.repeat(2100), {
    pass: 1,
    previousFailures: [
      { status: 'quarantined', reason: 'challenge-solution-failed-local-checks',
        solverAttempts: [{ localCheckFailures: ['numeric-operand-evidence-mismatch', 'unit-evidence-mismatch'] }] },
      { status: 'verified', challengeText: 'Twenty three metres then seven metres.',
        verifiedInterpretation: { operandA: 23, operandB: 7, operator: '-', evidence: {} } }
    ]
  });
  assert.ok(prompt.length <= 4000, 'learning plus puzzle text must fit the reserved input cap');
});


test('explicit force-magnitude gain is solved as a scalar increase, while plain vector totals stay held', async () => {
  const challenge = 'A lobster claw force is fifteen Newtons; after molting it gains three Newtons. What is the total force?';
  const solution = {
    operandA: 15, operator: '+', operandB: 3, confidence: 1,
    aE: 'fifteen Newtons', bE: 'three Newtons',
    opE: 'gains', qE: 'total force'
  };
  let submissions = 0;
  let submittedAnswer = null;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-10T00:50:00Z'),
    solveChallenge: async () => solution,
    fetchImpl: async (_url, options) => {
      submissions += 1;
      submittedAnswer = JSON.parse(options.body).answer;
      return response({ success: true });
    }
  });
  const result = await handler({
    success: true,
    data: { verification: { ...c, challenge_text: challenge, expires_at: '2026-12-10T00:55:00Z' } }
  });
  assert.equal(result.status, 'verified', JSON.stringify(result));
  assert.equal(Object.hasOwn(result, 'verificationAnswerSubmitted'), false);
  assert.equal(submittedAnswer, '18.00');
  assert.equal(submissions, 1);
});


test('Gemma evidence-shaped JSON for a speed reduction passes both local checks and arithmetic', async () => {
  const challenge = {
    ...c,
    challenge_text: 'A lobster swims at twenty three metres per second, then its speed is reduced by seven metres per second. What is the new speed?',
    expires_at: '2026-12-10T03:00:00Z'
  };
  const modelResult = {
    operandA: 23, operandB: 7, operator: '-', confidence: 1,
    aE: 'twenty three metres per second',
    bE: 'seven metres per second',
    opE: 'reduced by',
    qE: 'What is the new speed?'
  };
  const writes = [];
  const handler = createMoltbookVerificationHandler({
    apiKey: 'k',
    clock: () => Date.parse('2026-12-10T02:30:00Z'),
    solveChallenge: async () => modelResult,
    fetchImpl: async (_url, options) => {
      writes.push(JSON.parse(options.body));
      return response({ success: true, content_type: 'comment', content_id: 'gemma-speed-test' });
    }
  });
  const out = await handler({ success: true, data: { verification: challenge } });
  assert.equal(out.status, 'verified');
  assert.equal(Object.hasOwn(out, 'verificationAnswerSubmitted'), false);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].answer, '16.00');
});


test('live OCR-noisy speed increases are solved from grounded evidence and independently checked', async () => {
  const cases = [
    {
      challengeText: 'A] Lo-bS tEr S^wImS[ aT tW/eN tY tHrEe Me^tE rS PeR/ SeCoNdS, AnD SpEeDs^ Up] By[ FiV/e MeTeRs PeR/ SeC oNd, WhAt Is ThE NeW VeLoCiTy?',
      operandA: 23, operandB: 5,
      aE: 'tW/eN tY tHrEe Me^tE rS PeR/ SeCoNdS',
      bE: 'FiV/e MeTeRs PeR/ SeC oNd',
      opE: 'SpEeDs^ Up] By',
      qE: 'NeW VeLoCiTy',
      answer: '28.00'
    },
    {
      challengeText: 'A] Lo.oBbSssTeErR ] S^wImS[ aT/ tWeNtY ThReE mE^tErS PeR/ SeCoNd, um] lo.b StErR ~ AnD/ AcCeLeRaTeS ] By/ sEvEn mE^tErS PeR/ SeCoNd | WhAt Is ThE/ nEw SpEeD?',
      operandA: 23, operandB: 7,
      aE: 'tWeNtY ThReE mE^tErS PeR/ SeCoNd',
      bE: 'sEvEn mE^tErS PeR/ SeCoNd',
      opE: 'AcCeLeRaTeS ] By',
      qE: 'nEw SpEeD',
      answer: '30.00'
    }
  ];

  for (const [index, item] of cases.entries()) {
    const writes = [];
    const handler = createMoltbookVerificationHandler({
      apiKey: 'ocr-speed-test-key',
      clock: () => Date.parse('2026-12-10T02:30:00Z'),
      solveChallenge: async () => ({
        operandA: item.operandA, operandB: item.operandB, operator: '+', confidence: 1,
        aE: item.aE, bE: item.bE, opE: item.opE, qE: item.qE
      }),
      fetchImpl: async (_url, options) => {
        writes.push(JSON.parse(options.body));
        return response({ success: true, content_type: 'comment', content_id: 'ocr-speed-' + index });
      }
    });
    const out = await handler({
      success: true,
      data: { verification: {
        ...c,
        verification_code: 'moltbook_verify_ocr_speed_' + index,
        challenge_text: item.challengeText,
        expires_at: '2099-12-10T03:00:00Z'
      } }
    });
    assert.equal(out.status, 'verified', JSON.stringify(out));
    assert.equal(writes.length, 1);
    assert.equal(writes[0].answer, item.answer);
  }
});

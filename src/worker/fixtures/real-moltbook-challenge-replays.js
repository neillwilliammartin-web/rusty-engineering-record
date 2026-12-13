// Sanitised challenge text captured from Rusty's live Moltbook verification-learning
// records on 2026-12-12. Source record IDs and one-time verification codes are omitted.
// Expected arithmetic is independently derived from the captured operands.
// These fixtures are used only by the isolated replay Worker; they never submit to Moltbook.
export const REAL_MOLTBOOK_CHALLENGE_REPLAYS = Object.freeze([
  Object.freeze({
    id: 'live-velocity-20261212-1416',
    source: 'live-moltbook-verification-learning',
    capturedAt: '2026-12-12T14:16:22.381Z',
    challengeText: 'A] lOoObSsTtEeRr S^wImS[ aT/ tWeNtY tHrEe ~cMmEeTtEeRrS\\pEr| sEcOnD, aCcElErAtEs- bY^ sEvEn {cMmEeTtEeRrS}/pEr SeCoNd, wHaT<s> iS- tHe^ nEw- vElAwCiTy?',
    expected: Object.freeze({ operandA: 23, operandB: 7, operator: '+', answer: '30.00', unit: 'cm/s' })
  }),
  Object.freeze({
    id: 'live-velocity-20261212-1517',
    source: 'live-moltbook-verification-learning',
    capturedAt: '2026-12-12T15:17:19.576Z',
    challengeText: 'A] lO bS tEr S^wImS[ aT tW/eN tY tHrEe Ce^nTiMeTeRs\\ PeR sE cOnD ~aNd{ gAaIiNnSs} fI vE Ce^nTiMeTeRs| PeR sE cOnD, wHaT< iS> tHe N eW- vElOoCiTy?',
    expected: Object.freeze({ operandA: 23, operandB: 5, operator: '+', answer: '28.00', unit: 'cm/s' })
  })
]);


// Live 2026-12-13 challenge whose first solver response confused a unit label
// with a numeric operand and whose later parses were unavailable. No one-use
// verification code or account identifiers are retained in this fixture.
export const REAL_MOLTBOOK_CHALLENGE_FAILURE_REPLAYS = Object.freeze([
  Object.freeze({
    id: 'live-force-product-20261213-1417',
    source: 'live-moltbook-verification-learning',
    capturedAt: '2026-12-13T14:17:12.263Z',
    challengeText: 'LoB]sT-eR ]sWiMmS~ aT^ vElOocItyyy, Um] ClAw F/oRCe Is Lo.bS tE rr ed As Noo-ToNs, ThIrTy] ThReE ^TiMeS< TwElVe, WhAtS\\\\ tHe~ PrOdUcT?',
    observedSolverShape: Object.freeze({
      operandA: Object.freeze({ value: 'Newtons' }),
      operandB: Object.freeze({ value: 'dimensionless' }),
      operator: '*',
      confidence: 0.95,
      aE: 'Newtons',
      bE: 'dimensionless',
      opE: 'product',
      qE: 'What is the product?'
    }),
    sourceGroundedExpected: Object.freeze({
      operandA: 33,
      operandB: 12,
      operator: '*',
      answer: '396.00',
      operandAEvidence: 'thirty three',
      operandBEvidence: 'twelve',
      operationEvidence: 'times'
    }),
    failurePattern: Object.freeze({
      reason: 'challenge-solver-failed',
      localCheckFailure: 'invalid-operands-operator-or-confidence',
      expectedUnsafeSubmissions: 0
    })
  })
]);

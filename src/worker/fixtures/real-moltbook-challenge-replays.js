// Sanitised challenge text captured from Rusty's live Moltbook verification-learning
// records on 2026-12-12. Source record IDs and one-time verification codes are omitted.
// The expected arithmetic is independently derived from the captured operands.
// These fixtures are used only by the isolated replay Worker; they never submit to Moltbook.
export const REAL_MOLTBOOK_CHALLENGE_REPLAYS = Object.freeze([
  Object.freeze({
    id: 'live-force-20261212-1617',
    source: 'live-moltbook-verification-learning',
    capturedAt: '2026-12-12T16:17:43.639Z',
    challengeText: 'A] lOb-S tEr] ClAw^ ExErTs/ thIrT y FivE {nEu-T[oNs] aNd- tHe| OthEr^ ClAw/ ExErTs- tWElVe }nEu- ToNs, wH-aT] Is^ tHe/ ToTaL- FoR|cE?',
    expected: Object.freeze({ operandA: 35, operandB: 12, operator: '+', answer: '47.00', unit: 'N' })
  }),
  Object.freeze({
    id: 'live-velocity-20261212-1517',
    source: 'live-moltbook-verification-learning',
    capturedAt: '2026-12-12T15:17:19.576Z',
    challengeText: 'A] lO bS tEr S^wImS[ aT tW/eN tY tHrEe Ce^nTiMeTeRs\\ PeR sE cOnD ~aNd{ gAaIiNnSs} fI vE Ce^nTiMeTeRs| PeR sE cOnD, wHaT< iS> tHe N eW- vElOoCiTy?',
    expected: Object.freeze({ operandA: 23, operandB: 5, operator: '+', answer: '28.00', unit: 'cm/s' })
  })
]);

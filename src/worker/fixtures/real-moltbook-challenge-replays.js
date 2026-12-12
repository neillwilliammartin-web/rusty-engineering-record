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

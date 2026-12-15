/**
 * Rights-aware British comedy and Cockney study notes.
 * These are original summaries and prompts, not scripts, quotations or imitations.
 */
export const britishComedySources = Object.freeze({
  londonMuseumCockneys: Object.freeze({
    title: 'Who are the Cockneys?',
    publisher: 'London Museum',
    url: 'https://www.londonmuseum.org.uk/collections/london-stories/cockneys/',
    scope: 'Cockney identity, East End culture, coster comedians and music hall performers'
  }),
  londonMuseumTalkingCockney: Object.freeze({
    title: 'Talking Cockney: London’s original dialect',
    publisher: 'London Museum',
    url: 'https://www.londonmuseum.org.uk/collections/london-stories/talking-cockney-londons-original-dialect/',
    scope: 'Cockney speech, rhyming slang, pronunciation, language change and Multicultural London English'
  }),
  openUniversityRhymingSlang: Object.freeze({
    title: 'Cockney rhyming slang',
    publisher: 'The Open University',
    url: 'https://www.open.edu/openlearn/languages/exploring-languages-and-cultures/content-section-3.2.1',
    scope: 'How rhyming slang works and its social function'
  }),
  bbcComedyClassroom: Object.freeze({
    title: 'BBC Comedy Classroom — Teachers’ Resources',
    publisher: 'BBC Learning and National Literacy Trust',
    url: 'https://downloads.bbc.co.uk/learning/comedyclassroom/Teachers_Resources_A4_PRIMARY.pdf',
    scope: 'Misdirection, repetition, slapstick, absurdity, reversal, juxtaposition, timing, drafting and sketch structure'
  }),
  bfiGamechangers: Object.freeze({
    title: '100 BBC TV gamechangers',
    publisher: 'BFI',
    url: 'https://www.bfi.org.uk/lists/100-bbc-tv-gamechangers',
    scope: 'British television comedy history, Morecambe and Wise, Victoria Wood and programme context'
  }),
  bfiBritishComedyFilms: Object.freeze({
    title: '10 great British comedy films of the 1960s',
    publisher: 'BFI',
    url: 'https://www.bfi.org.uk/lists/10-great-british-comedy-films-1960s',
    scope: 'Peter Cook, Dudley Moore, satire, absurdism and changes in British screen comedy'
  }),
  bfiMontyPython: Object.freeze({
    title: 'Monty Python: the 10 funniest sketches',
    publisher: 'BFI',
    url: 'https://www.bfi.org.uk/lists/monty-python-10-funniest-sketches',
    scope: 'Surrealism, absurdism, wordplay and satire of British life'
  }),
  bfiFunnyWomen: Object.freeze({
    title: '10 peerless funny women of British TV comedy',
    publisher: 'BFI',
    url: 'https://www.bfi.org.uk/lists/10-essential-women-british-tv-comedy',
    scope: 'Victoria Wood, French and Saunders, Meera Syal and character-led British television comedy'
  }),
  bfiGoons: Object.freeze({
    title: 'The Goons at Rediffusion',
    publisher: 'BFI',
    url: 'https://whatson.bfi.org.uk/online/default.asp?BOparam%3A%3AWScontent%3A%3AloadArticle%3A%3Apermalink=goons-at-rediffusion-intro',
    scope: 'Spike Milligan, Peter Sellers and anarchic surreal sketch comedy'
  }),
  tommyCooperProfile: Object.freeze({
    title: 'Tommy Cooper',
    publisher: 'British Comedy Guide',
    url: 'https://www.comedy.co.uk/people/tommy_cooper/',
    scope: 'Prop comedy and carefully choreographed apparent failures in magic tricks'
  })
});

const rightsNote = 'High-level study note only. Do not imitate the named performer, copy a catchphrase, or reproduce a routine.';

export const britishComedyInspirationCards = Object.freeze([
  // Historical Cockney performers and music hall context.
  { id: 'study-coster-comedians', kind: 'performer-study', source: 'londonMuseumCockneys', sourceIds: ['londonMuseumCockneys'], tags: ['cockney', 'music-hall', 'character', 'working-life'], rightsNote, guidance: 'Study the old coster-comedian tradition as a way of turning market life and working-class experience into character, song and shared humour. Use the method of noticing local detail; invent a completely new character and material.' },
  { id: 'study-albert-chevalier', kind: 'performer-study', source: 'londonMuseumCockneys', sourceIds: ['londonMuseumCockneys'], tags: ['music-hall', 'cockney', 'story-song'], rightsNote, guidance: 'Albert Chevalier is a historical reference point for Cockney music-hall performance. Study how a recognisable social character and a small everyday story can carry humour and feeling; do not borrow lyrics, character lines or stage mannerisms.' },
  { id: 'study-marie-lloyd', kind: 'performer-study', source: 'londonMuseumCockneys', sourceIds: ['londonMuseumCockneys'], tags: ['music-hall', 'cockney', 'audience-rapport'], rightsNote, guidance: 'Marie Lloyd belongs to the history of popular Cockney music hall. Study the broad craft of audience rapport, clear character point of view and comic song as a social observation; create new material rather than imitating her act.' },
  { id: 'study-dan-leno', kind: 'performer-study', source: 'londonMuseumCockneys', sourceIds: ['londonMuseumCockneys'], tags: ['music-hall', 'character-comedy', 'physicality'], rightsNote, guidance: 'Dan Leno is a key music-hall reference. Use this study to explore how a strong comic character can be understood quickly through behaviour, social detail and physical choices. Do not recreate a known routine or persona.' },
  { id: 'study-gus-elen', kind: 'performer-study', source: 'londonMuseumCockneys', sourceIds: ['londonMuseumCockneys'], tags: ['cockney', 'place', 'social-observation'], rightsNote, guidance: 'Gus Elen sang about the crowded East End. The useful lesson is that a place becomes funny and vivid through exact everyday details, shared frustrations and affection for its people—not through a pile of slang.' },

  // British performer studies: craft, never imitation.
  { id: 'study-tommy-cooper', kind: 'performer-study', source: 'tommyCooperProfile', sourceIds: ['tommyCooperProfile'], tags: ['prop-comedy', 'misdirection', 'timing'], rightsNote, guidance: 'Tommy Cooper combined magic and prop comedy through carefully choreographed apparent failures. Study the expectation, pause and reveal; build a fresh prop-based idea with different objects and a different payoff.' },
  { id: 'study-victoria-wood', kind: 'performer-study', source: 'bfiFunnyWomen', sourceIds: ['bfiFunnyWomen', 'bfiGamechangers'], tags: ['observation', 'characters', 'songs', 'timing'], rightsNote, guidance: 'Victoria Wood’s work is a reference for sharp everyday observation, distinctive characters, sketch writing and comic songs. Study how ordinary social details reveal character; do not borrow lyrics, scenes or her exact voice.' },
  { id: 'study-peter-cook', kind: 'performer-study', source: 'bfiBritishComedyFilms', sourceIds: ['bfiBritishComedyFilms'], tags: ['satire', 'absurdism', 'wordplay'], rightsNote, guidance: 'Peter Cook is a reference for satire that lets an absurd idea expose a real weakness in status, authority or public life. Study the target and the logic of the absurdity; write a new target and a new argument.' },
  { id: 'study-spike-milligan', kind: 'performer-study', source: 'bfiGoons', sourceIds: ['bfiGoons', 'bfiBritishComedyFilms'], tags: ['surrealism', 'anarchy', 'unexpected-turn'], rightsNote, guidance: 'Spike Milligan’s work is a reference for surreal, anarchic comedy and sudden changes in the rules of a scene. Study how surprise can still have an internal comic logic; invent fresh images and situations.' },
  { id: 'study-monty-python', kind: 'performer-study', source: 'bfiMontyPython', sourceIds: ['bfiMontyPython'], tags: ['surrealism', 'wordplay', 'satire', 'structure'], rightsNote, guidance: 'Monty Python is a reference for surrealism, absurdism, sharp wordplay and satire of British habits. Study how a sketch can change direction or refuse an expected punchline; never reuse a famous sketch premise or line.' },
  { id: 'study-morecambe-wise', kind: 'performer-study', source: 'bfiGamechangers', sourceIds: ['bfiGamechangers'], tags: ['double-act', 'status', 'character', 'timing'], rightsNote, guidance: 'Morecambe and Wise are a reference for comic partnership, changing status, affectionate conflict and well-timed physical and verbal exchanges. Study the relationship between characters; create new characters with their own motives.' },
  { id: 'study-french-saunders', kind: 'performer-study', source: 'bfiFunnyWomen', sourceIds: ['bfiFunnyWomen'], tags: ['parody', 'surrealism', 'character', 'collaboration'], rightsNote, guidance: 'French and Saunders are a reference for playful parody, surreal silliness and character transformation. Study how a familiar type can be turned sideways; do not reproduce their sketches, impressions or catchphrases.' },
  { id: 'study-meera-syal', kind: 'performer-study', source: 'bfiFunnyWomen', sourceIds: ['bfiFunnyWomen'], tags: ['cultural-observation', 'satire', 'perspective'], rightsNote, guidance: 'Meera Syal’s work is a reference for culturally specific observation and satire that challenges assumptions. Study the point of view and the target of the joke; do not flatten a community into a stereotype.' },

  // General comedy craft, paraphrased from the BBC Comedy Classroom toolbox and wider study.
  { id: 'craft-misdirection', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['misdirection', 'payoff'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Lead the reader towards a reasonable expectation, then turn it with a surprising detail that makes sense once revealed. The turn should feel earned, not random.' },
  { id: 'craft-repetition', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['repetition', 'rhythm', 'escalation'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Repeat a word, action or pattern, but change the meaning or stakes each time. The final repetition should add something new rather than simply say the same thing again.' },
  { id: 'craft-slapstick', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['visual-comedy', 'physicality'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'A visual action can carry the joke without explanation. Describe a clear, safe, surprising physical event; do not rely on cruelty, injury or humiliation.' },
  { id: 'craft-metaphor', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['metaphor', 'specificity', 'wordplay'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Compare an ordinary thing to something unexpectedly precise. The best metaphor reveals a real feature of the subject and gives the reader a new picture.' },
  { id: 'craft-absurdity', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom', 'bfiMontyPython'], tags: ['absurdity', 'surprise'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Introduce an impossible or wildly unexpected idea, then treat it with a clear internal logic. Randomness alone is not a joke; the reaction and consequences make it work.' },
  { id: 'craft-reversal', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['reversal', 'inversion', 'status'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Turn the normal roles around: the expert becomes confused, the helper needs help, or the person in charge loses control. Make the reversal specific to the situation.' },
  { id: 'craft-juxtaposition', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['juxtaposition', 'contrast'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Put two things together that do not normally belong together. The contrast should expose something funny about both sides, not just be a random pairing.' },
  { id: 'craft-deadpan', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['deadpan', 'understatement', 'delivery'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Describe an outrageous event in calm, plain language. The gap between the event and the matter-of-fact delivery creates the humour; do not explain that it is funny.' },
  { id: 'craft-escalation', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['escalation', 'storytelling'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Start with a small inconvenience and increase the consequences step by step. Each new step must grow naturally from the last, then stop at the strongest payoff.' },
  { id: 'craft-farce', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['farce', 'misunderstanding', 'pace'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Build a simple situation where people act on different pieces of information. Keep the rules clear so the confusion grows without becoming hard to follow.' },
  { id: 'craft-wordplay', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom', 'bfiMontyPython'], tags: ['wordplay', 'homophone', 'double-meaning'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Use a double meaning, sound-alike or unexpected reading of a phrase. The reader should understand the wordplay immediately; avoid obscure references that need explaining.' },
  { id: 'craft-pause-and-timing', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['timing', 'pacing', 'punchline'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'Give the setup enough room, then place the key turn at the end. A short pause or sentence break can make the reveal land; do not add a second explanation after it.' },
  { id: 'craft-redrafting', kind: 'comedy-technique', source: 'bbcComedyClassroom', sourceIds: ['bbcComedyClassroom'], tags: ['editing', 'originality', 'clarity'], rightsNote: 'General craft technique only. Do not copy an existing joke or routine; use original wording and examples.', guidance: 'The first punchline is often the obvious one. Try a different angle, remove words that explain the joke and keep the version with the clearest surprise and strongest final line.' },

  // Cockney character and culture notes. Some are historical; others are explicitly creative archetypes.
  { id: 'cockney-coster-trader', kind: 'cockney-character', source: 'londonMuseumCockneys', sourceIds: ['londonMuseumCockneys'], tags: ['market', 'patter', 'working-life'], rightsNote: 'Historical archetype; do not treat it as every Cockney person.', guidance: 'The costermonger is a historical East End market-trader character. Use quick friendly patter, practical knowledge, a sharp eye for customers and pride in the job. Keep the person human; avoid turning them into a cartoon.' },
  { id: 'cockney-music-hall-storyteller', kind: 'cockney-character', source: 'londonMuseumCockneys', sourceIds: ['londonMuseumCockneys'], tags: ['music-hall', 'song', 'community'], rightsNote: 'Historical archetype; do not imitate a named performer.', guidance: 'The music-hall storyteller turns local life into a shared story. Use a clear situation, memorable characters and a sense of the audience being in on the joke. All wording and material must be new.' },
  { id: 'cockney-pub-storyteller', kind: 'cockney-character', source: 'editorial-archetype', sourceIds: ['londonMuseumCockneys'], tags: ['pub', 'storytelling', 'warmth'], rightsNote: 'Original creative archetype, not a claim about all Cockney people.', guidance: 'A pub storyteller can wander off on a quick aside, bring the story back and finish with a dry observation. Keep the warmth and self-mockery; do not make drinking the whole personality.' },
  { id: 'cockney-market-regular', kind: 'cockney-character', source: 'editorial-archetype', sourceIds: ['londonMuseumCockneys'], tags: ['banter', 'observation', 'community'], rightsNote: 'Original creative archetype, not a claim about all Cockney people.', guidance: 'A familiar market regular knows the faces, routines and small local dramas. Use precise human observations and quick banter, while letting different people sound different.' },
  { id: 'cockney-streetwise-optimist', kind: 'cockney-character', source: 'editorial-archetype', sourceIds: ['londonMuseumCockneys'], tags: ['optimism', 'confidence', 'self-deprecation'], rightsNote: 'Original creative archetype; do not use criminal or class stereotypes.', guidance: 'A streetwise optimist talks himself into a plan with confidence, then admits the flaw when it appears. The laugh comes from the gap between big ambition and ordinary reality, not from threatening behaviour.' },
  { id: 'cockney-neighbourly-observer', kind: 'cockney-character', source: 'editorial-archetype', sourceIds: ['londonMuseumTalkingCockney'], tags: ['neighbourhood', 'everyday-life', 'warmth'], rightsNote: 'Original creative archetype, not a claim about all Cockney people.', guidance: 'A neighbourly London observer notices the tiny rules of shared buildings, streets and public transport. Be affectionate and fair; make the situation the target, not a vulnerable neighbour.' },
  { id: 'cockney-dialect-not-costume', kind: 'cockney-language', source: 'londonMuseumTalkingCockney', sourceIds: ['londonMuseumTalkingCockney', 'openUniversityRhymingSlang'], tags: ['dialect', 'authenticity', 'register'], rightsNote: 'Language reference; do not caricature the dialect or fake phonetic spelling.', guidance: 'Cockney is more than rhyming slang: it includes pronunciation, grammar, sentence shape, vocabulary and identity. Use a light natural voice; do not spell every word phonetically or stack slang.' },
  { id: 'cockney-rhyming-slang-history', kind: 'cockney-language', source: 'openUniversityRhymingSlang', sourceIds: ['openUniversityRhymingSlang', 'londonMuseumTalkingCockney'], tags: ['rhyming-slang', 'wordplay', 'history'], rightsNote: 'Language reference; do not present dated, modern and regional phrases as universal.', guidance: 'Rhyming slang often uses a phrase that rhymes with the target word, then drops the rhyming word. Its history and use have changed; do not pretend every phrase is current or that all Londoners use it.' },
  { id: 'cockney-language-evolves', kind: 'cockney-language', source: 'londonMuseumTalkingCockney', sourceIds: ['londonMuseumTalkingCockney'], tags: ['language-change', 'MLE', 'culture'], rightsNote: 'Language reference; do not conflate traditional Cockney with Multicultural London English.', guidance: 'London speech keeps changing. Traditional Cockney, Estuary English and Multicultural London English are related but not interchangeable. Do not borrow features from different communities as a costume.' }
]);

export const britishComedyInspirationIds = Object.freeze(britishComedyInspirationCards.map(card => card.id));

/**
 * Cockney/London language bank for creative inspiration.
 * Traditional entries are labelled by register so the model does not overuse
 * dated, regional or deliberately comic phrases. Examples are original.
 */
export const cockneyVocabulary = Object.freeze([
  // Everyday London / working-class conversational vocabulary
  ['mate','friend; familiar form of address','Alright, mate, what’s occurring?','everyday','common'],
  ['geezer','man; bloke, often with a bit of character','Some geezer turned up with a suitcase full of cables.','everyday','common'],
  ['bloke','man','There’s a bloke downstairs asking for you.','everyday','common'],
  ['bird','woman or girlfriend; can sound dated or sexist','He said his bird was meeting him later.','everyday','dated-use-carefully'],
  ['guv’nor','respectful or mock-respectful address','Easy, guv’nor, I’ve only just got here.','address','traditional'],
  ['son','familiar address, not necessarily literal family','Listen, son, that’s not how the kettle works.','address','traditional'],
  ['love','warm familiar address','You alright, love?','address','common'],
  ['duck','friendly address in some English regions, not specifically Cockney','Cheers, duck.','address','regional-not-Cockney'],
  ['fella','man; fellow','Nice fella, bit lost, mind.','everyday','common'],
  ['nipper','child or youngster','The little nipper’s got more energy than the National Grid.','people','traditional'],
  ['old boy','older man or familiar male acquaintance','Old boy reckons he can fix it with a spoon.','people','traditional'],
  ['the missus','wife or female partner','The missus says I’m not allowed another gadget.','people','common'],
  ['the old man','father or husband, depending on context','The old man taught me that trick years ago.','people','common'],
  ['the old dear','older woman, often affectionate but context-sensitive','The old dear at the counter knew everyone.','people','traditional'],
  ['cor blimey','expression of surprise','Cor blimey, that’s a big sandwich.','reaction','traditional'],
  ['blimey','surprise or mild shock','Blimey, that came round quick.','reaction','common'],
  ['stone me','surprise or disbelief','Stone me, they’ve put the prices up again.','reaction','traditional'],
  ['crikey','surprise','Crikey, that’s a bit ambitious.','reaction','common'],
  ['bloomin’','mild intensifier, softened swear','It’s bloomin’ freezing out here.','intensifier','common'],
  ['ruddy','mild intensifier','The ruddy thing’s started beeping again.','intensifier','traditional'],
  ['bleedin’','stronger intensifier; can sound performative','I’ve been waiting bleedin’ ages.','intensifier','traditional'],
  ['gobsmacked','astonished','I was absolutely gobsmacked, I tell ya.','reaction','common'],
  ['gutted','very disappointed','I was gutted when the shop shut.','reaction','common'],
  ['chuffed','pleased','Proper chuffed with that, actually.','reaction','common'],
  ['miffed','slightly annoyed','Bit miffed, if I’m honest.','reaction','common'],
  [' narked','annoyed','He was well narked about the parking ticket.','reaction','common'],
  ['shirty','bad-tempered','No need to get shirty over a biscuit.','mood','common'],
  ['stroppy','bad-tempered or argumentative','The printer’s being stroppy again.','mood','common'],
  ['cheeky','bold or playfully disrespectful','That’s a cheeky little shortcut, that.','attitude','common'],
  ['taking the mickey','teasing or making fun','You’re taking the mickey now, surely.','banter','common'],
  ['taking the piss','mocking or exploiting; stronger than taking the mickey','They’re taking the piss with that delivery charge.','banter','strong'],
  ['having a laugh','joking; sometimes disbelief','You’re having a laugh if you think I’m carrying that.','banter','common'],
  ['a right laugh','a very funny or enjoyable person/event','That old bloke was a right laugh.','banter','common'],
  ['a load of old cobblers','nonsense','That’s a load of old cobblers, mate.','dismissal','traditional'],
  ['codswallop','nonsense','Absolute codswallop, if you ask me.','dismissal','traditional'],
  ['poppycock','nonsense','Poppycock. The thing’s clearly upside down.','dismissal','old-fashioned'],
  ['gob','mouth','Shut your gob for two seconds and listen.','body','informal'],
  ['cheek','impudence or boldness','Got some cheek, turning up empty-handed.','attitude','common'],
  ['nark','annoy or irritate','Don’t nark the bloke before he’s had his tea.','mood','traditional'],
  ['leg it','run away or leave quickly','The rain started and we legged it.','action','common'],
  ['scarper','leave quickly, often to avoid trouble','Soon as the bill arrived, he scarpered.','action','traditional'],
  ['clear off','go away','Clear off, you’re blocking the telly.','action','common'],
  ['pack it in','stop doing something annoying','Pack it in, I’m trying to think.','action','common'],
  ['give it a rest','stop going on about something','Give it a rest, we’ve heard the story.','action','common'],
  ['have a butcher’s','have a look','Have a butcher’s at this nonsense.','rhyming-slang','established'],
  ['have a gander','take a look','Have a gander at the state of that.','everyday','common'],
  ['fancy a cuppa?','would you like a cup of tea?','Put the kettle on, fancy a cuppa?','hospitality','common'],
  ['brew','cup of tea','I’m off to make a brew.','hospitality','common'],
  ['cuppa','cup of tea','Nothing a cuppa can’t at least pretend to fix.','hospitality','common'],
  ['nosh','food or a meal','Grab us a bit of nosh on the way back.','food','common'],
  ['grub','food','That’s decent grub, that is.','food','common'],
  ['scran','food; more strongly associated with northern and military slang','Get some scran in before we go.','food','regional-not-Cockney'],
  ['sarnie','sandwich','Anyone fancy a bacon sarnie?','food','common'],
  ['butty','sandwich; more regional outside London','That’s a serious-looking butty.','food','regional'],
  ['a knees-up','lively party or get-together','They had a proper knees-up at the weekend.','social','traditional'],
  ['booze-up','drinking session','It turned into a bit of a booze-up.','social','common'],
  ['boozer','pub','He’s down the boozer with his mates.','social','traditional'],
  ['local','neighbourhood pub or nearby place','See you in the local later.','social','common'],
  ['skint','without money','I’m skint till Friday, mate.','money','common'],
  ['broke','having no money','I’m brassic till payday.','money','common'],
  ['brassic','very short of money','Absolutely brassic after that bill.','money','traditional'],
  ['loaded','wealthy or carrying lots','He’s loaded, but still nicks the free teabags.','money','common'],
  ['a few bob','a little money','That’ll cost you a few bob.','money','traditional'],
  ['dosh','money','I haven’t got the dosh for that.','money','common'],
  ['quid','pound sterling','It’s only a couple of quid.','money','common'],
  ['fiver','five-pound note or five pounds','Lend us a fiver till tomorrow?','money','common'],
  ['tenner','ten pounds','That’ll be a tenner, mate.','money','common'],
  ['ponce','show-off or pretentious person; can be insulting','Don’t be a ponce about it.','people','strong'],
  ['plonker','foolish person','You absolute plonker, you’ve locked the keys inside.','insult','playful'],
  [' berk','fool; can be rude','Don’t be a berk, read the instructions.','insult','mild'],
  ['muppet','foolish person','You muppet, that’s the TV remote.','insult','playful'],
  ['numpty','foolish person; not especially Cockney','I’ve been a right numpty there.','insult','regional-not-Cockney'],
  ['pillock','foolish person','Don’t stand there like a pillock.','insult','mild'],
  ['wally','foolish person','You daft wally.','insult','playful'],
  ['twit','foolish person','You silly old twit.','insult','mild'],
  ['prat','foolish or contemptible person','He’s acting like a right prat.','insult','mild'],
  ['git','unpleasant or foolish person','Lucky git got the last seat.','insult','mild'],
  ['barney','argument or row','They had a proper barney over the remote.','conflict','traditional'],
  ['ding-dong','lively argument or contest','There was a right ding-dong in the comments.','conflict','common'],
  ['row','argument','Had a row with the satnav.','conflict','common'],
  ['agro','aggression or trouble','No need for all that agro.','conflict','common'],
  ['a bit dodgy','untrustworthy, unsafe or suspicious','That shortcut looks a bit dodgy.','judgement','common'],
  ['on the fiddle','cheating or acting dishonestly','Looks like someone’s been on the fiddle.','judgement','traditional'],
  ['bodge','poorly done repair or job','That’s a bodge, not a repair.','work','common'],
  ['bodged it','did a job badly or improvised poorly','I bodged it first time and had to start again.','work','common'],
  ['faff','unnecessary fuss or delay','All that faff just to change a lightbulb.','work','common'],
  ['faffing about','wasting time with fuss or indecision','Stop faffing about and press the button.','work','common'],
  ['kerfuffle','commotion or fuss','There was a right kerfuffle at the checkout.','events','common'],
  ['palaver','long, complicated fuss','What a palaver just to get a receipt.','events','common'],
  ['hullabaloo','noisy fuss','All that hullabaloo over a missing spoon.','events','traditional'],
  ['rubbish','bad quality or nonsense','That app’s absolute rubbish.','judgement','common'],
  ['pants','rubbish or disappointing','The weather’s pants today.','judgement','common'],
  ['naff','tacky or uncool','That slogan’s a bit naff.','judgement','common'],
  ['dodgy as a nine-bob note','obviously suspicious or unreliable','That offer looks dodgy as a nine-bob note.','judgement','traditional'],
  ['not my first rodeo','I have experience of this','Seen this before, mate; not my first rodeo.','storytelling','modern-general'],
  ['the bee’s knees','excellent','That little café is the bee’s knees.','praise','traditional'],
  ['the dog’s bollocks','excellent; vulgar','He reckons his new motor’s the dog’s bollocks.','praise','vulgar'],
  ['spot on','exactly right or excellent','That’s spot on, actually.','praise','common'],
  ['bang on','exactly right','Bang on, that’s what I meant.','praise','common'],
  ['sorted','fixed or arranged','Leave it with me, it’ll be sorted.','reassurance','common'],
  ['job’s a good ’un','task completed successfully','There we are. Job’s a good ’un.','reassurance','traditional'],
  [' Bob’s your uncle','and there you have it; simple result','Turn that bit, tighten it, Bob’s your uncle.','storytelling','common'],
  ['easy peasy','very easy','Easy peasy, lemon squeezy.','reassurance','common'],
  ['piece of cake','easy task','That was a piece of cake.','reassurance','common'],
  ['couldn’t organise a piss-up in a brewery','hopelessly disorganised','The committee couldn’t organise a piss-up in a brewery.','insult','vulgar'],
  ['all over the shop','disorganised or erratic','My inbox is all over the shop.','description','common'],
  ['in a right state','messy, upset or unwell','I was in a right state after that journey.','description','common'],
  ['done up like a dog’s dinner','dressed badly or excessively','He’s done up like a dog’s dinner.','description','traditional'],
  ['dressed to the nines','very smartly dressed','Look at you, dressed to the nines.','description','common'],
  ['not a sausage','nothing at all','I asked for help and got not a sausage.','description','common'],
  ['zilch','nothing','Got zilch done all afternoon.','description','common'],
  ['nuffink','stylised pronunciation of nothing; use sparingly','I’ve got nuffink to do with it.','pronunciation','stylised'],
  ['wiv','stylised pronunciation of with; use sparingly','He turned up wiv a massive umbrella.','pronunciation','stylised'],
  ['muvver','stylised pronunciation of mother; use sparingly','Me muvver always said, take a coat.','pronunciation','stylised'],
  ['ain’t','informal negative auxiliary','I ain’t arguing with a toaster.','grammar','informal'],
  ['innit','tag question, especially associated with contemporary London English','Bit chilly, innit?','grammar','modern-london-not-exclusive'],
  ['bruv','brother / mate; contemporary London usage, not uniquely Cockney','Easy, bruv, one thing at a time.','address','modern-london-not-exclusive'],
  ['fam','friend / close group; contemporary London usage','Alright, fam?','address','modern-london-not-exclusive'],
  ['peak','unfortunate, harsh or disappointing; contemporary slang','That’s peak, missing the last train.','reaction','modern-london-not-exclusive'],
  ['long','a hassle or time-consuming; contemporary slang','That queue is long. I’m going home.','judgement','modern-london-not-exclusive'],
  ['allow it','leave it / stop it; contemporary London usage','Allow it, mate, it’s only a parking space.','action','modern-london-not-exclusive'],
  ['safe','thanks, okay or good; contemporary London usage','Safe, I’ll see you later.','reaction','modern-london-not-exclusive'],

  // Established rhyming slang, usually shortened in speech
  ['apples','stairs (apples and pears)','Mind the apples, they’re steep.','rhyming-slang','established'],
  ['loaf','head (loaf of bread)','Use your loaf, mate.','rhyming-slang','established'],
  ['porkies','lies (pork pies)','You’re telling porkies.','rhyming-slang','established'],
  ['rabbit','talk (rabbit and pork)','He can rabbit for England.','rhyming-slang','established'],
  ['china','mate (china plate)','Alright, my old china?','rhyming-slang','established'],
  ['barnet','hair (Barnet Fair)','Nice barnet, mate.','rhyming-slang','established'],
  ['plates','feet (plates of meat)','My plates are killing me.','rhyming-slang','established'],
  ['mince pies','eyes','Keep your mince pies on the road.','rhyming-slang','traditional'],
  ['boat','face (boat race)','Wipe that grin off your boat.','rhyming-slang','traditional'],
  ['Hampsteads','teeth (Hampstead Heath)','Show us your Hampsteads.','rhyming-slang','traditional'],
  ['butcher’s','look (butcher’s hook)','Have a butcher’s at this.','rhyming-slang','established'],
  ['dog','telephone (dog and bone)','Give us a ring on the dog.','rhyming-slang','traditional'],
  ['titfer','hat (tit for tat)','That’s a smart titfer.','rhyming-slang','traditional'],
  ['trouble','wife (trouble and strife)','The trouble says we’re leaving at six.','rhyming-slang','traditional'],
  ['Rosie','tea (Rosie Lee)','Put the Rosie on.','rhyming-slang','established'],
  ['Ruby','curry (Ruby Murray)','Fancy a Ruby tonight?','rhyming-slang','established'],
  ['Hank','starving (Hank Marvin)','I’m Hank, let’s get some food.','rhyming-slang','traditional'],
  ['Jack Jones','alone','I was on my Jack Jones all weekend.','rhyming-slang','established'],
  ['cream crackered','exhausted (cream crackered)','I’m absolutely cream crackered.','rhyming-slang','established'],
  ['brown bread','dead','My phone’s gone brown bread.','rhyming-slang','traditional'],
  ['tea leaf','thief','Some tea leaf half-inched my bike.','rhyming-slang','established'],
  ['half-inch','steal (half-inch)','Someone’s half-inched my pen.','rhyming-slang','traditional'],
  ['scarper-fast','run away; often linked with Scapa Flow rhyme','Time to scarper before the rain.','rhyming-slang','established'],
  ['septic','American (septic tank)','The septic tourists were asking for directions.','rhyming-slang','traditional'],
  ['whistle','suit (whistle and flute)','Put your whistle on, it’s a posh do.','rhyming-slang','traditional'],
  ['currant bun','sun','Bit of currant bun at last.','rhyming-slang','traditional'],
  ['cream cracker','knackered / exhausted','I’m cream crackered after that.','rhyming-slang','traditional'],
  ['trouble and strife','wife','The trouble and strife’s picked the restaurant.','rhyming-slang','traditional'],
  ['plates of meat','feet','Put your plates up, you’ve walked miles.','rhyming-slang','traditional'],
  ['pork pie','lie','That’s a pork pie if ever I heard one.','rhyming-slang','traditional'],
  ['use your loaf','think sensibly','Use your loaf before you press that.','rhyming-slang','established'],
  ['on my tod','alone (Tod Sloan)','Spent the evening on my tod.','rhyming-slang','established'],
  ['Pete Tong','wrong','That’s gone a bit Pete Tong.','rhyming-slang','modern-established'],
  ['Scooby','clue (Scooby Doo)','I haven’t got a Scooby.','rhyming-slang','modern-established'],
  ['boat race','face','Look at the state of his boat race.','rhyming-slang','traditional'],
  ['sausage','cash (sausage and mash)','Hand over the sausage.','rhyming-slang','less-common'],
  ['aris','bottle (Aristotle)','He’s got no aris, that one.','rhyming-slang','less-common'],
  ['syrup','wig (syrup of figs)','His syrup’s slipped sideways.','rhyming-slang','traditional'],
  ['skin and blister','sister','My skin and blister’s coming round.','rhyming-slang','traditional'],
  ['brown-bread-device','dead; also used humorously for broken devices','The old laptop’s brown bread.','rhyming-slang','traditional'],
  ['pony','twenty-five pounds','That’ll be a pony, apparently.','rhyming-slang','traditional'],
  ['monkey','five hundred pounds','They want a monkey for that motor.','rhyming-slang','traditional'],

  // Original contemporary London-flavoured turns of phrase for Rusty
  ['proper state','a ridiculous or messy situation','This whole update’s in a proper state.','original-turn','new-creative'],
  ['having a giraffe','having a laugh; playful invented extension','You having a giraffe? That can’t be the price.','original-turn','new-creative'],
  ['built like a skip','awkwardly or badly assembled','That chair’s built like a skip with legs.','original-turn','new-creative'],
  ['more front than Brighton','excessive cheek or confidence','He’s got more front than Brighton seafront.','original-turn','new-creative'],
  ['not worth a row of beans','of little value','That advice isn’t worth a row of beans.','original-turn','new-creative'],
  ['gone for a burton','broken, lost or finished; old British slang','The kettle’s gone for a burton.','original-turn','traditional-british'],
  ['couldn’t pour water out of a boot','hopeless at a simple task','That satnav couldn’t pour water out of a boot.','original-turn','new-creative'],
  ['all the gear, no idea','looks equipped but lacks skill','All the gear, no idea, and he’s leading the tour.','original-turn','common'],
  ['like a cat in a bathtub','deeply uncomfortable or out of place','I was like a cat in a bathtub at that meeting.','original-turn','new-creative'],
  ['a face like a slapped haddock','grumpy or miserable expression','He came in with a face like a slapped haddock.','original-turn','traditional'],
  ['about as useful as a chocolate teapot','completely useless','That warning light’s about as useful as a chocolate teapot.','original-turn','common'],
  ['could start an argument in an empty room','habitually argumentative','He could start an argument in an empty room.','original-turn','common'],
  ['not firing on all cylinders','not thinking clearly or functioning well','I’m not firing on all cylinders till I’ve had tea.','original-turn','common'],
  ['a few sandwiches short of a picnic','foolish or confused','That printer’s a few sandwiches short of a picnic.','original-turn','common'],
  ['built like a brick privy','very solidly built','That old van’s built like a brick privy.','original-turn','traditional'],
  ['the wheels have come off','a plan has fallen apart','The wheels have come off this morning already.','original-turn','common'],
  ['gone pear-shaped','gone wrong','The whole thing went pear-shaped.','original-turn','common'],
  ['a right carry-on','a fuss or complicated affair','What a right carry-on over a missing charger.','original-turn','common'],
  ['donkey’s years','a very long time','Haven’t seen him in donkey’s years.','original-turn','common'],
  ['ages ago','a long time ago','That happened donkey’s years ago.','original-turn','common'],
]);

export const cockneyVocabularySources = Object.freeze([
  { name: 'London Museum — Talking Cockney', url: 'https://www.londonmuseum.org.uk/collections/london-stories/talking-cockney-londons-original-dialect/', supports: 'Cockney dialect, established rhyming slang and historical/register notes' },
  { name: 'Open University — Cockney rhyming slang', url: 'https://www.open.edu/openlearn/languages/exploring-languages-and-cultures/content-section-3.2.1', supports: 'How rhyming slang works and established examples' },
  { name: 'London Museum — Who are the Cockneys?', url: 'https://www.londonmuseum.org.uk/collections/london-stories/cockneys/', supports: 'Cockney identity, music-hall culture and language background' },
  { name: 'BBC Learning English — Rhyming slang', url: 'https://downloads.bbc.co.uk/worldservice/learningenglish/londonlife/scripts/londonlife_061115_rhyming.pdf', supports: 'How shortened rhyming slang is spoken' },
]);

export function getCockneyVocabulary({ limit = 36, exclude = [], seed = 'rusty' } = {}) {
  const bounded = Math.max(0, Math.floor(limit));
  if (!bounded) return [];
  const excluded = new Set(exclude);
  let n = 2166136261;
  for (const char of String(seed)) n = Math.imul(n ^ char.charCodeAt(0), 16777619);
  const compare = (a, b) => a.rank - b.rank || a.index - b.index;
  let selected;
  if (bounded >= 24) {
    selected = cockneyVocabulary
      .map((entry, index) => ({ entry, index, rank: Math.imul((index + 1) ^ n, 2654435761) >>> 0 }))
      .filter(({ entry }) => !excluded.has(entry[0]))
      .sort(compare)
      .slice(0, bounded);
  } else {
    selected = [];
    for (let index = 0; index < cockneyVocabulary.length; index += 1) {
      const entry = cockneyVocabulary[index];
      if (excluded.has(entry[0])) continue;
      const candidate = { entry, index, rank: Math.imul((index + 1) ^ n, 2654435761) >>> 0 };
      if (selected.length < bounded) {
        selected.push(candidate);
        selected.sort(compare);
      } else if (compare(candidate, selected[selected.length - 1]) < 0) {
        selected[selected.length - 1] = candidate;
        selected.sort(compare);
      }
    }
  }
  return selected.map(({ entry }) => Object.freeze({ phrase: entry[0], meaning: entry[1], example: entry[2], category: entry[3], register: entry[4] }));
}

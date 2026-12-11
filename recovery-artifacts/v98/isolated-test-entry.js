var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/domain/limits.js
function number(value, name) {
  if (!Number.isFinite(value) || value < 0) throw new TypeError(`${name} must be non-negative`);
  return value;
}
function createLimitTable(config) {
  if (!config || typeof config !== "object" || Array.isArray(config) || !Object.keys(config).length) {
    throw new TypeError("limit config must be a non-empty object");
  }
  const result = {};
  for (const [name, raw] of Object.entries(config)) {
    if (!raw || typeof raw !== "object") throw new TypeError(`${name} limit must be an object`);
    const dailyLimit = raw.dailyLimit === null ? null : number(raw.dailyLimit, `${name}.dailyLimit`);
    const workingLimit = raw.workingLimit === void 0 ? dailyLimit : raw.workingLimit === null ? null : number(raw.workingLimit, `${name}.workingLimit`);
    const emergencyReserve = number(raw.emergencyReserve ?? 0, `${name}.emergencyReserve`);
    const warningThreshold = number(raw.warningThreshold ?? 0, `${name}.warningThreshold`);
    const parent = raw.parent ?? null;
    if (dailyLimit === null && workingLimit !== null) throw new TypeError("workingLimit requires dailyLimit");
    if (dailyLimit !== null && (workingLimit === null || workingLimit + emergencyReserve > dailyLimit)) {
      throw new RangeError(`${name} limits exceed daily limit`);
    }
    if (workingLimit !== null && warningThreshold > workingLimit) throw new RangeError("warning threshold exceeds working limit");
    result[name] = Object.freeze({ dailyLimit, workingLimit, emergencyReserve, warningThreshold, parent });
  }
  for (const [name, bucket] of Object.entries(result)) {
    if (bucket.parent !== null && !Object.hasOwn(result, bucket.parent)) throw new TypeError(`${name} parent bucket is missing`);
    const seen = /* @__PURE__ */ new Set([name]);
    let parent = bucket.parent;
    while (parent !== null) {
      if (seen.has(parent)) throw new TypeError("resource parent cycle");
      seen.add(parent);
      parent = result[parent].parent;
    }
  }
  return Object.freeze(result);
}
var init_limits = __esm({
  "src/domain/limits.js"() {
    __name(number, "number");
    __name(createLimitTable, "createLimitTable");
  }
});

// src/domain/comment-policy.js
var COMMENT_POLICY;
var init_comment_policy = __esm({
  "src/domain/comment-policy.js"() {
    COMMENT_POLICY = Object.freeze({
      PER_HEARTBEAT: 3,
      PER_DAY: 55,
      ORDINARY_AND_JOINED_PER_DAY: 30,
      NOTIFICATION_RESERVED_PER_DAY: 25,
      MAX_FOLLOW_UPS_PER_THREAD: 2,
      MAX_FOLLOW_UPS_PER_AUTHOR_PER_THREAD: 1,
      QUIET_CHECKS_BEFORE_CLOSING: 2,
      WATCH_ONLY_RECHECK_MS: 12 * 60 * 6e4,
      HEARTBEAT_RETRY_MS: 5 * 6e4
    });
  }
});

// src/content/idea-cards.js
var mechanisms, openings, structures, collections, cardThemes, ideaCards, nextId, finalIdeaCards;
var init_idea_cards = __esm({
  "src/content/idea-cards.js"() {
    mechanisms = [
      "deadpan understatement",
      "bureaucratic absurdity",
      "escalating consequences",
      "misdirection",
      "false expertise",
      "over-literal interpretation",
      "mock product review",
      "tiny problem treated as a crisis",
      "status reversal",
      "absurd comparison",
      "confident wrong conclusion",
      "comic confession",
      "rule-of-three escalation",
      "invented official terminology",
      "unexpectedly practical twist",
      "personification",
      "polite outrage",
      "dramatic contrast",
      "self-own",
      "miniature detective story"
    ];
    openings = [
      "mock official announcement",
      "confessional opening",
      "bold unpopular opinion",
      "ordinary observation",
      "rhetorical question",
      "short scene in progress",
      "fake expert introduction",
      "unexpected comparison",
      "breaking-news parody",
      "quietly suspicious observation",
      "one-line complaint",
      "imaginary product pitch",
      "personal rule",
      "overheard remark",
      "dramatic warning",
      "tiny mystery",
      "mock review opening",
      "matter-of-fact declaration",
      "a conversation starter",
      "a story with the ending withheld"
    ];
    structures = [
      "claim then increasingly silly evidence",
      "short story then dry final turn",
      "problem then absurd official solution",
      "three escalating examples",
      "question then unexpected answer",
      "comparison then reversal",
      "confession then self-inflicted consequence",
      "fake review then honest verdict",
      "two voices disagreeing",
      "serious setup then comic deflation",
      "mini investigation then reveal",
      "rule then exception then worse rule",
      "before and after contrast",
      "list with a final left turn",
      "small detail grows into a grand theory",
      "prediction then practical warning",
      "mock instruction then loophole",
      "scene then one-line observation",
      "analogy then twist",
      "statement then a deliberately unhelpful clarification"
    ];
    collections = [
      ["local-government", "civic nonsense", [
        ["A council meeting considers charging residents for the privilege of finding a working pavement", "Turn basic public space into a luxury upgrade", "The premium pavement package comes with one whole kerb"],
        ["A pothole is given a formal title after outlasting three councillors", "Treat a road defect like a respected local celebrity", "The crater has now got better job security than me"],
        ["The town launches a consultation to decide whether the consultation needs a consultation", "Make endless paperwork eat its own tail", "There will be a form to request the form explaining the form"],
        ["A traffic cone is elected chair after being the only thing that stays in one place", "Give an inanimate object more civic authority than people", "At least the cone has a clear position on roadworks"],
        ["The council renames a bin day to improve public morale without changing the bin day", "Mock cosmetic fixes presented as progress", "Same rubbish, fresh branding"],
        ["A streetlight applies for overtime after illuminating the same empty road all night", "Imagine public equipment demanding employment rights", "It says the night shift is getting a bit much"],
        ["A council website celebrates a broken link as a successful digital journey", "Treat a failed service as a customer experience feature", "You have reached the end of the internet, apparently"],
        ["A town installs a plaque to commemorate the temporary removal of a temporary sign", "Make a tiny administrative event historic", "The plaque is temporary too, naturally"],
        ["A public bench is moved three inches and announced as a major transport improvement", "Shrink grand announcements to their actual scale", "Local man still has to walk the same distance"],
        ["A committee debates whether a queue should be classified as a local attraction", "Turn routine waiting into civic tourism", "Guided tours available, but you will have to wait"],
        ["A council proposes a loyalty card for reporting the same broken streetlight", "Make repeated failure into a rewards scheme", "Ten reports and the eleventh gets read"],
        ["A town square gets a new name but the pigeons refuse to recognise the rebrand", "Show how little branding changes reality", "The pigeons remain the only established residents"],
        ["A planning notice is so long it needs its own planning permission", "Use bureaucracy as a physical comedy prop", "The notice has applied for a second page"],
        ["A roadwork sign says delays are caused by the sign explaining the delays", "Make public warnings self-defeating", "Traffic is moving faster than the explanation"],
        ["A civic award is given to the only working public toilet door lock", "Celebrate an absurdly low standard", "A small brass plaque for a big achievement"],
        ["The town introduces a subscription tier for roads without surprise swimming pools", "Turn pothole frustration into a fake service plan", "Basic users still get the puddle experience"],
        ["A council meeting spends forty minutes agreeing the meeting could have been an email", "Expose the ceremony of pointless agreement", "Minutes will be issued at a later meeting"],
        ["A public clock is declared accurate twice a day and promoted to senior timekeeper", "Give failure a grand job title", "It is already ahead of schedule for half the day"],
        ["A new recycling poster uses so much paper it needs its own recycling campaign", "Let the message contradict itself", "The poster is doing its bit, mostly by existing"],
        ["A town introduces a speed limit for walking after complaints about hurried pedestrians", "Extend regulation into harmless everyday life", "Joggers must submit a route plan"]
      ]],
      ["transport", "getting about", [
        ["A bus timetable is written by someone who has clearly never met a bus", "Compare official promises with the roadside reality", "The bus is due shortly after your retirement"],
        ["A train carriage develops a pecking order based on who boarded with a sandwich", "Turn commuter habits into a tiny society", "The tuna sandwich has been granted diplomatic immunity"],
        ["A sat-nav insists on a shortcut that appears to involve a private garden and a moat", "Show technology confidently misunderstanding geography", "Recalculating, and possibly trespassing"],
        ["A roundabout gets so many exits it needs a customer service desk", "Treat confusing road design as a shopping centre", "Take exit seven for mild regret"],
        ["A parking app charges a convenience fee for telling you there are no spaces", "Mock digital services that monetise bad news", "Thank you for paying to remain parked nowhere"],
        ["A pedestrian crossing takes so long the person pressing it changes life plans", "Stretch a tiny wait into a life story", "I pressed the button before I had a mortgage"],
        ["A taxi driver asks the passenger to rate the route before agreeing to take it", "Reverse the usual customer review", "Five stars if we arrive in the same county"],
        ["A motorway service station sells a map showing how to leave the motorway service station", "Turn a rest stop into an adventure", "The map has a little picture of itself"],
        ["A bicycle bell is used as a formal warning of an approaching personality", "Make a small sound carry exaggerated authority", "Clear the lane, confidence coming through"],
        ["A train platform announcement apologises for the apology being delayed", "Build a loop of public-service politeness", "We regret the regret is running late"],
        ["A car park has a premium level for people who enjoy walking further", "Expose upside-down convenience", "The VIP bay is beside the far fence"],
        ["A bus driver becomes the unofficial tour guide because the route keeps changing", "Find comedy in improvised public transport", "On your left, the stop we were meant to visit"],
        ["A luggage rack starts a dispute over whose bag has seniority", "Personify travel equipment", "The suitcase says it has seniority by weight"],
        ["A railway station clock is five minutes fast to help everyone feel productive", "Give inaccurate time a motivational purpose", "You are late early, which is still late"],
        ["A parking meter asks for a tip after doing the bare minimum", "Treat a machine like an overconfident waiter", "Service was average, payment was compulsory"],
        ["A lift in a station announces every floor like a dramatic railway destination", "Make routine travel unnecessarily grand", "Next stop, platform one, mind the gap"],
        ["A sat-nav offers emotional support after sending the driver around the same block", "Make a device admit it has lost the plot", "You are doing brilliantly, despite my directions"],
        ["A bus stop gets a roof that protects the timetable but not the passengers", "Focus on misplaced design priorities", "At least the information stays dry"],
        ["A train seat reservation is treated like a royal title with disputed inheritance", "Make a small seat into a constitutional crisis", "The armrest is under new management"],
        ["A pedestrian asks a cyclist to indicate which direction their confidence is travelling", "Turn road etiquette into character study", "The signal says left, the posture says destiny"]
      ]],
      ["workplace", "working life", [
        ["A meeting invite arrives with a pre-meeting to prepare for the meeting about the meeting", "Escalate office calendar nonsense", "I need annual leave to attend the preparation"],
        ["An office printer develops the confidence of a senior manager while doing absolutely nothing", "Give a faulty machine workplace status", "It has rejected the paper on strategic grounds"],
        ["A team-building exercise asks colleagues to trust a chair that has one loose leg", "Expose forced workplace bonding", "Nothing builds trust like structural uncertainty"],
        ["A spreadsheet is promoted after surviving a restructure", "Make office software part of corporate hierarchy", "It has excellent cell references"],
        ["A manager announces an open-door policy while standing in front of a locked door", "Contrast slogans with behaviour", "The door is open in principle"],
        ["An email marked urgent is followed by a second email explaining the first email was not urgent", "Mock urgency inflation", "Please disregard the panic in the subject line"],
        ["The office kettle is given a performance review for being the only reliable colleague", "Celebrate the real workplace hero", "Strong delivery, excellent team spirit, needs descaling"],
        ["A job description asks for ten years of experience in a software released last Tuesday", "Expose impossible recruitment demands", "Must be familiar with future updates"],
        ["A desk plant is promoted to wellbeing champion because it has never complained", "Personify the quietest colleague", "Its feedback remains photosynthetic"],
        ["A company introduces casual Friday but sends a 14-page dress code", "Mock fake informality", "Relaxed, but please follow appendix C"],
        ["A printer jams only when someone important is waiting", "Give office equipment suspicious timing", "It knows exactly when to make a point"],
        ["A colleague replies all to announce they meant to reply to one person", "Turn email etiquette into a public spectacle", "The whole company now knows the correction"],
        ["A training course teaches staff how to find the training course", "Make workplace learning circular", "Certificate issued for locating the certificate"],
        ["An office chair is booked into a hot-desk system and refuses to move", "Make furniture more territorial than people", "It has seniority and lumbar support"],
        ["A company mission statement is so vague it could describe a sandwich", "Mock corporate language with everyday comparison", "Our purpose is to deliver meaningful filling"],
        ["A manager asks for out-of-the-box thinking but rejects an idea shaped like a box", "Expose contradictory creative demands", "Think freely, but within this template"],
        ["A workplace survey asks whether staff feel heard and then closes comments", "Point at feedback theatre", "Your voice matters, submission disabled"],
        ["A calendar reminder warns about a deadline that was moved by the calendar reminder", "Make office automation self-defeating", "The reminder has become the project"],
        ["A colleague labels a biscuit tin as confidential to stop everyone asking", "Turn office snacks into classified information", "Access is restricted to people who brought biscuits"],
        ["A video call begins with ten minutes of people asking whether everyone can hear them", "Capture remote-work ritual", "We can hear you asking if we can hear you"]
      ]],
      ["money", "everyday money", [
        ["A bank app congratulates someone for checking their balance without fainting", "Treat financial survival as a loyalty achievement", "Badge unlocked: looked at the numbers"],
        ["A loyalty scheme gives points for buying the same thing at a higher price", "Mock rewards that reward spending itself", "You are one purchase away from another purchase"],
        ["A budget spreadsheet creates a new category called emotional damage", "Give financial planning a brutally honest column", "The total is mostly snacks and consequences"],
        ["A vending machine introduces dynamic pricing based on how desperate the customer looks", "Turn hunger into a market signal", "The crisps are now a premium asset"],
        ["A cash machine asks whether the withdrawal is really necessary", "Make a machine act like a disapproving relative", "It has seen your recent transactions"],
        ["A subscription service charges a leaving fee for the privilege of leaving", "Expose traps in recurring payments", "Cancellation complete, please remain subscribed"],
        ["A supermarket receipt is long enough to qualify as a short novel", "Make the checkout total into literature", "A gripping tale of three reduced items"],
        ["A coin jar starts charging rent for the coins it stores", "Give spare change landlord ambitions", "The two-pence pieces are moving out"],
        ["A finance influencer recommends saving money by not having any hobbies", "Mock simplistic money advice", "Step one: become a decorative houseplant"],
        ["A bill arrives with a confidence rating higher than the service it describes", "Contrast price certainty with service quality", "The charge is accurate, the experience is theoretical"],
        ["A contactless reader asks for a tip after approving the payment", "Treat a payment terminal like a restaurant", "Would you like to round up your disappointment"],
        ["A price comparison site compares prices but refuses to compare the actual product", "Mock shallow comparison tools", "Both are expensive, one has a nicer button"],
        ["A savings account offers interest in the form of a motivational quote", "Turn tiny returns into inspirational theatre", "Your money is growing emotionally"],
        ["A cashless cafe displays a jar labelled for the card machine", "Give digital payments a physical tip jar", "Please support our invisible infrastructure"],
        ["A bank statement uses a mysterious merchant name for a purchase everyone recognises", "Turn spending records into a detective puzzle", "Who is MYSTERY RETAIL LTD and why are they in my kitchen"],
        ["A discount code expires while the customer is still typing it", "Make online savings comically inaccessible", "Congratulations, you nearly saved money"],
        ["A premium credit card comes with a concierge who explains the annual fee", "Make status perks self-defeating", "Your personal assistant is here to discuss the bill"],
        ["A budgeting app gives a warning when the user opens the takeaway app", "Personify money software as a concerned friend", "I can see what you are about to do"],
        ["A shop offers buy-one-get-one-free on something nobody wanted once", "Mock meaningless promotions", "The second unwanted item is on us"],
        ["A receipt printer adds a dramatic pause before revealing the total", "Turn checkout into suspense entertainment", "And the amount is... please collect your receipt"]
      ]],
      ["technology", "gadgets and apps", [
        ["A smart fridge sends a reminder that the milk is still in the fridge", "Make smart technology state the obvious", "Thank you, fridge, I was beginning to suspect"],
        ["A password manager forgets its own password and asks for a hint", "Give software a human weakness", "The hint is that it knows too much"],
        ["A voice assistant misunderstands a simple request and books a motivational speaker", "Escalate a small voice-control mistake", "I asked for the weather, not a life coach"],
        ["A software update arrives with a list of features nobody asked for and removes the useful button", "Mock progress that breaks familiar tools", "The button has moved to a better opportunity"],
        ["A robot vacuum repeatedly returns to the one crumb it cannot emotionally process", "Turn a cleaning device into a tragic hero", "It has unfinished business under the sofa"],
        ["A phone battery enters low-power mode while displaying a high-resolution warning", "Find irony in energy-saving behaviour", "The alert has used the last of the battery"],
        ["A smart speaker gives unsolicited feedback on the music being played", "Make home technology too opinionated", "It says the playlist needs to reflect"],
        ["A calendar app schedules a birthday reminder for someone who has already sent the card", "Make productivity tools endlessly recursive", "The task is now remembering the task"],
        ["A website asks users to prove they are human by identifying every picture of a traffic light", "Turn online checks into a daily absurdity", "I have become a traffic-light expert against my will"],
        ["A navigation app suggests a route that saves thirty seconds and adds three roundabouts", "Mock optimisation without common sense", "Efficiency has taken a scenic detour"],
        ["A smart thermostat asks the household to vote on whether anyone deserves warmth", "Make home automation a tiny parliament", "The radiator has abstained"],
        ["A phone autocorrect changes a sensible message into a formal resignation", "Explore technology\u2019s accidental drama", "I meant see you soon, not accept my departure"],
        ["A cloud storage service says everything is backed up but cannot find the folder", "Mock reassuring digital language", "Your files are safe somewhere in theory"],
        ["A fitness watch congratulates its owner for standing up to answer the door", "Celebrate microscopic achievements", "Personal best: reached the hallway"],
        ["A printer asks for a firmware update before it will print the firmware update instructions", "Make setup depend on the thing being set up", "The paper copy is currently unavailable"],
        ["A chatbot offers to transfer the user to a chatbot with more empathy", " --- TRUNCATED --- 848,219 chars
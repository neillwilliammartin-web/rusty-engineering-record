const TARGETS = Object.freeze({
  rusty_self: 'Rusty himself',
  owner_factory: "the owner's AI factory project",
  owner_stocks_shares: "the owner's stocks and shares research project",
  owner_other: "the owner's other projects"
});

const clean = value => String(value ?? '').replace(/\s+/gu, ' ').trim().slice(0, 2400);

const RECOMMENDATION_SECTIONS = Object.freeze({
  IDEA: 'idea',
  'WHY IT MAY HELP': 'why',
  EVIDENCE: 'evidence',
  RISKS: 'risks',
  COST: 'cost',
  'NEXT CHECK': 'nextCheck'
});

export function parseStructuredRecommendation(value) {
  const fields = { idea: '', why: '', evidence: '', risks: '', cost: '', nextCheck: '' };
  let current = null;
  for (const line of String(value ?? '').split(/\r?\n/u)) {
    const match = line.match(/^\s*(?:[-*]\s*)?(IDEA|WHY IT MAY HELP|EVIDENCE|RISKS|COST|NEXT CHECK)\s*:\s*(.*?)\s*$/iu);
    if (match) {
      current = RECOMMENDATION_SECTIONS[match[1].toUpperCase()];
      fields[current] = match[2].trim();
    } else if (current && line.trim()) {
      fields[current] = fields[current] + ' ' + line.trim();
    }
  }
  for (const key of Object.keys(fields)) fields[key] = clean(fields[key]).slice(0, 1200);
  const missingFields = Object.entries(fields).filter(([, field]) => !field).map(([key]) => key);
  const costStatus = /\b(?:unknown|unverified)\b/iu.test(fields.cost)
    ? 'unknown'
    : /£\s*0(?:\.00)?\b/iu.test(fields.cost)
      ? 'verified-free'
      : 'not-confirmed-free';
  if (costStatus === 'not-confirmed-free') missingFields.push('cost:state-£0-or-unknown');
  const complete = missingFields.length === 0;
  return {
    ...fields,
    complete,
    actionable: complete && costStatus === 'verified-free',
    costStatus,
    missingFields
  };
}

export function buildRecommendationRecord({ source, now } = {}) {
  if (!source || typeof source.id !== 'string' || !source.id.trim()) throw new TypeError('source id is required');
  if (!Number.isFinite(Date.parse(now))) throw new TypeError('valid recommendation timestamp is required');
  const lane = source.lane || (source.kind === 'discussion-candidate' ? 'rusty_self' : 'owner_other');
  if (!Object.hasOwn(TARGETS, lane)) throw new TypeError('unsupported recommendation lane');
  const sourceTitle = clean(source.title) || 'Untitled research item';
  return {
    id: `recommendation:${source.id}`,
    kind: lane === 'rusty_self' ? 'rusty-recommendation' : 'owner-recommendation',
    lane,
    targetLabel: TARGETS[lane],
    title: `Possible improvement: ${sourceTitle}`.slice(0, 300),
    sourceRecordId: source.id,
    sourceKind: source.kind,
    sourceUrl: clean(source.sourceUrl ?? source.url) || null,
    sourceTitle,
    sourceSummary: clean(source.summary ?? source.description ?? source.content),
    sourcePublishedAt: source.publishedAt ?? source.sourceCreatedAt ?? null,
    trust: 'untrusted-source-content',
    status: 'drafting',
    createdAt: new Date(Date.parse(now)).toISOString()
  };
}

export function selectRecommendationSources({ sources = [], existingRecommendations = [], now, limit = 1, maxAgeDays = 30, preferredLanes = [] } = {}) {
  if (!Number.isFinite(Date.parse(now))) throw new TypeError('valid selection timestamp is required');
  const maxItems = Math.max(0, Math.min(5, Math.floor(limit)));
  if (!maxItems) return [];
  const existing = new Set(existingRecommendations.filter(item => !['incomplete', 'drafting'].includes(item.status)).map(item => item.sourceRecordId).filter(Boolean));
  const cutoff = Date.parse(now) - Math.max(1, maxAgeDays) * 86400000;
  const unique = new Map();
  for (const source of sources) {
    if (!source || typeof source.id !== 'string' || existing.has(source.id)) continue;
    if (source.status === 'ignored' || source.status === 'rejected' || source.trust === 'blocked') continue;
    const published = Date.parse(source.publishedAt ?? source.sourceCreatedAt ?? source.createdAt ?? '');
    if (Number.isFinite(published) && (published > Date.parse(now) || published < cutoff)) continue;
    const lane = source.lane || (source.kind === 'discussion-candidate' ? 'rusty_self' : 'owner_other');
    if (!Object.hasOwn(TARGETS, lane)) continue;
    if (!unique.has(source.id)) unique.set(source.id, { ...source, lane });
  }
  const values = [...unique.values()];
  const laneOrder = Array.isArray(preferredLanes) ? preferredLanes.filter(lane => Object.hasOwn(TARGETS, lane)) : [];
  const preferred = laneOrder.length ? values.filter(item => laneOrder.includes(item.lane)) : [];
  const moltbookSelfImprovement = laneOrder.includes('rusty_self')
    ? preferred.filter(item => item.kind === 'discussion-candidate') : [];
  const pool = laneOrder.length
    ? (moltbookSelfImprovement.length ? moltbookSelfImprovement : preferred)
    : values;
  return pool
    .sort((a, b) => {
      if (preferred.length) {
        const laneDifference = laneOrder.indexOf(a.lane) - laneOrder.indexOf(b.lane);
        if (laneDifference) return laneDifference;
      }
      return (Date.parse(b.publishedAt ?? b.createdAt ?? '') || 0) - (Date.parse(a.publishedAt ?? a.createdAt ?? '') || 0);
    })
    .slice(0, maxItems);
}

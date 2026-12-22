import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

export const PROFILE_URL = 'https://www.moltbook.com/u/rustybollocks';
export const FIRECRAWL_SCRAPE_URL = 'https://api.firecrawl.dev/v2/scrape';
export const REQUEST_TIMEOUT_MS = 60_000;
export const MAX_CAPTURE_CHARS = 60_000;

const POSTS_CAPTURE = String.raw`(() => "__RUSTY_POSTS_VIEW__" + (document.body?.innerText ?? ""))()`;
const COMMENTS_CLICK = String.raw`(() => {
  const candidates = Array.from(document.querySelectorAll('button,[role="tab"],a,[data-state]'));
  const target = candidates.find((element) => /^Comments(?:\s*\(\d+\))?$/i.test((element.innerText || element.textContent || '').trim()));
  if (!target) return "__RUSTY_COMMENTS_CLICK__" + JSON.stringify({ clicked: false, reason: "Comments tab control not found" });
  target.click();
  return "__RUSTY_COMMENTS_CLICK__" + JSON.stringify({ clicked: true, label: (target.innerText || target.textContent || '').trim() });
})()`;
const COMMENTS_CAPTURE = String.raw`(() => "__RUSTY_COMMENTS_VIEW__" + (document.body?.innerText ?? ""))()`;
const POSTS_DOM_CAPTURE = String.raw`(() => {
  const safeHref = (value) => {
    try {
      const url = new URL(value, location.href);
      if (url.origin !== location.origin) return null;
      const hash = /^#(?:comment|post)[-_]?[A-Za-z0-9_-]{6,}$/i.test(url.hash) ? url.hash : '';
      return url.origin + url.pathname + hash;
    } catch { return null; }
  };
  const items = Array.from(document.querySelectorAll('[data-post-id],[data-comment-id]')).map(element => ({
    id: element.getAttribute('data-post-id') || element.getAttribute('data-comment-id'),
    idAttribute: element.hasAttribute('data-post-id') ? 'data-post-id' : 'data-comment-id',
    text: (element.innerText || element.textContent || '').trim().slice(0, 1200),
    links: Array.from(element.querySelectorAll('a[href]')).map(link => safeHref(link.href)).filter(Boolean).slice(0, 6)
  })).filter(item => item.id && item.text).slice(0, 30);
  const links = Array.from(document.querySelectorAll('a[href]')).map(anchor => ({
    href: safeHref(anchor.href),
    text: (anchor.innerText || anchor.textContent || '').trim().slice(0, 180)
  })).filter(link => link.href && /\/(?:posts?|comments?|threads?|p)\//i.test(new URL(link.href, location.href).pathname)).slice(0, 60);
  return "__RUSTY_POSTS_DOM__" + JSON.stringify({ items, links });
})()`;
const COMMENTS_DOM_CAPTURE = String.raw`(() => {
  const safeHref = (value) => {
    try {
      const url = new URL(value, location.href);
      if (url.origin !== location.origin) return null;
      const hash = /^#(?:comment|post)[-_]?[A-Za-z0-9_-]{6,}$/i.test(url.hash) ? url.hash : '';
      return url.origin + url.pathname + hash;
    } catch { return null; }
  };
  const items = Array.from(document.querySelectorAll('[data-post-id],[data-comment-id]')).map(element => ({
    id: element.getAttribute('data-comment-id') || element.getAttribute('data-post-id'),
    idAttribute: element.hasAttribute('data-comment-id') ? 'data-comment-id' : 'data-post-id',
    text: (element.innerText || element.textContent || '').trim().slice(0, 1200),
    links: Array.from(element.querySelectorAll('a[href]')).map(link => safeHref(link.href)).filter(Boolean).slice(0, 6)
  })).filter(item => item.id && item.text).slice(0, 30);
  const links = Array.from(document.querySelectorAll('a[href]')).map(anchor => ({
    href: safeHref(anchor.href),
    text: (anchor.innerText || anchor.textContent || '').trim().slice(0, 180)
  })).filter(link => link.href && /\/(?:posts?|comments?|threads?|p)\//i.test(new URL(link.href, location.href).pathname)).slice(0, 60);
  return "__RUSTY_COMMENTS_DOM__" + JSON.stringify({ items, links });
})()`;

export function buildScrapeRequest() {
  return {
    url: PROFILE_URL,
    formats: ['markdown'],
    onlyMainContent: false,
    waitFor: 3000,
    timeout: REQUEST_TIMEOUT_MS,
    actions: [
      { type: 'executeJavascript', script: POSTS_CAPTURE },
      { type: 'executeJavascript', script: POSTS_DOM_CAPTURE },
      { type: 'executeJavascript', script: COMMENTS_CLICK },
      { type: 'wait', milliseconds: 1200 },
      { type: 'executeJavascript', script: COMMENTS_CAPTURE },
      { type: 'executeJavascript', script: COMMENTS_DOM_CAPTURE }
    ]
  };
}

function stringsIn(value, output = []) {
  if (typeof value === 'string') output.push(value);
  else if (Array.isArray(value)) for (const entry of value) stringsIn(entry, output);
  else if (value && typeof value === 'object') {
    for (const entry of Object.values(value)) stringsIn(entry, output);
  }
  return output;
}

function captureAfterMarker(values, marker) {
  const match = values.find(value => value.includes(marker));
  if (!match) return null;
  return match.slice(match.indexOf(marker) + marker.length).slice(0, MAX_CAPTURE_CHARS).trim();
}

function countLabel(text, label) {
  const match = text.match(new RegExp(label + String.raw`\s*\(\s*(\d+)\s*\)`, 'i'));
  return match ? Number(match[1]) : null;
}

function safePublicHref(value) {
  try {
    const url = new URL(value, PROFILE_URL);
    if (url.origin !== new URL(PROFILE_URL).origin) return null;
    const hash = /^#(?:comment|post)[-_]?[A-Za-z0-9_-]{6,}$/i.test(url.hash) ? url.hash : '';
    return url.origin + url.pathname + hash;
  } catch {
    return null;
  }
}

function parseDomCapture(values, marker) {
  const captured = captureAfterMarker(values, marker);
  if (!captured) return null;
  try {
    const value = JSON.parse(captured);
    const items = Array.isArray(value.items) ? value.items.slice(0, 30).map(item => ({
      id: typeof item?.id === 'string' && /^[A-Za-z0-9_-]{6,120}$/u.test(item.id) ? item.id : null,
      idAttribute: ['data-post-id', 'data-comment-id'].includes(item?.idAttribute) ? item.idAttribute : null,
      text: typeof item?.text === 'string' ? item.text.slice(0, 1200) : '',
      links: Array.isArray(item?.links) ? item.links.map(safePublicHref).filter(Boolean).slice(0, 6) : []
    })).filter(item => item.id && item.text) : [];
    const links = Array.isArray(value.links) ? value.links.slice(0, 60).map(link => ({
      href: safePublicHref(link?.href),
      text: typeof link?.text === 'string' ? link.text.slice(0, 180) : ''
    })).filter(link => link.href) : [];
    return { items, links };
  } catch {
    return null;
  }
}

function matchingDomItem(domEvidence, title, body) {
  const needle = typeof body === 'string' ? body.slice(0, Math.min(80, body.length)) : '';
  const matches = domEvidence?.items?.filter(item =>
    typeof item.text === 'string' && item.text.includes(title) && (!needle || item.text.includes(needle))
  ) ?? [];
  return matches.length === 1 ? matches[0] : null;
}

function matchingPermalink(domEvidence, title) {
  const matches = domEvidence?.links?.filter(link =>
    typeof link.text === 'string' && (link.text === title || link.text.includes(title))
  ) ?? [];
  const uniqueHrefs = [...new Set(matches.map(link => link.href).filter(Boolean))];
  return uniqueHrefs.length === 1 ? uniqueHrefs[0] : null;
}

export function parseCommentItems(text, domEvidence = null) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const starts = lines.map((line, index) => /^↩\s*replied to$/iu.test(line) ? index : -1).filter(index => index >= 0);
  return starts.map((start, index) => {
    const end = starts[index + 1] ?? lines.length;
    const block = lines.slice(start, end);
    const arrow = block.indexOf('⬆');
    const bodyEnd = arrow >= 0 ? arrow : block.length;
    const inIndex = block.findIndex((line, lineIndex) => lineIndex > 1 && line === 'in');
    const title = block[1] ?? null;
    const submolt = inIndex >= 0 ? block[inIndex + 1] ?? null : null;
    const commentText = (inIndex >= 0 ? block.slice(inIndex + 2, bodyEnd) : block.slice(2, bodyEnd)).join(' ').trim();
    if (!title || !commentText) return null;
    const tail = arrow >= 0 ? block.slice(arrow + 1) : [];
    const ageLabel = tail.find(line => /^\d+(?:s|m|h|d) ago$/iu.test(line) || /^\d+\s+(?:seconds?|minutes?|hours?|days?) ago$/iu.test(line)) ?? null;
    const verifiedLabelText = tail.find(line => /\bVerified\b/iu.test(line)) ?? null;
    const domItem = matchingDomItem(domEvidence, title, commentText);
    return {
      kind: 'comment',
      domId: domItem?.id ?? null,
      domIdAttribute: domItem?.idAttribute ?? null,
      permalink: domItem?.links?.[0] ?? matchingPermalink(domEvidence, title) ?? null,
      threadTitle: title,
      submolt,
      commentText,
      textSha256: createHash('sha256').update(commentText).digest('hex'),
      ageLabel,
      verifiedLabelVisible: Boolean(verifiedLabelText),
      verifiedLabelText,
      attribution: 'requires_matching_heartbeat_record'
    };
  }).filter(Boolean);
}

export function parsePostItems(text, domEvidence = null) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const starts = lines.map((line, index) => /^m\/[^\s·]+\s*·\s*.+/u.test(line) ? index : -1).filter(index => index >= 0);
  return starts.map((start, index) => {
    const end = starts[index + 1] ?? lines.length;
    const block = lines.slice(start, end);
    const arrow = block.indexOf('⬆');
    const bodyEnd = arrow >= 0 ? arrow : block.length;
    const header = block[0] ?? '';
    const title = block[1] ?? null;
    const body = block.slice(2, bodyEnd).join(' ').trim();
    if (!title) return null;
    const domItem = matchingDomItem(domEvidence, title, body);
    const verifiedLabelText = header.match(/(?:✅|✓)?\s*Verified\b/iu)?.[0]?.trim() ?? null;
    return {
      kind: 'post',
      domId: domItem?.id ?? null,
      domIdAttribute: domItem?.idAttribute ?? null,
      permalink: domItem?.links?.[0] ?? matchingPermalink(domEvidence, title) ?? null,
      submolt: header.split('·')[0].trim(),
      dateLabel: header.split('·').slice(1).join('·').replace(/(?:✅|✓)?\s*Verified\b/iu, '').trim(),
      title,
      body,
      textSha256: createHash('sha256').update(title + '\n' + body).digest('hex'),
      verifiedLabelVisible: Boolean(verifiedLabelText),
      verifiedLabelText,
      attribution: 'requires_matching_heartbeat_record'
    };
  }).filter(Boolean);
}

function summarizeView(text, kind, domEvidence = null) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const items = kind === 'comments'
    ? parseCommentItems(text, domEvidence)
    : parsePostItems(text, domEvidence);
  return {
    characterCount: text.length,
    sha256: createHash('sha256').update(text).digest('hex'),
    verifiedLabelCount: (text.match(/\bVerified\b/g) ?? []).length,
    itemCount: items.length,
    items,
    domEvidence: {
      itemNodesObserved: domEvidence?.items?.length ?? 0,
      linksObserved: domEvidence?.links?.length ?? 0
    },
    visibleLines: lines.slice(0, 160)
  };
}

export function buildObservation(payload, observedAt = new Date().toISOString()) {
  if (!payload || payload.success !== true) {
    const message = payload?.error?.message ?? payload?.error ?? payload?.message ?? 'Firecrawl did not confirm a successful scrape.';
    throw new Error('FIRECRAWL_SCRAPE_FAILED: ' + String(message).slice(0, 300));
  }
  const actionReturns = payload?.actions?.javascriptReturns
    ?? payload?.data?.actions?.javascriptReturns
    ?? payload?.data?.actions?.javascript_returns;
  const values = stringsIn(actionReturns);
  const postsText = captureAfterMarker(values, '__RUSTY_POSTS_VIEW__');
  const clickText = captureAfterMarker(values, '__RUSTY_COMMENTS_CLICK__');
  const commentsText = captureAfterMarker(values, '__RUSTY_COMMENTS_VIEW__');
  const postsDom = parseDomCapture(values, '__RUSTY_POSTS_DOM__');
  const commentsDom = parseDomCapture(values, '__RUSTY_COMMENTS_DOM__');
  if (!postsText || !clickText || !commentsText) {
    throw new Error('FIRECRAWL_CAPTURE_INCOMPLETE: Firecrawl did not return both rendered tabs and the tab-click result.');
  }
  let click;
  try { click = JSON.parse(clickText); }
  catch { throw new Error('FIRECRAWL_COMMENTS_TAB_RESULT_INVALID: Could not read the Comments-tab interaction result.'); }
  if (click.clicked !== true) {
    throw new Error('FIRECRAWL_COMMENTS_TAB_NOT_OPENED: ' + String(click.reason ?? 'Comments tab was not confirmed open.'));
  }
  const postCount = countLabel(postsText, 'Posts');
  const commentCount = countLabel(commentsText, 'Comments');
  return {
    schemaVersion: 2,
    source: 'firecrawl_rendered_public_profile',
    observedAt,
    profileUrl: PROFILE_URL,
    result: 'PASS',
    interpretation: 'Rendered public profile views were captured. This confirms what the public page displayed at observation time; it does not prove which heartbeat caused an item.',
    profile: {
      postsCount: postCount,
      commentsCount: commentCount
    },
    postsView: summarizeView(postsText, 'posts', postsDom),
    commentsView: summarizeView(commentsText, 'comments', commentsDom),
    firecrawl: {
      scrapeId: payload.id ?? payload.metadata?.scrapeId ?? null,
      creditsUsed: payload.metadata?.creditsUsed ?? payload.creditsUsed ?? payload.creditsCost ?? null,
      httpStatus: payload.metadata?.statusCode ?? null
    }
  };
}

export async function runRenderedViewWatchdog({
  apiKey = process.env.FIRECRAWL_API_KEY,
  fetchImpl = globalThis.fetch,
  now = new Date()
} = {}) {
  if (!apiKey) throw new Error('FIRECRAWL_API_KEY_MISSING: Add the repository Actions secret before running the rendered-view observer.');
  if (typeof fetchImpl !== 'function') throw new Error('FETCH_UNAVAILABLE: This Node runtime does not provide fetch.');
  const response = await fetchImpl(FIRECRAWL_SCRAPE_URL, {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + apiKey,
      'content-type': 'application/json',
      accept: 'application/json'
    },
    body: JSON.stringify(buildScrapeRequest()),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error('FIRECRAWL_HTTP_' + response.status + ': ' + body.slice(0, 300));
  }
  const payload = await response.json();
  return buildObservation(payload, new Date(now).toISOString());
}

export function writeObservation(observation, outputPath = 'state/rendered-view.json') {
  mkdirSync('state', { recursive: true });
  writeFileSync(outputPath, JSON.stringify(observation, null, 2) + '\n', { mode: 0o600 });
  return outputPath;
}

if (import.meta.url === new URL(process.argv[1] ?? '', 'file:').href) {
  try {
    const observation = await runRenderedViewWatchdog();
    const path = writeObservation(observation);
    const summary = [
      '## Rusty rendered public-view readback',
      '',
      '- Result: PASS',
      '- Observed: ' + observation.observedAt,
      '- Posts tab count: ' + (observation.profile.postsCount ?? 'NOT AVAILABLE'),
      '- Comments tab count: ' + (observation.profile.commentsCount ?? 'NOT AVAILABLE'),
      '- Verified labels visible — Posts: ' + observation.postsView.verifiedLabelCount,
      '- Verified labels visible — Comments: ' + observation.commentsView.verifiedLabelCount,
      '- Post items parsed: ' + observation.postsView.items.length,
      '- Post items with a visible Verified label: ' + observation.postsView.items.filter(item => item.verifiedLabelVisible).length,
      '- Post items with a public ID: ' + observation.postsView.items.filter(item => item.domId).length,
      '- Comment items parsed: ' + observation.commentsView.items.length,
      '- Comment items with a visible Verified label: ' + observation.commentsView.items.filter(item => item.verifiedLabelVisible).length,
      '- Comment items with a public ID: ' + observation.commentsView.items.filter(item => item.domId).length,
      '- Firecrawl credits used: ' + (observation.firecrawl.creditsUsed ?? 'NOT REPORTED'),
      '- Evidence: ' + path,
      '',
      'This is rendered-page evidence only; heartbeat attribution requires separate timestamp reconciliation.'
    ].join('\n');
    if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n', { flag: 'a' });
    process.stdout.write(summary + '\n');
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + '\n');
    process.exitCode = 1;
  }
}

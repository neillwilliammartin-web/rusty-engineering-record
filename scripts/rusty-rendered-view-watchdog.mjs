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

const ITEM_EVIDENCE_CAPTURE = String.raw`(() => {
  const marker = "__RUSTY_ITEM_MARKER__";
  const candidates = Array.from(document.querySelectorAll('a[href]'));
  const contentLinks = candidates.filter((anchor) => {
    try {
      const url = new URL(anchor.getAttribute('href') || '', location.href);
      if (url.origin !== location.origin) return false;
      return /\/(?:posts?|comments?|threads?|p)\/[A-Za-z0-9_-]{6,}(?:\/|$)/i.test(url.pathname) ||
        /[?&](?:post|comment|thread)(?:_id)?=/i.test(url.search) ||
        /#(?:comment|post)[-_]?[A-Za-z0-9_-]{6,}/i.test(url.hash);
    } catch { return false; }
  });
  const items = contentLinks.slice(0, 120).map((anchor) => {
    let url;
    try { url = new URL(anchor.getAttribute('href') || '', location.href); }
    catch { return null; }
    const pathMatch = url.pathname.match(/\/(?:posts?|comments?|threads?|p)\/([A-Za-z0-9_-]{6,})(?:\/|$)/i);
    const hashMatch = url.hash.match(/#(?:comment|post)[-_]?([A-Za-z0-9_-]{6,})/i);
    const queryId = url.searchParams.get('post_id') || url.searchParams.get('comment_id') || url.searchParams.get('id');
    const stableId = pathMatch?.[1] || hashMatch?.[1] || (queryId && /^[A-Za-z0-9_-]{6,}$/u.test(queryId) ? queryId : null);
    let node = anchor;
    let chosen = null;
    let fallback = null;
    for (let depth = 0; depth <= 7 && node; depth += 1, node = node.parentElement) {
      const text = String(node.innerText || node.textContent || '').replace(/\s+/gu, ' ').trim();
      const tooBroad = text.length > 2400 ||
        (/Posts\s*\(\s*\d+\s*\)/i.test(text) && /Comments\s*\(\s*\d+\s*\)/i.test(text)) ||
        (text.match(/↩ replied to/g) || []).length > 1;
      if (text.length < 24 || tooBroad) continue;
      const boundary = node.matches?.('article,[role="article"],[data-post-id],[data-comment-id],[data-testid*="post"],[data-testid*="comment"]') === true;
      const candidate = {
        text, depth, boundary,
        tag: String(node.tagName || '').toLowerCase(),
        role: node.getAttribute?.('role') || null,
        testId: node.getAttribute?.('data-testid') || null
      };
      if (!fallback) fallback = candidate;
      if (boundary) { chosen = candidate; break; }
    }
    chosen ??= fallback;
    const cardText = chosen?.text || '';
    const kind = /\/comments?\//i.test(url.pathname) ? 'comment'
      : /\/threads?\//i.test(url.pathname) ? 'thread' : 'post';
    return {
      kind,
      stableId,
      href: url.origin + url.pathname + (/^#(?:comment|post)[-_]?[A-Za-z0-9_-]{6,}$/i.test(url.hash) ? url.hash : ''),
      title: String(anchor.innerText || anchor.textContent || '').replace(/\s+/gu, ' ').trim().slice(0, 240),
      verifiedLabelPresent: chosen?.boundary ? /\bVerified\b/u.test(cardText) : null,
      containerBoundary: chosen?.boundary === true,
      containerTag: chosen?.tag ?? null,
      containerRole: chosen?.role ?? null,
      containerTestId: chosen?.testId ?? null,
      containerDepth: chosen?.depth ?? null,
      cardText: cardText.slice(0, 1200)
    };
  }).filter(Boolean);
  return marker + JSON.stringify({ linkCount: candidates.length, contentLinkCount: contentLinks.length, items });
})()`;

function parseItemEvidence(values, marker) {
  const raw = captureAfterMarker(values, marker);
  if (!raw) return null;
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error('FIRECRAWL_ITEM_EVIDENCE_INVALID: Could not parse rendered item evidence.'); }
  if (!parsed || !Array.isArray(parsed.items) ||
      !Number.isSafeInteger(parsed.linkCount) || !Number.isSafeInteger(parsed.contentLinkCount)) {
    throw new Error('FIRECRAWL_ITEM_EVIDENCE_INVALID: Rendered item evidence has an unexpected shape.');
  }
  return {
    linkCount: Math.max(0, parsed.linkCount),
    contentLinkCount: Math.max(0, parsed.contentLinkCount),
    items: parsed.items.slice(0, 120).map((item) => ({
      kind: ['post', 'comment', 'thread'].includes(item?.kind) ? item.kind : 'unknown',
      stableId: typeof item?.stableId === 'string' && /^[A-Za-z0-9_-]{6,120}$/u.test(item.stableId) ? item.stableId : null,
      href: typeof item?.href === 'string' && /^https:\/\/(?:www\.)?moltbook\.com\/[^\s]{0,500}$/u.test(item.href) ? item.href : null,
      title: typeof item?.title === 'string' ? item.title.slice(0, 240) : '',
      verifiedLabelPresent: item?.containerBoundary === true && typeof item?.verifiedLabelPresent === 'boolean' ? item.verifiedLabelPresent : null,
      containerBoundary: item?.containerBoundary === true,
      containerTag: typeof item?.containerTag === 'string' ? item.containerTag.slice(0, 32) : null,
      containerRole: typeof item?.containerRole === 'string' ? item.containerRole.slice(0, 32) : null,
      containerTestId: typeof item?.containerTestId === 'string' ? item.containerTestId.slice(0, 80) : null,
      containerDepth: Number.isSafeInteger(item?.containerDepth) ? item.containerDepth : null,
      cardText: typeof item?.cardText === 'string' ? item.cardText.slice(0, 1200) : ''
    }))
  };
}

export function buildScrapeRequest() {
  return {
    url: PROFILE_URL,
    formats: ['markdown'],
    onlyMainContent: false,
    waitFor: 3000,
    timeout: REQUEST_TIMEOUT_MS,
    actions: [
      { type: 'executeJavascript', script: POSTS_CAPTURE },
      { type: 'executeJavascript', script: ITEM_EVIDENCE_CAPTURE.replace('__RUSTY_ITEM_MARKER__', '__RUSTY_POST_ITEMS__') },
      { type: 'executeJavascript', script: COMMENTS_CLICK },
      { type: 'wait', milliseconds: 1200 },
      { type: 'executeJavascript', script: COMMENTS_CAPTURE },
      { type: 'executeJavascript', script: ITEM_EVIDENCE_CAPTURE.replace('__RUSTY_ITEM_MARKER__', '__RUSTY_COMMENT_ITEMS__') }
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

function summarizeView(text) {
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  return {
    characterCount: text.length,
    sha256: createHash('sha256').update(text).digest('hex'),
    verifiedLabelCount: (text.match(/\bVerified\b/g) ?? []).length,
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
  const postsItemEvidence = parseItemEvidence(values, '__RUSTY_POST_ITEMS__');
  const commentsItemEvidence = parseItemEvidence(values, '__RUSTY_COMMENT_ITEMS__');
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
    postsView: summarizeView(postsText),
    commentsView: summarizeView(commentsText),
    itemEvidence: {
      status: postsItemEvidence && commentsItemEvidence ? 'CAPTURED' : 'NOT AVAILABLE',
      posts: postsItemEvidence,
      comments: commentsItemEvidence,
      interpretation: 'A badge is associated only when it appears in a bounded ancestor card for a same-site content link. Missing IDs or card boundaries remain unverified; this does not by itself prove heartbeat attribution.'
    },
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
    const stableItems = (tab) => tab?.items?.filter(item => item.stableId) ?? [];
    const verifiedStableItems = (tab) => stableItems(tab).filter(item => item.verifiedLabelPresent === true);
    const summary = [
      '## Rusty rendered public-view readback',
      '',
      '- Result: PASS',
      '- Observed: ' + observation.observedAt,
      '- Posts tab count: ' + (observation.profile.postsCount ?? 'NOT AVAILABLE'),
      '- Comments tab count: ' + (observation.profile.commentsCount ?? 'NOT AVAILABLE'),
      '- Verified labels visible — Posts: ' + observation.postsView.verifiedLabelCount,
      '- Verified labels visible — Comments: ' + observation.commentsView.verifiedLabelCount,
      '- Item evidence status: ' + observation.itemEvidence.status,
      '- Stable item IDs captured — Posts: ' + stableItems(observation.itemEvidence.posts).length + '; Comments: ' + stableItems(observation.itemEvidence.comments).length,
      '- Verified identified cards — Posts: ' + verifiedStableItems(observation.itemEvidence.posts).length + '; Comments: ' + verifiedStableItems(observation.itemEvidence.comments).length,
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

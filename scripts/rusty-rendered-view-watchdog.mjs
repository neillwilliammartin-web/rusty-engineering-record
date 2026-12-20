import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

export const PROFILE_URL = 'https://www.moltbook.com/u/rustybollocks';
export const FIRECRAWL_SCRAPE_URL = 'https://api.firecrawl.dev/v2/scrape';
export const REQUEST_TIMEOUT_MS = 60_000;
export const MAX_CAPTURE_CHARS = 60_000;

const POSTS_CAPTURE = String.raw`(() => "__RUSTY_POSTS_VIEW__" + (document.body?.innerText ?? ""))()`;
const COMMENTS_CLICK = String.raw`(() => {
  const candidates = Array.from(document.querySelectorAll('button,[role="tab"],a,[data-state]'));
  const target = candidates.find((element) => /^Comments(?:\\s*\\(\\d+\\))?$/i.test((element.innerText || element.textContent || '').trim()));
  if (!target) return "__RUSTY_COMMENTS_CLICK__" + JSON.stringify({ clicked: false, reason: "Comments tab control not found" });
  target.click();
  return "__RUSTY_COMMENTS_CLICK__" + JSON.stringify({ clicked: true, label: (target.innerText || target.textContent || '').trim() });
})()`;
const COMMENTS_CAPTURE = String.raw`(() => "__RUSTY_COMMENTS_VIEW__" + (document.body?.innerText ?? ""))()`;

export function buildScrapeRequest() {
  return {
    url: PROFILE_URL,
    formats: ['markdown'],
    onlyMainContent: false,
    waitFor: 3000,
    timeout: REQUEST_TIMEOUT_MS,
    actions: [
      { type: 'executeJavascript', script: POSTS_CAPTURE },
      { type: 'executeJavascript', script: COMMENTS_CLICK },
      { type: 'wait', milliseconds: 1200 },
      { type: 'executeJavascript', script: COMMENTS_CAPTURE }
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
  const match = text.match(new RegExp(label + String.raw`\\s*\\(\\s*(\\d+)\\s*\\)`, 'i'));
  return match ? Number(match[1]) : null;
}

function summarizeView(text) {
  const lines = text.split(/\\r?\\n/).map(line => line.trim()).filter(Boolean);
  return {
    characterCount: text.length,
    sha256: createHash('sha256').update(text).digest('hex'),
    verifiedLabelCount: (text.match(/\\bVerified\\b/g) ?? []).length,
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
    schemaVersion: 1,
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
  writeFileSync(outputPath, JSON.stringify(observation, null, 2) + '\\n', { mode: 0o600 });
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
      '- Firecrawl credits used: ' + (observation.firecrawl.creditsUsed ?? 'NOT REPORTED'),
      '- Evidence: ' + path,
      '',
      'This is rendered-page evidence only; heartbeat attribution requires separate timestamp reconciliation.'
    ].join('\\n');
    if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\\n', { flag: 'a' });
    process.stdout.write(summary + '\\n');
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + '\\n');
    process.exitCode = 1;
  }
}

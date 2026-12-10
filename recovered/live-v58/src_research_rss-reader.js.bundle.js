function decodeXml(value) {
  return String(value ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gu, "$1").replace(/&amp;/gu, "&").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">").replace(/&quot;/gu, '"').replace(/&apos;/gu, "'").replace(/&#(\d+);/gu, (_, code) => String.fromCodePoint(Math.min(1114111, Number(code)))).replace(/&#x([0-9a-f]+);/giu, (_, code) => String.fromCodePoint(Math.min(1114111, parseInt(code, 16))));
}
__name(decodeXml, "decodeXml");
function field(block, name) {
  const match = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + "\\s*>", "iu"));
  return match ? decodeXml(match[1]).replace(/<[^>]+>/gu, " ").replace(/\s+/gu, " ").trim() : "";
}
__name(field, "field");
function safeFeedUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError("RSS feed URL is invalid");
  }
  if (url.protocol !== "https:" || !url.hostname || url.username || url.password || url.port && url.port !== "443" || url.hostname === "localhost" || url.hostname.endsWith(".localhost") || url.hostname.endsWith(".local") || url.hostname.endsWith(".internal") || url.hostname.startsWith("[") || /^\d{1,3}(?:\.\d{1,3}){3}$/u.test(url.hostname) || ["nip.io", "sslip.io", "localtest.me"].some((domain) => url.hostname === domain || url.hostname.endsWith("." + domain))) {
    throw new TypeError("RSS feeds must use a public HTTPS hostname");
  }
  return url;
}
__name(safeFeedUrl, "safeFeedUrl");
function parseRssXml(xml, { maxItems = 50 } = {}) {
  if (typeof xml !== "string" || xml.length > 512e3) throw new TypeError("RSS document is missing or too large");
  if (/<!DOCTYPE|<!ENTITY/iu.test(xml)) throw new Error("RSS document contains a forbidden declaration");
  const blocks = [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1\s*>/giu)];
  const output = [];
  for (const match of blocks.slice(0, Math.max(0, Math.min(100, maxItems)))) {
    const block = match[2];
    const title = field(block, "title");
    const summary = field(block, "description") || field(block, "summary") || field(block, "content");
    const publishedAt = field(block, "pubDate") || field(block, "published") || field(block, "updated");
    const guid = field(block, "guid") || field(block, "id");
    const linkTag = block.match(/<link\b([^>]*)>([\s\S]*?)<\/link\s*>|<link\b([^>]*)\/?\s*>/iu);
    const href = linkTag?.[1]?.match(/href=["']([^"']+)["']/iu)?.[1] || linkTag?.[3]?.match(/href=["']([^"']+)["']/iu)?.[1];
    const linkText = decodeXml((linkTag?.[2] ?? "").trim());
    const url = href || linkText || guid;
    if (!title || !url || !publishedAt || !Number.isFinite(Date.parse(publishedAt))) continue;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password) continue;
      output.push({ id: guid || parsed.toString(), title: title.slice(0, 240), url: parsed.toString(), publishedAt: new Date(publishedAt).toISOString(), summary: summary.slice(0, 2e3) });
    } catch {
    }
  }
  return output;
}
__name(parseRssXml, "parseRssXml");
var FEED_REDIRECT_ROOTS = Object.freeze([
  "arxiv.org",
  "huggingface.co",
  "openai.com",
  "cloudflare.com",
  "github.com",
  "technologyreview.com",
  "theverge.com",
  "bankofengland.co.uk",
  "federalreserve.gov",
  "sec.gov",
  "bbc.co.uk",
  "bbc.com",
  "npr.org",
  "pcgamer.com",
  "eater.com"
]);
var RSS_REDIRECT_STATUSES = /* @__PURE__ */ new Set([301, 302, 303, 307, 308]);
function feedRoot(hostname) {
  return FEED_REDIRECT_ROOTS.find((root) => hostname === root || hostname.endsWith("." + root)) ?? null;
}
__name(feedRoot, "feedRoot");
function mayFollowFeedRedirect(from, to) {
  if (from.hostname === to.hostname) return true;
  const fromRoot = feedRoot(from.hostname);
  return Boolean(fromRoot && fromRoot === feedRoot(to.hostname));
}
__name(mayFollowFeedRedirect, "mayFollowFeedRedirect");
async function fetchFeedResponse(fetchImpl, initialUrl, { timeoutMs, maxRedirects, maxBytes }) {
  let target = initialUrl;
  const signal = AbortSignal.timeout(timeoutMs);
  const headers = {
    accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
    // Some official feeds are very large. Ask for the newest bytes first;
    // servers that ignore Range are still bounded by readBoundedFeedText.
    range: `bytes=0-${maxBytes - 1}`
  };
  for (let redirects = 0; redirects <= maxRedirects; redirects += 1) {
    const response = await fetchImpl(target.toString(), {
      method: "GET",
      redirect: "manual",
      signal,
      headers
    });
    if (!RSS_REDIRECT_STATUSES.has(response?.status)) return response;
    const location = response.headers?.get?.("location");
    if (!location || redirects >= maxRedirects) throw new Error("RSS feed redirect limit was reached");
    let next;
    try {
      next = safeFeedUrl(new URL(location, target).toString());
    } catch {
      throw new Error("RSS feed redirected to an unsafe address");
    }
    if (!mayFollowFeedRedirect(target, next)) throw new Error("RSS feed redirected to an unapproved host");
    target = next;
  }
  throw new Error("RSS feed redirect limit was reached");
}
__name(fetchFeedResponse, "fetchFeedResponse");
async function readBoundedFeedText(response, maxBytes) {
  const reader = response?.body?.getReader?.();
  if (!reader) {
    const declared = Number(response?.headers?.get?.("content-length"));
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new Error("RSS feed cannot be safely streamed within the size limit");
    }
    const text5 = await response.text();
    const bytes = new TextEncoder().encode(text5);
    if (bytes.byteLength > maxBytes) throw new Error("RSS feed exceeds the size limit");
    return text5;
  }
  const chunks = [];
  let totalBytes = 0;
  try {
    while (totalBytes < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      const remaining = maxBytes - totalBytes;
      const chunk = value.byteLength > remaining ? value.subarray(0, remaining) : value;
      chunks.push(chunk);
      totalBytes += chunk.byteLength;
      if (totalBytes >= maxBytes) {
        try {
          await reader.cancel("RSS feed byte limit reached");
        } catch {
        }
        break;
      }
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
    }
  }
  const bounded = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bounded.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8").decode(bounded);
}
__name(readBoundedFeedText, "readBoundedFeedText");
function createRssFeedReader({
  fetchImpl = globalThis.fetch,
  timeoutMs = 8e3,
  maxBytes = 512e3,
  maxRedirects = 3
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetch implementation is required");
  if (!Number.isInteger(maxRedirects) || maxRedirects < 0 || maxRedirects > 5) {
    throw new TypeError("maxRedirects must be an integer from 0 to 5");
  }
  if (!Number.isInteger(maxBytes) || maxBytes < 1 || maxBytes > 512e3) {
    throw new TypeError("maxBytes must be an integer from 1 to 512000");
  }
  return async ({ url }) => {
    const target = safeFeedUrl(url);
    const response = await fetchFeedResponse(fetchImpl, target, { timeoutMs, maxRedirects, maxBytes });
    if (!response?.ok) throw new Error("RSS feed request failed");
    const body = await readBoundedFeedText(response, maxBytes);
    return parseRssXml(body);
  };
}
__name(createRssFeedReader, "createRssFeedReader");
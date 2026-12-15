// Curated public RSS sources. Merely importing this list does not fetch them.
export const DEFAULT_RESEARCH_FEEDS = Object.freeze([
  Object.freeze({ id: 'arxiv-cs-ai', name: 'arXiv — Artificial Intelligence', url: 'https://rss.arxiv.org/rss/cs.AI', lane: 'rusty_self', purpose: 'Research papers that may improve Rusty’s reasoning, agent design and reliability.', authority: 'research repository' }),
  Object.freeze({ id: 'huggingface-blog', name: 'Hugging Face Blog', url: 'https://huggingface.co/blog/feed.xml', lane: 'rusty_self', purpose: 'Open model, agent and developer-tool ecosystem updates.', authority: 'platform publisher' }),
  Object.freeze({ id: 'github-blog-rusty', name: 'GitHub Blog — Rusty research', url: 'https://blog.github.com/feed/', lane: 'rusty_self', purpose: 'Developer tools, software releases, agent workflows and engineering improvements.', authority: 'platform publisher' }),
  Object.freeze({ id: 'workers-sdk-releases', name: 'Cloudflare Workers SDK Releases', url: 'https://github.com/cloudflare/workers-sdk/releases.atom', lane: 'rusty_self', purpose: 'New releases and fixes for the platform Rusty runs on.', authority: 'official project releases' }),
  Object.freeze({ id: 'technology-review-ai', name: 'MIT Technology Review — AI', url: 'https://www.technologyreview.com/feed/', lane: 'rusty_self', purpose: 'Independent reporting on practical AI developments, research and their real-world effects.', authority: 'technology journalism' }),
  Object.freeze({ id: 'the-verge-ai', name: 'The Verge — AI', url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml', lane: 'rusty_self', purpose: 'Current reporting on AI products, companies, research and public debate.', authority: 'technology journalism' }),
  Object.freeze({ id: 'openai-news', name: 'OpenAI News', url: 'https://openai.com/news/rss.xml', lane: 'owner_factory', purpose: 'AI product, research and capability announcements relevant to the commercial factory.', authority: 'official provider' }),
  Object.freeze({ id: 'cloudflare-changelog', name: 'Cloudflare Changelog', url: 'https://developers.cloudflare.com/changelog/rss/index.xml', lane: 'owner_factory', purpose: 'Changes to Workers, D1, AI and developer platform services.', authority: 'official provider' }),
  Object.freeze({ id: 'bank-of-england-news', name: 'Bank of England News', url: 'https://www.bankofengland.co.uk/rss/news', lane: 'owner_stocks_shares', purpose: 'UK monetary policy, financial stability and economic announcements.', authority: 'official central bank' }),
  Object.freeze({ id: 'federal-reserve-press', name: 'Federal Reserve Press Releases', url: 'https://www.federalreserve.gov/feeds/press_all.xml', lane: 'owner_stocks_shares', purpose: 'US interest-rate, banking and financial-system developments.', authority: 'official central bank' }),
  Object.freeze({ id: 'sec-press-releases', name: 'US SEC Press Releases', url: 'https://www.sec.gov/news/pressreleases.rss', lane: 'owner_stocks_shares', purpose: 'US securities regulation, company enforcement and investor-protection developments.', authority: 'official regulator' })
]);

export function createDefaultResearchSettings(overrides = {}) {
  return Object.freeze({ ...overrides, feeds: overrides.feeds ?? DEFAULT_RESEARCH_FEEDS });
}

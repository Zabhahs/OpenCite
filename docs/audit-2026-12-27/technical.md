# citation.today: technical SEO, crawlability and indexing

Quick-to-full technical pass, evidence tier A (source read, live fetch, one rendered-DOM read, search tool). Fetched 2026-12-28 UTC. Read-only.

## Score: SEO (technical) 4/10, Needs work

Takeaway: nothing blocks crawling, but there is almost nothing to index: one JavaScript-only app page, five boilerplate or legal pages and one developer doc.

## Answers in brief

1. Without JavaScript `/` returns a title, description, Open Graph tags, JSON-LD, a "Skip to main content" link and an empty `<div id="root">`. No heading, no body text, no crawlable internal link. Googlebot and GPTBot user agents get byte-identical 3,403-byte HTML.
2. The SPA has one real URL, `/`. Plans, Developers, Settings, Library and History are React state (`activePanel`, src/App.jsx:61), not URLs. `#developers` (src/App.jsx:120) and `#/admin/console` (src/App.jsx:75) are fragments, which search engines do not index separately. Search results have no URL (`?q=` returns the same shell and the app does not read `q`, src/App.jsx:107-118).
3. Indexable URLs that exist: `/`, `/docs/`, `/docs/licensing.html`, four legal pages. Seven in total.

## Findings

| Signal | Finding | Status | Evidence |
|---|---|---|---|
| Server-rendered content | Homepage body is empty without JS | Missing | https://citation.today/ raw: `<div id="root"></div>`; index.html:43-47 |
| Internal links in served HTML | The homepage has none to `/docs/` or legal pages; they exist only in the rendered footer | Missing | raw `/` has one `href="#root"`; src/components/Layout.jsx:258-263 |
| Page inventory | No content pages (no about, per-source, how-to-cite or pricing URL) | Missing | public/ holds only docs/ and legal/; `/about`, `/pricing` serve the app shell |
| Rendered headings and text | After JS: one H1 "OpenCITE" (brand only), two footer H3s, about 430 words, mostly source-tile labels | Needs attention | rendered DOM of `/`; src/components/Layout.jsx:188 |
| Unknown URLs | Soft 404: HTTP 200 with the app shell, including missing assets | Needs attention | `/about`, `/pricing`, `/about/`, `/index.html`, `/assets/nope.js`, `/.well-known/security.txt` all 200, 3,403 bytes; vercel.json:21-24. Mitigation: canonical on the shell points to `/` |
| Real 404s | Only under `/docs/`, `/legal/` | Good | `/docs/nope` 404, `/legal/` 404 (plain text, no links) |
| Duplicate host | opencite.space serves the whole site with 200, no redirect | Needs attention | `https://opencite.space/`, `/docs/`, `/llms.txt`, `/legal/terms.html` all 200 with identical byte counts; api/_shared/auth.js:14. `/` carries a canonical to citation.today; docs and legal carry none. Flagged 2026-09-04 (docs/audit-2026-09-04/REPORT.md:803), still open |
| http to https | 308 | Good | `http://citation.today/` to `https://citation.today/` |
| www to apex | Works (the lead's timeout did not reproduce) but uses temporary 307, and http://www takes two hops | Needs attention | `https://www.citation.today/` 307 to apex; `http://www.` 308 to `https://www.` then 307 |
| Trailing slash and variants | Duplicates answer 200 | Needs attention | `/docs` and `/docs/` both 200 (12,218 bytes); `/legal/terms.html/` 200; `/legal/terms` 404 |
| Canonical | Only `/` has one | Needs attention | index.html:11; none in public/docs/*.html or public/legal/*.html |
| noindex / X-Robots-Tag | None anywhere | Good | response headers of every fetched URL; no `noindex` in index.html or public/ |
| robots.txt | Served as source, text/plain, allows all including GPTBot, ClaudeBot, PerplexityBot, Google-Extended, points to the sitemap | Good | https://citation.today/robots.txt; public/robots.txt |
| Sitemap format | Valid, application/xml, matches source, all 6 URLs 200 | Good | https://citation.today/sitemap.xml |
| Sitemap coverage | 4 of 6 entries are legal pages; `/docs/licensing.html` missing; no `lastmod` | Needs attention | public/sitemap.xml |
| `/` title | 71 characters, may truncate | Needs attention | index.html:8 |
| `/` description | 204 characters, will truncate | Needs attention | index.html:9 |
| Other titles/descriptions | `/docs/` title "OpenCITE API" (12), description 174. licensing 27/96, terms 25/78, privacy 23/66, refunds 22/60, contact 16/60. All unique | Needs attention (docs title only) | public/docs/index.html:6 |
| H1 on static pages | One each, `/docs/` = "Verifiable scholarly evidence for agents" | Good | public/docs/index.html:29 |
| OG/Twitter image | 512x512 square app icon (47,745 bytes, 200) with `twitter:card=summary`; only a small thumbnail share card, no 1200x630 image | Needs attention | index.html:17-18; PNG header 512x512 |
| OG/Twitter on docs and legal | Absent | Missing | public/docs/*.html, public/legal/*.html |
| JSON-LD on `/` | Parses; `WebApplication` is a fair type. But an offer says "Web search — free and unlimited" while the free tier is 10 searches a day | Needs attention (false claim) | index.html:40; api/_shared/plans.js:36 `FREE_WEB_DAILY_SEARCHES = 10`; src/components/Panels.jsx:220 |
| JSON-LD elsewhere | None on docs or legal; no `Organization` with `logo`/`sameAs` anywhere | Missing | public/docs/index.html, public/legal/*.html |
| Viewport, lang, image alt | Present; 0 rendered images without alt | Good | index.html:2,5; rendered DOM |
| Search Console / Bing verification | No meta tag, no verification file, no apex TXT record | Missing (unconfirmed) | index.html, public/; dns.google TXT query for citation.today returns SOA only. Other verification methods cannot be ruled out from outside |
| Analytics | Vercel Web Analytics and Speed Insights are in the app and their scripts load | Good | src/App.jsx:2-3,545-546; `/_vercel/insights/script.js` 200. Not on `/docs/` or legal pages |
| Caching | Hashed JS bundle is revalidated on every visit | Needs attention | `/assets/index-BkzM5oHq.js`: `Cache-Control: public, max-age=0, must-revalidate`; same for output.css and images |
| Asset weight | JS 339,847 bytes, 105,278 transferred (brotli); CSS 33,013, 7,211 (brotli); plus Google Fonts (2 variable/mono families) and a third-party Ko-fi widget that pulls a further DM Sans request | Good to moderate | response headers; rendered resource list |

## Indexing (search-tool approximation, not Search Console; US only)

| Query | Result |
|---|---|
| `site:citation.today` | No citation.today URL (the tool may not honour `site:`) |
| `"citation.today"` | No citation.today URL |
| `OpenCITE citation search` | Not the site. neuromechanist/opencite (GitHub, PyPI, Zenodo), OpenCitations, and the project's GitHub repo |
| `"OpenCITE" citation.today meta-search open-access papers museums archives` | https://citation.today/ returned, last of 9 |

Reading: the homepage is known to at least one index, so this is not a total block. It does not surface for its own name. No other URL of the site appeared. Domain registered 2026-05-03 (RDAP), about 8 months old.

## Why traffic is zero (technical view)

There is no page that could rank for anything a searcher types. The one commercial URL is an app shell whose indexable promise rests on a title and description; its rendered text is a brand H1 and a list of database names; its results, plans and features have no URLs; the sitemap adds mostly legal text. On top of that the brand name is shared with a more established "opencite" project and sits next to "OpenCitations", so even branded queries go elsewhere. Crawl blocking is not the cause. Inbound links and demand are outside this piece and probably matter as much.

What would falsify this: Search Console showing `/` indexed with impressions on non-brand queries (then the problem is position or click-through, not inventory).

## Priority

| Pri | Action | Effort | Expected effect | Verify |
|---|---|---|---|---|
| Critical | Verify the domain in Google Search Console (DNS TXT on Vercel DNS) and Bing Webmaster Tools; submit the sitemap; inspect `/` and `/docs/` | 30 min, owner | Turns guesses into index status and real queries; Bing also feeds some AI search products | URL Inspection says "URL is on Google"; TXT record resolves |
| Critical | Publish crawlable static pages with their own URL, title and content (how it works/about, pricing, per-source or per-use pages such as verifying citations), linked from `/` | Days; content is the other agent's call | The only change that creates something to rank | `curl` shows the text; pages appear in sitemap and Search Console |
| High | Prerender the homepage hero, explanation and footer links into the served HTML (build-time prerender in Vite, or static markup inside `#root`) | 0.5-1 day | Non-rendering crawlers, including AI crawlers, get content and can follow links | `curl https://citation.today/` shows an H1 and `href="/docs/"` |
| High | Redirect opencite.space and www.opencite.space to citation.today (308) in Vercel Domains; first check OAuth callbacks that use it (api/_shared/auth.js:14) | 15 min | Ends a full-site duplicate | `curl -I https://opencite.space/docs/` returns 308 |
| Medium | Return real 404s: replace the catch-all (vercel.json:21-24) with rewrites only for real app paths (the app has none besides `/`), add a `404.html` | 1-2 h | No soft 404s | `curl -I /about` returns 404 |
| Medium | Add a 1200x630 og:image and `summary_large_image`; add canonical and OG tags to `/docs/` and licensing | 1-2 h | Better share previews, consolidated duplicates | view source; a card previewer |
| Quick win | Fix "free and unlimited" in JSON-LD (index.html:40) to the 10-a-day limit | 5 min | Structured data matches the product | validator.schema.org and view source |
| Quick win | Title to about 55-60 characters, description to about 155; docs title to something like "OpenCITE API: verify citations for AI agents" | 15 min | No truncation; docs page targets a topic | view source |
| Quick win | www redirect to 308 (Vercel Domains setting) | 5 min | Permanent consolidation | `curl -I https://www.citation.today/` |
| Quick win | Sitemap: add `/docs/licensing.html` and accurate `lastmod` | 10 min | Better discovery | fetch sitemap |
| Quick win | `Cache-Control: public, max-age=31536000, immutable` for `/assets/*` in vercel.json | 10 min | Faster repeat visits | response header |

## Not assessed

| Item | Tool |
|---|---|
| Core Web Vitals (LCP, INP, CLS) | PageSpeed Insights / CrUX; Vercel Speed Insights dashboard (installed) |
| Actual index coverage, impressions, queries, crawl errors | Google Search Console, Bing Webmaster Tools |
| Current traffic and referrers | Vercel Web Analytics dashboard (not queried in this pass) |
| Backlinks and referring domains | Ahrefs, Similarweb, or Search Console Links report |
| JSON-LD rich-result eligibility | Google Rich Results Test (not submitted) |
| Google's rendered view of `/` | Search Console URL Inspection |
| Full crawl | claude-seo crawler or Screaming Frog (not needed at 7 URLs) |

## TO CONFIRM (owner)

1. Is the domain already verified in Search Console or Bing by some method not visible from outside (CNAME, Google account link)?
2. Is opencite.space meant to stay live, or can it redirect? Does any OAuth client or integration depend on it?
3. Is "Web search free and unlimited" a stale claim, or is the 10-a-day limit the stale part?
4. Is the name OpenCITE fixed? It collides in search with neuromechanist/opencite (PyPI) and OpenCitations.

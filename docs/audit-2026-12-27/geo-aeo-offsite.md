# citation.today: GEO, AEO, content/E-E-A-T, off-site presence and demand

Date: 2026-12-27. Evidence tier A only (source read, live fetch, public read-only APIs, WebSearch). Repo = `C:/Users/shahb/Documents/GitHub/OpenCite`. Fetched pages = `../raw/`. WebSearch results are a search-tool approximation (US-only, not Google rank data).

## Scores

| Dimension | Score | Status | Takeaway |
|---|---|---|---|
| GEO | 3/10 | Needs work | Crawlers are welcomed and llms.txt/docs are clean, but the home page is empty without JS, the entity has no about page or profiles, and no third party mentions it. |
| AEO | 2/10 | Needs work | No question heading, FAQ, how-to or "OpenCITE is ..." definition on any marketing page. There is nothing to lift. |

## 1. Content inventory

| URL | In sitemap | Words without JS | Targets a real query? |
|---|---|---|---|
| `/` | yes | 0 body words (head metadata and JSON-LD only) | Title targets "open-access papers, museums, archives" |
| `/docs/` | yes | ~981 | Developer reference; title is just "OpenCITE API" |
| `/docs/licensing.html` | **no** | ~345 | No |
| `/legal/terms.html` | yes | ~1,012 | No |
| `/legal/privacy.html` | yes | ~556 | No |
| `/legal/refunds.html` | yes | ~522 | No |
| `/legal/contact.html` | yes | ~160 | No |

7 HTML URLs, 6 with text for a non-JS client, and only 2 of those about the product. Plus `llms.txt` and `openapi.json`. `/about` and `/pricing` return 200 with the home shell and canonical `/` (`raw/about.html`, identical ETag to home): they are not pages (technical agent's area). There is no blog, guide, or how-to.

| Query intent the product could own | Page exists? |
|---|---|
| "is this reference real" / "hallucinated citation checker" | **No.** `/api/verify` exists but there is no web form: the only UI reference is a curl sample (`src/components/DevelopersPanel.jsx:27`) |
| "verify AI citations" / "check ChatGPT references" | No |
| "check if a paper is retracted" | No |
| "MCP server for citations" / "verify citations in Claude" | Partial: one section of `/docs/` (`public/docs/index.html`, h2 "5. MCP") |
| "citation verification API" | Partial: `/docs/` |
| "free citation generator" | No (only the JS app) |
| "how to cite X in APA / MLA / BibTeX" (including museum objects, manuscripts) | No |
| "open access paper search" | No (only the JS app) |
| "search museum and manuscript archives" / "Islamicate manuscripts search" | No |
| "OpenCitation / Zotero / Scholar alternative" comparisons | No |

## 2. GEO findings

### Who is behind it (E-E-A-T)

| Signal | Finding | Status | Evidence |
|---|---|---|---|
| About page | None | Missing | sitemap.xml (6 URLs); nav in `public/docs/index.html`; footer `src/components/Layout.jsx:257-263` |
| Named author | A person is named in `meta author` and JSON-LD `author`; no credentials, bio or profile URL | Needs attention | `index.html:19`, `index.html:40` |
| Profile link | LinkedIn card exists but only in the JS app, not in any static page or schema | Needs attention | `src/components/Layout.jsx:423` |
| Contact | Contact page exists; the address is a free Gmail account, not on the domain | Needs attention | `public/legal/contact.html` |
| Organization schema / `sameAs` | None. Only `WebApplication` with a `Person` author; no `publisher`, `logo`, `sameAs` | Missing | `index.html:39-41` |
| Testimonials, press, library mentions | None on site or found off site | Missing | section 4 |
| Legal pages | Terms, privacy, refunds, contact, per-source licensing | Good | `public/legal/`, `public/docs/licensing.html` |

### Name consistency and collisions

| Where | Name used |
|---|---|
| Site, JSON-LD, app | OpenCITE (`src/constants/app.js`) |
| GitHub repo | OpenCite (`Zabhahs/OpenCite`) |
| npm | `opencite-mcp` |
| Domains | citation.today (canonical); opencite.space and opencitedeploy.vercel.app both answer 200 with the same HTML, canonical to citation.today (`api/_shared/auth.js:14` still lists opencite.space) |

Collisions (the brand query is not winnable as it stands):
- PyPI `opencite` 0.6.0, neuromechanist/opencite, "Academic literature search, citation management, and PDF retrieval CLI" (`pypi.org/pypi/opencite/json`). Same category, plus a Zenodo record (10.5281/zenodo.20696766, 2026-06-15), a docs site, a Claude Code plugin and several skill-directory listings.
- WebSearch "OpenCite tool": returned that project and OpenCitations; **no result for this product**.
- `gh api search/repositories?q=opencite`: 18 repos; this one has 0 stars, several others rank above it.
- OpenCitations (opencitations.net), an established infrastructure with a near-identical name; its MCP servers fill the "opencite ... MCP" search.
- WebSearch `"citation.today"`: no result from the domain at all; the string is read as ordinary words.

### Content an engine can cite

| Signal | Finding | Status | Evidence |
|---|---|---|---|
| llms.txt | Present, live, well structured, standalone summary blockquote, concrete prices and limits. API-only: never says there is a free web search for people or what citation styles it offers on the web | Good / Needs attention | `raw/llms.txt` |
| Core claim up front | On `/docs/` yes ("Verifiable scholarly evidence for agents"); it opens with imperatives and never says "OpenCITE is ..." | Needs attention | `public/docs/index.html` first paragraph |
| Best definition on the site is in Terms | "OpenCITE is a meta-search over third-party open-access scholarly, library, museum and archive databases ..." | Needs attention | `public/legal/terms.html` section 1 |
| Standalone passages | The guarantees table and verdict table quote well out of context; the rest is reference syntax | Good / Needs attention | `public/docs/index.html` |
| Original data / point of view | None published (no accuracy test of the verifier, no coverage or hallucination figures) | Missing | all 7 pages |
| External authoritative citations, dates | No outbound links to the upstream sources in docs prose; only licensing.html carries a "generated" date | Needs attention | `public/docs/` |
| Contradictory facts | **Web search**: JSON-LD says "free and unlimited" (`index.html:40`), Terms say "up to 10 searches per day" (`public/legal/terms.html:32`, `api/_shared/plans.js:36`). **Pack**: JSON-LD says $10 = 2,000 calls; live llms.txt, docs and `plans.js:190` say $10 = 4,000. **README** (public on GitHub): 20 free credits/month and $10/$50/$150 = 2,000/12,000/45,000 (`README.md:18`), while docs say no free API credits and 4,000/20,000/60,000; README also says API contract version 2, live is 3 | Needs attention (Critical: an engine will quote wrong numbers) | as cited |
| Verification accuracy | Project memory records an open defect where prod can return a false `verified` (`docs/wiki/10-Sprints/sprint_log_v0_52.md`, planned). Not re-tested here. Do not promote verification claims until re-checked | TO CONFIRM | project notes |

### GEO technical

| Signal | Finding | Status | Evidence |
|---|---|---|---|
| AI crawlers allowed | GPTBot, ClaudeBot, PerplexityBot, Google-Extended allowed | Good | `raw/robots.txt` |
| Non-JS crawler on `/` | Gets title, description, OG and JSON-LD; body is a skip link and `<div id="root">`. No h1, no links, so **no path to /docs/ from the home page** | Missing | `raw/gptbot-home.html` (identical to `home.html`) |
| Schema on docs | None on `/docs/` or legal | Missing | grep for ld+json |

## 3. AEO findings

| Signal | Finding | Status | Evidence |
|---|---|---|---|
| Question-phrased headings | Zero across docs and legal | Missing | grep of h1-h6 ending in "?" returned nothing |
| Definition sentence ("X is ...") | Only in Terms | Missing on marketing pages | `public/legal/terms.html` s.1 |
| FAQ / HowTo content or markup | None. Do not add markup without visible content | Missing | all static pages |
| Numbered steps / lists | `/docs/` has numbered sections, code blocks, two good tables (verdicts, errors). Usable for developer questions only | Needs attention | `public/docs/index.html` |
| Comparison tables | None | Missing | |
| Conversational / "who, what, how" phrasing | None; language is contract jargon ("coverage band prorates the charge") | Needs attention | `/docs/`, llms.txt |
| Meta title of docs | "OpenCITE API": carries no query term | Needs attention | `public/docs/index.html` |

## 4. Off-site presence (approximation)

| Check | Result |
|---|---|
| npm registry | `opencite-mcp` 0.48.0 exists, created 2026-10-16; keywords present |
| npm downloads (api.npmjs.org) | 725 in the last year (all since mid-October), 110 in 2026-11-27..12-26. Likely includes mirrors and bots; not evidence of users |
| npm search | `opencite`: 1 hit (this). "citation verification mcp", "mcp retraction", "verify citations mcp": not in the top 15 of any |
| Official MCP registry (registry.modelcontextprotocol.io) | `search=opencite` and `search=Zabhahs`: **0 servers**. npm manifest has no `mcpName`; no `server.json` in `mcp/`. Many competing citation servers are listed |
| Glama | direct URL `/mcp/servers/Zabhahs/OpenCite` 404; not in WebSearch of glama.ai |
| mcp.so | `/server/opencite` 404 (one guessed URL) |
| PulseMCP | direct fetch 403; not in domain-restricted WebSearch |
| Smithery | registry API returned nothing without a key; not in WebSearch. Not fully assessed |
| punkpeye/awesome-mcp-servers README | 0 matches for opencite / citation.today |
| WebSearch "opencite citation verification MCP server" (limited to MCP directories) | 10 results, all competitors (CiteGuard, CiteProof, OokCite, ClaimCite, cite-truth, OpenCitations) |
| WebSearch `"opencite-mcp" MCP server verify citations` | This package **not returned** even on its exact name |
| GitHub code search, excluding own repos | `opencite-mcp`: 0; `citation.today`: 5 hits, none about this product |
| GitHub repo | 0 stars, 0 forks, 0 topics; homepage field points to **opencitedeploy.vercel.app**, not citation.today; description says "Open-source" and "citation generator" while `LICENSE` is source-available, no commercial use (`README.md` License) |
| Hacker News (Algolia API) | 0 hits for exact "opencite"; 0 URL hits for citation.today |
| Reddit | search endpoint returned a block page: **not assessed**; nothing surfaced in WebSearch |
| Product Hunt, AlternativeTo, LibGuides | WebSearch `opencite OR "citation.today" reddit OR "Product Hunt" OR AlternativeTo OR libguides`: nothing about this product |
| Wayback Machine | availability API: no snapshot of citation.today |
| Backlinks | None observed by any search above except the project's own GitHub repo (which links to the wrong host). Not measured: needs Search Console / Bing Webmaster / Ahrefs |
| Own GitHub as brand result | WebSearch "OpenCITE open-access paper search museum archives citations" returns the GitHub repo, **not citation.today** |

### Demand and competition
No volume data (not assessed). Observed result pages: "hallucinated citation checker" already has many free no-signup web tools (usefolio.co, citestamp.com, evalcite.com, manuscriptmind.com, citationeasy.com, sourcely.net); "MCP verify citations" has at least six servers (refcheck, citation-guard, citeguard-mcp, citation-check-mcp, mcp-refchecker, SourceCheck), several keyless; "citation generator" is held by Scribbr, QuillBot, ZoteroBib, EasyBib and similar, and is not a realistic target. The least contested observed query was cross-search of museum, manuscript and Islamicate archives together with papers: WebSearch returned only library guides and single-domain catalogues. Its volume is probably small (unverified).

Friction against competitors: several free alternatives need no key; here MCP search needs a card (`mcp/README.md`), only verify is keyless (25/day).

## 5. Ranked actions

| Pri | Action | Dim | Effort | Expected effect | Verify |
|---|---|---|---|---|---|
| Critical | Serve real HTML on `/` (definition, what it does, links to docs and new pages) | GEO/AEO | M | Non-JS engines can read and follow the home page | `curl -s --ssl-no-revoke https://citation.today/` shows body text and links |
| Critical | Publish a web page where a person pastes references and gets verdicts (keyless verify already exists), after confirming the false-`verified` defect is fixed | SEO/AEO | M | First page that answers a high-intent question; something worth linking to | Page fetched without JS shows explanation; test refs return correct verdicts |
| Critical | Fix contradictory numbers (JSON-LD offers, README, search cap) | GEO | S | Engines quote correct facts | grep for "unlimited", "2,000" |
| High | Publish to the official MCP registry (`mcpName` + `server.json`), then Glama, Smithery, PulseMCP, mcp.so, awesome-mcp lists (owner submits) | Off-site | S | Discovery by the intended paying audience; first backlinks | registry `?search=opencite` returns it |
| High | Get indexed: Search Console and Bing Webmaster (Bing feeds several AI search tools) | SEO | S | Tells whether anything is indexed at all | coverage report |
| High | About page + Organization and Person schema with `sameAs` (GitHub, npm, LinkedIn) | GEO | S | Entity disambiguation from the PyPI opencite and OpenCitations | Rich Results Test; WebSearch brand query after 4-8 weeks |
| High | Decide the brand: keep OpenCITE but always pair it with "citation.today", or rename. Owner decision | GEO | S to decide, M+ to rename | Brand query becomes winnable | brand search |
| High | Create the pages in section 6, starting with 1-5 | SEO/GEO/AEO | L | Surfaces for query intents that have none | Search Console impressions |
| Medium | Publish one original, reproducible test (verifier against a labelled reference set) | GEO | M | Citable data nobody else has; link bait | external mentions |
| Medium | Launch posts where the audience is (Show HN, relevant subreddits, AlternativeTo, Product Hunt, library-guide editors). Owner posts | Off-site | M | Backlinks and first mentions | referrers |
| Quick win | GitHub repo: homepage = citation.today, add topics, correct "Open-source" wording | Off-site | XS | Fixes the one existing backlink | `gh api repos/...` |
| Quick win | Add `/docs/licensing.html` to sitemap; give `/docs/` a descriptive title ("Citation verification API and MCP server") | SEO | XS | Better targeting | view source |
| Quick win | Add an "OpenCITE is ..." sentence to `/docs/` and a line about the free web search to llms.txt | AEO/GEO | XS | Liftable definition | view source |
| Quick win | Add question-phrased subheads with 40-60 word answers on `/docs/` (How do I check a reference is real? Which MCP server verifies citations?) | AEO | S | Snippet eligibility | view source |

## 6. Pages to create (plan only)

| # | Page | Target query |
|---|---|---|
| 1 | Reference checker (web tool) | "check if a reference is real", "fake citation checker" |
| 2 | How to verify AI-generated citations | "how to check ChatGPT references" |
| 3 | Citation verification MCP server (setup for Claude, ChatGPT, other clients) | "MCP server for citations", "verify citations in Claude" |
| 4 | About | "what is OpenCITE", "who runs citation.today" |
| 5 | Retraction check | "is this paper retracted", "check DOI for retraction" |
| 6 | Citation verification API (pricing on a real URL) | "citation verification API" |
| 7 | Open-access search explainer with source list | "search open access papers across databases" |
| 8 | Islamicate manuscript and archive search | "search Islamic manuscripts online" |
| 9 | Museum and archive objects with citations | "search museum and library archives together" |
| 10 | How to cite a museum object / manuscript (APA, MLA) | "how to cite a museum artifact APA" |
| 11 | DOI to BibTeX / APA | "DOI to BibTeX", "DOI to APA citation" |
| 12 | Honest comparison with other reference checkers | "citation checker comparison" |

## 7. Not assessed

| Item | Tool |
|---|---|
| Indexation status, impressions, queries, traffic | Google Search Console, Bing Webmaster |
| Visitor and referrer data | Vercel Web Analytics (mounted per README; not opened) |
| Search volume and difficulty | Keyword Planner, Ahrefs, DataForSEO (paid) |
| Backlink profile | Search Console links report, Ahrefs |
| Actual citation by ChatGPT, Perplexity, Gemini, AI Overviews | Manual prompts in each engine |
| Reddit mentions; complete Smithery / PulseMCP listing | Logged-in search |
| Accuracy of `/api/verify` in production | Prod test set |

## TO CONFIRM
- Author credentials or affiliation usable on an about page (none in source).
- "250M+" figure: source and date (repeated in title area, docs, llms.txt).
- "Each record resolves to a real work with a canonical id (DOI / PMID / PMCID / OpenAlex)" holds for museum and archive records.
- Whether the false-`verified` defect (v0.52 notes) is still live.
- Correct web free tier (10/day vs unlimited) and current pack sizes.
- Whether opencite.space and opencitedeploy.vercel.app should redirect.
- Whether Search Console has ever been set up for citation.today.
- Whether a domain email will replace the Gmail contact.

## Best explanation for zero traffic (this area)
Nothing sends visitors. Search engines have essentially one query-shaped page (a JS shell), there is no page for any question people ask, no third party links or mentions the product, the MCP package is in no directory that was checked, and the brand name is already held by a same-category project. Crawler permissions and llms.txt cannot fix that: they help only after something leads an engine to the site.

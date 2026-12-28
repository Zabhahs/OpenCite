# OpenCITE UI/UX review (citation.today)

Mode: ux-ui skill, Review. Nothing changed. Linters did not run (not fetched, per brief); all counts are by hand, grep, or in-page script. Live build observed = `origin/main` c122900 (local checkout is one commit behind and has uncommitted edits to `index.html` and legal pages). Line numbers are from the local working tree.

## The read (four lines)
- **For:** type a topic, get records from open-access databases and archives, copy a citation.
- **Works, keep:** one search box with autofocus; unified list with source chips; inline MLA/APA with italics and a "Copied" state; the warm editorial identity; a plain `/docs/` page with no sideways scroll at 375.
- **Reads as generated or unfinished:** glyphs as icons, 9-10px tracked uppercase monospace everywhere, middle-dot strings, em dashes, side-stripe and card-in-card, a 30-chip colour ticker.
- **Broken:** first visit stacks three interruptions; OLED (the automatic theme for dark-mode OS users) has invisible filters and chips; about 11 s of blank wait; the page implies about 30 sources are searched when 4 are by default.

## Three most useful changes
1. **Clear the first visit.** Remove the 2 s auth modal and the 3 s tooltip (ask at first save instead), and remove the floating Ko-fi widget. `App.jsx:184-189`, `Layout.jsx:24-29`, `Layout.jsx:271-292`.
2. **Show results as each source answers, and say honestly what was searched.** Append-only streaming (no reshuffle), per-source progress and failure with Retry, ticker and tiles limited to enabled sources with "Add more sources". `App.jsx:225-229,414-435,514`, `SearchInput.jsx:53`.
3. **Make theming token-based and fix the result card's copy actions.** Drive components from the `--ui-*` variables that are already defined; raise text to 12px or more; put Copy MLA / APA / BibTeX visibly on each card. `App.jsx:283-289`, `input.css:54-76`, `ResultCard.jsx:215-257`.

## First 10 seconds (observed)
- 1280x800, fresh pane: header, large wordmark and eagle, tagline, ticker, theme swatches, search box at y about 450. The task is understandable from the tagline (`Layout.jsx:205-207`) and the box. Version string "V.46" and five nav items compete above it.
- At 2 s a sign-in modal covers everything at 80% black with blur; at 3 s a sign-in tooltip appears behind it. A floating "Support me" button appears bottom left.
- 375x812: the tooltip covers the wordmark, eagle and part of the tagline; nav wraps to three rows; search box starts at y about 440 of 812; placeholder truncated.
- **Landing to copied citation:** dismiss modal, type, Enter, wait, scroll, expand Cite, Copy. 3 clicks plus typing. Measured wait on "crispr off-target effects": about 11 s from Enter to first result (DOAJ 5.5 s, OpenAlex 6 s, Crossref 10.6 s; all held until the last). Timeout budget is 15 s (`proxy.js:12`). Single run, not a benchmark.
- What explains the product: one italic sentence. No example result, no statement of the 10-a-day limit.

## Findings

### P0 (blocks the task)
1. **[floor 4/12] First visit stacks modal + tooltip + floating widget.** Modal at 2 s (`App.jsx:184-189`, `Layout.jsx:325-330`) asks for Google sign-in before the visitor has searched once. Tooltip at 3 s (`Layout.jsx:24-29,83-95`) has **no dismiss**: its only button is "OK — sign in", which opens the sign-in menu. It stayed on screen through search, results, Plans, Developers and History, at both widths, and on mobile it hides the brand and tagline. Autofocus (`App.jsx:103`) is lost to the modal.

### P1
2. **[floor 5/11] OLED theme is unreadable in key places.** Filter bar "Sort" 1.08:1, "search filters" 1.09:1; language/keyword/content-type chips 1.23-1.41:1; 250 of 578 text nodes under 4.5:1 on the results page (in-page script, approximate compositing). Expanded Cite header goes white with pale text on hover. OLED is applied automatically for `prefers-color-scheme: dark` (`useTheme.js:6,17-19`). Cause: theming overrides stock Tailwind classes one at a time and misses `bg-stone-100/200`, `bg-stone-50/60`, `hover:bg-stone-50` (`input.css:54-76`; `FilterBar.jsx:157,182`; `ResultCard.jsx:178-183,219`).
3. **[floor 3] Sources advertised are not the sources searched.** Ticker (`Layout.jsx:218`) and landing tiles (`App.jsx:514`) list every adapter; only the four core ones are on by default (`adapters/index.js:89-90`), confirmed by the live network log (DOAJ, OpenAlex x2, Crossref). Under the box: "All sources queried in parallel" (`SearchInput.jsx:53`). A visitor who came for museums or manuscripts gets journal articles only.
4. **[states] Blank wait.** Until every source settles the page shows one 9px line "Searching N sources…"; no skeleton, no partial results (`App.jsx:225-229,414-435`; `SearchStatusBar.jsx:21-29`).
5. **[states] Failures are hidden or blamed on the user.** In unified view (default) errors are a count that vanishes after 2 s (`SearchStatusBar.jsx:13-19,35-37`), no names, no retry. If all sources fail or the user is offline, the list renders nothing (`UnifiedResultList.jsx:96`) and the banner says "Few results found — try different keywords" (`App.jsx:438-443`, `useSearch.js:159-166`). Code read; not reproduced live.
6. **[states] At the daily cap, Search can appear to do nothing.** The Plans panel is opened at the top of the page with no scroll or inline notice (`App.jsx:134-139,365-373`); the search box is sticky, so a user scrolled into results sees no change. No "searches left" counter beforehand. The limit is not mentioned on the landing screen. Code read; cap not triggered live.
7. **[floor 5 / responsive] Hit targets and type are far too small.** At 375 wide the nav buttons are 16px tall (`Layout.jsx:160-175`). On the 1280 results page 113 of 132 controls are under 44px in a dimension, 36 under 24px tall. History delete is 7x15px and `opacity-0` until hover, so invisible on touch and keyboard (`Panels.jsx:472-474`). Filter pills and toggles are 9px (`FilterBar.jsx:30`, `SearchControls.jsx:20`).
8. **[a11y] Keyboard users cannot select library items to export.** Selection is an `onClick` on a `div` with the card's pointer events disabled (`Panels.jsx:572-580`). BibTeX, RIS and CSL are only reachable this way.
9. **[promise] BibTeX is buried.** The page title and description promise MLA/APA/BibTeX ready to paste, but the card offers MLA and APA only (`ResultCard.jsx:223-236`). BibTeX takes save, open Library, Select to export, tap item, download (`Panels.jsx:523,545-555`).
10. **[IA] Nothing is in the URL.** Query, filters, sort, page and panels are React state (`App.jsx:58-61,81`). `/?q=crispr` loads an empty home; Back leaves the site; reload loses results; results cannot be shared or bookmarked. Only `#developers` and the admin hash exist, and `#developers` is read once at mount (`App.jsx:120`).
11. **[floor 12] Ko-fi widget paints over content** and over chips and cards at 375 (`Layout.jsx:271-292`, mounted `App.jsx:543`). Next to paid plans it also reads as a hobby project.

### P2
12. [copy] Citations copy as plain text, so italics required by MLA/APA are lost (`ResultCard.jsx:233-242`, `App.jsx:267`). Copy also reports success without checking the clipboard promise (`App.jsx:266-270`, `DevelopersPanel.jsx:42`).
13. [trust] Paid CTAs when signed out open the library-sync modal, with no mention of the plan chosen or that checkout follows (`Panels.jsx:194-195`, `Layout.jsx:354-356`).
14. [floor 4] One unit, three names: "credits", "calls", "queries" (`pricing.js:28,68,85`). Plan cards say "All 20 API sources" against about 30 chips and 4 defaults.
15. [trust] Structured data still says web search is "free and unlimited" and a $10 pack is 2,000 calls; the app says 10 a day and 4,000 (`index.html:40`, `plans.js:47,190`). Seen live.
16. [IA] Panels open above the search box and push it and the results down; the header is not sticky, so opening one from mid-page means scrolling to the top (`App.jsx:334-384`).
17. [IA] Settings opens with five API-key and email fields before the source toggles most people want (`Panels.jsx:333-407`). Fields save on each keystroke with no confirmation.
18. [a11y] No label on the search box (`SearchInput.jsx:34`); Settings `<label>`s not tied to inputs (`Panels.jsx:340-346,364-365`); year and journal inputs use placeholder as label (`FilterBar.jsx:252-266`, `Panels.jsx:90-96`).
19. [a11y] Toggle state is visual only, no `aria-pressed` (`SearchControls.jsx:17-25,60-70`; `FilterBar.jsx:26-38`); source switches have no `role="switch"` (`Panels.jsx:149-153`); auth modal has no `role="dialog"`/`aria-modal` (`Layout.jsx:325-335`); no `aria-live` for progress or "Copied".
20. [a11y] No `<main>`; skip link targets `#root` (`index.html:44`); headings jump h1 to h4 (`ResultCard.jsx:123`); home/reset is a clickable `h1` (`Layout.jsx:188-189`). Ticker content is read twice (`Layout.jsx:218`).
21. [floor 6] No `prefers-reduced-motion` anywhere; 80 s infinite ticker pauses on hover only (`input.css:20-30`).
22. [floor 5] No designed `:focus-visible`; 7 `outline-none` replaced by a border colour change (`SearchInput.jsx:41`, `Panels.jsx:92,96,346,366`, `FilterBar.jsx:257,265`). Buttons rely on the browser default ring. The search input is 11 tab stops from the top and Copy is about 12 after it.
23. [floor 5] Light theme contrast: "Show more" count 1.9:1, "expand" 2.4:1, helper lines 3.7:1, "buy a coffee" 2.2:1 (`ResultCard.jsx:225`, `UnifiedResultList.jsx:182`, `SearchInput.jsx:52`, `Layout.jsx:412-417`).
24. [bug] Year sort returns NaN for records with no year (`UnifiedResultList.jsx:58`). Code read.

### P3
25. [floor 9, reflex] "V.46 / opencite" tracked eyebrow, stale against v0.48+ (`app.js:8`, `Layout.jsx:156-158`).
26. [floor 8, reflex] Easter-egg eagle looks clickable and only shakes (`Layout.jsx:195-202`); theme swatches sit between hero and search (`App.jsx:384`).
27. [finish] History "Clear all" has no confirm or undo, Library's has a confirm (`Panels.jsx:456` vs `524-531`).
28. [finish] Creator card and Ko-fi card precede the legal footer, with inline hex and `transition-all` (`Layout.jsx:387-449`).

## Floor: pass/fail
| # | Item | Result | Count / evidence | Mark |
|---|---|---|---|---|
|1|Tokens only|FAIL|5 `bg/text/border-[#hex]` lines (`Layout.jsx:396,406,429,433,439`); 100+ `text-[9/10/11px]`: 65 / 91 / 9; 16 six-digit-hex lines in components; `--ui-*` colour tokens defined but components use stock stone classes|floor|
|2|One accent, grey family, radius, icon set|FAIL|Accent: red-900 plus amber, emerald, Ko-fi cyan, LinkedIn blue, about 20 source chip hues. Grey: stone classes (456) with slate hexes in Blue-grey (`themes.js:17-31`) = 2. Radius: square, `rounded` 18, `rounded-sm` 2, `rounded-full` 3. Icons: unicode glyphs plus one SVG|floor|
|3|Nothing invented|FAIL (scope)|No fake testimonials or logos; source coverage overstated (finding 3)|floor|
|4|No inert control / duplicate labels|FAIL|Eagle click; three unit names|floor|
|5|Focus and contrast|FAIL|Findings 2, 22, 23|floor|
|6|Motion|FAIL|`transition-all`: 7 lines (`Layout.jsx:396,426`; `Panels.jsx:152,573,575`; `ResultCard.jsx:82,93`); reduced-motion: 0|floor|
|7|No sideways scroll|PASS (observed)|scrollWidth 375 = viewport on home, results and docs. `overflow-x: clip` not set on html/body; 320 not tested|floor|
|8|The tells|FAIL|Emoji ☕ x2 (`Layout.jsx:403,416`); glyph icons; backdrop-blur x2 (`SearchInput.jsx:23`, `Layout.jsx:328`); side stripe x2 (`SourceSection.jsx:19`, `LauncherBlock.jsx:16`); card in card (`ResultCard.jsx:216`, `Panels.jsx:241-246`). Background radial gradients are theme colour, not counted|reflex|
|9|Labels and type|FAIL|156 `uppercase tracking` uses in non-admin components; live results page 253 nodes at 9px and 238 at 10px; many middle-dot strings; arrows on "Search →", "Read full text →"|reflex|
|10|Copy|FAIL|Em dashes in about 25 user-facing lines (`Layout.jsx:92,137`; `App.jsx:441`; `Panels.jsx:201,284,288,361`; `DevelopersPanel.jsx:138,162,209`; `pricing.js:42,57,73,95`); "unlock" x2 (`Panels.jsx:289,360`)|reflex|
|11|Both modes|FAIL|OLED broken (finding 2); `#000`/`#fff` in `input.css:56,59`|floor|
|12|Media and access|FAIL|Widget paints over text; glyph icons not hidden from assistive tech; ticker no focus pause|floor|

## States
| Region / control | Loading | Empty | Error | Note |
|---|---|---|---|---|
|Results, unified|one text line|nothing plus sparse banner|transient count|no retry|
|Results, source view|text per source|yes|raw `err.message` (`SourceSection.jsx:39-43`)|no retry|
|Load more|yes|n/a|per source; invisible in unified||
|History / Library|n/a|yes, adequate|none for sync failure seen in the panel||
|Plans checkout|"Starting…"|n/a|inline notice|good|
|Developers keys|none while loading list|yes|yes|signed-out text is clear|
|Free cap|n/a|n/a|finding 6|signed-out and free share a localStorage counter|
|Auth|"↳ …"|n/a|no sign-in error state seen||
|Partial coverage|none in the web UI beyond the count|||

Signed-in, admin, checkout and no-permission states were not exercised.

## Navigation and conversion
- Single URL, no router; see findings 10 and 16. No page title change per view.
- Pricing: three clear cards with price and cadence; the free limit is stated only inside this panel; packs collapsed. Docs pack figures match `plans.js`. Sign-in is Google only (`Layout.jsx:12-14`).
- Asked of a visitor, in order: sign in (2 s), sign in again (3 s tooltip), donate (floating and footer), then optional search sharing that is on by default and disclosed only inside a collapsed "Search settings" (`SearchControls.jsx:83-88`).

## Lightest change that settles these
**Restyle plus targeted flow fixes**, not a full redesign. The layout, identity and card model can stay. Polish alone cannot fix theming, type size or the icon and label system. Findings 1, 3, 6, 9 are small edits; 4, 5, 10 are behaviour changes in `App.jsx` and `useSearch.js`.

## Coverage
- **Inspected live:** 1280x800 OLED (home, modal, tooltip, search, results, citation expand and Copy state, Plans with packs, Developers, Settings upper half, History); 375x812 Cream (home with tooltip, search, results) and `/docs/`; contrast script on results in Cream and OLED; `/?q=crispr`.
- **Code only:** error, offline, sparse, cap, Library panel and export, Settings sources, launchers, source view, filters expanded, semantic search, eagle tooltip, loading of Developers.
- **Unknown, not clean:** Blue-grey theme visually; the mobile first-visit modal; 320/768/1920; Safari/iOS and real touch; screen reader; a full keyboard walk (only two Tab presses); clipboard contents (only the "Copied" label); signed-in, admin, Stripe checkout; legal pages; performance beyond one search.
- **Not run:** Hallmark sloplint, anti-ui-slop counter, render tier, fresh-context critique.

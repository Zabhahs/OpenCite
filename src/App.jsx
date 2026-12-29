import React, { useState, useRef, useEffect, useCallback, useMemo, useSyncExternalStore, Suspense } from "react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";

// Hooks
import { useTheme } from "./hooks/useTheme.js";
import { useSettings } from "./hooks/useSettings.js";
import { useHistory } from "./hooks/useHistory.js";
import { useLibrary } from "./hooks/useLibrary.js";
import { useSearch } from "./hooks/useSearch.js";
import { useFilters } from "./hooks/useFilters.js";
import { useSemanticRerank } from "./hooks/useSemanticRerank.js"; // v0.49
import { useSearchTelemetry } from "./hooks/useSearchTelemetry.js"; // v0.50
import { useUrlQuery } from "./hooks/useUrlQuery.js";
import { MODEL_SIZE_MB } from "./lib/semantic.js";

// Data
import { ADAPTERS } from "./adapters/index.js";
import { LAUNCHERS } from "./launchers/index.js";
import { HISTORY_MAX } from "./constants/defaults.js";

// Components
import { SearchInput } from "./components/SearchInput.jsx";
import { SearchControls } from "./components/SearchControls.jsx";
import { FilterBar } from "./components/FilterBar.jsx";
import { SourceSection } from "./components/SourceSection.jsx";
import { UnifiedResultList } from "./components/UnifiedResultList.jsx";
import { SearchStatusBar } from "./components/SearchStatusBar.jsx";
import { LauncherBlock } from "./components/LauncherBlock.jsx";
import { Header, Footer, ConnectCard, ThemeStrip, AuthModal } from "./components/Layout.jsx";
import { SettingsPanel, HistoryPanel, LibraryPanel, PricingPanel } from "./components/Panels.jsx";
import { DevelopersPanel } from "./components/DevelopersPanel.jsx";

// v0.44 — admin console is code-split: non-admin visitors never download it.
const AdminConsole = React.lazy(() =>
  import("./components/AdminConsole.jsx").then(m => ({ default: m.AdminConsole }))
);

// Contexts
import { AuthProvider } from "./contexts/AuthContext.jsx";
import { useAuth } from "./contexts/AuthContext.jsx";
import { BillingProvider, useBilling } from "./contexts/BillingContext.jsx";

// v.19 — admin gate + debug log
import { isAdmin } from "./lib/admin.js";
import { installDebugLog, getDebugLog } from "./lib/log.js";
import { consumeWebSearch } from "./lib/searchQuota.js";

// v0.44 — reactive hash routing: subscribe to hashchange so route changes re-render
// without a full page reload (the previous render-time read of window.location.hash
// only updated on remount). Module-level: stable identities for useSyncExternalStore.
const subscribeToHash = (callback) => {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
};
const getHashSnapshot = () => window.location.hash;

// Search text lives in `?q=` (useUrlQuery); strip it from Vercel page metrics so queries are
// not sent to analytics.
const withoutSearchQuery = (event) => {
  const url = new URL(event.url);
  url.searchParams.delete("q");
  return { ...event, url: url.toString() };
};

function OpenCITE() {
  const [query, setQuery] = useState("");
  // v0.46: deep links — `#developers` opens the Developers panel (the API 402 body links here) and
  // Stripe returns buyers to `/?checkout=success|cancel`; both are read once on mount below.
  const [activePanel, setActivePanel] = useState(null);
  const [copied, setCopied] = useState({ id: null, style: null });
  const inputRef = useRef(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [searchCount, setSearchCount] = useState(0);
  const { status, user } = useAuth();
  const { tier, credits, unlimited, refresh: refreshBilling } = useBilling(); // F-315 — tier drives PricingPanel's "Current" badge
  const [justPaid, setJustPaid] = useState(false); // v0.46 — set from ?checkout=success

  // v.19 — admin status drives debug logger install + UI exposure
  const admin = isAdmin(user);

  // v0.33 F1/F2 — admin console route (hash-based for SPA; reactive via hashchange, v0.44)
  const hash = useSyncExternalStore(subscribeToHash, getHashSnapshot);
  const showAdminConsole = admin && hash === "#/admin/console";

  const { themeKey, theme, changeTheme } = useTheme();
  const { settings, save: saveSettings, load: loadSettings, loaded, isEnabled, toggleAdapter } = useSettings();
  const hist = useHistory();
  const lib = useLibrary();
  const [filterState, setFilterState] = useState({});
  const { sectionStates: rawSectionStates, hasSearched, search, loadMore, reset, isSparseResults, executedQuery } = useSearch(settings, isEnabled);
  // v0.49 — Semantic search: when the toggle is on, layer an on-device meaning-ordered copy
  // of the sections over the raw retrieval state. Null until scored (or on failure), in which
  // case the raw native-order state flows through untouched. Everything below reads
  // `sectionStates`, so filters, status bar, and both result views see the ordered copy.
  const semanticOn = !!settings.semanticSearch;
  const { rerankedStates, status: semanticStatus, progress: semanticProgress } =
    useSemanticRerank(rawSectionStates, executedQuery, semanticOn);
  const sectionStates = rerankedStates || rawSectionStates;
  const filteredSections = useFilters(sectionStates, filterState);

  // v.19 — install debug logger ring buffer once when admin signs in
  useEffect(() => {
    if (admin) installDebugLog();
  }, [admin]);

  // Bootstrap: load persisted state once on mount
  useEffect(() => {
    loadSettings();
    hist.load();
    lib.load();
    inputRef.current?.focus();
    // v0.46: post-checkout return (Stripe → /?checkout=success|cancel) + `#developers` deep link
    // (the API's 402 body points here). Read once, then strip the param from the URL.
    try {
      const params = new URLSearchParams(window.location.search);
      const checkout = params.get("checkout");
      if (checkout === "success") { setJustPaid(true); setActivePanel("developers"); }
      else if (checkout === "cancel") { setActivePanel("plans"); }
      // v0.47: back from the Stripe Customer Portal → reopen Plans (fresh page load re-reads the tier).
      const portal = params.get("portal");
      if (portal) setActivePanel("plans");
      if (checkout || portal) {
        params.delete("checkout");
        params.delete("portal");
        const qs = params.toString();
        window.history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : "") + window.location.hash);
      }
      if (window.location.hash === "#developers") setActivePanel("developers");
    } catch {}
  }, []);

  // v0.46: after a purchase, poll the balance a few times — the webhook lands seconds after redirect.
  useEffect(() => {
    if (!justPaid || status !== "authenticated") return;
    let n = 0;
    const t = setInterval(() => { refreshBilling(); if (++n >= 5) clearInterval(t); }, 2000);
    return () => clearInterval(t);
  }, [justPaid, status, refreshBilling]);

  // v0.47: free daily web-search cap (searchQuota.js). Over the cap → open Plans instead of searching.
  // Plans renders at the top of the page while the search box is sticky, so also scroll it into
  // view and focus it; capHits re-runs that on every refused search.
  const [limitReached, setLimitReached] = useState(false);
  const [capHits, setCapHits] = useState(0);
  const plansRef = useRef(null);
  const allowSearch = useCallback(() => {
    if (consumeWebSearch(tier)) { setLimitReached(false); return true; }
    setLimitReached(true);
    setActivePanel("plans");
    setCapHits(n => n + 1);
    return false;
  }, [tier]);

  useEffect(() => {
    if (!capHits) return;
    plansRef.current?.scrollIntoView({ block: "start" });
    plansRef.current?.focus({ preventScroll: true });
  }, [capHits]);

  // A search from the URL waits for saved settings, the session and, when signed in, the plan
  // (tier reads "free" until the balance arrives). The timeout covers a failed balance fetch.
  const [billingWaitOver, setBillingWaitOver] = useState(false);
  useEffect(() => {
    if (status !== "authenticated") return;
    const t = setTimeout(() => setBillingWaitOver(true), 3000);
    return () => clearTimeout(t);
  }, [status]);
  const urlSearchReady = loaded && status !== "loading" &&
    (status !== "authenticated" || unlimited || credits != null || billingWaitOver);

  // The handlers below are declared later in this render; the hook only calls them from effects
  // and events, after they exist.
  const setUrlQuery = useUrlQuery({
    ready: urlSearchReady,
    onQuery: (q, fromHistory) => {
      setQuery(q);
      if (fromHistory) setActivePanel(null); // on page load keep any deep-linked panel
      runQuery(q);
    },
    onClear: () => {
      setQuery("");
      setActivePanel(null);
      reset();
    },
  });

  // The one path every search takes (typed, history, retry, URL): cap, history, run, URL.
  // Returns false when nothing ran.
  const runQuery = useCallback((q) => {
    if (!q.trim() || !allowSearch()) return false;
    hist.add(q);
    setFilterState({}); // stale facets don't apply to a new query
    search(q);
    setUrlQuery(q);
    setSearchCount(c => c + 1);
    return true;
  }, [search, hist, allowSearch, setUrlQuery]);

  const handleSearch = useCallback(() => {
    if (!runQuery(query)) return;
    if (searchCount + 1 >= 3 && status === "unauthenticated") {
      try { if (!localStorage.getItem("opencite_auth_prompted")) setShowAuthModal(true); } catch {}
    }
  }, [query, runQuery, searchCount, status]);

  const handleRerun = useCallback((q) => {
    setQuery(q);
    setActivePanel(null); // a refused search reopens Plans (allowSearch runs after this)
    runQuery(q);
  }, [runQuery]);

  // Unified view: trigger loadMore only for adapters that are actually contributing
  // visible results. Firing for adapters whose results are all hidden by the active
  // facet filters fetches more rows that immediately get filtered, making the button
  // appear broken. loadMore pages the executed query recorded inside useSearch (F-A3).
  const handleLoadMoreAll = useCallback(() => {
    ADAPTERS.filter(isEnabled).forEach(a => {
      const s = sectionStates[a.id];
      const fs = filteredSections[a.id];
      if (s?.hasMore && !s?.loadingMore && !s?.loading && (fs?.results?.length || 0) > 0) {
        loadMore(a.id);
      }
    });
  }, [sectionStates, filteredSections, loadMore, isEnabled]);

  const dismissModal = useCallback(() => {
    try { localStorage.setItem("opencite_auth_prompted", "1"); } catch {}
    setShowAuthModal(false);
  }, []);

  // v.19 — triple-click logo: admin copies debug log; otherwise standard reset
  const logoClicks = useRef({ count: 0, timer: null });
  const handleLogoClick = useCallback(() => {
    if (admin) {
      logoClicks.current.count++;
      clearTimeout(logoClicks.current.timer);
      logoClicks.current.timer = setTimeout(() => { logoClicks.current.count = 0; }, 600);
      if (logoClicks.current.count >= 3) {
        logoClicks.current.count = 0;
        navigator.clipboard.writeText(getDebugLog()).catch(() => {});
        return;
      }
    }
    setQuery("");
    setActivePanel(null);
    reset();
    setUrlQuery("");
    inputRef.current?.focus();
  }, [admin, reset, setUrlQuery]);

  // ── Derived view-mode state (memoized — avoids recomputation on every render) ──
  const isUnified = (settings.viewMode || "unified") === "unified";

  const enabledAdapters = useMemo(() => ADAPTERS.filter(isEnabled), [settings, isEnabled]);
  // What the current run actually queried: useSearch creates one section per queried source, so
  // toggling a source afterwards does not change these counts until the next search.
  const searchedAdapters = useMemo(() => ADAPTERS.filter(a => sectionStates[a.id]), [sectionStates]);
  const allDone = useMemo(
    () => searchedAdapters.length > 0 && searchedAdapters.every(a => !sectionStates[a.id].loading),
    [searchedAdapters, sectionStates]
  );
  // Nothing came back and at least one source errored: don't blame the visitor's keywords.
  const failedWithNoResults =
    searchedAdapters.some(a => sectionStates[a.id].error) &&
    searchedAdapters.every(a => !sectionStates[a.id].results?.length);
  const offCount = ADAPTERS.length - enabledAdapters.length;

  // v.31 — hold the list until every adapter has settled: no populate-then-reshuffle.
  // v0.49: with Semantic search on, also hold until the on-device reranker has finished
  // (done) or given up (error → native order). Same no-reshuffle contract, one more gate.
  const semanticSettled = !semanticOn || semanticStatus === "done" || semanticStatus === "error";
  const resultsReady = hasSearched && allDone && semanticSettled;

  // v0.50 — search data capture: log the page exactly as shown once resultsReady flips (and again
  // on load-more). Signals come straight from ResultCard via lib/telemetry.js. Off → no-op.
  useSearchTelemetry({
    enabled: settings.telemetry !== false,
    hasSearched, resultsReady, executedQuery, query, sectionStates, settings, enabledAdapters: searchedAdapters, searchCount,
    sortBy: filterState.sortBy,
  });

  // v0.44 — scores no longer exist: sections rank purely by result count
  // (sections with results always sort before empty ones).
  const sortedAdapters = useMemo(() => {
    if (!allDone) return searchedAdapters;
    return [...searchedAdapters].sort((a, b) => {
      const cntA = sectionStates[a.id]?.results?.length || 0;
      const cntB = sectionStates[b.id]?.results?.length || 0;
      if (cntA > 0 && cntB === 0) return -1;
      if (cntA === 0 && cntB > 0) return 1;
      return cntB - cntA;
    });
  }, [allDone, searchedAdapters, sectionStates]);

  const { withResults, withoutResults } = useMemo(() => {
    const withResults = sortedAdapters.filter(a => {
      const s = sectionStates[a.id];
      return s && (s.loading || s.error || (s.results?.length || 0) > 0);
    });
    const withoutResults = allDone
      ? sortedAdapters.filter(a => {
          const s = sectionStates[a.id];
          return s && !s.loading && !s.error && !(s.results?.length > 0);
        })
      : [];
    return { withResults, withoutResults };
  }, [sortedAdapters, sectionStates, allDone]);

  const copyText = (text, id, style) => {
    navigator.clipboard.writeText(text);
    setCopied({ id, style });
    setTimeout(() => setCopied({ id: null, style: null }), 1500);
  };

  const togglePanel = (panel) =>
    setActivePanel(prev => prev === panel ? null : panel);

  return (
    <div
      className="min-h-screen w-full"
      data-theme={themeKey}
      style={{
        background: theme.bg,
        fontFamily: "'Avenir Next', 'Avenir', 'Mulish', -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
        color: theme.fg,
        "--ui-fg": theme.fg, "--ui-fg-muted": theme.fgMuted, "--ui-fg-subtle": theme.fgSubtle,
        "--ui-border": theme.border, "--ui-border-subtle": theme.borderSubtle,
        "--ui-surface": theme.surface, "--ui-accent": theme.accent, "--ui-on-accent": theme.onAccent,
        "--ui-button-bg": theme.buttonBg, "--ui-settings-bg": theme.settingsBg, "--ui-input-bg": theme.inputBg,
        "--ui-grain-opacity": theme.grainOpacity,
        "--ui-eagle-blend": theme.eagleBlend, "--ui-eagle-shadow": theme.eagleShadow,
        "--ui-sticky-bg": theme.stickyBg, "--ui-title-color": theme.titleColor,
      }}
    >
      <div className="grain" />

      {/* v0.33 F1/F2 — admin console route */}
      {showAdminConsole ? (
        <div className="relative max-w-4xl mx-auto px-6 py-10 md:py-16" style={{ zIndex: 2 }}>
          <Header
            adapters={enabledAdapters}
            totalSources={ADAPTERS.length}
            onLibrary={() => {}}
            onHistory={() => {}}
            onSettings={() => {}}
            onPlans={() => {}}
            onDevelopers={() => {}}
            onLogoClick={() => { window.location.hash = ""; }}
            libraryCount={0}
            historyCount={0}
            activePanel={null}
            admin={admin}
          />
          <div className="my-6 border-b border-stone-200 pb-4">
            <p className="mono-font text-xs uppercase tracking-widest text-stone-600 mb-4">Admin Console (v0.33)</p>
            <Suspense fallback={null}>
              <AdminConsole settings={settings} isEnabled={isEnabled} />
            </Suspense>
          </div>
          <Footer />
        </div>
      ) : (
        <div className="relative max-w-4xl mx-auto px-6 py-10 md:py-16" style={{ zIndex: 2 }}>
        <Header
          adapters={enabledAdapters}
          totalSources={ADAPTERS.length}
          onAddSources={() => setActivePanel("settings")}
          onLibrary={() => togglePanel("library")}
          onHistory={() => togglePanel("history")}
          onSettings={() => togglePanel("settings")}
          onPlans={() => togglePanel("plans")}
          onDevelopers={() => togglePanel("developers")}
          onLogoClick={handleLogoClick}
          libraryCount={lib.items.length}
          historyCount={hist.entries.length}
          activePanel={activePanel}
          admin={admin}
        />

        {activePanel === "library" && (
          <LibraryPanel
            items={lib.items}
            onToggle={lib.toggle}
            onClear={lib.clear}
            onCopy={copyText}
            copied={copied}
          />
        )}

        {activePanel === "history" && (
          <HistoryPanel
            entries={hist.entries}
            onRerun={handleRerun}
            onRemove={hist.remove}
            onClear={hist.clear}
            historyMax={HISTORY_MAX}
          />
        )}

        {activePanel === "settings" && (
          <SettingsPanel
            settings={settings}
            onSave={saveSettings}
            adapters={ADAPTERS}
            isEnabled={isEnabled}
            onToggle={toggleAdapter}
            admin={admin}
          />
        )}

        {activePanel === "plans" && (
          <div
            ref={plansRef}
            tabIndex={-1}
            role="region"
            aria-label="Plans"
            className="scroll-mt-4 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-current"
          >
            <PricingPanel
              currentPlan={tier}
              isAuthenticated={status === "authenticated"}
              onRequireAuth={() => setShowAuthModal(true)}
              onDevelopers={() => setActivePanel("developers")}
              limitReached={limitReached}
            />
          </div>
        )}

        {activePanel === "developers" && (
          <DevelopersPanel
            isAuthenticated={status === "authenticated"}
            onRequireAuth={() => setShowAuthModal(true)}
            onBuyCredits={() => setActivePanel("plans")}
            justPaid={justPaid}
          />
        )}

        <ThemeStrip themeKey={themeKey} onChange={changeTheme} />

        <SearchInput
          query={query}
          onChange={setQuery}
          onSearch={handleSearch}
          inputRef={inputRef}
          sourceCount={enabledAdapters.length}
          totalSources={ADAPTERS.length}
        />

        {/* Quick search settings (layout + author search), always visible under the search bar */}
        <SearchControls
          settings={settings}
          onSave={saveSettings}
          onOpenSettings={() => setActivePanel("settings")}
        />

        {hasSearched && resultsReady && (
          <FilterBar
            sectionStates={sectionStates}
            filterState={filterState}
            onChange={setFilterState}
          />
        )}

        {hasSearched && (
          <div className="space-y-12">
            {/* Progress, the searched-source count and errors, in both views. The result list
                itself stays hidden until the final sort is known — see resultsReady. */}
            <SearchStatusBar
              sectionStates={sectionStates}
              adapters={searchedAdapters}
              totalSources={ADAPTERS.length}
              searchKey={searchCount}
              onRetry={() => handleRerun(executedQuery)}
              onAddSources={() => { setActivePanel("settings"); window.scrollTo({ top: 0 }); }}
            />

            {!resultsReady ? (
              /* ── Loading — hold the list until every adapter settles (no reshuffle) ── */
              <div className="py-6 space-y-2">
                {/* v0.49 — sources are done; the on-device reranker is still working */}
                {allDone && semanticOn && !semanticSettled && (
                  <div className="flex items-center gap-2">
                    <span className="pulse-dot mono-font text-[9px] text-amber-700">●</span>
                    <span className="mono-font text-[9px] uppercase tracking-widest text-stone-500">
                      {semanticStatus === "loading-model"
                        ? `Downloading semantic model (one time, ${MODEL_SIZE_MB} MB)${semanticProgress?.progress ? ` · ${Math.round(semanticProgress.progress)}%` : "…"}`
                        : "Ordering results by meaning…"}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* D2 — sparse results prompt */}
                {isSparseResults && !failedWithNoResults && (
                  <div className="border border-amber-300 bg-amber-50/60 px-4 py-3">
                    <p className="mono-font text-[10px] uppercase tracking-widest text-amber-900">
                      Few results found — try different keywords, or use <strong>;</strong> to search multiple terms at once (e.g. <em>climate; global warming</em>).
                    </p>
                  </div>
                )}

                {isUnified ? (
                  /* ── Unified view ── */
                  <UnifiedResultList
                    filteredSections={filteredSections}
                    sectionStates={sectionStates}
                    onCopy={copyText}
                    copied={copied}
                    isInLibrary={lib.isInLibrary}
                    onToggleLibrary={lib.toggle}
                    onLoadMoreAll={handleLoadMoreAll}
                    searchKey={searchCount}
                    sortBy={filterState.sortBy}
                  />
                ) : (
                  /* ── Source view ── */
                  <>
                    {withResults.map(adapter => (
                      <SourceSection
                        key={adapter.id}
                        adapter={adapter}
                        state={filteredSections[adapter.id] || {}}
                        onCopy={copyText}
                        copied={copied}
                        isInLibrary={lib.isInLibrary}
                        onToggleLibrary={lib.toggle}
                        onLoadMore={loadMore}
                      />
                    ))}

                    {/* Zero-result sources — collapsed chip row at bottom */}
                    {withoutResults.length > 0 && (
                      <div className="border-t border-stone-200 pt-5">
                        <p className="mono-font text-[9px] uppercase tracking-widest text-stone-400 mb-2">
                          No matches in
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {withoutResults.map(a => (
                            <span
                              key={a.id}
                              className={`mono-font text-[9px] uppercase tracking-widest ${a.color.bg} ${a.color.text} px-2 py-0.5 opacity-30`}
                            >
                              {a.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* D3 — external launcher prompt on sparse results */}
                {isSparseResults && !failedWithNoResults && (
                  <p className="mono-font text-[10px] uppercase tracking-widest text-stone-500">
                    No API results? These external archives may have what you need ↓
                  </p>
                )}
                <LauncherBlock query={query} launchers={LAUNCHERS} />
              </>
            )}
          </div>
        )}

        {!hasSearched && loaded && (
          <div className="py-12 text-center">
            <p className="display-font italic text-xl text-stone-600 mb-6">
              Type a topic, hit search. Multiple databases at once.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-2xl mx-auto">
              {enabledAdapters.map(a => (
                <div key={a.id} className="border border-stone-400 p-3 text-left">
                  <div className={`mono-font text-[10px] uppercase tracking-widest inline-block ${a.color.bg} ${a.color.text} px-2 py-1 mb-2`}>{a.name}</div>
                  <p className="text-xs text-stone-600 leading-relaxed">{a.tagline}</p>
                </div>
              ))}
            </div>
            {offCount > 0 && (
              <button
                type="button"
                onClick={() => { setActivePanel("settings"); window.scrollTo({ top: 0 }); }}
                className="mt-6 min-h-[44px] text-xs text-amber-900 underline hover:text-red-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-current"
              >
                Add more sources ({offCount} are off) or custom journals
              </button>
            )}
          </div>
        )}

        <ConnectCard />
        <Footer onDevelopers={() => { setActivePanel("developers"); window.scrollTo({ top: 0 }); }} />
      </div>
      )}

      {showAuthModal && <AuthModal onDismiss={dismissModal} />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BillingProvider>
        <OpenCITE />
        <Analytics beforeSend={withoutSearchQuery} />
        <SpeedInsights beforeSend={withoutSearchQuery} />
      </BillingProvider>
    </AuthProvider>
  );
}

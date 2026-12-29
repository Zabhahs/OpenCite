// OpenCITE — useUrlQuery
// Keeps the executed search in the URL as `?q=` so results can be shared and reloaded, and so
// Back/Forward move between searches instead of leaving the app. This hook only reads and
// writes the URL: running a search (and counting it against the daily cap) stays with the
// caller. Other params (checkout, portal) and the hash routes are left untouched.

import { useCallback, useEffect, useRef } from "react";

const PARAM = "q";
const readQuery = () => (new URLSearchParams(window.location.search).get(PARAM) || "").trim();

//   ready                  — true once a search from the URL may run (settings, session, plan).
//   onQuery(q, fromHistory) — run `q`; fromHistory is true for Back/Forward, false on page load.
//   onClear()              — Back/Forward landed on a URL with no query.
// Returns setUrlQuery(q): record the query now on screen ("" for the home view).
export function useUrlQuery({ ready, onQuery, onClear }) {
  const shownRef = useRef("");       // the query the screen currently reflects
  const loadedRef = useRef(false);   // the page-load URL is read once
  const handlers = useRef(null);     // latest callbacks, so the listener never goes stale
  handlers.current = { onQuery, onClear };

  const setUrlQuery = useCallback((q) => {
    const next = q.trim();
    shownRef.current = next;
    if (readQuery() === next) return; // no duplicate history entry for a re-run
    const url = new URL(window.location.href);
    if (next) url.searchParams.set(PARAM, next);
    else url.searchParams.delete(PARAM);
    window.history.pushState(null, "", url);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const q = readQuery();
      if (q === shownRef.current) return; // hash-only navigation also fires popstate
      shownRef.current = q;
      if (q) handlers.current.onQuery(q, true);
      else handlers.current.onClear();
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!ready || loadedRef.current) return;
    loadedRef.current = true;
    const q = readQuery();
    if (!q || shownRef.current) return; // the visitor already searched by hand
    shownRef.current = q;
    handlers.current.onQuery(q, false);
  }, [ready]);

  return setUrlQuery;
}

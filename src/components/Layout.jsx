import React, { useState, useRef, useEffect } from "react";
import { THEMES } from "../constants/themes.js";
import { useAuth } from "../contexts/AuthContext.jsx";
import { useBilling } from "../contexts/BillingContext.jsx";
import { APP_VERSION, APP_NAME } from "../constants/app.js";

// ---------- AuthButton + SyncTooltip ----------

// Only live OAuth providers. Apple/Microsoft were quarantined in v0.41 (F-305) —
// they had no integration and rendered as dead "— soon" items. Revival dossier:
// docs/wiki/99-Archive/_quarantine/oauth-apple-microsoft.md.
const PROVIDERS = [
  { id: "google", label: "Google", active: true },
];

const TOOLTIP_KEY = "opencite_sync_tooltip_dismissed";

// Nav controls: 44px hit area around the same small text, plus a visible keyboard focus ring.
const FOCUS_RING = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-current";
const NAV_CONTROL = `inline-flex items-center min-h-[44px] mono-font text-xs uppercase tracking-widest text-stone-600 hover:text-red-900 transition ${FOCUS_RING}`;

function AuthButton() {
  const { user, status, signIn, signOut } = useAuth();
  const [open, setOpen]       = useState(false);
  const [tooltip, setTooltip] = useState(false);
  const ref = useRef(null);

  // Shown at most once: the flag is written when the tooltip appears, not only on dismissal.
  useEffect(() => {
    if (status !== "unauthenticated") return;
    try { if (localStorage.getItem(TOOLTIP_KEY)) return; } catch { return; }
    const t = setTimeout(() => {
      try { localStorage.setItem(TOOLTIP_KEY, "1"); } catch {}
      setTooltip(true);
    }, 3000);
    return () => clearTimeout(t);
  }, [status]);

  useEffect(() => {
    if (!tooltip) return;
    const onKey = (e) => { if (e.key === "Escape") setTooltip(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [tooltip]);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const dismissTooltip = () => {
    try { localStorage.setItem(TOOLTIP_KEY, "1"); } catch {}
    setTooltip(false);
  };

  const handleOk = () => {
    dismissTooltip();
    setOpen(true);
  };

  if (status === "loading") return (
    <span className="mono-font text-xs uppercase tracking-widest text-stone-400 select-none">↳ …</span>
  );

  if (status === "authenticated") {
    const firstName = (user.name ?? "").split(" ")[0] || "user";
    return (
      <div className="relative" ref={ref}>
        <button onClick={() => setOpen(o => !o)} className={NAV_CONTROL}>
          ● {firstName}
        </button>
        {open && (
          <div className="absolute right-0 top-full mt-2 z-50 bg-white border-2 border-stone-900 min-w-[120px]">
            <button
              onClick={() => { setOpen(false); signOut(); }}
              className="block w-full text-left mono-font text-xs uppercase tracking-widest text-stone-600 hover:text-red-900 hover:bg-stone-50 px-4 py-3 transition"
            >
              ↳ sign out
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => { dismissTooltip(); setOpen(o => !o); }} className={NAV_CONTROL}>
        ↳ sign in
      </button>

      {tooltip && !open && (
        <div className="hidden sm:block absolute right-0 top-full mt-2 z-50 bg-white border-2 border-stone-900 w-[260px] p-4 shadow-sm">
          <p className="display-font text-sm text-stone-800 leading-snug mb-3">
            Sign in to sync your favourites and search history across devices!
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={handleOk}
              className={`min-h-[44px] mono-font text-xs uppercase tracking-widest bg-stone-900 text-amber-50 px-4 py-2 hover:bg-red-900 transition ${FOCUS_RING}`}
            >
              Sign in
            </button>
            <button type="button" onClick={dismissTooltip} className={NAV_CONTROL}>
              Close
            </button>
          </div>
        </div>
      )}

      {open && (
        <div className="absolute right-0 top-full mt-2 z-50 bg-white border-2 border-stone-900 w-[220px]">
          {/* The explanation the old first-visit modal carried. */}
          <p className="display-font text-xs text-stone-700 leading-snug px-4 py-3 border-b border-stone-200">
            Sign in to sync your saved library and search history. Search works without an account.
          </p>
          {PROVIDERS.map(p => (
            <button
              key={p.id}
              onClick={() => { setOpen(false); signIn(p.id); }}
              className="block w-full text-left mono-font text-xs uppercase tracking-widest text-stone-600 hover:text-red-900 hover:bg-stone-50 px-4 py-3 transition border-b border-stone-100 last:border-0"
            >
              ↳ {p.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- CreditsChip ----------
// F-311: live monthly-search balance. Reads BillingContext (mounted in App.jsx via
// BillingProvider, v0.41 F-300). v0.44 T3 contract: `unlimited` (admin/unmetered
// plan) → "∞" chip; balance unknown (anonymous, fetch failure, 503) → render
// nothing — never a fake 0. Finite balance → "N left".
function CreditsChip() {
  const { credits, unlimited, tier } = useBilling();
  // v0.46: these are API credits, not web searches (web searches use the daily cap in
  // src/lib/searchQuota.js, v0.47). Label them so.
  if (unlimited) {
    return (
      <span
        className="mono-font text-[10px] uppercase tracking-widest text-stone-600 select-none"
        title="Unlimited API credits (admin)"
      >
        ∞ api credits
      </span>
    );
  }
  if (credits == null || !Number.isFinite(credits)) return null;
  return (
    <span
      className="mono-font text-[10px] uppercase tracking-widest text-stone-600 select-none"
      title={tier === "free" ? "API credits (free accounts have none — the web app and the verify trial are free)" : "API credits: monthly allowance + purchased"}
    >
      {Number(credits).toLocaleString()} api credits
    </span>
  );
}

// ---------- Header ----------

export function Header({ adapters, totalSources, onAddSources, onLibrary, onHistory, onSettings, onPlans, onDevelopers, onLogoClick, libraryCount, historyCount, admin }) {
  const [shaking, setShaking] = useState(false);

  const handleEagleClick = () => {
    setShaking(true);
  };

  return (
    <header className="mb-10 md:mb-14">
      <div className="flex items-center justify-between mb-2">
        <span className="mono-font text-xs uppercase tracking-[0.3em] text-stone-600">
          {APP_VERSION} / {APP_NAME.toLowerCase()}
        </span>
        <div className="flex items-center gap-x-4 flex-wrap">
          <button onClick={onLibrary} className={NAV_CONTROL}>
            ★ library{libraryCount > 0 ? ` (${libraryCount})` : ""}
          </button>
          <button onClick={onHistory} className={NAV_CONTROL}>
            ↻ history{historyCount > 0 ? ` (${historyCount})` : ""}
          </button>
          <button onClick={onPlans} className={NAV_CONTROL}>
            ◇ plans
          </button>
          <button onClick={onDevelopers} className={NAV_CONTROL}>
            ⌥ developers
          </button>
          <CreditsChip />
          <button onClick={onSettings} className={NAV_CONTROL}>
            ⚙ settings
          </button>
          {admin && (
            <a href="#/admin/console" className={NAV_CONTROL}>
              ⚗ admin
            </a>
          )}
          <AuthButton />
        </div>
      </div>

      <div className="border-t-2 border-stone-900 pt-6">
        {/* Logo row — clickable title + eagle */}
        <div className="flex items-center gap-4 mb-3">
          <h1
            onClick={onLogoClick}
            className="display-font text-5xl md:text-7xl font-black leading-none cursor-pointer hover:text-red-900 transition-colors select-none app-title"
            style={{ letterSpacing: "-0.02em", color: "var(--ui-title-color)" }}
          >
            {APP_NAME}
          </h1>
          <img
            src="/android-chrome-512x512.png"
            alt={`${APP_NAME} eagle`}
            className={`h-16 md:h-24 w-auto select-none cursor-pointer hover:scale-110 eagle-header ${shaking ? "eagle-shake" : ""}`}
            draggable={false}
            onClick={handleEagleClick}
            onAnimationEnd={() => setShaking(false)}
          />
        </div>

        <p className="display-font italic text-lg md:text-xl text-stone-700 max-w-xl mb-4">
          A meta-search across free, open-access scholarly databases. Citations ready to paste.
        </p>

        {/* The sources a search will query now, not the whole catalogue. */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-stone-600">
            Search covers {adapters.length} of {totalSources} sources:
          </span>
          {adapters.map(a => (
            <span
              key={a.id}
              className={`mono-font text-xs uppercase tracking-widest ${a.color.bg} ${a.color.text} px-2 py-1`}
            >
              {a.name}
            </span>
          ))}
          {onAddSources && adapters.length < totalSources && (
            <button type="button" onClick={onAddSources} className={`min-h-[44px] text-xs text-stone-600 underline hover:text-red-900 ${FOCUS_RING}`}>
              Add more sources
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

// ---------- ThemeStrip ----------

export function ThemeStrip({ themeKey, onChange }) {
  return (
    <div className="flex items-center gap-2 mt-2 mb-2">
      <span className="mono-font text-[10px] uppercase tracking-widest text-stone-600">Theme</span>
      {Object.entries(THEMES).map(([key, t]) => (
        <button key={key} onClick={() => onChange(key)}
          aria-label={t.label}
          aria-pressed={themeKey === key}
          title={t.label}
          className={`w-5 h-5 border-2 transition ${themeKey === key ? "border-stone-900" : "border-transparent hover:border-stone-400"}`}
          style={{ background: t.swatch }} />
      ))}
    </div>
  );
}

// ---------- Footer ----------

export function Footer({ onDevelopers }) {
  return (
    <footer className="mt-12 pt-6 border-t border-stone-400">
      {/* v0.46: legal + developer surface behind the live Stripe checkout */}
      <p className="mono-font text-[10px] uppercase tracking-widest text-stone-600 leading-relaxed flex flex-wrap gap-x-3 gap-y-1">
        {onDevelopers ? <button type="button" onClick={onDevelopers} className="underline hover:text-red-900">Developers &amp; API</button> : <a href="/#developers" className="underline hover:text-red-900">Developers &amp; API</a>}
        <a href="/docs/" className="underline hover:text-red-900">API docs</a>
        <a href="/legal/terms.html" className="underline hover:text-red-900">Terms</a>
        <a href="/legal/privacy.html" className="underline hover:text-red-900">Privacy</a>
        <a href="/legal/refunds.html" className="underline hover:text-red-900">Refunds</a>
        <a href="/legal/contact.html" className="underline hover:text-red-900">Contact</a>
        {/* Replaces the floating Ko-fi widget: a plain link, no third-party script. */}
        <a href="https://ko-fi.com/L3L31YYTKM" target="_blank" rel="noopener noreferrer" className={`text-xs normal-case tracking-normal underline hover:text-red-900 ${FOCUS_RING}`}>Support on Ko-fi</a>
      </p>
    </footer>
  );
}

// ---------- AuthModal ----------
// Shown after 3 typed searches if unauthenticated, or when a paid action needs sign-in.
// Never opens on page load.
// Dismissed by signing in or clicking "Continue anonymously".
// Once dismissed, localStorage key 'opencite_auth_prompted' prevents re-showing.

export function AuthModal({ onDismiss }) {
  const { signIn } = useAuth();
  // F-312: focus trap (WCAG 2.1.2). Contain Tab/Shift+Tab within the modal, close on
  // Escape, and restore focus to the triggering element on unmount. Manual (no dependency)
  // since the modal has only two interactive buttons.
  const modalRef = useRef(null);
  useEffect(() => {
    const el = modalRef.current;
    if (!el) return;
    const prev = document.activeElement;
    const focusable = el.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusable[0]?.focus();
    const trap = (e) => {
      if (e.key === "Escape") { onDismiss(); return; }
      if (e.key !== "Tab" || !focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    el.addEventListener("keydown", trap);
    return () => { el.removeEventListener("keydown", trap); prev?.focus?.(); };
  }, [onDismiss]);
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.80)", backdropFilter: "blur(4px)" }}
      onClick={onDismiss}
    >
      <div
        ref={modalRef}
        className="bg-amber-50 border-2 border-stone-900 p-8 max-w-sm w-full mx-4"
        onClick={e => e.stopPropagation()}
      >
        {/* Brand row */}
        <div className="flex items-center gap-3 mb-5">
          <img
            src="/android-chrome-512x512.png"
            alt="OpenCITE"
            className="h-12 w-auto shrink-0"
            style={{ mixBlendMode: "multiply" }}
          />
          <div>
            <h2 className="display-font text-2xl font-black text-stone-900" style={{ letterSpacing: "-0.02em" }}>
              OpenCITE
            </h2>
            <p className="mono-font text-[9px] uppercase tracking-widest text-stone-500">
              Free scholarly search
            </p>
          </div>
        </div>

        <p className="display-font text-stone-800 leading-snug mb-6 text-sm">
          Sign in to sync your saved library and search history across all your devices.
        </p>

        {/* Google sign-in */}
        <button
          onClick={() => { signIn("google"); onDismiss(); }}
          className="w-full flex items-center justify-center gap-3 bg-white border-2 border-stone-900 px-4 py-3 mono-font text-xs uppercase tracking-widest text-stone-900 hover:bg-stone-900 hover:text-amber-50 transition mb-3"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </button>

        <button
          onClick={onDismiss}
          className="w-full mono-font text-[10px] uppercase tracking-widest text-stone-500 hover:text-stone-900 transition py-2"
        >
          Continue anonymously →
        </button>

        <p className="mono-font text-[9px] uppercase tracking-widest text-stone-400 mt-4 text-center leading-relaxed">
          Anonymous use always supported · Sign in anytime from the nav bar
        </p>
      </div>
    </div>
  );
}

export function ConnectCard() {
  return (
    <section className="mt-16">
      <div className="grid md:grid-cols-2 gap-4">

        <a
          href="https://ko-fi.com/L3L31YYTKM"
          target="_blank"
          rel="noopener noreferrer"
          className="group block p-6 border-2 border-stone-200 hover:border-[#00b9fe] bg-white hover:bg-blue-50/30 transition-all duration-200 no-underline"
        >
          <div className="flex items-start gap-4">
            <div
              className="flex-shrink-0 w-11 h-11 flex items-center justify-center text-2xl rounded-sm"
              style={{ backgroundColor: "#00b9fe" }}
            >
              ☕
            </div>
            <div>
              <h3 className="display-font text-base font-bold text-stone-900 mb-1 group-hover:text-[#00b9fe] transition-colors">
                Support on Ko-fi
              </h3>
              <p className="display-font italic text-sm text-stone-600 leading-snug mb-3">
                Support dev &amp; hosting costs!
              </p>
              <span
                className="inline-block mono-font text-[10px] uppercase tracking-widest px-3 py-1.5 transition group-hover:opacity-90"
                style={{ backgroundColor: "#00b9fe", color: "#fff" }}
              >
                ☕ buy a coffee ↗
              </span>
            </div>
          </div>
        </a>

        <a
          href="https://www.linkedin.com/in/shahbaz-yusuf/"
          target="_blank"
          rel="noopener noreferrer"
          className="group block p-6 border-2 border-stone-200 hover:border-stone-900 bg-white hover:bg-stone-50 transition-all duration-200 no-underline"
        >
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-11 h-11 flex items-center justify-center text-xl bg-[#0077b5] text-white rounded-sm">
              in
            </div>
            <div>
              <h3 className="display-font text-base font-bold text-stone-900 mb-1 group-hover:text-[#0077b5] transition-colors">
                Shahbaz Yusuf
              </h3>
              <p className="display-font italic text-sm text-stone-600 leading-snug mb-3">
                Connect with the creator on LinkedIn!
              </p>
              <span className="inline-block mono-font text-[10px] uppercase tracking-widest bg-stone-900 text-amber-50 px-3 py-1.5 group-hover:bg-[#0077b5] transition-colors">
                connect ↗
              </span>
            </div>
          </div>
        </a>

      </div>
    </section>
  );
}

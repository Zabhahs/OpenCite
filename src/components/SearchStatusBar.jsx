import React, { useState } from "react";

const ACTION = "min-h-[44px] text-xs underline hover:text-red-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-current";

// Status bar for both result views: progress while sources load, then how many were searched
// out of all available. Errors stay until the next search or an explicit dismiss.
// `adapters` is the set the current run queried, not the set enabled in Settings right now.
export function SearchStatusBar({ sectionStates, adapters, totalSources, searchKey, onRetry, onAddSources }) {
  const [dismissedKey, setDismissedKey] = useState("");

  const loadingCount = adapters.filter(a => sectionStates[a.id]?.loading).length;
  const allSettled = adapters.length > 0 && loadingCount === 0;
  const failed = adapters.filter(a => sectionStates[a.id]?.error);
  // A source with results AND an error failed on "load more", not on the search itself.
  const noResponse = failed.filter(a => !sectionStates[a.id].results);
  const noMore = failed.filter(a => sectionStates[a.id].results);
  const totalFailure = allSettled && noResponse.length === adapters.length;

  // Dismissal covers this search and this set of failures only.
  const errorKey = `${searchKey}:${failed.map(a => a.id).join(",")}`;
  const showError = allSettled && failed.length > 0 && dismissedKey !== errorKey;
  const names = (list) => list.map(a => a.name).join(", ");

  return (
    <div className="mb-5 space-y-2">
      <div role="status" className="flex items-center gap-x-3 flex-wrap text-xs text-stone-600">
        {!allSettled ? (
          <>
            <span aria-hidden="true" className="pulse-dot text-amber-700">●</span>
            <span>
              Searching {adapters.length} of {totalSources} sources, {loadingCount} still loading…
            </span>
          </>
        ) : (
          <>
            <span>Searched {adapters.length} of {totalSources} sources</span>
            {adapters.length < totalSources && (
              <button type="button" onClick={onAddSources} className={ACTION}>
                Add more sources
              </button>
            )}
          </>
        )}
      </div>

      {showError && (
        <div
          role={totalFailure ? "alert" : "status"}
          className="flex items-center gap-x-4 flex-wrap border border-red-900 bg-white px-3 py-1 text-xs text-red-900"
        >
          <span>
            {totalFailure
              ? `Search failed. No results from ${names(noResponse)}. Check your connection, then retry.`
              : [
                  noResponse.length > 0 && `Failed to respond: ${names(noResponse)}.`,
                  noMore.length > 0 && `Couldn't load more from ${names(noMore)}.`,
                ].filter(Boolean).join(" ")}
          </span>
          <button type="button" onClick={onRetry} className={ACTION}>Retry</button>
          <button type="button" onClick={() => setDismissedKey(errorKey)} className={ACTION}>Dismiss</button>
        </div>
      )}
    </div>
  );
}

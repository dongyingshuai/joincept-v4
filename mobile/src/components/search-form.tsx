"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

type Labels = Record<"papers" | "academics" | "groups", string>;
type Suggestion = { href: string; label: string; type: keyof Labels };

export function SearchForm({ query, type, labels }: {
  query: string;
  type: string;
  labels: Labels & { field: string; placeholder: string; submit: string; suggestions: string };
}) {
  const [value, setValue] = useState(query);
  const [result, setResult] = useState<{ query: string; items: Suggestion[] } | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const suggestionNav = useRef<HTMLElement>(null);
  const suggestionsId = useId();
  const term = value.trim();
  const suggestions = !dismissed && result?.query === term ? result.items : [];

  function navigateSuggestions(event: KeyboardEvent<HTMLInputElement | HTMLAnchorElement>, position?: number) {
    if (!suggestions.length || event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setDismissed(true);
      field.current?.focus();
      return;
    }
    const links = suggestionNav.current?.querySelectorAll("a");
    if (!links?.length) return;
    let next: number | undefined;
    if (event.key === "ArrowDown") next = position === undefined ? 0 : Math.min(position + 1, links.length - 1);
    if (event.key === "ArrowUp") next = position === undefined ? links.length - 1 : Math.max(position - 1, 0);
    if (position !== undefined && event.key === "Home") next = 0;
    if (position !== undefined && event.key === "End") next = links.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    links[next]?.focus();
  }

  useEffect(() => {
    if (term === query || term.length < 2 || term.length > 80 || !["all", "papers", "academics", "groups"].includes(type)) return;
    const request = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: term, type });
        const response = await fetch(`/api/v1/search/suggestions?${params}`, { signal: request.signal });
        if (!response.ok) return;
        const items: Suggestion[] = await response.json();
        if (!request.signal.aborted) setResult({ query: term, items });
      } catch {
        // The standard search form continues to work if suggestions are unavailable.
      }
    }, 280);
    return () => { window.clearTimeout(timer); request.abort(); };
  }, [query, term, type]);

  return <div className="stack">
    <form className="search-form" action="/search" role="search">
      <input ref={field} type="search" aria-label={labels.field} aria-controls={suggestionsId} name="q" value={value}
        onChange={(event) => { setValue(event.target.value); setDismissed(false); }} onKeyDown={navigateSuggestions}
        maxLength={250} required autoComplete="off" placeholder={labels.placeholder} />
      {type !== "all" && <input type="hidden" name="type" value={type} />}
      <button><Search size={17} />{labels.submit}</button>
    </form>
    <div id={suggestionsId} aria-live="polite">
      {suggestions.length > 0 && <nav ref={suggestionNav} aria-label={labels.suggestions} className="search-suggestions">
        <ul>{suggestions.map((suggestion, index) => <li key={suggestion.href}>
          <Link href={suggestion.href} onKeyDown={(event) => navigateSuggestions(event, index)}>
            <span>{suggestion.label}</span><small>{labels[suggestion.type]}</small>
          </Link>
        </li>)}</ul>
      </nav>}
    </div>
  </div>;
}

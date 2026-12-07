"use client";

import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "bestbet_hidden_leagues";

function loadHidden(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

function shortLeagueName(league: string) {
  return league
    .replace(/\s*-\s*(Italy|Spain|Germany|France|England)\s*$/i, "")
    .replace(/^UEFA\s+/i, "")
    .trim();
}

export function LeagueFilter({
  leagues,
  labels,
  onChange,
}: {
  leagues: string[];
  labels: { all: string; filter: string };
  onChange: (hidden: Set<string>) => void;
}) {
  const leaguesKey = leagues.slice().sort().join("\u0001");
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [hydratedKey, setHydratedKey] = useState("");

  useEffect(() => {
    const initial = new Set(loadHidden().filter((l) => leagues.includes(l)));
    setHidden(initial);
    setHydratedKey(leaguesKey);
    onChange(initial);
  }, [leaguesKey]); // eslint-disable-line react-hooks/exhaustive-deps -- stable key for league set

  useEffect(() => {
    if (hydratedKey !== leaguesKey) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...hidden]));
    onChange(hidden);
  }, [hidden, hydratedKey, leaguesKey, onChange]);

  const sorted = useMemo(
    () => [...leagues].sort((a, b) => a.localeCompare(b)),
    [leaguesKey], // eslint-disable-line react-hooks/exhaustive-deps -- sorted from current leagues
  );

  if (sorted.length <= 1) return null;

  function toggle(league: string) {
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(league)) next.delete(league);
      else next.add(league);
      if (next.size >= sorted.length) next.delete(league);
      return next;
    });
  }

  function showAll() {
    setHidden(new Set());
  }

  return (
    <div className="mt-3 space-y-1.5">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <p className="text-[11px] font-medium text-[var(--muted)]">
          {labels.filter}
        </p>
        {hidden.size > 0 && (
          <button
            type="button"
            onClick={showAll}
            className="text-[11px] font-medium text-[var(--accent)] active:opacity-70"
          >
            {labels.all}
          </button>
        )}
      </div>
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {sorted.map((league) => {
          const shown = !hidden.has(league);
          return (
            <button
              key={league}
              type="button"
              onClick={() => toggle(league)}
              aria-pressed={shown}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium active:opacity-80 ${
                shown
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--surface-2)] text-[var(--muted)] line-through"
              }`}
            >
              {shortLeagueName(league)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

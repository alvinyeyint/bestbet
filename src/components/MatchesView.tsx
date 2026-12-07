"use client";

import { useCallback, useMemo, useState } from "react";
import { LeagueFilter } from "@/components/LeagueFilter";
import { MatchCard } from "@/components/MatchCard";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { tReplace } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

type MatchRow = {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  kickoffAt: string;
  status: string;
  homeScore: number | null;
  awayScore: number | null;
};

export function MatchesView({
  matches,
  locale,
  dict,
  statusLabel,
}: {
  matches: MatchRow[];
  locale: Locale;
  dict: Dictionary;
  statusLabel: string;
}) {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const onHiddenChange = useCallback((next: Set<string>) => {
    setHidden(next);
  }, []);

  const leagues = useMemo(() => {
    const set = new Set(matches.map((m) => m.league).filter(Boolean));
    return [...set];
  }, [matches]);

  const visible = useMemo(
    () => matches.filter((m) => !hidden.has(m.league)),
    [matches, hidden],
  );

  return (
    <div>
      <div className="px-4">
        <LeagueFilter
          leagues={leagues}
          labels={{ all: dict.showAllLeagues, filter: dict.filterLeagues }}
          onChange={onHiddenChange}
        />
      </div>
      <div className="mt-2">
        {visible.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-[var(--muted)]">
            {tReplace(dict.noMatches, { status: statusLabel })}
          </p>
        ) : (
          visible.map((m) => (
            <MatchCard
              key={m.id}
              id={m.id}
              homeTeam={m.homeTeam}
              awayTeam={m.awayTeam}
              league={m.league}
              kickoffAt={m.kickoffAt}
              status={m.status}
              homeScore={m.homeScore}
              awayScore={m.awayScore}
              locale={locale}
              dict={dict}
            />
          ))
        )}
      </div>
    </div>
  );
}

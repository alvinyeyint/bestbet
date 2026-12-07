"use client";

import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";
import {
  formatKickoff,
  matchStatusLabel,
  statusBadgeClass,
} from "@/lib/format";

type MatchCardProps = {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  kickoffAt: Date | string;
  status: string;
  homeScore?: number | null;
  awayScore?: number | null;
};

export function MatchCard(m: MatchCardProps) {
  const { locale, dict } = useI18n();
  const showScore = m.status === "LIVE" || m.status === "FINISHED";

  return (
    <Link
      href={`/matches/${m.id}`}
      className="block border-b border-[var(--line)] px-4 py-3 transition active:bg-[var(--surface-2)]"
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--muted)]">{m.league}</span>
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${statusBadgeClass(m.status)}`}
        >
          {matchStatusLabel(m.status, dict)}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-[var(--ink)]">{m.homeTeam}</p>
          <p className="truncate font-medium text-[var(--ink)]">{m.awayTeam}</p>
        </div>
        {showScore ? (
          <div className="text-right font-semibold tabular-nums text-[var(--ink)]">
            <p>{m.homeScore ?? 0}</p>
            <p>{m.awayScore ?? 0}</p>
          </div>
        ) : (
          <p className="shrink-0 text-xs text-[var(--muted)]">
            {formatKickoff(m.kickoffAt, locale)}
          </p>
        )}
      </div>
      {showScore && (
        <p className="mt-1 text-xs text-[var(--muted)]">
          {formatKickoff(m.kickoffAt, locale)}
        </p>
      )}
    </Link>
  );
}

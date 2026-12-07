import Link from "next/link";
import {
  formatKickoff,
  matchStatusLabel,
  statusBadgeClass,
} from "@/lib/format";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

type MatchCardProps = {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  kickoffAt: Date | string;
  status: string;
  homeScore?: number | null;
  awayScore?: number | null;
  locale: Locale;
  dict: Dictionary;
};

export function MatchCard(m: MatchCardProps) {
  const showScore = m.status === "LIVE" || m.status === "FINISHED";
  const kickoff = formatKickoff(m.kickoffAt, m.locale);

  return (
    <Link
      href={`/matches/${m.id}`}
      prefetch={false}
      className="list-row block border-b border-[var(--line)] px-4 py-3 active:bg-[var(--surface-2)]"
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--muted)]">{m.league}</span>
        <span
          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${statusBadgeClass(m.status)}`}
        >
          {matchStatusLabel(m.status, m.dict)}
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
          <p className="shrink-0 text-xs text-[var(--muted)]">{kickoff}</p>
        )}
      </div>
      {showScore && (
        <p className="mt-1 text-xs text-[var(--muted)]">{kickoff}</p>
      )}
    </Link>
  );
}

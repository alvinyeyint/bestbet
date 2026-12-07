import { notFound } from "next/navigation";
import { OddsBoard } from "@/components/OddsBoard";
import { RefreshOddsButton } from "@/components/RefreshOddsButton";
import { ShareRatesButton } from "@/components/ShareRatesButton";
import { prisma } from "@/lib/db";
import { formatKickoff, matchStatusLabel, statusBadgeClass } from "@/lib/format";
import { getI18n } from "@/lib/i18n/locale";
import { getLatestOdds } from "@/lib/odds/refresh";
import type { MarketType, Selection } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { locale, dict } = await getI18n();

  const match = await prisma.match.findUnique({ where: { id } });
  if (!match) notFound();

  const odds = await getLatestOdds(match.id);

  const typedOdds = odds.map((o) => ({
    market: o.market as MarketType,
    selection: o.selection as Selection,
    line: o.line,
    price: o.price,
    source: o.source,
    capturedAt: o.capturedAt,
  }));

  return (
    <div className="space-y-5 px-4 py-4">
      <div>
        <div className="mb-2 flex items-center gap-2">
          <span className="text-xs text-[var(--muted)]">{match.league}</span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${statusBadgeClass(
              match.status,
            )}`}
          >
            {matchStatusLabel(match.status, dict)}
          </span>
        </div>
        <h2 className="text-xl font-semibold leading-tight text-[var(--ink)]">
          {match.homeTeam}
          <span className="mx-2 text-[var(--muted)]">{dict.vs}</span>
          {match.awayTeam}
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {formatKickoff(match.kickoffAt, locale)}
        </p>
        {(match.status === "LIVE" || match.status === "FINISHED") && (
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {match.homeScore ?? 0} – {match.awayScore ?? 0}
          </p>
        )}
      </div>

      <OddsBoard
        odds={typedOdds}
        homeTeam={match.homeTeam}
        awayTeam={match.awayTeam}
      />

      <div className="flex gap-2">
        <ShareRatesButton
          homeTeam={match.homeTeam}
          awayTeam={match.awayTeam}
          league={match.league}
          kickoffAt={match.kickoffAt.toISOString()}
          odds={typedOdds.map((o) => ({
            market: o.market,
            selection: o.selection,
            line: o.line,
            price: o.price,
          }))}
        />
        <RefreshOddsButton matchId={match.id} />
      </div>
    </div>
  );
}

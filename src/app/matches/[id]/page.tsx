import Link from "next/link";
import { notFound } from "next/navigation";
import { FinishMatchForm } from "@/components/FinishMatchForm";
import { OddsBoard } from "@/components/OddsBoard";
import { RefreshOddsButton } from "@/components/RefreshOddsButton";
import { ShareRatesButton } from "@/components/ShareRatesButton";
import { requireMembership } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  formatKickoff,
  formatTime,
  matchStatusLabel,
  statusBadgeClass,
} from "@/lib/format";
import { tReplace } from "@/lib/i18n/dictionaries";
import { getI18n } from "@/lib/i18n/locale";
import { getLatestOdds } from "@/lib/odds/refresh";
import type { MarketType, Selection } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const membership = await requireMembership();
  const { id } = await params;
  const { locale, dict } = await getI18n();

  const match = await prisma.match.findFirst({
    where: { id, organizationId: membership.organizationId },
  });
  if (!match) notFound();

  const [odds, pendingCount] = await Promise.all([
    getLatestOdds(match.id),
    prisma.bet.count({
      where: {
        matchId: match.id,
        status: "PENDING",
        ...(membership.role === "AGENT"
          ? { agentId: membership.agentProfileId ?? "__none__" }
          : { organizationId: membership.organizationId }),
      },
    }),
  ]);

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
        dict={dict}
        updatedAtLabel={
          typedOdds[0]?.capturedAt
            ? formatTime(typedOdds[0].capturedAt, locale)
            : null
        }
      />

      <div className="flex flex-wrap gap-2">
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
        {membership.role === "AGENT" &&
          match.status !== "FINISHED" &&
          match.status !== "CANCELLED" && (
            <Link
              href={`/bets/new?matchId=${match.id}`}
              className="rounded-xl bg-[var(--accent)] px-3 py-2 text-sm font-semibold text-white"
            >
              {dict.recordBet}
            </Link>
          )}
      </div>

      {pendingCount > 0 && (
        <p className="text-xs text-[var(--muted)]">
          {tReplace(
            pendingCount === 1 ? dict.pendingBets : dict.pendingBetsPlural,
            { count: pendingCount },
          )}
        </p>
      )}

      {(match.status === "LIVE" || match.status === "UPCOMING") && (
        <FinishMatchForm
          matchId={match.id}
          homeTeam={match.homeTeam}
          awayTeam={match.awayTeam}
          initialHome={match.homeScore ?? 0}
          initialAway={match.awayScore ?? 0}
        />
      )}
    </div>
  );
}

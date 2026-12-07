import Link from "next/link";
import {
  agentBetFilter,
  requireMembership,
} from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  betStatusLabel,
  formatKickoff,
  formatPrice,
  marketLabel,
  selectionLabel,
  statusBadgeClass,
} from "@/lib/format";
import { tReplace } from "@/lib/i18n/dictionaries";
import { getI18n } from "@/lib/i18n/locale";
import type { BetStatus, MarketType, Selection } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BetsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const membership = await requireMembership();
  const params = await searchParams;
  const { locale, dict } = await getI18n();
  const filter = params.filter === "settled" ? "settled" : "pending";
  const scope = agentBetFilter(membership);

  const bets = await prisma.bet.findMany({
    where: {
      ...scope,
      ...(filter === "pending"
        ? { status: "PENDING" }
        : { status: { not: "PENDING" } }),
    },
    include: {
      customer: true,
      match: true,
      agent: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between gap-2 px-4 pt-4">
        <div className="flex flex-1 gap-1">
          {(
            [
              { key: "pending", label: dict.filterPending },
              { key: "settled", label: dict.filterSettled },
            ] as const
          ).map((tab) => (
            <Link
              key={tab.key}
              href={`/bets?filter=${tab.key}`}
              className={`flex-1 rounded-lg px-3 py-2 text-center text-sm font-medium ${
                filter === tab.key
                  ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm ring-1 ring-[var(--line)]"
                  : "text-[var(--muted)]"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
        {membership.role === "AGENT" && (
          <Link
            href="/"
            className="shrink-0 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white"
          >
            {dict.recordBet}
          </Link>
        )}
      </div>

      <div className="mt-2">
        {bets.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-[var(--muted)]">
            {tReplace(dict.noBets, {
              filter:
                filter === "pending" ? dict.filterPending : dict.filterSettled,
            })}
          </p>
        ) : (
          bets.map((bet) => (
            <Link
              key={bet.id}
              href={`/matches/${bet.matchId}`}
              className="block border-b border-[var(--line)] px-4 py-3"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{bet.customer.name}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${statusBadgeClass(bet.status)}`}
                >
                  {betStatusLabel(bet.status, dict)}
                </span>
              </div>
              {membership.role === "ADMIN" && (
                <p className="text-xs text-[var(--muted)]">{bet.agent.name}</p>
              )}
              <p className="text-sm text-[var(--ink)]">
                {bet.match.homeTeam} {dict.vs} {bet.match.awayTeam}
              </p>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {marketLabel(bet.market as MarketType, dict)} ·{" "}
                {selectionLabel(
                  bet.market as MarketType,
                  bet.selection as Selection,
                  dict,
                  bet.line,
                  bet.match.homeTeam,
                  bet.match.awayTeam,
                )}{" "}
                @ {formatPrice(bet.odds)}
              </p>
              <div className="mt-1 flex justify-between text-xs text-[var(--muted)]">
                <span>
                  {dict.stake} {bet.stake.toLocaleString()}
                </span>
                <span>
                  {bet.status === "WON"
                    ? tReplace(dict.payout, {
                        amount: bet.potentialPayout.toLocaleString(),
                      })
                    : bet.status === ("PENDING" as BetStatus)
                      ? tReplace(dict.toWin, {
                          amount: bet.potentialPayout.toLocaleString(),
                        })
                      : formatKickoff(bet.createdAt, locale)}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

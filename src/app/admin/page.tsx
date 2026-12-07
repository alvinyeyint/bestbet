import Link from "next/link";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  betStatusLabel,
  formatKickoff,
  formatPrice,
  marketLabel,
  selectionLabel,
  statusBadgeClass,
} from "@/lib/format";
import { getI18n } from "@/lib/i18n/locale";
import { tReplace } from "@/lib/i18n/dictionaries";
import {
  periodRange,
  summarizeBets,
  type ReportPeriod,
} from "@/lib/reports";
import type { MarketType, Selection } from "@/lib/types";

export const dynamic = "force-dynamic";

const PERIODS: ReportPeriod[] = ["daily", "weekly", "monthly"];

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; agentId?: string }>;
}) {
  const membership = await requireRole("ADMIN");
  const params = await searchParams;
  const { locale, dict } = await getI18n();
  const period = (
    PERIODS.includes(params.period as ReportPeriod)
      ? params.period
      : "daily"
  ) as ReportPeriod;
  const agentId = params.agentId || "";

  const { from, to } = periodRange(period);
  const agents = await prisma.agentProfile.findMany({
    where: { organizationId: membership.organizationId },
    orderBy: { name: "asc" },
  });

  const bets = await prisma.bet.findMany({
    where: {
      organizationId: membership.organizationId,
      createdAt: { gte: from, lte: to },
      ...(agentId ? { agentId } : {}),
    },
    include: { customer: true, match: true, agent: true },
    orderBy: { createdAt: "desc" },
  });

  const summary = summarizeBets(bets);
  const periodLabel =
    period === "daily"
      ? dict.periodDaily
      : period === "weekly"
        ? dict.periodWeekly
        : dict.periodMonthly;

  return (
    <div className="space-y-4 px-4 py-4">
      <div>
        <h2 className="text-lg font-semibold text-[var(--ink)]">
          {dict.dashboardTitle}
        </h2>
        <p className="text-sm text-[var(--muted)]">{dict.dashboardSubtitle}</p>
      </div>

      <div className="flex gap-1 rounded-xl bg-[var(--surface-2)] p-1">
        {PERIODS.map((key) => (
          <Link
            key={key}
            href={`/admin?period=${key}${agentId ? `&agentId=${agentId}` : ""}`}
            className={`flex-1 rounded-lg px-2 py-2 text-center text-sm font-medium ${
              period === key
                ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm"
                : "text-[var(--muted)]"
            }`}
          >
            {key === "daily"
              ? dict.periodDaily
              : key === "weekly"
                ? dict.periodWeekly
                : dict.periodMonthly}
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/admin?period=${period}`}
          className={`rounded-full px-3 py-1 text-xs ${
            !agentId
              ? "bg-[var(--accent)] text-white"
              : "bg-[var(--surface-2)] text-[var(--muted)]"
          }`}
        >
          {dict.allAgents}
        </Link>
        {agents.map((a) => (
          <Link
            key={a.id}
            href={`/admin?period=${period}&agentId=${a.id}`}
            className={`rounded-full px-3 py-1 text-xs ${
              agentId === a.id
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--surface-2)] text-[var(--muted)]"
            }`}
          >
            {a.name}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Stat label={dict.reportBets} value={String(summary.betCount)} />
        <Stat
          label={dict.reportStake}
          value={summary.stakeTotal.toLocaleString()}
        />
        <Stat
          label={dict.reportPending}
          value={`${summary.pendingCount} / ${summary.pendingStake.toLocaleString()}`}
        />
        <Stat
          label={dict.reportNetPl}
          value={summary.netPl.toLocaleString()}
        />
        <Stat label={dict.betStatus.WON} value={String(summary.wonCount)} />
        <Stat label={dict.betStatus.LOST} value={String(summary.lostCount)} />
      </div>

      <p className="text-xs text-[var(--muted)]">
        {periodLabel}: {formatKickoff(from, locale)} →{" "}
        {formatKickoff(to, locale)}
      </p>

      <div className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
        {bets.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-[var(--muted)]">
            {tReplace(dict.noBets, { filter: periodLabel })}
          </p>
        ) : (
          bets.map((bet) => (
            <div key={bet.id} className="px-4 py-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{bet.customer.name}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${statusBadgeClass(bet.status)}`}
                >
                  {betStatusLabel(bet.status, dict)}
                </span>
              </div>
              <p className="text-xs text-[var(--muted)]">{bet.agent.name}</p>
              <p className="text-sm">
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
                @ {formatPrice(bet.odds)} · {dict.stake}{" "}
                {bet.stake.toLocaleString()}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3">
      <p className="text-[11px] text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--ink)]">
        {value}
      </p>
    </div>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BetForm } from "@/components/BetForm";
import {
  agentCustomerFilter,
  requireMembership,
} from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getI18n } from "@/lib/i18n/locale";
import { getLatestOdds } from "@/lib/odds/refresh";
import type { MarketType, Selection } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function NewBetPage({
  searchParams,
}: {
  searchParams: Promise<{ matchId?: string }>;
}) {
  const membership = await requireMembership();
  if (membership.role === "AGENT" && !membership.agentProfileId) {
    redirect("/auth/pending");
  }

  const { matchId } = await searchParams;
  const { dict } = await getI18n();

  if (!matchId) {
    return (
      <div className="px-4 py-10 text-center text-sm text-[var(--muted)]">
        {dict.pickMatchFirst}{" "}
        <Link href="/" className="text-[var(--accent)] underline">
          {dict.browseMatches}
        </Link>
      </div>
    );
  }

  const match = await prisma.match.findFirst({
    where: { id: matchId, organizationId: membership.organizationId },
  });
  if (!match) notFound();

  const [customers, odds] = await Promise.all([
    prisma.customer.findMany({
      where: agentCustomerFilter(membership),
      orderBy: { name: "asc" },
    }),
    getLatestOdds(match.id),
  ]);

  return (
    <div className="space-y-4 px-4 py-4">
      <div>
        <p className="text-xs text-[var(--muted)]">{match.league}</p>
        <h2 className="text-lg font-semibold">
          {match.homeTeam} {dict.vs} {match.awayTeam}
        </h2>
        <p className="text-sm text-[var(--muted)]">{dict.recordCustomerBet}</p>
      </div>
      <BetForm
        matchId={match.id}
        homeTeam={match.homeTeam}
        awayTeam={match.awayTeam}
        customers={customers}
        odds={odds.map((o) => ({
          id: o.id,
          market: o.market as MarketType,
          selection: o.selection as Selection,
          line: o.line,
          price: o.price,
        }))}
      />
    </div>
  );
}

import { MatchesView } from "@/components/MatchesView";
import { StatusTabs } from "@/components/StatusTabs";
import { requireMembership } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getI18n } from "@/lib/i18n/locale";
import type { MatchStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID: MatchStatus[] = ["UPCOMING", "LIVE", "FINISHED"];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const membership = await requireMembership();
  const params = await searchParams;
  const { locale, dict } = await getI18n();
  const status = (
    VALID.includes(params.status as MatchStatus) ? params.status : "UPCOMING"
  ) as MatchStatus;

  const matches = await prisma.match.findMany({
    where: { organizationId: membership.organizationId, status },
    orderBy: { kickoffAt: status === "FINISHED" ? "desc" : "asc" },
  });

  return (
    <div>
      <div className="px-4 pt-3">
        <StatusTabs active={status} dict={dict} />
      </div>
      <MatchesView
        locale={locale}
        dict={dict}
        statusLabel={dict.matchStatus[status]}
        matches={matches.map((m) => ({
          id: m.id,
          homeTeam: m.homeTeam,
          awayTeam: m.awayTeam,
          league: m.league,
          kickoffAt: m.kickoffAt.toISOString(),
          status: m.status,
          homeScore: m.homeScore,
          awayScore: m.awayScore,
        }))}
      />
    </div>
  );
}

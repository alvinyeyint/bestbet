import { MatchCard } from "@/components/MatchCard";
import { StatusTabs } from "@/components/StatusTabs";
import { prisma } from "@/lib/db";
import { getI18n } from "@/lib/i18n/locale";
import { tReplace } from "@/lib/i18n/dictionaries";
import type { MatchStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID: MatchStatus[] = ["UPCOMING", "LIVE", "FINISHED"];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const { dict } = await getI18n();
  const status = (
    VALID.includes(params.status as MatchStatus) ? params.status : "UPCOMING"
  ) as MatchStatus;

  const matches = await prisma.match.findMany({
    where: { status },
    orderBy: { kickoffAt: status === "FINISHED" ? "desc" : "asc" },
  });

  return (
    <div>
      <div className="px-4 pt-4">
        <StatusTabs active={status} />
      </div>
      <div className="mt-2">
        {matches.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-[var(--muted)]">
            {tReplace(dict.noMatches, {
              status: dict.matchStatus[status],
            })}
          </p>
        ) : (
          matches.map((m) => (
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
            />
          ))
        )}
      </div>
    </div>
  );
}

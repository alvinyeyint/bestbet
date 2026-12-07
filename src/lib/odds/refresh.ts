import { prisma } from "@/lib/db";
import {
  allowDemoFallback,
  DemoOddsProvider,
  getOddsProvider,
} from "@/lib/odds/provider";

const DEFAULT_MIN_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

export async function refreshOddsForMatch(
  matchId: string,
  organizationId?: string,
) {
  const match = await prisma.match.findFirst({
    where: {
      id: matchId,
      ...(organizationId ? { organizationId } : {}),
    },
  });
  if (!match) throw new Error("Match not found");

  const minIntervalMs = Number(
    process.env.ODDS_REFRESH_MIN_INTERVAL_MS ?? String(DEFAULT_MIN_INTERVAL_MS),
  );

  const latestSnapshot = await prisma.oddsSnapshot.findFirst({
    where: { matchId: match.id },
    orderBy: { capturedAt: "desc" },
  });

  if (
    latestSnapshot &&
    Date.now() - latestSnapshot.capturedAt.getTime() < minIntervalMs
  ) {
    return 0;
  }

  const provider = getOddsProvider();
  const key = match.externalId || match.id;

  let odds;
  try {
    odds = await provider.getOdds(key);
  } catch (e) {
    if (!allowDemoFallback()) throw e;
    console.warn(
      "Odds provider failed for match; falling back to demo odds:",
      e instanceof Error ? e.message : e,
    );
    odds = await new DemoOddsProvider().getOdds(key);
  }

  await prisma.oddsSnapshot.createMany({
    data: odds.map((o) => ({
      matchId: match.id,
      market: o.market,
      selection: o.selection,
      line: o.line ?? null,
      price: o.price,
      source: o.source,
    })),
  });

  return odds.length;
}

export async function syncFixturesFromProvider(organizationId: string) {
  const provider = getOddsProvider();

  let rows;
  try {
    rows = provider.getFixturesWithOdds
      ? await provider.getFixturesWithOdds()
      : (await provider.getFixtures()).map((f) => ({ ...f, odds: [] }));
  } catch (e) {
    if (!allowDemoFallback()) throw e;
    console.warn(
      "Fixtures sync failed; falling back to demo fixtures:",
      e instanceof Error ? e.message : e,
    );
    rows = await new DemoOddsProvider().getFixturesWithOdds();
  }

  let upserted = 0;
  let oddsWritten = 0;

  for (const f of rows) {
    let matchId: string | null = null;

    if (f.externalId) {
      const existing = await prisma.match.findFirst({
        where: { organizationId, externalId: f.externalId },
      });

      if (existing) {
        const updated = await prisma.match.update({
          where: { id: existing.id },
          data: {
            homeTeam: f.homeTeam,
            awayTeam: f.awayTeam,
            league: f.league,
            kickoffAt: f.kickoffAt,
            status: f.status,
            homeScore: f.homeScore ?? existing.homeScore,
            awayScore: f.awayScore ?? existing.awayScore,
          },
        });
        matchId = updated.id;
        upserted++;
      }
    }

    if (!matchId) {
      const created = await prisma.match.create({
        data: {
          organizationId,
          externalId: f.externalId,
          homeTeam: f.homeTeam,
          awayTeam: f.awayTeam,
          league: f.league,
          kickoffAt: f.kickoffAt,
          status: f.status,
          homeScore: f.homeScore ?? null,
          awayScore: f.awayScore ?? null,
        },
      });
      matchId = created.id;
      upserted++;
    }

    if (f.odds?.length) {
      await prisma.oddsSnapshot.createMany({
        data: f.odds.map((o) => ({
          matchId: matchId!,
          market: o.market,
          selection: o.selection,
          line: o.line ?? null,
          price: o.price,
          source: o.source,
        })),
      });
      oddsWritten += f.odds.length;
    }
  }

  return { upserted, oddsWritten };
}

export async function refreshAllActiveOdds(organizationId: string) {
  // Prefer one bulk sync (fixtures+odds) to save Odds API quota.
  const result = await syncFixturesFromProvider(organizationId);
  return {
    matches: result.upserted,
    snapshots: result.oddsWritten,
  };
}

export async function replaceWithLiveOddsData(organizationId: string) {
  await prisma.bet.deleteMany({ where: { organizationId } });
  await prisma.oddsSnapshot.deleteMany({
    where: { match: { organizationId } },
  });
  await prisma.match.deleteMany({ where: { organizationId } });
  await prisma.customer.deleteMany({ where: { organizationId } });

  return syncFixturesFromProvider(organizationId);
}

export async function getLatestOdds(matchId: string) {
  const snapshots = await prisma.oddsSnapshot.findMany({
    where: { matchId },
    orderBy: { capturedAt: "desc" },
  });

  const latest = new Map<string, (typeof snapshots)[number]>();
  for (const s of snapshots) {
    const key = `${s.market}:${s.selection}:${s.line ?? ""}`;
    if (!latest.has(key)) latest.set(key, s);
  }
  return Array.from(latest.values());
}

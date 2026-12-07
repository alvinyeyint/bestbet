import { prisma } from "@/lib/db";
import { DemoOddsProvider, getOddsProvider } from "@/lib/odds/provider";

const DEFAULT_MIN_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

export async function refreshOddsForMatch(matchId: string) {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) throw new Error("Match not found");

  // Free tiers / usage limits: don't call the external odds provider too often.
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
    // If the real odds provider doesn't recognize our current match IDs yet
    // (e.g. user hasn't synced fixtures from it), keep the UI working.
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

export async function syncFixturesFromProvider() {
  const provider = getOddsProvider();

  let fixtures;
  try {
    fixtures = await provider.getFixtures();
  } catch (e) {
    console.warn(
      "Fixtures sync failed; falling back to demo fixtures:",
      e instanceof Error ? e.message : e,
    );
    fixtures = await new DemoOddsProvider().getFixtures();
  }

  let upserted = 0;

  for (const f of fixtures) {
    if (f.externalId) {
      const existing = await prisma.match.findFirst({
        where: { externalId: f.externalId },
      });

      if (existing) {
        await prisma.match.update({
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
        upserted++;
        continue;
      }
    }

    await prisma.match.create({
      data: {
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
    upserted++;
  }

  return upserted;
}

export async function refreshAllActiveOdds() {
  const matches = await prisma.match.findMany({
    where: { status: { in: ["UPCOMING", "LIVE"] } },
  });

  let total = 0;
  for (const m of matches) {
    total += await refreshOddsForMatch(m.id);
  }

  return { matches: matches.length, snapshots: total };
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

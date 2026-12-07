/**
 * Wipe demo/sample match data for the default org and pull live Odds API fixtures.
 *
 * Usage: npx tsx scripts/sync-live-odds.ts
 */
import { PrismaClient } from "@prisma/client";
import { DEFAULT_ORG_SLUG } from "../src/lib/auth/org";
import { replaceWithLiveOddsData } from "../src/lib/odds/refresh";

const prisma = new PrismaClient();

async function main() {
  if (!process.env.ODDS_API_KEY) {
    throw new Error("ODDS_API_KEY is missing. Set it in .env / .env.local first.");
  }

  const org =
    (await prisma.organization.findUnique({ where: { slug: DEFAULT_ORG_SLUG } })) ??
    (await prisma.organization.create({
      data: { name: "Default", slug: DEFAULT_ORG_SLUG },
    }));

  console.log(`Syncing live odds into org ${org.slug} (${org.id})…`);
  const result = await replaceWithLiveOddsData(org.id);

  const counts = {
    matches: await prisma.match.count({ where: { organizationId: org.id } }),
    upcoming: await prisma.match.count({
      where: { organizationId: org.id, status: "UPCOMING" },
    }),
    live: await prisma.match.count({
      where: { organizationId: org.id, status: "LIVE" },
    }),
    oddsSnapshots: await prisma.oddsSnapshot.count({
      where: { match: { organizationId: org.id } },
    }),
  };

  const sample = await prisma.match.findMany({
    where: { organizationId: org.id, status: "UPCOMING" },
    orderBy: { kickoffAt: "asc" },
    take: 5,
    select: { league: true, homeTeam: true, awayTeam: true, kickoffAt: true },
  });

  console.log("Done:", { ...result, ...counts });
  console.log(
    "Sample upcoming:",
    sample.map(
      (m) =>
        `${m.league}: ${m.homeTeam} vs ${m.awayTeam} @ ${m.kickoffAt.toISOString()}`,
    ),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

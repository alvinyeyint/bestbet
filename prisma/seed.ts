import { PrismaClient } from "@prisma/client";
import { DemoOddsProvider } from "../src/lib/odds/provider";

const prisma = new PrismaClient();

async function main() {
  await prisma.bet.deleteMany();
  await prisma.oddsSnapshot.deleteMany();
  await prisma.match.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.agent.deleteMany();

  const agent = await prisma.agent.create({
    data: { name: "Default Agent" },
  });

  const customers = await Promise.all([
    prisma.customer.create({
      data: { name: "Ko Aung", phone: "09-1000001" },
    }),
    prisma.customer.create({
      data: { name: "Ma Thida", phone: "09-1000002" },
    }),
    prisma.customer.create({
      data: { name: "U Hla", phone: "09-1000003", notes: "Regular" },
    }),
  ]);

  const provider = new DemoOddsProvider();
  const fixtures = await provider.getFixtures();

  for (const f of fixtures) {
    const match = await prisma.match.create({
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

    const odds = await provider.getOdds(f.externalId || match.id);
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

    // Sample pending bet on first upcoming match
    if (f.externalId === "demo-1") {
      const homeOdds = odds.find(
        (o) => o.market === "MATCH_RESULT" && o.selection === "HOME",
      );
      if (homeOdds) {
        await prisma.bet.create({
          data: {
            agentId: agent.id,
            customerId: customers[0].id,
            matchId: match.id,
            market: "MATCH_RESULT",
            selection: "HOME",
            odds: homeOdds.price,
            stake: 10000,
            potentialPayout: Math.round(10000 * homeOdds.price),
            status: "PENDING",
          },
        });
      }
    }

    // Sample settled bet on finished match
    if (f.externalId === "demo-5") {
      await prisma.bet.create({
        data: {
          agentId: agent.id,
          customerId: customers[1].id,
          matchId: match.id,
          market: "MATCH_RESULT",
          selection: "HOME",
          odds: 1.85,
          stake: 5000,
          potentialPayout: 9250,
          status: "WON",
          settledAt: new Date(),
        },
      });
    }
  }

  console.log("Seeded agent, customers, matches, odds, and sample bets.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

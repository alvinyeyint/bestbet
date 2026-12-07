import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Minimal seed: organization only.
 * Live matches/odds come from `npm run odds:sync` (The Odds API).
 * Auth users/memberships are created via sign-up / admin Agents UI.
 */
async function main() {
  const org = await prisma.organization.upsert({
    where: { slug: "default" },
    update: { name: "Default" },
    create: { name: "Default", slug: "default" },
  });

  console.log(`Organization ready: ${org.name} (${org.slug})`);
  console.log("Next: npm run odds:sync");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

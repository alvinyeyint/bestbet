import { prisma } from "@/lib/db";

export const DEFAULT_ORG_SLUG = "default";

export async function getOrCreateDefaultOrganization() {
  const existing = await prisma.organization.findUnique({
    where: { slug: DEFAULT_ORG_SLUG },
  });
  if (existing) return existing;
  return prisma.organization.create({
    data: { name: "Default", slug: DEFAULT_ORG_SLUG },
  });
}

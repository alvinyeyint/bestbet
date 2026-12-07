import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  __bestbetPrisma?: PrismaClient;
  __bestbetPrismaVersion?: number;
};

/** Bump whenever prisma/schema.prisma models/fields change. */
const PRISMA_CLIENT_VERSION = 3;

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

function hasAgentProfileDelegate(client: PrismaClient): boolean {
  const agentProfile = (client as unknown as Record<string, unknown>).agentProfile;
  return (
    typeof agentProfile === "object" &&
    agentProfile !== null &&
    typeof (agentProfile as { findFirst?: unknown }).findFirst === "function"
  );
}

function getPrismaClient(): PrismaClient {
  const existing = globalForPrisma.__bestbetPrisma;
  const versionOk = globalForPrisma.__bestbetPrismaVersion === PRISMA_CLIENT_VERSION;

  if (existing && versionOk && hasAgentProfileDelegate(existing)) {
    return existing;
  }

  if (existing) {
    void existing.$disconnect().catch(() => undefined);
  }

  const client = createPrismaClient();
  globalForPrisma.__bestbetPrisma = client;
  globalForPrisma.__bestbetPrismaVersion = PRISMA_CLIENT_VERSION;
  return client;
}

/**
 * Lazy proxy so Turbopack/HMR never keeps a stale PrismaClient
 * from before the latest schema generate.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

import { cache } from "react";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { getOrCreateDefaultOrganization } from "@/lib/auth/org";
import { isRole, type Role } from "@/lib/auth/roles";
import { prisma } from "@/lib/db";

export type AppMembership = {
  userId: string;
  userName: string;
  userEmail: string;
  organizationId: string;
  organizationName: string;
  role: Role;
  agentProfileId: string | null;
  membershipId: string;
};

async function ensureMembership(user: {
  id: string;
  name?: string | null;
  email?: string | null;
}): Promise<AppMembership> {
  const existing = await prisma.membership.findFirst({
    where: { userId: user.id },
    include: { organization: true },
    orderBy: { createdAt: "asc" },
  });

  if (existing && isRole(existing.role)) {
    return {
      userId: user.id,
      userName: user.name || user.email || "User",
      userEmail: user.email || "",
      organizationId: existing.organizationId,
      organizationName: existing.organization.name,
      role: existing.role,
      agentProfileId: existing.agentProfileId,
      membershipId: existing.id,
    };
  }

  // First signed-up user becomes ADMIN of the default org.
  const membershipCount = await prisma.membership.count();
  const org = await getOrCreateDefaultOrganization();

  if (membershipCount === 0) {
    const created = await prisma.membership.create({
      data: {
        organizationId: org.id,
        userId: user.id,
        role: "ADMIN",
      },
      include: { organization: true },
    });
    return {
      userId: user.id,
      userName: user.name || user.email || "User",
      userEmail: user.email || "",
      organizationId: created.organizationId,
      organizationName: created.organization.name,
      role: "ADMIN",
      agentProfileId: null,
      membershipId: created.id,
    };
  }

  throw new Error("NO_MEMBERSHIP");
}

/** One session/membership lookup per request (layout + page share it). */
export const getAppMembership = cache(
  async (): Promise<AppMembership | null> => {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) return null;
    try {
      return await ensureMembership(session.user);
    } catch {
      return null;
    }
  },
);

export const requireMembership = cache(async (): Promise<AppMembership> => {
  const membership = await getAppMembership();
  if (!membership) {
    const { data: session } = await auth.getSession();
    if (!session?.user?.id) redirect("/auth/sign-in");
    redirect("/auth/pending");
  }
  return membership;
});

export async function requireRole(role: Role | Role[]): Promise<AppMembership> {
  const membership = await requireMembership();
  const allowed = Array.isArray(role) ? role : [role];
  if (!allowed.includes(membership.role)) {
    redirect("/");
  }
  return membership;
}

export async function requireApiMembership(): Promise<
  AppMembership | NextResponse
> {
  const { data: session } = await auth.getSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return await ensureMembership(session.user);
  } catch {
    return NextResponse.json(
      { error: "No organization membership" },
      { status: 403 },
    );
  }
}

export async function requireApiRole(
  role: Role | Role[],
): Promise<AppMembership | NextResponse> {
  const membership = await requireApiMembership();
  if (membership instanceof NextResponse) return membership;
  const allowed = Array.isArray(role) ? role : [role];
  if (!allowed.includes(membership.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return membership;
}

export function agentBetFilter(membership: AppMembership) {
  if (membership.role === "ADMIN") {
    return { organizationId: membership.organizationId };
  }
  return {
    organizationId: membership.organizationId,
    agentId: membership.agentProfileId ?? "__none__",
  };
}

export function agentCustomerFilter(membership: AppMembership) {
  if (membership.role === "ADMIN") {
    return { organizationId: membership.organizationId };
  }
  return {
    organizationId: membership.organizationId,
    createdByAgentId: membership.agentProfileId ?? "__none__",
  };
}

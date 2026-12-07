"use server";

import { revalidatePath } from "next/cache";
import { createAuthUserAccount } from "@/lib/auth/create-user";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export type CreateAgentState = {
  error?: string;
  ok?: boolean;
  credentials?: {
    name: string;
    email: string;
    password: string;
  };
} | null;

export async function createAgentAccount(
  _prev: CreateAgentState,
  formData: FormData,
): Promise<CreateAgentState> {
  const membership = await requireRole("ADMIN");

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!name || !email || !password) {
    return { error: "Name, email, and password are required" };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters" };
  }

  const emailTaken = await prisma.agentProfile.findFirst({
    where: {
      organizationId: membership.organizationId,
      email,
    },
  });
  if (emailTaken) {
    return { error: "An agent with this email already exists" };
  }

  let userId: string;
  try {
    ({ userId } = await createAuthUserAccount({ email, password, name }));
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Failed to create auth account",
    };
  }

  const existingMembership = await prisma.membership.findFirst({
    where: {
      organizationId: membership.organizationId,
      userId,
    },
  });
  if (existingMembership) {
    return { error: "This account already belongs to the organization" };
  }

  const agent = await prisma.agentProfile.create({
    data: {
      organizationId: membership.organizationId,
      name,
      email,
    },
  });

  await prisma.membership.create({
    data: {
      organizationId: membership.organizationId,
      userId,
      role: "AGENT",
      agentProfileId: agent.id,
    },
  });

  revalidatePath("/admin/agents");
  return {
    ok: true,
    credentials: { name, email, password },
  };
}

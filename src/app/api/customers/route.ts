import { NextResponse } from "next/server";
import {
  agentCustomerFilter,
  requireApiMembership,
} from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export async function GET() {
  const membership = await requireApiMembership();
  if (membership instanceof NextResponse) return membership;

  const customers = await prisma.customer.findMany({
    where: agentCustomerFilter(membership),
    orderBy: { name: "asc" },
  });
  return NextResponse.json(customers);
}

export async function POST(request: Request) {
  try {
    const membership = await requireApiMembership();
    if (membership instanceof NextResponse) return membership;

    if (membership.role === "AGENT" && !membership.agentProfileId) {
      return NextResponse.json(
        { error: "Agent profile missing" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return NextResponse.json({ error: "Name required" }, { status: 400 });
    }

    const customer = await prisma.customer.create({
      data: {
        organizationId: membership.organizationId,
        createdByAgentId:
          membership.role === "AGENT"
            ? membership.agentProfileId
            : body.agentId || membership.agentProfileId || null,
        name,
        phone: body.phone || null,
        notes: body.notes || null,
      },
    });
    return NextResponse.json(customer, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Failed to create customer" },
      { status: 500 },
    );
  }
}

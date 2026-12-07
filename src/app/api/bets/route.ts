import { NextResponse } from "next/server";
import {
  agentBetFilter,
  requireApiMembership,
} from "@/lib/auth/session";
import type { MarketType, Selection } from "@/lib/types";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const membership = await requireApiMembership();
  if (membership instanceof NextResponse) return membership;

  const { searchParams } = new URL(request.url);
  const filter = searchParams.get("filter");
  const scope = agentBetFilter(membership);

  const bets = await prisma.bet.findMany({
    where: {
      ...scope,
      ...(filter === "settled"
        ? { status: { not: "PENDING" } }
        : filter === "pending"
          ? { status: "PENDING" }
          : {}),
    },
    include: { customer: true, match: true, agent: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(bets);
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
    const {
      matchId,
      customerId,
      market,
      selection,
      line,
      odds,
      stake,
      agentId: bodyAgentId,
    } = body as {
      matchId?: string;
      customerId?: string;
      market?: MarketType;
      selection?: Selection;
      line?: number | null;
      odds?: number;
      stake?: number;
      agentId?: string;
    };

    if (!matchId || !customerId || !market || !selection || !odds || !stake) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }
    if (stake <= 0 || odds <= 1) {
      return NextResponse.json(
        { error: "Invalid stake or odds" },
        { status: 400 },
      );
    }

    const agentId =
      membership.role === "AGENT"
        ? membership.agentProfileId!
        : bodyAgentId || membership.agentProfileId;

    if (!agentId) {
      return NextResponse.json(
        { error: "agentId required for admin bets" },
        { status: 400 },
      );
    }

    const agent = await prisma.agentProfile.findFirst({
      where: { id: agentId, organizationId: membership.organizationId },
    });
    if (!agent) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    const match = await prisma.match.findFirst({
      where: { id: matchId, organizationId: membership.organizationId },
    });
    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }
    if (match.status === "FINISHED" || match.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Cannot bet on finished/cancelled match" },
        { status: 400 },
      );
    }

    const customer = await prisma.customer.findFirst({
      where: {
        id: customerId,
        organizationId: membership.organizationId,
        ...(membership.role === "AGENT"
          ? { createdByAgentId: membership.agentProfileId }
          : {}),
      },
    });
    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 },
      );
    }

    const bet = await prisma.bet.create({
      data: {
        organizationId: membership.organizationId,
        agentId: agent.id,
        customerId,
        matchId,
        market,
        selection,
        line: line ?? null,
        odds,
        stake,
        potentialPayout: Math.round(stake * odds * 100) / 100,
        status: "PENDING",
      },
    });

    return NextResponse.json(bet, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create bet" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import type { MarketType, Selection } from "@/lib/types";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const filter = searchParams.get("filter");
  const bets = await prisma.bet.findMany({
    where:
      filter === "settled"
        ? { status: { not: "PENDING" } }
        : filter === "pending"
          ? { status: "PENDING" }
          : undefined,
    include: { customer: true, match: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(bets);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      matchId,
      customerId,
      market,
      selection,
      line,
      odds,
      stake,
    } = body as {
      matchId?: string;
      customerId?: string;
      market?: MarketType;
      selection?: Selection;
      line?: number | null;
      odds?: number;
      stake?: number;
    };

    if (!matchId || !customerId || !market || !selection || !odds || !stake) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }
    if (stake <= 0 || odds <= 1) {
      return NextResponse.json({ error: "Invalid stake or odds" }, { status: 400 });
    }

    let agent = await prisma.agent.findFirst();
    if (!agent) {
      agent = await prisma.agent.create({ data: { name: "Default Agent" } });
    }

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }
    if (match.status === "FINISHED" || match.status === "CANCELLED") {
      return NextResponse.json(
        { error: "Cannot bet on finished/cancelled match" },
        { status: 400 },
      );
    }

    const bet = await prisma.bet.create({
      data: {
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

import { NextResponse } from "next/server";
import { requireApiMembership } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { finishAndSettleMatch, settleMatchBets } from "@/lib/settle-match";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const membership = await requireApiMembership();
    if (membership instanceof NextResponse) return membership;

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const finish = Boolean(body.finish);
    const homeScore = Number(body.homeScore);
    const awayScore = Number(body.awayScore);

    const match = await prisma.match.findFirst({
      where: { id, organizationId: membership.organizationId },
    });
    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    if (finish) {
      if (Number.isNaN(homeScore) || Number.isNaN(awayScore)) {
        return NextResponse.json({ error: "Scores required" }, { status: 400 });
      }
      const result = await finishAndSettleMatch(id, homeScore, awayScore);
      return NextResponse.json(result);
    }

    const result = await settleMatchBets(id);
    return NextResponse.json(result);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Settle failed" },
      { status: 500 },
    );
  }
}

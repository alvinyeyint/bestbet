import { prisma } from "@/lib/db";
import { settleBet } from "@/lib/settlement";
import type { MarketType, Selection } from "@/lib/types";

export async function settleMatchBets(matchId: string) {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) throw new Error("Match not found");

  if (match.status === "CANCELLED") {
    const result = await prisma.bet.updateMany({
      where: { matchId, status: "PENDING" },
      data: { status: "VOID", settledAt: new Date() },
    });
    return { settled: result.count };
  }

  if (match.status !== "FINISHED") {
    throw new Error("Match must be FINISHED to settle");
  }
  if (match.homeScore == null || match.awayScore == null) {
    throw new Error("Match needs final scores to settle");
  }

  const pending = await prisma.bet.findMany({
    where: { matchId, status: "PENDING" },
  });

  let settled = 0;
  for (const bet of pending) {
    const status = settleBet({
      market: bet.market as MarketType,
      selection: bet.selection as Selection,
      line: bet.line,
      homeScore: match.homeScore,
      awayScore: match.awayScore,
    });
    await prisma.bet.update({
      where: { id: bet.id },
      data: { status, settledAt: new Date() },
    });
    settled++;
  }

  return { settled };
}

export async function finishAndSettleMatch(
  matchId: string,
  homeScore: number,
  awayScore: number,
) {
  await prisma.match.update({
    where: { id: matchId },
    data: {
      status: "FINISHED",
      homeScore,
      awayScore,
    },
  });
  return settleMatchBets(matchId);
}

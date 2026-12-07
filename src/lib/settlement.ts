import type { BetStatus, MarketType, Selection } from "@/lib/types";

export type SettleInput = {
  market: MarketType;
  selection: Selection;
  line: number | null;
  homeScore: number;
  awayScore: number;
  matchCancelled?: boolean;
};

/**
 * Settles a single bet against a final score.
 * Supports whole, half, and quarter Asian Handicap / Over-Under lines.
 * Quarter lines split stake across adjacent half-lines; half-win → WON, half-lose → LOST in v1.
 */
export function settleBet(input: SettleInput): BetStatus {
  if (input.matchCancelled) return "VOID";

  switch (input.market) {
    case "MATCH_RESULT":
      return settleMatchResult(input.selection, input.homeScore, input.awayScore);
    case "ASIAN_HANDICAP":
      return settleAsianHandicap(
        input.selection,
        input.line ?? 0,
        input.homeScore,
        input.awayScore,
      );
    case "OVER_UNDER":
      return settleOverUnder(
        input.selection,
        input.line ?? 0,
        input.homeScore + input.awayScore,
      );
    default:
      return "VOID";
  }
}

function settleMatchResult(
  selection: Selection,
  homeScore: number,
  awayScore: number,
): BetStatus {
  const result: Selection =
    homeScore > awayScore ? "HOME" : homeScore < awayScore ? "AWAY" : "DRAW";
  return selection === result ? "WON" : "LOST";
}

function isQuarterLine(line: number) {
  return Math.abs((Math.abs(line) * 100) % 50) === 25;
}

function settleAsianHandicap(
  selection: Selection,
  line: number,
  homeScore: number,
  awayScore: number,
): BetStatus {
  const appliedLine = selection === "AWAY" ? -line : line;

  if (!isQuarterLine(appliedLine)) {
    const margin = homeScore + appliedLine - awayScore;
    if (margin > 0) return "WON";
    if (margin < 0) return "LOST";
    return "PUSH";
  }

  const lower = appliedLine > 0 ? appliedLine - 0.25 : appliedLine + 0.25;
  const upper = appliedLine > 0 ? appliedLine + 0.25 : appliedLine - 0.25;
  const r1 = homeScore + lower - awayScore;
  const r2 = homeScore + upper - awayScore;
  const s1 = r1 > 0 ? 1 : r1 < 0 ? -1 : 0;
  const s2 = r2 > 0 ? 1 : r2 < 0 ? -1 : 0;
  const sum = s1 + s2;
  if (sum === 2) return "WON";
  if (sum === -2) return "LOST";
  if (sum === 0) return "PUSH";
  return sum > 0 ? "WON" : "LOST";
}

function settleOverUnder(
  selection: Selection,
  line: number,
  totalGoals: number,
): BetStatus {
  if (!isQuarterLine(line)) {
    if (totalGoals > line) return selection === "OVER" ? "WON" : "LOST";
    if (totalGoals < line) return selection === "UNDER" ? "WON" : "LOST";
    return "PUSH";
  }

  const lower = line - 0.25;
  const upper = line + 0.25;
  const part = (threshold: number) => {
    if (totalGoals > threshold) return selection === "OVER" ? 1 : -1;
    if (totalGoals < threshold) return selection === "UNDER" ? 1 : -1;
    return 0;
  };
  const sum = part(lower) + part(upper);
  if (sum === 2) return "WON";
  if (sum === -2) return "LOST";
  if (sum === 0) return "PUSH";
  return sum > 0 ? "WON" : "LOST";
}

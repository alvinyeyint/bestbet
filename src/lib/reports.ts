import type { Bet } from "@prisma/client";

export type ReportPeriod = "daily" | "weekly" | "monthly";

const APP_TZ = "Asia/Yangon";

function yangonYmd(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "01";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
  };
}

/** Start of period in Asia/Yangon, returned as UTC Date. */
export function periodRange(period: ReportPeriod, now = new Date()) {
  const { year, month, day } = yangonYmd(now);
  // Yangon is UTC+6:30
  const offsetMs = (6 * 60 + 30) * 60 * 1000;

  const startLocal = (() => {
    if (period === "daily") {
      return Date.UTC(year, month - 1, day, 0, 0, 0) - offsetMs;
    }
    if (period === "weekly") {
      const utcNoon = Date.UTC(year, month - 1, day, 12, 0, 0);
      // weekday in Yangon
      const wd = new Intl.DateTimeFormat("en-US", {
        timeZone: APP_TZ,
        weekday: "short",
      }).format(now);
      const map: Record<string, number> = {
        Sun: 0,
        Mon: 1,
        Tue: 2,
        Wed: 3,
        Thu: 4,
        Fri: 5,
        Sat: 6,
      };
      const dow = map[wd] ?? 0;
      const mondayOffset = (dow + 6) % 7; // days since Monday
      return Date.UTC(year, month - 1, day - mondayOffset, 0, 0, 0) - offsetMs;
    }
    // monthly
    return Date.UTC(year, month - 1, 1, 0, 0, 0) - offsetMs;
  })();

  return { from: new Date(startLocal), to: now };
}

export type ReportSummary = {
  betCount: number;
  stakeTotal: number;
  potentialPayoutTotal: number;
  pendingCount: number;
  pendingStake: number;
  wonCount: number;
  lostCount: number;
  pushCount: number;
  voidCount: number;
  /** Agent book P/L: WON => +(payout-stake), LOST => -stake, PUSH/VOID => 0 */
  netPl: number;
};

export function summarizeBets(
  bets: Pick<Bet, "status" | "stake" | "potentialPayout">[],
): ReportSummary {
  const summary: ReportSummary = {
    betCount: bets.length,
    stakeTotal: 0,
    potentialPayoutTotal: 0,
    pendingCount: 0,
    pendingStake: 0,
    wonCount: 0,
    lostCount: 0,
    pushCount: 0,
    voidCount: 0,
    netPl: 0,
  };

  for (const bet of bets) {
    summary.stakeTotal += bet.stake;
    summary.potentialPayoutTotal += bet.potentialPayout;
    switch (bet.status) {
      case "PENDING":
        summary.pendingCount++;
        summary.pendingStake += bet.stake;
        break;
      case "WON":
        summary.wonCount++;
        summary.netPl += bet.potentialPayout - bet.stake;
        break;
      case "LOST":
        summary.lostCount++;
        summary.netPl -= bet.stake;
        break;
      case "PUSH":
        summary.pushCount++;
        break;
      case "VOID":
        summary.voidCount++;
        break;
    }
  }

  return summary;
}

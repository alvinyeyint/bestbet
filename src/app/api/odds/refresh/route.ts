import { NextResponse } from "next/server";
import {
  refreshAllActiveOdds,
  refreshOddsForMatch,
  syncFixturesFromProvider,
} from "@/lib/odds/refresh";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const matchId = body.matchId as string | undefined;
    const sync = Boolean(body.sync);

    if (sync) {
      const upserted = await syncFixturesFromProvider();
      const odds = await refreshAllActiveOdds();
      return NextResponse.json({ upserted, ...odds });
    }

    if (matchId) {
      const count = await refreshOddsForMatch(matchId);
      return NextResponse.json({ snapshots: count });
    }

    const odds = await refreshAllActiveOdds();
    return NextResponse.json(odds);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Refresh failed" },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";
import { requireApiMembership } from "@/lib/auth/session";
import {
  refreshAllActiveOdds,
  refreshOddsForMatch,
  syncFixturesFromProvider,
} from "@/lib/odds/refresh";

export async function POST(request: Request) {
  try {
    const membership = await requireApiMembership();
    if (membership instanceof NextResponse) return membership;

    const body = await request.json().catch(() => ({}));
    const matchId = body.matchId as string | undefined;
    const sync = Boolean(body.sync);

    if (sync) {
      // One Odds API pass: upsert fixtures + write odds snapshots.
      const result = await syncFixturesFromProvider(membership.organizationId);
      return NextResponse.json({
        upserted: result.upserted,
        matches: result.upserted,
        snapshots: result.oddsWritten,
      });
    }

    if (matchId) {
      const count = await refreshOddsForMatch(
        matchId,
        membership.organizationId,
      );
      return NextResponse.json({ snapshots: count });
    }

    const odds = await refreshAllActiveOdds(membership.organizationId);
    return NextResponse.json(odds);
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Refresh failed" },
      { status: 500 },
    );
  }
}

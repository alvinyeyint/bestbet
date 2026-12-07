import type { MarketType, MatchStatus, Selection } from "@/lib/types";

export type FixtureDto = {
  externalId?: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  kickoffAt: Date;
  status: MatchStatus;
  homeScore?: number | null;
  awayScore?: number | null;
};

export type OddsDto = {
  market: MarketType;
  selection: Selection;
  line?: number | null;
  price: number;
  source: string;
};

export interface OddsProvider {
  getFixtures(): Promise<FixtureDto[]>;
  getOdds(matchKey: string): Promise<OddsDto[]>;
}

function jitter(base: number, spread = 0.08) {
  const delta = (Math.random() * 2 - 1) * spread;
  return Math.max(1.01, Math.round((base + delta) * 100) / 100);
}

const DEMO_FIXTURES: Omit<FixtureDto, "kickoffAt">[] = [
  {
    externalId: "demo-1",
    homeTeam: "Manchester City",
    awayTeam: "Liverpool",
    league: "Premier League",
    status: "UPCOMING",
  },
  {
    externalId: "demo-2",
    homeTeam: "Arsenal",
    awayTeam: "Chelsea",
    league: "Premier League",
    status: "UPCOMING",
  },
  {
    externalId: "demo-3",
    homeTeam: "Real Madrid",
    awayTeam: "Barcelona",
    league: "La Liga",
    status: "LIVE",
    homeScore: 1,
    awayScore: 1,
  },
  {
    externalId: "demo-4",
    homeTeam: "Bayern Munich",
    awayTeam: "Dortmund",
    league: "Bundesliga",
    status: "LIVE",
    homeScore: 2,
    awayScore: 0,
  },
  {
    externalId: "demo-5",
    homeTeam: "Inter Milan",
    awayTeam: "AC Milan",
    league: "Serie A",
    status: "FINISHED",
    homeScore: 2,
    awayScore: 1,
  },
  {
    externalId: "demo-6",
    homeTeam: "PSG",
    awayTeam: "Marseille",
    league: "Ligue 1",
    status: "FINISHED",
    homeScore: 3,
    awayScore: 0,
  },
];

export class DemoOddsProvider implements OddsProvider {
  async getFixtures(): Promise<FixtureDto[]> {
    const now = Date.now();
    return DEMO_FIXTURES.map((f, i) => {
      let kickoffAt: Date;
      if (f.status === "UPCOMING") {
        kickoffAt = new Date(now + (i + 1) * 3 * 60 * 60 * 1000);
      } else if (f.status === "LIVE") {
        kickoffAt = new Date(now - 45 * 60 * 1000);
      } else {
        kickoffAt = new Date(now - (i + 1) * 24 * 60 * 60 * 1000);
      }
      return { ...f, kickoffAt };
    });
  }

  async getOdds(matchKey: string): Promise<OddsDto[]> {
    // Deterministic-ish base from key hash so matches differ
    let hash = 0;
    for (let i = 0; i < matchKey.length; i++) {
      hash = (hash + matchKey.charCodeAt(i) * (i + 1)) % 100;
    }
    const homeBase = 1.7 + (hash % 40) / 100;
    const drawBase = 3.2 + (hash % 30) / 100;
    const awayBase = 4.2 - (hash % 50) / 100;

    const ahLine = hash % 2 === 0 ? -0.5 : -0.25;
    const ouLine = hash % 3 === 0 ? 2.5 : 2.75;

    return [
      {
        market: "MATCH_RESULT",
        selection: "HOME",
        price: jitter(homeBase),
        source: "demo",
      },
      {
        market: "MATCH_RESULT",
        selection: "DRAW",
        price: jitter(drawBase),
        source: "demo",
      },
      {
        market: "MATCH_RESULT",
        selection: "AWAY",
        price: jitter(awayBase),
        source: "demo",
      },
      {
        market: "ASIAN_HANDICAP",
        selection: "HOME",
        line: ahLine,
        price: jitter(1.9),
        source: "demo",
      },
      {
        market: "ASIAN_HANDICAP",
        selection: "AWAY",
        // line stored is always from home team's perspective
        line: -ahLine,
        price: jitter(1.95),
        source: "demo",
      },
      {
        market: "OVER_UNDER",
        selection: "OVER",
        line: ouLine,
        price: jitter(1.88),
        source: "demo",
      },
      {
        market: "OVER_UNDER",
        selection: "UNDER",
        line: ouLine,
        price: jitter(1.92),
        source: "demo",
      },
    ];
  }
}

function normalizeTeamName(name: string) {
  return name.trim().toLowerCase();
}

/** Odds provider from The Odds API (odds-specific, includes h2h/spreads/totals). */
export class TheOddsApiProvider implements OddsProvider {
  constructor(
    private apiKey: string,
    private sportKey: string = "soccer",
    private regionsCsv: string = process.env.ODDS_API_REGIONS ?? "us,uk,eu",
    private bookmakersCsv?: string,
  ) {}

  private async fetchEvents(): Promise<any[]> {
    const params = new URLSearchParams({
      regions: this.regionsCsv,
      markets: "h2h,spreads,totals",
      oddsFormat: "decimal",
      dateFormat: "iso",
    });

    if (this.bookmakersCsv) params.set("bookmakers", this.bookmakersCsv);

    params.set("apiKey", this.apiKey);

    const url = `https://api.the-odds-api.com/v4/sports/${this.sportKey}/odds?${params.toString()}`;
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) throw new Error(`The Odds API failed: ${res.status}`);

    const json = (await res.json()) as any;
    return Array.isArray(json) ? json : [];
  }

  async getFixtures(): Promise<FixtureDto[]> {
    const events = await this.fetchEvents();
    const now = Date.now();

    return events.slice(0, 40).map((ev) => {
      const kickoffAt = new Date(ev.commence_time);
      const hasScores =
        ev.scores && ev.scores.home != null && ev.scores.away != null;

      const status: MatchStatus = hasScores
        ? "FINISHED"
        : kickoffAt.getTime() <= now - 10 * 60 * 1000
          ? "LIVE"
          : "UPCOMING";

      const homeTeam: string =
        ev.home_team ?? ev.teams?.home ?? (ev.home_team ?? "Home");
      const awayTeam: string =
        ev.away_team ?? ev.teams?.away ?? (ev.away_team ?? "Away");
      const league: string = ev.league ?? this.sportKey;

      const homeScore = hasScores ? ev.scores.home : null;
      const awayScore = hasScores ? ev.scores.away : null;

      return {
        externalId: String(ev.id),
        homeTeam,
        awayTeam,
        league,
        kickoffAt,
        status,
        homeScore,
        awayScore,
      };
    });
  }

  async getOdds(matchKey: string): Promise<OddsDto[]> {
    const events = await this.fetchEvents();
    const ev = events.find((e) => String(e.id) === matchKey);
    if (!ev) throw new Error("Match not found in odds provider response");

    const homeTeam = String(ev.home_team ?? "");
    const awayTeam = String(ev.away_team ?? "");

    const bookmakers: any[] = Array.isArray(ev.bookmakers) ? ev.bookmakers : [];

    const picked =
      bookmakers.find((b) => {
        const m: any[] = Array.isArray(b.markets) ? b.markets : [];
        const keys = new Set(m.map((x) => x.key));
        return keys.has("h2h") && keys.has("spreads") && keys.has("totals");
      }) ?? bookmakers[0];

    const source = picked?.key ?? picked?.title ?? "the-odds-api";
    const markets: any[] = Array.isArray(picked?.markets) ? picked.markets : [];

    const h2h = markets.find((m: any) => m.key === "h2h");
    const spreads = markets.find((m: any) => m.key === "spreads");
    const totals = markets.find((m: any) => m.key === "totals");

    const out: OddsDto[] = [];

    // 1X2 (h2h)
    if (h2h?.outcomes) {
      const teamHome = normalizeTeamName(homeTeam);
      const teamAway = normalizeTeamName(awayTeam);

      for (const o of h2h.outcomes) {
        const name = String(o.name ?? "");
        const price = Number(o.price);
        if (!Number.isFinite(price)) continue;

        const n = normalizeTeamName(name);
        let selection: Selection = "DRAW";
        if (n === teamHome) selection = "HOME";
        else if (n === teamAway) selection = "AWAY";

        out.push({
          market: "MATCH_RESULT",
          selection,
          price,
          source,
        });
      }
    }

    // Asian Handicap (spreads)
    if (spreads?.outcomes) {
      const teamHome = normalizeTeamName(homeTeam);
      const teamAway = normalizeTeamName(awayTeam);

      for (const o of spreads.outcomes) {
        const name = String(o.name ?? "");
        const price = Number(o.price);
        const point = Number(o.point);
        if (!Number.isFinite(price) || !Number.isFinite(point)) continue;

        const n = normalizeTeamName(name);
        if (n === teamHome) {
          out.push({
            market: "ASIAN_HANDICAP",
            selection: "HOME",
            // line is always from home team's perspective
            line: point,
            price,
            source,
          });
        } else if (n === teamAway) {
          out.push({
            market: "ASIAN_HANDICAP",
            selection: "AWAY",
            // away outcome point is from away perspective, convert to home-perspective line
            line: -point,
            price,
            source,
          });
        }
      }
    }

    // Over/Under (totals)
    if (totals?.outcomes) {
      for (const o of totals.outcomes) {
        const name = String(o.name ?? "");
        const price = Number(o.price);
        const point = Number(o.point);
        if (!Number.isFinite(price) || !Number.isFinite(point)) continue;

        const lower = name.toLowerCase();
        const selection: Selection = lower.includes("over") ? "OVER" : "UNDER";

        out.push({
          market: "OVER_UNDER",
          selection,
          line: point,
          price,
          source,
        });
      }
    }

    if (out.length === 0) {
      throw new Error("Odds markets not found in odds provider response");
    }

    return out;
  }
}

/** Optional API-Football provider — fixtures only when FOOTBALL_API_KEY is set. */
export class ApiFootballProvider implements OddsProvider {
  constructor(private apiKey: string) {}

  async getFixtures(): Promise<FixtureDto[]> {
    const today = new Date().toISOString().slice(0, 10);
    const res = await fetch(
      `https://v3.football.api-sports.io/fixtures?date=${today}`,
      {
        headers: { "x-apisports-key": this.apiKey },
        next: { revalidate: 60 },
      },
    );
    if (!res.ok) throw new Error(`API-Football fixtures failed: ${res.status}`);

    const json = (await res.json()) as {
      response?: Array<{
        fixture: { id: number; date: string; status: { short: string } };
        league: { name: string };
        teams: { home: { name: string }; away: { name: string } };
        goals: { home: number | null; away: number | null };
      }>;
    };

    return (json.response ?? []).slice(0, 30).map((row) => {
      const short = row.fixture.status.short;
      let status: MatchStatus = "UPCOMING";
      if (["1H", "2H", "HT", "ET", "BT", "P", "LIVE"].includes(short)) {
        status = "LIVE";
      } else if (["FT", "AET", "PEN"].includes(short)) {
        status = "FINISHED";
      } else if (["CANC", "ABD", "AWD", "WO"].includes(short)) {
        status = "CANCELLED";
      }

      return {
        externalId: String(row.fixture.id),
        homeTeam: row.teams.home.name,
        awayTeam: row.teams.away.name,
        league: row.league.name,
        kickoffAt: new Date(row.fixture.date),
        status,
        homeScore: row.goals.home,
        awayScore: row.goals.away,
      };
    });
  }

  async getOdds(matchKey: string): Promise<OddsDto[]> {
    // Fall back to demo-style odds keyed by fixture id until a bookmaker mapping is configured.
    return new DemoOddsProvider().getOdds(matchKey);
  }
}

export function getOddsProvider(): OddsProvider {
  const oddsApiKey = process.env.ODDS_API_KEY;
  if (oddsApiKey) {
    return new TheOddsApiProvider(
      oddsApiKey,
      process.env.ODDS_API_SPORT_KEY ?? "soccer",
      process.env.ODDS_API_REGIONS ?? "us,uk,eu",
      process.env.ODDS_API_BOOKMAKER ?? undefined,
    );
  }

  const footballKey = process.env.FOOTBALL_API_KEY;
  if (footballKey) return new ApiFootballProvider(footballKey);

  return new DemoOddsProvider();
}

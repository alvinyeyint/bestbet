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

export type FixtureWithOdds = FixtureDto & { odds: OddsDto[] };

export interface OddsProvider {
  getFixtures(): Promise<FixtureDto[]>;
  getOdds(matchKey: string): Promise<OddsDto[]>;
  /** Optional: fixtures + odds in one API pass (preferred for sync). */
  getFixturesWithOdds?(): Promise<FixtureWithOdds[]>;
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
      { market: "MATCH_RESULT", selection: "HOME", price: jitter(homeBase), source: "demo" },
      { market: "MATCH_RESULT", selection: "DRAW", price: jitter(drawBase), source: "demo" },
      { market: "MATCH_RESULT", selection: "AWAY", price: jitter(awayBase), source: "demo" },
      { market: "ASIAN_HANDICAP", selection: "HOME", line: ahLine, price: jitter(1.9), source: "demo" },
      { market: "ASIAN_HANDICAP", selection: "AWAY", line: ahLine, price: jitter(1.95), source: "demo" },
      { market: "OVER_UNDER", selection: "OVER", line: ouLine, price: jitter(1.85), source: "demo" },
      { market: "OVER_UNDER", selection: "UNDER", line: ouLine, price: jitter(1.95), source: "demo" },
    ];
  }

  async getFixturesWithOdds(): Promise<FixtureWithOdds[]> {
    const fixtures = await this.getFixtures();
    return Promise.all(
      fixtures.map(async (f) => ({
        ...f,
        odds: await this.getOdds(f.externalId || f.homeTeam),
      })),
    );
  }
}

function normalizeTeamName(name: string) {
  return name.trim().toLowerCase();
}

const DEFAULT_SOCCER_SPORT_KEYS = [
  "soccer_epl",
  "soccer_spain_la_liga",
  "soccer_italy_serie_a",
  "soccer_germany_bundesliga",
  "soccer_france_ligue_one",
  "soccer_uefa_champs_league",
  "soccer_uefa_europa_league",
];

const SPORT_LABELS: Record<string, string> = {
  soccer_epl: "Premier League",
  soccer_spain_la_liga: "La Liga",
  soccer_italy_serie_a: "Serie A",
  soccer_germany_bundesliga: "Bundesliga",
  soccer_france_ligue_one: "Ligue 1",
  soccer_uefa_champs_league: "UEFA Champions League",
  soccer_uefa_europa_league: "UEFA Europa League",
};

function sportKeysFromEnv(): string[] {
  const raw =
    process.env.ODDS_API_SPORT_KEYS ||
    process.env.ODDS_API_SPORT_KEY ||
    DEFAULT_SOCCER_SPORT_KEYS.join(",");
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((k) => k !== "soccer"); // invalid generic key
}

function parseOddsFromEvent(ev: any, leagueFallback: string): FixtureWithOdds {
  const now = Date.now();
  const kickoffAt = new Date(ev.commence_time);
  const homeTeam = String(ev.home_team ?? "Home");
  const awayTeam = String(ev.away_team ?? "Away");
  const league = String(
    ev.sport_title || leagueFallback || ev.sport_key || "Football",
  );

  const status: MatchStatus =
    kickoffAt.getTime() <= now - 3 * 60 * 60 * 1000
      ? "FINISHED"
      : kickoffAt.getTime() <= now
        ? "LIVE"
        : "UPCOMING";

  const bookmakers: any[] = Array.isArray(ev.bookmakers) ? ev.bookmakers : [];
  const picked =
    bookmakers.find((b) => {
      const m: any[] = Array.isArray(b.markets) ? b.markets : [];
      const keys = new Set(m.map((x) => x.key));
      return keys.has("h2h") && (keys.has("spreads") || keys.has("totals"));
    }) ?? bookmakers[0];

  const source = String(picked?.key ?? picked?.title ?? "the-odds-api");
  const markets: any[] = Array.isArray(picked?.markets) ? picked.markets : [];
  const h2h = markets.find((m: any) => m.key === "h2h");
  const spreads = markets.find((m: any) => m.key === "spreads");
  const totals = markets.find((m: any) => m.key === "totals");
  const out: OddsDto[] = [];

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
      out.push({ market: "MATCH_RESULT", selection, price, source });
    }
  }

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
          line: point,
          price,
          source,
        });
      } else if (n === teamAway) {
        out.push({
          market: "ASIAN_HANDICAP",
          selection: "AWAY",
          line: -point,
          price,
          source,
        });
      }
    }
  }

  if (totals?.outcomes) {
    for (const o of totals.outcomes) {
      const name = String(o.name ?? "");
      const price = Number(o.price);
      const point = Number(o.point);
      if (!Number.isFinite(price) || !Number.isFinite(point)) continue;
      const selection: Selection = name.toLowerCase().includes("over")
        ? "OVER"
        : "UNDER";
      out.push({
        market: "OVER_UNDER",
        selection,
        line: point,
        price,
        source,
      });
    }
  }

  return {
    externalId: String(ev.id),
    homeTeam,
    awayTeam,
    league,
    kickoffAt,
    status,
    homeScore: null,
    awayScore: null,
    odds: out,
  };
}

/** Odds provider from The Odds API (h2h / spreads / totals). */
export class TheOddsApiProvider implements OddsProvider {
  private cache: { at: number; rows: FixtureWithOdds[] } | null = null;

  constructor(
    private apiKey: string,
    private sportKeys: string[] = sportKeysFromEnv(),
    private regionsCsv: string = process.env.ODDS_API_REGIONS ?? "uk,eu",
    private bookmakersCsv?: string,
  ) {}

  private async fetchSportEvents(sportKey: string): Promise<any[]> {
    const params = new URLSearchParams({
      apiKey: this.apiKey,
      regions: this.regionsCsv,
      markets: "h2h,spreads,totals",
      oddsFormat: "decimal",
      dateFormat: "iso",
    });
    if (this.bookmakersCsv) params.set("bookmakers", this.bookmakersCsv);

    const url = `https://api.the-odds-api.com/v4/sports/${sportKey}/odds?${params}`;
    const res = await fetch(url, { cache: "no-store" });
    if (res.status === 404) return [];
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(
        `The Odds API ${sportKey} failed: ${res.status} ${body.slice(0, 200)}`,
      );
    }
    const json = (await res.json()) as unknown;
    return Array.isArray(json) ? json : [];
  }

  async getFixturesWithOdds(): Promise<FixtureWithOdds[]> {
    if (this.cache && Date.now() - this.cache.at < 60_000) {
      return this.cache.rows;
    }

    const keys =
      this.sportKeys.length > 0 ? this.sportKeys : DEFAULT_SOCCER_SPORT_KEYS;
    const rows: FixtureWithOdds[] = [];
    const seen = new Set<string>();

    for (const sportKey of keys) {
      const events = await this.fetchSportEvents(sportKey);
      const leagueFallback = SPORT_LABELS[sportKey] || sportKey;
      for (const ev of events) {
        const parsed = parseOddsFromEvent(ev, leagueFallback);
        if (!parsed.externalId || seen.has(parsed.externalId)) continue;
        seen.add(parsed.externalId);
        rows.push(parsed);
      }
    }

    rows.sort((a, b) => a.kickoffAt.getTime() - b.kickoffAt.getTime());
    this.cache = { at: Date.now(), rows };
    return rows;
  }

  async getFixtures(): Promise<FixtureDto[]> {
    const rows = await this.getFixturesWithOdds();
    return rows.map(({ odds: _odds, ...fixture }) => fixture);
  }

  async getOdds(matchKey: string): Promise<OddsDto[]> {
    const rows = await this.getFixturesWithOdds();
    const row = rows.find((r) => r.externalId === matchKey);
    if (!row) throw new Error("Match not found in odds provider response");
    if (row.odds.length === 0) {
      throw new Error("Odds markets not found in odds provider response");
    }
    return row.odds;
  }
}

export function getOddsProvider(): OddsProvider {
  const oddsApiKey = process.env.ODDS_API_KEY;
  if (oddsApiKey) {
    return new TheOddsApiProvider(
      oddsApiKey,
      sportKeysFromEnv(),
      process.env.ODDS_API_REGIONS ?? "uk,eu",
      process.env.ODDS_API_BOOKMAKER || undefined,
    );
  }

  return new DemoOddsProvider();
}

export function allowDemoFallback() {
  if (process.env.ODDS_ALLOW_DEMO_FALLBACK === "true") return true;
  if (process.env.ODDS_ALLOW_DEMO_FALLBACK === "false") return false;
  // Real key configured → never silently inject fake rates.
  return !process.env.ODDS_API_KEY;
}

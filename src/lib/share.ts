import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import type { MarketType, Selection } from "@/lib/types";
import {
  formatKickoff,
  formatPrice,
  marketLabel,
  selectionLabel,
} from "@/lib/format";

export type ShareOddsRow = {
  market: MarketType;
  selection: Selection;
  line: number | null;
  price: number;
};

export function buildRatesMessage(input: {
  homeTeam: string;
  awayTeam: string;
  league: string;
  kickoffAt: Date | string;
  odds: ShareOddsRow[];
  dict: Dictionary;
  locale: Locale;
}) {
  const { dict, locale } = input;
  const lines: string[] = [];
  lines.push(`${input.homeTeam} ${dict.vs} ${input.awayTeam}`);
  lines.push(input.league);
  lines.push(formatKickoff(input.kickoffAt, locale));
  lines.push("");

  const byMarket = new Map<MarketType, ShareOddsRow[]>();
  for (const o of input.odds) {
    const list = byMarket.get(o.market) || [];
    list.push(o);
    byMarket.set(o.market, list);
  }

  for (const market of [
    "MATCH_RESULT",
    "ASIAN_HANDICAP",
    "OVER_UNDER",
  ] as MarketType[]) {
    const rows = byMarket.get(market);
    if (!rows?.length) continue;
    lines.push(marketLabel(market, dict));
    for (const r of rows) {
      const label = selectionLabel(
        r.market,
        r.selection,
        dict,
        r.line,
        input.homeTeam,
        input.awayTeam,
      );
      lines.push(`  ${label}: ${formatPrice(r.price)}`);
    }
    lines.push("");
  }

  lines.push(dict.replyToBet);
  return lines.join("\n").trim();
}

export function viberShareUrl(text: string) {
  return `viber://forward?text=${encodeURIComponent(text)}`;
}

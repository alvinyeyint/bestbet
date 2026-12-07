"use client";

import { useI18n } from "@/components/I18nProvider";
import { formatPrice, marketLabel, selectionLabel } from "@/lib/format";
import { tReplace } from "@/lib/i18n/dictionaries";
import type { MarketType, Selection } from "@/lib/types";

type OddsRow = {
  market: MarketType;
  selection: Selection;
  line: number | null;
  price: number;
  source: string;
  capturedAt: Date | string;
};

export function OddsBoard({
  odds,
  homeTeam,
  awayTeam,
}: {
  odds: OddsRow[];
  homeTeam: string;
  awayTeam: string;
}) {
  const { dict, locale } = useI18n();
  const markets: MarketType[] = ["MATCH_RESULT", "ASIAN_HANDICAP", "OVER_UNDER"];
  const latestAt = odds[0]?.capturedAt
    ? new Date(odds[0].capturedAt).toLocaleTimeString(
        locale === "my" ? "my-MM" : "en-GB",
      )
    : null;

  return (
    <div className="space-y-4">
      {latestAt && (
        <p className="text-xs text-[var(--muted)]">
          {tReplace(dict.ratesUpdated, { time: latestAt })}
          {odds[0]?.source ? ` · ${odds[0].source}` : ""}
        </p>
      )}
      {markets.map((market) => {
        const rows = odds.filter((o) => o.market === market);
        if (!rows.length) return null;
        return (
          <section key={market}>
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-[var(--muted)]">
              {marketLabel(market, dict)}
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {rows.map((o) => (
                <div
                  key={`${o.market}-${o.selection}-${o.line}`}
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-2 py-3 text-center"
                >
                  <p className="truncate text-[11px] text-[var(--muted)]">
                    {selectionLabel(
                      o.market,
                      o.selection,
                      dict,
                      o.line,
                      homeTeam,
                      awayTeam,
                    )}
                  </p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-[var(--ink)]">
                    {formatPrice(o.price)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      {!odds.length && (
        <p className="text-sm text-[var(--muted)]">{dict.noRates}</p>
      )}
    </div>
  );
}

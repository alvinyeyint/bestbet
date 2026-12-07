"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { formatPrice, marketLabel, selectionLabel } from "@/lib/format";
import type { MarketType, Selection } from "@/lib/types";

type Customer = { id: string; name: string };
type OddsRow = {
  id: string;
  market: MarketType;
  selection: Selection;
  line: number | null;
  price: number;
};

export function BetForm({
  matchId,
  homeTeam,
  awayTeam,
  customers,
  odds,
}: {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  customers: Customer[];
  odds: OddsRow[];
}) {
  const router = useRouter();
  const { dict } = useI18n();
  const [customerId, setCustomerId] = useState(customers[0]?.id || "");
  const [newCustomer, setNewCustomer] = useState("");
  const [market, setMarket] = useState<MarketType>("MATCH_RESULT");
  const [oddsId, setOddsId] = useState("");
  const [stake, setStake] = useState(10000);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const marketOdds = useMemo(
    () => odds.filter((o) => o.market === market),
    [odds, market],
  );

  const selected = marketOdds.find((o) => o.id === oddsId) || marketOdds[0];

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) {
      setError(dict.noRateSelected);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let cid = customerId;
      if (newCustomer.trim()) {
        const cres = await fetch("/api/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newCustomer.trim() }),
        });
        const cdata = await cres.json();
        if (!cres.ok) throw new Error(cdata.error || dict.customerCreateFailed);
        cid = cdata.id;
      }
      if (!cid) throw new Error(dict.selectOrCreateCustomer);

      const res = await fetch("/api/bets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matchId,
          customerId: cid,
          market: selected.market,
          selection: selected.selection,
          line: selected.line,
          odds: selected.price,
          stake,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || dict.saveBetFailed);
      router.push("/bets");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="text-xs font-medium text-[var(--muted)]">
          {dict.customer}
        </label>
        <select
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3 text-sm"
        >
          <option value="">{dict.select}</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder={dict.newCustomerName}
          value={newCustomer}
          onChange={(e) => setNewCustomer(e.target.value)}
          className="mt-2 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3 text-sm"
        />
      </div>

      <div>
        <label className="text-xs font-medium text-[var(--muted)]">
          {dict.market}
        </label>
        <div className="mt-1 grid grid-cols-3 gap-2">
          {(
            ["MATCH_RESULT", "ASIAN_HANDICAP", "OVER_UNDER"] as MarketType[]
          ).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMarket(m);
                setOddsId("");
              }}
              className={`rounded-xl px-2 py-2.5 text-xs font-semibold ${
                market === m
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--line)] text-[var(--ink)]"
              }`}
            >
              {marketLabel(m, dict)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-[var(--muted)]">
          {dict.selectionLabel}
        </label>
        <div className="mt-1 space-y-2">
          {marketOdds.map((o) => {
            const active = (selected?.id || "") === o.id;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => setOddsId(o.id)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-3 text-sm ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--line)]"
                }`}
              >
                <span>
                  {selectionLabel(
                    o.market,
                    o.selection,
                    dict,
                    o.line,
                    homeTeam,
                    awayTeam,
                  )}
                </span>
                <span className="font-semibold tabular-nums">
                  {formatPrice(o.price)}
                </span>
              </button>
            );
          })}
          {!marketOdds.length && (
            <p className="text-sm text-[var(--muted)]">{dict.noRatesMarket}</p>
          )}
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-[var(--muted)]">
          {dict.stake}
        </label>
        <input
          type="number"
          min={1}
          value={stake}
          onChange={(e) => setStake(Number(e.target.value))}
          className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-3 text-sm"
        />
        {selected && (
          <p className="mt-1 text-xs text-[var(--muted)]">
            {dict.potentialPayout}{" "}
            <span className="font-medium text-[var(--ink)]">
              {Math.round(stake * selected.price).toLocaleString()}
            </span>
          </p>
        )}
      </div>

      {error && <p className="text-sm text-rose-600">{error}</p>}

      <button
        type="submit"
        disabled={loading || !selected}
        className="w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
      >
        {loading ? dict.saving : dict.saveBet}
      </button>
    </form>
  );
}

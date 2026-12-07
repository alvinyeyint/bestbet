"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { tReplace } from "@/lib/i18n/dictionaries";

export function FinishMatchForm({
  matchId,
  homeTeam,
  awayTeam,
  initialHome = 0,
  initialAway = 0,
}: {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  initialHome?: number;
  initialAway?: number;
}) {
  const router = useRouter();
  const { dict } = useI18n();
  const [homeScore, setHomeScore] = useState(initialHome);
  const [awayScore, setAwayScore] = useState(initialAway);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/matches/${matchId}/settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ homeScore, awayScore, finish: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || dict.failed);
      setMessage(tReplace(dict.settledCount, { count: data.settled }));
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : dict.errorGeneric);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-3 rounded-xl border border-[var(--line)] p-4"
    >
      <p className="text-sm font-medium text-[var(--ink)]">{dict.finishSettle}</p>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs text-[var(--muted)]">
          {homeTeam}
          <input
            type="number"
            min={0}
            value={homeScore}
            onChange={(e) => setHomeScore(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
          />
        </label>
        <label className="block text-xs text-[var(--muted)]">
          {awayTeam}
          <input
            type="number"
            min={0}
            value={awayScore}
            onChange={(e) => setAwayScore(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
          />
        </label>
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-[var(--ink)] px-4 py-2.5 text-sm font-semibold text-[var(--surface)] disabled:opacity-50"
      >
        {loading ? dict.settling : dict.markFinished}
      </button>
      {message && <p className="text-xs text-[var(--muted)]">{message}</p>}
    </form>
  );
}

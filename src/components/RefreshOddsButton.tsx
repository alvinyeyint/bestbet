"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/I18nProvider";

export function RefreshOddsButton({ matchId }: { matchId: string }) {
  const router = useRouter();
  const { dict } = useI18n();
  const [loading, setLoading] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      await fetch("/api/odds/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId }),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={refresh}
      disabled={loading}
      className="rounded-xl border border-[var(--line)] px-4 py-3 text-sm font-medium text-[var(--ink)] disabled:opacity-50"
    >
      {loading ? dict.refreshing : dict.refreshRates}
    </button>
  );
}

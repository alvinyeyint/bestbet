"use client";

import { useMemo, useState } from "react";
import { useI18n } from "@/components/I18nProvider";
import { buildRatesMessage, viberShareUrl, type ShareOddsRow } from "@/lib/share";

type Props = {
  homeTeam: string;
  awayTeam: string;
  league: string;
  kickoffAt: string;
  odds: ShareOddsRow[];
};

export function ShareRatesButton(props: Props) {
  const { locale, dict } = useI18n();
  const [copied, setCopied] = useState(false);

  const message = useMemo(
    () =>
      buildRatesMessage({
        ...props,
        dict,
        locale,
      }),
    [props, dict, locale],
  );

  async function share() {
    const url = viberShareUrl(message);
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard failures
    }
    window.location.href = url;
  }

  return (
    <button
      type="button"
      onClick={share}
      className="flex-1 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white active:opacity-90"
    >
      {copied ? dict.shareCopied : dict.shareViber}
    </button>
  );
}

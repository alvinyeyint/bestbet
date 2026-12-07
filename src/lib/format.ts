import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import type { MarketType, Selection } from "@/lib/types";

export function formatKickoff(date: Date | string, locale: Locale = "my") {
  const d = typeof date === "string" ? new Date(date) : date;
  const tag = locale === "my" ? "my-MM" : "en-GB";
  return d.toLocaleString(tag, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatPrice(price: number) {
  return price.toFixed(2);
}

export function formatLine(line: number | null | undefined) {
  if (line == null) return "";
  return line > 0 ? `+${line}` : `${line}`;
}

export function marketLabel(market: MarketType, dict: Dictionary) {
  return dict.markets[market] ?? market;
}

export function selectionLabel(
  market: MarketType,
  selection: Selection,
  dict: Dictionary,
  line?: number | null,
  homeTeam?: string,
  awayTeam?: string,
) {
  const team =
    selection === "HOME"
      ? homeTeam || dict.selection.HOME
      : selection === "AWAY"
        ? awayTeam || dict.selection.AWAY
        : null;

  if (market === "MATCH_RESULT") {
    if (selection === "HOME") return team || dict.selection.HOME;
    if (selection === "AWAY") return team || dict.selection.AWAY;
    return dict.selection.DRAW;
  }

  if (market === "ASIAN_HANDICAP") {
    return `${team || selection} ${formatLine(line)}`.trim();
  }

  if (market === "OVER_UNDER") {
    const side =
      selection === "OVER" ? dict.selection.OVER : dict.selection.UNDER;
    return `${side} ${line ?? ""}`.trim();
  }

  return selection;
}

export function matchStatusLabel(status: string, dict: Dictionary) {
  return dict.matchStatus[status as keyof typeof dict.matchStatus] ?? status;
}

export function betStatusLabel(status: string, dict: Dictionary) {
  return dict.betStatus[status as keyof typeof dict.betStatus] ?? status;
}

export function statusBadgeClass(status: string) {
  switch (status) {
    case "UPCOMING":
      return "bg-sky-100 text-sky-800";
    case "LIVE":
      return "bg-rose-100 text-rose-800";
    case "FINISHED":
      return "bg-zinc-200 text-zinc-700";
    case "CANCELLED":
      return "bg-amber-100 text-amber-800";
    case "PENDING":
      return "bg-amber-100 text-amber-800";
    case "WON":
      return "bg-emerald-100 text-emerald-800";
    case "LOST":
      return "bg-rose-100 text-rose-800";
    case "PUSH":
      return "bg-sky-100 text-sky-800";
    case "VOID":
      return "bg-zinc-200 text-zinc-600";
    default:
      return "bg-zinc-100 text-zinc-700";
  }
}

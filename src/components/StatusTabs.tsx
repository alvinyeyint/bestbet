"use client";

import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";

const tabs = ["UPCOMING", "LIVE", "FINISHED"] as const;

export function StatusTabs({ active }: { active: string }) {
  const { dict } = useI18n();

  return (
    <div className="flex gap-1 rounded-xl bg-[var(--surface-2)] p-1">
      {tabs.map((key) => {
        const isActive = active === key;
        return (
          <Link
            key={key}
            href={`/?status=${key}`}
            className={`flex-1 rounded-lg px-2 py-2 text-center text-sm font-medium transition ${
              isActive
                ? "bg-[var(--surface)] text-[var(--ink)] shadow-sm"
                : "text-[var(--muted)]"
            }`}
          >
            {dict.matchStatus[key]}
          </Link>
        );
      })}
    </div>
  );
}

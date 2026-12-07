import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const tabs = ["UPCOMING", "LIVE", "FINISHED"] as const;

export function StatusTabs({
  active,
  dict,
}: {
  active: string;
  dict: Dictionary;
}) {
  return (
    <div className="flex gap-1 rounded-xl bg-[var(--surface-2)] p-1">
      {tabs.map((key) => {
        const isActive = active === key;
        return (
          <Link
            key={key}
            href={`/?status=${key}`}
            prefetch={false}
            className={`flex min-h-10 flex-1 items-center justify-center rounded-lg px-2 text-center text-sm font-medium active:opacity-80 ${
              isActive
                ? "bg-[var(--surface)] text-[var(--ink)]"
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

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const tabs = ["UPCOMING", "LIVE", "FINISHED"] as const;

export function StatusTabs({
  active,
  dict,
}: {
  active: string;
  dict: Dictionary;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticActive, setOptimisticActive] = useOptimistic(active);

  return (
    <div
      className="flex gap-1 rounded-xl bg-[var(--surface-2)] p-1"
      aria-busy={isPending}
    >
      {tabs.map((key) => {
        const isActive = optimisticActive === key;
        const href = `/?status=${key}`;
        return (
          <Link
            key={key}
            href={href}
            prefetch
            onClick={(event) => {
              if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              ) {
                return;
              }
              if (isActive) {
                event.preventDefault();
                return;
              }
              event.preventDefault();
              startTransition(() => {
                setOptimisticActive(key);
                router.push(href);
              });
            }}
            className={`flex min-h-10 flex-1 items-center justify-center rounded-lg px-2 text-center text-sm font-medium transition-colors active:opacity-80 ${
              isActive
                ? "bg-[var(--surface)] text-[var(--ink)]"
                : "text-[var(--muted)]"
            } ${isPending && isActive ? "opacity-90" : ""}`}
          >
            {dict.matchStatus[key]}
          </Link>
        );
      })}
    </div>
  );
}

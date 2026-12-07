"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { useI18n } from "@/components/I18nProvider";
import type { Role } from "@/lib/auth/roles";

export function BottomNav({ role }: { role: Role | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { dict } = useI18n();
  const [isPending, startTransition] = useTransition();
  const [optimisticPath, setOptimisticPath] = useOptimistic(pathname);

  const items =
    role === "ADMIN"
      ? [
          {
            href: "/",
            label: dict.nav.matches,
            active:
              optimisticPath === "/" || optimisticPath.startsWith("/matches"),
          },
          {
            href: "/bets",
            label: dict.nav.bets,
            active: optimisticPath.startsWith("/bets"),
          },
          {
            href: "/admin",
            label: dict.nav.dashboard,
            active: optimisticPath === "/admin",
          },
          {
            href: "/admin/agents",
            label: dict.nav.agents,
            active: optimisticPath.startsWith("/admin/agents"),
          },
        ]
      : [
          {
            href: "/",
            label: dict.nav.matches,
            active:
              optimisticPath === "/" || optimisticPath.startsWith("/matches"),
          },
          {
            href: "/customers",
            label: dict.nav.customers,
            active: optimisticPath.startsWith("/customers"),
          },
          {
            href: "/bets",
            label: dict.nav.bets,
            active: optimisticPath.startsWith("/bets"),
          },
        ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)]"
      aria-busy={isPending}
    >
      <div className="mx-auto flex max-w-lg">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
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
              // Only skip when already on this exact route (not a child like /matches/[id]).
              if (pathname === item.href) {
                event.preventDefault();
                return;
              }
              event.preventDefault();
              startTransition(() => {
                setOptimisticPath(item.href);
                router.push(item.href);
              });
            }}
            className={`flex min-h-12 flex-1 items-center justify-center px-1 text-center text-[11px] font-medium transition-colors active:bg-[var(--surface-2)] ${
              item.active ? "text-[var(--accent)]" : "text-[var(--muted)]"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

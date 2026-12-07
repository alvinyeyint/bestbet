"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import type { Role } from "@/lib/auth/roles";

export function BottomNav({ role }: { role: Role | null }) {
  const pathname = usePathname();
  const { dict } = useI18n();

  const items =
    role === "ADMIN"
      ? [
          {
            href: "/",
            label: dict.nav.matches,
            active: pathname === "/" || pathname.startsWith("/matches"),
          },
          {
            href: "/bets",
            label: dict.nav.bets,
            active: pathname.startsWith("/bets"),
          },
          {
            href: "/admin",
            label: dict.nav.dashboard,
            active: pathname === "/admin",
          },
          {
            href: "/admin/agents",
            label: dict.nav.agents,
            active: pathname.startsWith("/admin/agents"),
          },
        ]
      : [
          {
            href: "/",
            label: dict.nav.matches,
            active: pathname === "/" || pathname.startsWith("/matches"),
          },
          {
            href: "/customers",
            label: dict.nav.customers,
            active: pathname.startsWith("/customers"),
          },
          {
            href: "/bets",
            label: dict.nav.bets,
            active: pathname.startsWith("/bets"),
          },
        ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-lg">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            className={`flex min-h-12 flex-1 items-center justify-center px-1 text-center text-[11px] font-medium active:bg-[var(--surface-2)] ${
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

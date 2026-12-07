"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";

export function BottomNav() {
  const pathname = usePathname();
  const { dict } = useI18n();

  const active = pathname === "/" || pathname.startsWith("/matches");

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-lg">
        <Link
          href="/"
          className={`flex-1 py-3 text-center text-sm font-medium transition-colors ${
            active
              ? "text-[var(--accent)]"
              : "text-[var(--muted)] hover:text-[var(--ink)]"
          }`}
        >
          {dict.nav.matches}
        </Link>
      </div>
    </nav>
  );
}

"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { RouteProgress } from "@/components/RouteProgress";
import { SignOutButton } from "@/components/SignOutButton";
import { useI18n } from "@/components/I18nProvider";
import type { Role } from "@/lib/auth/roles";

export function AppChrome({
  children,
  role,
  userName,
}: {
  children: React.ReactNode;
  role: Role | null;
  userName: string | null;
}) {
  const pathname = usePathname();
  const { dict } = useI18n();
  const isAuth = pathname.startsWith("/auth");

  if (isAuth) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))]">
      <Suspense fallback={null}>
        <RouteProgress />
      </Suspense>
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--surface)] px-4 pb-2.5 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              {dict.brand}
            </p>
            <h1 className="truncate text-base font-semibold leading-tight text-[var(--ink)]">
              {dict.appTitle}
            </h1>
            {userName && (
              <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                {userName}
                {role
                  ? ` · ${role === "ADMIN" ? dict.roleAdmin : dict.roleAgent}`
                  : ""}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitcher />
            <SignOutButton label={dict.signOut} />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <BottomNav role={role} />
    </div>
  );
}

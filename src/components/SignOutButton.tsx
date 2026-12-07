"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { authClient } from "@/lib/auth/client";

export function SignOutButton({ label = "Sign out" }: { label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          await authClient.signOut();
          router.replace("/auth/sign-in");
          router.refresh();
        });
      }}
      className="rounded-lg border border-[var(--line)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--ink)] disabled:opacity-60"
    >
      {pending ? "…" : label}
    </button>
  );
}

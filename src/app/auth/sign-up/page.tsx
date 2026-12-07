"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUpWithEmail } from "./actions";

export default function SignUpPage() {
  const [state, formAction, pending] = useActionState(signUpWithEmail, null);

  return (
    <div className="flex min-h-dvh flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-sm space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
            BestBet
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[var(--ink)]">
            Create account
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            First account becomes admin. Agents are created by an admin.
          </p>
        </div>
        <form action={formAction} className="space-y-4">
          <label className="block space-y-1.5 text-sm">
            <span className="text-[var(--muted)]">Name</span>
            <input
              name="name"
              type="text"
              required
              autoComplete="name"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-[var(--muted)]">Email</span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="text-[var(--muted)]">Password</span>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-[var(--ink)] outline-none focus:border-[var(--accent)]"
            />
          </label>
          {state?.error && (
            <p className="text-sm text-rose-600">{state.error}</p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-xl bg-[var(--accent)] px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? "Creating…" : "Create account"}
          </button>
        </form>
        <p className="text-center text-sm text-[var(--muted)]">
          Already have an account?{" "}
          <Link href="/auth/sign-in" className="text-[var(--accent)]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

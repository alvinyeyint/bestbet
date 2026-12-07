"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createAgentAccount,
  type CreateAgentState,
} from "@/app/admin/agents/actions";

export function CreateAgentForm({
  labels,
}: {
  labels: {
    title: string;
    subtitle: string;
    name: string;
    email: string;
    password: string;
    create: string;
    creating: string;
    success: string;
    shareHint: string;
    copy: string;
    copied: string;
  };
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<
    CreateAgentState,
    FormData
  >(createAgentAccount, null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  async function copyCredentials() {
    if (!state?.credentials) return;
    const text = `${labels.email}: ${state.credentials.email}\n${labels.password}: ${state.credentials.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-3">
      <form
        action={formAction}
        className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4"
      >
        <div>
          <h3 className="font-semibold text-[var(--ink)]">{labels.title}</h3>
          <p className="text-xs text-[var(--muted)]">{labels.subtitle}</p>
        </div>
        <label className="block space-y-1 text-sm">
          <span className="text-[var(--muted)]">{labels.name}</span>
          <input
            name="name"
            required
            className="w-full rounded-xl border border-[var(--line)] px-3 py-2"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-[var(--muted)]">{labels.email}</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="off"
            className="w-full rounded-xl border border-[var(--line)] px-3 py-2"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-[var(--muted)]">{labels.password}</span>
          <input
            name="password"
            type="text"
            required
            minLength={8}
            autoComplete="new-password"
            className="w-full rounded-xl border border-[var(--line)] px-3 py-2 font-mono text-sm"
          />
        </label>
        {state?.error && <p className="text-sm text-rose-600">{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-[var(--accent)] px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? labels.creating : labels.create}
        </button>
      </form>

      {state?.ok && state.credentials && (
        <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <p className="font-medium">{labels.success}</p>
          <p className="text-xs opacity-90">{labels.shareHint}</p>
          <div className="rounded-lg bg-white/70 px-3 py-2 font-mono text-xs text-[var(--ink)]">
            <p>
              {labels.email}: {state.credentials.email}
            </p>
            <p>
              {labels.password}: {state.credentials.password}
            </p>
          </div>
          <button
            type="button"
            onClick={copyCredentials}
            className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium"
          >
            {copied ? labels.copied : labels.copy}
          </button>
        </div>
      )}
    </div>
  );
}

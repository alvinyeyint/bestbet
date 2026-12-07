"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/I18nProvider";

export function CustomerCreateForm() {
  const router = useRouter();
  const { dict } = useI18n();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() || null }),
      });
      setName("");
      setPhone("");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3"
    >
      <p className="text-sm font-medium">{dict.addCustomer}</p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={dict.name}
        className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
        required
      />
      <input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder={dict.phoneOptional}
        className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-[var(--accent)] py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        {loading ? dict.saving : dict.save}
      </button>
    </form>
  );
}

"use client";

import { useI18n } from "@/components/I18nProvider";
import type { Locale } from "@/lib/i18n/config";

export function LanguageSwitcher() {
  const { locale, setLocale, dict, pending } = useI18n();

  const options: { value: Locale; label: string }[] = [
    { value: "my", label: dict.langMy },
    { value: "en", label: dict.langEn },
  ];

  return (
    <div className="flex rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-0.5 text-[11px] font-medium">
      {options.map((opt) => {
        const active = locale === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            disabled={pending || active}
            onClick={() => setLocale(opt.value)}
            className={`min-h-8 rounded-md px-2.5 py-1 active:opacity-80 ${
              active
                ? "bg-[var(--surface)] text-[var(--ink)]"
                : "text-[var(--muted)]"
            } disabled:opacity-70`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

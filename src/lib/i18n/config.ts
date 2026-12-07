export const locales = ["my", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "my";
export const LOCALE_COOKIE = "bestbet_locale";

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "my" || value === "en";
}

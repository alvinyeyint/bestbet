import { cache } from "react";
import { cookies } from "next/headers";
import {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  type Locale,
} from "./config";
import { getDictionary, type Dictionary } from "./dictionaries";

export const getLocale = cache(async (): Promise<Locale> => {
  const jar = await cookies();
  const value = jar.get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : defaultLocale;
});

export const getI18n = cache(
  async (): Promise<{ locale: Locale; dict: Dictionary }> => {
    const locale = await getLocale();
    return { locale, dict: getDictionary(locale) };
  },
);

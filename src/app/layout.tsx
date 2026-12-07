import type { Metadata, Viewport } from "next";
import { DM_Sans, IBM_Plex_Mono, Noto_Sans_Myanmar } from "next/font/google";
import { BottomNav } from "@/components/BottomNav";
import { I18nProvider } from "@/components/I18nProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { getI18n } from "@/lib/i18n/locale";
import "./globals.css";

const display = DM_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const myanmar = Noto_Sans_Myanmar({
  variable: "--font-myanmar",
  subsets: ["myanmar"],
  weight: ["400", "500", "600", "700"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "BestBet Agent",
  description: "Football betting ledger for agents",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#1f6b4a",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale, dict } = await getI18n();

  return (
    <html
      lang={locale === "my" ? "my" : "en"}
      className={`${display.variable} ${myanmar.variable} ${mono.variable} h-full`}
    >
      <body className="min-h-full antialiased">
        <I18nProvider locale={locale}>
          <div className="mx-auto flex min-h-dvh max-w-lg flex-col pb-20">
            <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--surface)]/90 px-4 py-3 backdrop-blur">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                    {dict.brand}
                  </p>
                  <h1 className="text-lg font-semibold text-[var(--ink)]">
                    {dict.appTitle}
                  </h1>
                </div>
                <LanguageSwitcher />
              </div>
            </header>
            <main className="flex-1">{children}</main>
            <BottomNav />
          </div>
        </I18nProvider>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { DM_Sans, Noto_Sans_Myanmar } from "next/font/google";
import { AppChrome } from "@/components/AppChrome";
import { I18nProvider } from "@/components/I18nProvider";
import { getAppMembership } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/locale";
import "./globals.css";

const display = DM_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
  preload: true,
});

const myanmar = Noto_Sans_Myanmar({
  variable: "--font-myanmar",
  subsets: ["myanmar"],
  weight: ["400", "600"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "BestBet Agent",
  description: "Football betting ledger for agents",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f4ee",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { locale } = await getI18n();
  const membership = await getAppMembership();

  return (
    <html
      lang={locale === "my" ? "my" : "en"}
      className={`${display.variable} ${myanmar.variable} h-full`}
    >
      <body className="min-h-full">
        <I18nProvider locale={locale}>
          <AppChrome
            role={membership?.role ?? null}
            userName={membership?.userName ?? null}
          >
            {children}
          </AppChrome>
        </I18nProvider>
      </body>
    </html>
  );
}

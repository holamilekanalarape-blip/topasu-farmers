import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { AppShell } from "@/components/shell";
import { getCurrentUser } from "@/lib/auth";
import { databaseUrl } from "@/lib/db";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Topasu",
    template: "%s · Topasu",
  },
  description: "Farm loans, quality seeds, and produce listed directly by farmers in the USA.",
  applicationName: "Topasu",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1b4332",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  let user = null;
  let configError = "";
  if (!databaseUrl()) {
    configError = "This app needs a database connection before it can load.";
  } else {
    try {
      user = await getCurrentUser();
    } catch {
      configError = "Topasu could not reach its database. Please try again in a moment.";
    }
  }

  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <head>
        <meta property="og:title" content="Topasu" />
        <meta property="og:description" content="Farm loans, quality seeds, and produce listed directly by farmers in the USA." />
        <meta property="og:image" content="https://topasufarmer.apps.grok.bot/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Topasu" />
        <meta name="twitter:description" content="Farm loans, quality seeds, and produce listed directly by farmers in the USA." />
        <meta name="twitter:image" content="https://topasufarmer.apps.grok.bot/og.jpg" />
      </head>
      <body>
        {configError ? (
          <main className="page">
            <div className="card">
              <h1>Topasu is unavailable</h1>
              <p>{configError}</p>
            </div>
          </main>
        ) : (
          <AppShell user={user}>{children}</AppShell>
        )}
      </body>
    </html>
  );
}

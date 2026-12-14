import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import "./globals.css";
import { Sidebar } from "@/components/shell";
import { Topbar } from "@/components/topbar";
import { ToastHost } from "@/components/ds";
import { SessionKeeper } from "@/components/session-keeper";
import { SESSION_BOOTSTRAP_SCRIPT } from "@/lib/session-bootstrap";
import { getSessionUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { BRAND } from "@/lib/brand";
import { officialLogoUrl } from "@/lib/brand-assets";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CJA ERP — Comptoir Jerba d'Aluminium",
  referrer: "same-origin",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
  description:
    "ERP professionnel de Comptoir Jerba d'Aluminium (Djerba) : produits aluminium, stock, ventes, achats, caisse, découpe et comptabilité.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [settings, user] = await Promise.all([getSettings().catch(() => null), getSessionUser().catch(() => null)]);
  const logoSrc = officialLogoUrl();

  return (
    <html lang="fr">
      <head>
        <script id="cja-session-bootstrap" dangerouslySetInnerHTML={{ __html: SESSION_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="antialiased">
        <Suspense fallback={null}>
          <SessionKeeper />
        </Suspense>
        {user ? (
          <div className="flex min-h-screen flex-col lg:flex-row">
            <Sidebar company={settings?.companyName ?? BRAND.legalName} city={settings?.city ?? BRAND.city} role={user.role} logoSrc={logoSrc} />
            <div className="min-w-0 flex-1">
              <Topbar user={user} logoSrc={logoSrc} />
              <main className="mx-auto w-full max-w-[1560px] px-4 py-5 sm:px-6 sm:py-6">{children}</main>
              <footer className="no-print border-t border-line px-5 py-3 text-[10.5px] text-muted">
                {settings?.companyName ?? BRAND.legalName} — {settings?.address ?? BRAND.address}, {settings?.city ?? BRAND.city} · Tél.{" "}
                {settings?.phone ?? BRAND.phone} · Matricule fiscal {settings?.matriculeFiscal ?? "—"} · RC {settings?.rc ?? "—"} ·{" "}
                {settings?.website ?? BRAND.website}
              </footer>
            </div>
          </div>
        ) : (
          children
        )}
        <Suspense fallback={null}>
          <ToastHost />
        </Suspense>
      </body>
    </html>
  );
}

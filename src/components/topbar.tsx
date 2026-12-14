import Link from "next/link";
import { ROLE_LABELS, type Role } from "@/lib/rbac";
import type { User } from "@/db/schema";
import { Avatar } from "@/components/ds";
import { Logo } from "@/components/brand";
import { Clock } from "@/components/clock";
import { getStockAlerts, getReceivables } from "@/lib/data";
import { money, num } from "@/lib/format";

export async function Topbar({ user, logoSrc }: { user: User; logoSrc?: string | null }) {
  const [alerts, receivables] = await Promise.all([getStockAlerts().catch(() => []), getReceivables().catch(() => null)]);
  const notifications = [
    ...alerts.slice(0, 3).map((a) => ({
      tone: "red" as const,
      title: `Stock sous seuil — ${a.reference}`,
      detail: `${a.total} ${a.unite} disponibles (seuil ${a.seuilMin})`,
      href: "/stock",
    })),
    ...(receivables && receivables.totalRetard > 0
      ? [{
          tone: "amber" as const,
          title: `Impayés : ${money(receivables.totalRetard)}`,
          detail: `${receivables.nbEnRetard} facture(s) échue(s) à relancer`,
          href: "/ventes/relances",
        }]
      : []),
    ...(receivables && receivables.totalEchu90 > 0
      ? [{
          tone: "red" as const,
          title: `Plus de 60 jours : ${money(receivables.totalEchu90)}`,
          detail: "Risque de recouvrement",
          href: "/ventes/relances",
        }]
      : []),
  ];
  const totalNotifications = notifications.length;

  return (
    <header className="app-topbar no-print sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-2 sm:px-5">
        <div className="hidden items-center gap-2 lg:flex">
          <Logo src={logoSrc} size={26} />
          <span className="text-[12px] font-semibold">CJA ERP</span>
          <span className="h-3 w-px bg-line" />
        </div>
        <form action="/recherche" className="relative min-w-0 flex-1 max-w-md">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
              <path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5Zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9Z" />
            </svg>
          </span>
          <input
            name="q"
            placeholder="Rechercher un client, un produit, un document…"
            className="input py-1.5 pl-8 text-[12px]"
            aria-label="Recherche globale"
          />
        </form>

        <div className="hidden items-center gap-2 xl:flex">
          <Clock />
        </div>

        <div className="relative">
          <details className="group">
            <summary className="relative flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-line px-2 py-1.5 text-[11.5px] font-semibold text-muted hover:border-petrol hover:text-petrol">
              Notifications
              {totalNotifications > 0 ? (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-white">
                  {totalNotifications}
                </span>
              ) : null}
            </summary>
            <div className="absolute right-0 z-40 mt-1.5 w-[330px] rounded-xl border border-line bg-white p-1.5" style={{ boxShadow: "var(--shadow-lg)" }}>
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">Alertes opérationnelles</div>
              {notifications.length === 0 ? (
                <div className="px-2 py-3 text-[11.5px] text-muted">Aucune alerte : stock et encours sont maîtrisés.</div>
              ) : (
                notifications.map((n) => (
                  <Link key={n.title} href={n.href} className="block rounded-lg px-2 py-1.5 hover:bg-canvas">
                    <div className="flex items-start gap-2">
                      <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${n.tone === "red" ? "bg-danger-500" : "bg-warning-500"}`} />
                      <div className="min-w-0">
                        <div className="truncate text-[11.5px] font-semibold">{n.title}</div>
                        <div className="truncate text-[10.5px] text-muted">{n.detail}</div>
                      </div>
                    </div>
                  </Link>
                ))
              )}
              <div className="mt-1 border-t border-line pt-1">
                <Link href="/rapports" className="block rounded-lg px-2 py-1.5 text-[11px] font-semibold text-petrol hover:bg-canvas">
                  Ouvrir les rapports →
                </Link>
              </div>
            </div>
          </details>
        </div>

        <details className="relative">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-line py-0.5 pl-0.5 pr-2.5 hover:border-petrol">
            <Avatar initials={user.initials ?? user.nom.slice(0, 2).toUpperCase()} name={user.nom} tone="teal" />
            <span className="hidden text-left sm:block">
              <span className="block text-[11.5px] font-semibold leading-tight">{user.nom}</span>
              <span className="block text-[9.5px] uppercase tracking-wide text-muted">{ROLE_LABELS[user.role as Role] ?? user.role}</span>
            </span>
          </summary>
          <div className="absolute right-0 z-40 mt-1.5 w-60 rounded-xl border border-line bg-white p-1.5" style={{ boxShadow: "var(--shadow-lg)" }}>
            <div className="border-b border-line px-2 pb-1.5">
              <div className="text-[12px] font-semibold">{user.nom}</div>
              <div className="truncate text-[10.5px] text-muted">{user.email}</div>
              <div className="mt-1 inline-flex rounded bg-petrol-soft px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-petrol-dark">
                {ROLE_LABELS[user.role as Role] ?? user.role}
              </div>
            </div>
            <Link href="/utilisateurs" className="mt-1 block rounded-lg px-2 py-1.5 text-[11.5px] hover:bg-canvas">Utilisateurs & rôles</Link>
            <Link href="/parametres" className="block rounded-lg px-2 py-1.5 text-[11.5px] hover:bg-canvas">Paramètres de l&apos;entreprise</Link>
            <Link href="/developpement" className="block rounded-lg px-2 py-1.5 text-[11.5px] hover:bg-canvas">Backend & API</Link>
            <form action="/api/auth/logout" method="post" className="mt-1 border-t border-line pt-1">
              <button type="submit" className="w-full rounded-lg px-2 py-1.5 text-left text-[11.5px] font-semibold text-danger-700 hover:bg-danger-50">
                Se déconnecter
              </button>
            </form>
          </div>
        </details>
      </div>
      <div className="hidden items-center justify-between border-t border-line px-5 py-1 text-[10.5px] text-muted xl:flex">
        <span className="flex items-center gap-2">
          <span className="dot bg-success-500" /> Session sécurisée · {ROLE_LABELS[user.role as Role] ?? user.role}
          <span className="h-2.5 w-px bg-line" /> Exercice {new Date().getFullYear()} · TND (3 décimales) · TVA 19 %
        </span>
        <span className="flex items-center gap-2">
          {totalNotifications > 0 ? <span className="font-semibold text-danger-700">{totalNotifications} alerte(s) à traiter</span> : <span>Aucune alerte</span>}
          <span className="h-2.5 w-px bg-line" />
          <span className="mono">{num(0).toFixed(3)} TND — devise configurée</span>
        </span>
      </div>
    </header>
  );
}

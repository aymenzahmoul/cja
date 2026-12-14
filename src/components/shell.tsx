"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo, Wordmark } from "@/components/brand";
import { isPermission, type Permission } from "@/lib/rbac";

type Item = { href: string; label: string; icon: string; exact?: boolean; permission?: Permission };

const ICONS: Record<string, string> = {
  dashboard: "M3 13h8V3H3v10Zm10 8h8V3h-8v18ZM3 21h8v-6H3v6Z",
  users: "M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-8 0a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3 0-6 1.6-6 4v3h12v-3c0-2.4-3-4-6-4Zm8 0c-.7 0-1.4.1-2 .3 1.3 1 2 2.3 2 3.7V20h8v-3c0-2.4-3-4-8-4Z",
  truck: "M3 6h11v9H3V6Zm13 3h3l2 3v3h-5V9ZM7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  box: "M12 2 3 7v10l9 5 9-5V7l-9-5Zm0 2.3 6.6 3.6-2.6 1.5L9.4 5.9 12 4.3ZM5 8.6l6 3.3v6.8l-6-3.3V8.6Z",
  layers: "M12 2 2 7l10 5 10-5-10-5Zm0 20 10-5-3.5-1.8L12 18.5 5.5 15.2 2 17l10 5Z",
  swap: "M7 7h11l-3-3 1.4-1.4L21 7l-4.6 4.4L15 10l3-3H7V7Zm10 10H6l3 3-1.4 1.4L3 17l4.6-4.4L9 14l-3 3h11v-3Z",
  clipboard: "M9 2h6v2h3v18H6V4h3V2Zm2 2v2h2V4h-2ZM8 10v2h8v-2H8Zm0 4v2h8v-2H8Z",
  file: "M14 2H6v20h12V6l-4-4Zm-2 2.8L16.2 8H12V4.8ZM8 12h8v2H8v-2Zm0 4h8v2H8v-2Z",
  cart: "M6 4h15l-2 9H8L6 4H2V2h5l.5 2ZM7 19a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm9 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z",
  factory: "M2 20V9l5 3V9l5 3V9l5 3V5l5 2v13H2Zm4-3h2v-2H6v2Zm4 0h2v-2h-2v2Zm4 0h2v-2h-2v2Z",
  calc: "M5 2h14v20H5V2Zm2 2v5h10V4H7Zm0 8h3v3H7v-3Zm0 5h3v1H7v-1Zm5-5h3v3h-3v-3Zm0 5h3v1h-3v-1ZM17 13h1v6h-1v-6Z",
  chart: "M3 21h18v-2H5V3H3v18Zm4-3h3V9H7v9Zm5 0h3V5h-3v13Zm5 0h3v-6h-3v6Z",
  spark: "M12 2 9.2 9.2 2 12l7.2 2.8L12 22l2.8-7.2L22 12l-7.2-2.8L12 2Z",
  gear: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm9 5.3-2.1-.7a7 7 0 0 0-.6-1.5l1-2-2.4-2.4-2 1a7 7 0 0 0-1.5-.6L12.7 5h-3.4l-.7 2.1a7 7 0 0 0-1.5.6l-2-1L2.7 9.1l1 2a7 7 0 0 0-.6 1.5L1 13.3v3.4l2.1.7c.1.5.3 1 .6 1.5l-1 2 2.4 2.4 2-1c.5.3 1 .5 1.5.6l.7 2.1h3.4l.7-2.1c.5-.1 1-.3 1.5-.6l2 1 2.4-2.4-1-2c.3-.5.5-1 .6-1.5l2.1-.7v-3.4Z",
  plus: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z",
};

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0 fill-current opacity-80">
      <path d={ICONS[name] ?? ICONS.box} />
    </svg>
  );
}

const GROUPS: { title: string; items: Item[] }[] = [
  { title: "Pilotage", items: [
      { href: "/", label: "Tableau de bord", icon: "dashboard", exact: true, permission: "dashboard" },
      { href: "/rapports", label: "Rapports & analyses", icon: "chart", permission: "rapports" },
      { href: "/recherche", label: "Recherche globale", icon: "search", permission: "dashboard" },
    ] },
  {
    title: "Référentiel",
    items: [
      { href: "/clients", label: "Clients", icon: "users", permission: "clients" },
      { href: "/fournisseurs", label: "Fournisseurs", icon: "truck", permission: "fournisseurs" },
      { href: "/articles", label: "Produits & tarifs", icon: "box", permission: "produits" },
    ],
  },
  {
    title: "Stock",
    items: [
      { href: "/stock", label: "Dépôts & niveaux", icon: "layers", permission: "stock" },
      { href: "/stock/mouvements", label: "Mouvements", icon: "swap", permission: "stock" },
      { href: "/stock/inventaire", label: "Inventaire", icon: "clipboard", permission: "stock" },
    ],
  },
  {
    title: "Ventes",
    items: [
      { href: "/ventes", label: "Documents de vente", icon: "file", permission: "ventes" },
      { href: "/ventes/nouveau?type=devis", label: "Nouveau devis", icon: "plus", permission: "ventes" },
      { href: "/ventes/nouveau?type=facture", label: "Nouvelle facture", icon: "plus", permission: "ventes" },
      { href: "/ventes/relances", label: "Relances & impayés", icon: "swap", permission: "ventes" },
    ],
  },
  {
    title: "Achats",
    items: [
      { href: "/achats", label: "Documents d'achat", icon: "cart", permission: "achats" },
      { href: "/achats/nouveau?type=commande_fournisseur", label: "Commande fournisseur", icon: "plus", permission: "achats" },
      { href: "/caisse", label: "Caisse & trésorerie", icon: "money", permission: "caisse" },
    ],
  },
  {
    title: "Atelier & finance",
    items: [
      { href: "/production", label: "Ordres de découpe", icon: "factory", permission: "production" },
      { href: "/comptabilite", label: "Comptabilité", icon: "calc", permission: "comptabilite" },
      { href: "/utilisateurs", label: "Utilisateurs & rôles", icon: "users", permission: "utilisateurs" },
      { href: "/parametres", label: "Paramètres", icon: "gear", permission: "parametres" },
      { href: "/design-system", label: "Design system", icon: "spark", permission: "technique" },
      { href: "/developpement", label: "Backend & API", icon: "clipboard", permission: "technique" },
    ],
  },
];

export function Sidebar({ company, city, role, logoSrc }: { company: string; city: string; role: string | null; logoSrc?: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isPrint = pathname.startsWith("/print");
  if (isPrint) return null;

  const isActive = (href: string, exact?: boolean) => {
    const path = href.split("?")[0];
    if (href.includes("?")) return false;
    if (exact) return pathname === path;
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  return (
    <>
      <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-2.5 lg:hidden">
        <div className="flex items-center gap-2">
          <Logo src={logoSrc} size={34} />
          <Wordmark subtitle={`${city} · CJA ERP`} />
        </div>
        <button type="button" onClick={() => setOpen((v) => !v)} className="btn btn-outline btn-sm">
          {open ? "Fermer" : "Menu"}
        </button>
      </div>
      <aside
        className={`sidebar-bg no-print ${open ? "block" : "hidden"} w-full shrink-0 text-white lg:sticky lg:top-0 lg:block lg:h-screen lg:w-[248px]`}
      >
        <div className="hidden items-center gap-2.5 px-4 pb-2 pt-5 lg:flex">
          <Logo src={logoSrc} size={38} />
          <Wordmark subtitle={`${city} · CJA ERP`} />
        </div>
        <nav className="px-2 pb-8 pt-2">
          {GROUPS.map((group) => ({
            ...group,
            items: group.items.filter((item) => !item.permission || isPermission(role, item.permission)),
          })).filter((group) => group.items.length > 0).map((group) => (
            <div key={group.title}>
              <div className="nav-group">{group.title}</div>
              {group.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`nav-link ${isActive(item.href, item.exact) ? "nav-link-active" : ""}`}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="mx-3 mb-4 rounded-lg border border-white/10 bg-white/5 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">Exercice</div>
          <div className="mt-1 text-[13px] font-semibold">{new Date().getFullYear()} · TND</div>
          <div className="mt-0.5 text-[11px] text-slate-400">TVA 19 % · timbre fiscal</div>
        </div>
      </aside>
    </>
  );
}


import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { getSessionUser } from "@/lib/auth";
import { ROLE_LABELS, permissionsOf, type Role } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const MODULE_LABELS: Record<string, string> = {
  dashboard: "Tableau de bord",
  rapports: "Rapports & analyses",
  produits: "Produits & tarifs",
  stock: "Stock & dépôts",
  ventes: "Ventes",
  achats: "Achats",
  clients: "Clients",
  fournisseurs: "Fournisseurs",
  caisse: "Caisse & trésorerie",
  production: "Production & découpe",
  comptabilite: "Comptabilité",
  utilisateurs: "Utilisateurs & rôles",
  parametres: "Paramètres",
  technique: "Backend & API",
};

const LINKS: Record<string, string> = {
  dashboard: "/",
  rapports: "/rapports",
  produits: "/articles",
  stock: "/stock",
  ventes: "/ventes",
  achats: "/achats",
  clients: "/clients",
  fournisseurs: "/fournisseurs",
  caisse: "/caisse",
  production: "/production",
  comptabilite: "/comptabilite",
  utilisateurs: "/utilisateurs",
  parametres: "/parametres",
  technique: "/developpement",
};

export default async function AccessDeniedPage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string; from?: string }>;
}) {
  const sp = await searchParams;
  const user = await getSessionUser();
  const allowed = user ? permissionsOf(user.role) : [];
  const requested = sp.module ?? "";

  return (
    <div className="mx-auto max-w-2xl py-8">
      <Card
        title="Accès non autorisé"
        subtitle={`Votre rôle ne donne pas accès au module « ${MODULE_LABELS[requested] ?? (requested || "demandé")} »`}
      >
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-warning-200 bg-warning-50 px-3 py-2 text-[12px] text-warning-700">
          <span className="font-semibold">Rôle actuel :</span>
          {user ? <Badge tone="violet">{ROLE_LABELS[user.role as Role] ?? user.role}</Badge> : <Badge tone="red">Session absente</Badge>}
          {sp.from ? <span className="mono text-[10.5px]">{sp.from}</span> : null}
        </div>

        <p className="mt-3 text-[12px] leading-relaxed text-muted">
          Cette restriction est appliquée par le serveur (contrôle du rôle à chaque requête). Si vous avez besoin de ce module,
          demandez à un administrateur de modifier votre rôle depuis <b>Utilisateurs &amp; rôles</b>, ou connectez-vous avec un
          compte disposant des droits.
        </p>

        <div className="mt-4">
          <div className="eyebrow mb-1.5">Modules accessibles avec votre rôle</div>
          <div className="flex flex-wrap gap-1.5">
            {allowed.length === 0 ? (
              <span className="text-[12px] text-muted">Aucun module — contactez l&apos;administrateur.</span>
            ) : (
              allowed.map((permission) => (
                <Link
                  key={permission}
                  href={LINKS[permission] ?? "/"}
                  className="rounded-md border border-line bg-white px-2 py-1 text-[11.5px] font-semibold text-ink hover:border-petrol hover:text-petrol"
                >
                  {MODULE_LABELS[permission] ?? permission}
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-3">
          <Link href="/" className="btn btn-primary">Tableau de bord</Link>
          <Link href={`/login?ok=changer&next=${encodeURIComponent(sp.from ?? "/")}`} className="btn btn-outline">Changer de compte</Link>
          <form action="/api/auth/logout" method="post">
            <button className="btn btn-ghost">Se déconnecter</button>
          </form>
        </div>
      </Card>
    </div>
  );
}

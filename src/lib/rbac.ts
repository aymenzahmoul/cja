/* ==========================================================================
   Rôles et permissions — CJA ERP
   Source unique partagée par la sidebar, les pages et l'API REST.
   ========================================================================== */

export const ROLES = [
  "admin",
  "responsable_commercial",
  "magasinier",
  "vendeur",
  "caissier",
  "comptable",
  "responsable_achats",
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrateur",
  responsable_commercial: "Responsable commercial",
  magasinier: "Magasinier",
  vendeur: "Vendeur",
  caissier: "Caissier",
  comptable: "Comptable",
  responsable_achats: "Responsable des achats",
};

export const PERMISSIONS = [
  "dashboard",
  "rapports",
  "produits",
  "stock",
  "ventes",
  "achats",
  "clients",
  "fournisseurs",
  "caisse",
  "production",
  "comptabilite",
  "utilisateurs",
  "parametres",
  "technique",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Périmètre par défaut de chaque rôle. */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: [...PERMISSIONS],
  responsable_commercial: ["dashboard", "rapports", "produits", "ventes", "clients", "stock", "production"],
  magasinier: ["dashboard", "stock", "produits", "production"],
  vendeur: ["dashboard", "ventes", "clients", "produits", "stock"],
  caissier: ["dashboard", "caisse", "ventes", "clients"],
  comptable: ["dashboard", "rapports", "comptabilite", "caisse", "ventes", "achats"],
  responsable_achats: ["dashboard", "achats", "fournisseurs", "produits", "stock", "rapports"],
};

export function permissionsOf(role: string): Permission[] {
  return ROLE_PERMISSIONS[role as Role] ?? [];
}

export function can(role: string | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return permissionsOf(role).includes(permission);
}

/** Écritures sensibles : réservées aux rôles indiqués. */
export const WRITE_PERMISSIONS: Record<string, Role[]> = {
  "stock.write": ["admin", "magasinier", "responsable_achats"],
  "achats.write": ["admin", "responsable_achats", "comptable"],
  "ventes.write": ["admin", "responsable_commercial", "vendeur", "caissier"],
  "caisse.write": ["admin", "caissier", "comptable"],
  "parametres.write": ["admin"],
  "users.write": ["admin"],
};

export function canWrite(role: string | null | undefined, scope: keyof typeof WRITE_PERMISSIONS): boolean {
  if (!role) return false;
  return (WRITE_PERMISSIONS[scope] ?? []).includes(role as Role);
}

export const ROLE_BADGES: Record<Role, string> = {
  admin: "violet",
  responsable_commercial: "teal",
  magasinier: "amber",
  vendeur: "blue",
  caissier: "green",
  comptable: "slate",
  responsable_achats: "teal",
};

/** Helper utilisable côté client (sans importer le module serveur). */
export function isPermission(role: string | null | undefined, permission: Permission): boolean {
  return can(role, permission);
}

/**
 * Mapping chemin → permission, utilisé par le middleware pour refuser
 * immédiatement (HTTP 307) avant tout rendu. Doit rester sans dépendance
 * serveur afin d'être exécutable en Edge.
 */
export const PATH_PERMISSIONS: { prefix: string; permission: Permission }[] = [
  { prefix: "/utilisateurs", permission: "utilisateurs" },
  { prefix: "/caisse", permission: "caisse" },
  { prefix: "/comptabilite", permission: "comptabilite" },
  { prefix: "/parametres", permission: "parametres" },
  { prefix: "/rapports", permission: "rapports" },
  { prefix: "/developpement", permission: "technique" },
  { prefix: "/design-system", permission: "technique" },
  { prefix: "/ventes", permission: "ventes" },
  { prefix: "/achats", permission: "achats" },
  { prefix: "/clients", permission: "clients" },
  { prefix: "/fournisseurs", permission: "fournisseurs" },
  { prefix: "/articles", permission: "produits" },
  { prefix: "/stock", permission: "stock" },
  { prefix: "/production", permission: "production" },
  { prefix: "/recherche", permission: "dashboard" },
];

export function permissionForPath(pathname: string): Permission | null {
  const match = PATH_PERMISSIONS.find((entry) => pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`));
  return match ? match.permission : null;
}

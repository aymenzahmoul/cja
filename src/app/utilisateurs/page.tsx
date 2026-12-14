import { Alert, Badge, Card, Empty, PageHeader, Stat, Switch } from "@/components/ui";
import { requirePermission } from "@/lib/auth";
import { ensureRoleAccountsAction, saveUserAction, toggleUserAction } from "@/lib/auth-actions";
import { ROLE_LABELS, ROLE_PERMISSIONS, ROLES, canWrite, type Role } from "@/lib/rbac";
import { db } from "@/db";
import { users } from "@/db/schema";
import { asc } from "drizzle-orm";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string; edit?: string }> }) {
  const sp = await searchParams;
  const current = await requirePermission("utilisateurs");
  const rows = await db.select().from(users).orderBy(asc(users.nom));
  const editing = sp.edit ? rows.find((u) => u.id === Number(sp.edit)) : null;
  const canEdit = canWrite(current.role, "users.write");
  const errors: Record<string, string> = {
    champs: "Nom et e-mail obligatoires.",
    role: "Rôle invalide.",
    motdepasse: "Le mot de passe doit contenir au moins 8 caractères.",
    doublon: "Un utilisateur utilise déjà cet e-mail.",
  };
  const activeByRole = ROLES.map((role) => ({ role, count: rows.filter((u) => u.role === role && u.actif).length }));

  return (
    <>
      <PageHeader eyebrow="Administration" title="Utilisateurs & permissions" subtitle="7 rôles métier, comptes nominatifs, activation/désactivation et matrice des accès aux modules de l'ERP.">
        <Badge tone="violet">{rows.length} comptes</Badge>
        <Badge tone="green">{rows.filter((u) => u.actif).length} actifs</Badge>
        {canEdit ? (
          <form action={ensureRoleAccountsAction}>
            <button className="btn btn-outline btn-sm">Compléter les comptes par rôle</button>
          </form>
        ) : null}
      </PageHeader>

      {sp.ok ? (
        <div className="mb-3">
          <Alert tone="green">
            {sp.ok === "comptes"
              ? "Comptes par rôle vérifiés : chaque rôle dispose désormais d'un compte actif."
              : "Utilisateur enregistré."}
          </Alert>
        </div>
      ) : null}
      {sp.err ? <div className="mb-3"><Alert tone="red">{errors[sp.err] ?? "Enregistrement impossible."}</Alert></div> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Comptes actifs" value={String(rows.filter((u) => u.actif).length)} tone="green" icon="✓" hint={`${rows.length} comptes au total`} />
        <Stat label="Rôles configurés" value={String(ROLES.length)} tone="violet" icon="◆" hint="Permissions par module" />
        <Stat label="Administrateurs" value={String(activeByRole.find((r) => r.role === "admin")?.count ?? 0)} tone="red" icon="!" hint="Accès complet" />
        <Stat label="Dernière connexion" value={fmtDate(rows.filter((u) => u.dernierAcces).map((u) => String(u.dernierAcces)).sort().pop() ?? null)} tone="blue" icon="◷" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Comptes utilisateurs" subtitle="Accès nominatif — un compte par poste de travail" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead><tr><th>Utilisateur</th><th>Rôle</th><th>Contact</th><th>Dernier accès</th><th>État</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-petrol-soft text-[10px] font-bold text-petrol-dark">
                          {u.initials ?? u.nom.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <div className="font-semibold">{u.nom}{u.id === current.id ? <span className="ml-1 text-[10px] text-muted">(vous)</span> : null}</div>
                          <div className="mono text-[10.5px] text-muted">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                    <Badge tone={u.role === "admin" ? "violet" : "teal"}>{ROLE_LABELS[u.role as Role] ?? u.role}</Badge>
                    {activeByRole.find((r) => r.role === u.role)?.count === 1 ? (
                      <div className="mt-0.5 text-[9.5px] text-muted">seul compte de ce rôle</div>
                    ) : null}
                  </td>
                    <td className="text-[11.5px] text-muted">{u.telephone ?? "—"}</td>
                    <td className="text-[11.5px] text-muted">{u.dernierAcces ? fmtDate(String(u.dernierAcces)) : "jamais"}</td>
                    <td><Badge tone={u.actif ? "green" : "red"}>{u.actif ? "Actif" : "Désactivé"}</Badge></td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <a href={`/utilisateurs?edit=${u.id}`} className="btn btn-outline btn-sm">Modifier</a>
                        {canEdit && u.id !== current.id ? (
                          <form action={toggleUserAction}>
                            <input type="hidden" name="id" value={u.id} />
                            <input type="hidden" name="actif" value={u.actif ? "0" : "1"} />
                            <button className={`btn btn-sm ${u.actif ? "btn-danger" : "btn-success"}`}>{u.actif ? "Désactiver" : "Activer"}</button>
                          </form>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length === 0 ? <div className="p-4"><Empty>Aucun utilisateur. Lancez <span className="mono">node scripts/seed-users.mjs</span>.</Empty></div> : null}
        </Card>

        <Card title={editing ? `Modifier ${editing.nom}` : "Nouvel utilisateur"} subtitle="Nom, e-mail, rôle et mot de passe (8 caractères minimum)">
          {canEdit ? (
            <form action={saveUserAction} className="grid gap-2">
              {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
              <label className="field block"><span className="label">Nom complet *</span><input name="nom" defaultValue={editing?.nom ?? ""} className="input input-sm" required /></label>
              <label className="field block"><span className="label">E-mail *</span><input type="email" name="email" defaultValue={editing?.email ?? ""} className="input input-sm" required /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="field block"><span className="label">Rôle</span>
                  <select name="role" defaultValue={editing?.role ?? "vendeur"} className="input input-sm">
                    {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                  </select>
                </label>
                <label className="field block"><span className="label">Téléphone</span><input name="telephone" defaultValue={editing?.telephone ?? ""} className="input input-sm" /></label>
              </div>
              <label className="field block"><span className="label">{editing ? "Nouveau mot de passe (laisser vide pour conserver)" : "Mot de passe *"}</span><input type="password" name="password" className="input input-sm" minLength={editing ? 0 : 8} placeholder="8 caractères minimum" /></label>
              <Switch label="Compte actif" name="actif" defaultChecked={editing?.actif ?? true} />
              <div className="flex gap-2">
                <button className="btn btn-primary btn-sm flex-1">{editing ? "Enregistrer" : "Créer le compte"}</button>
                {editing ? <a href="/utilisateurs" className="btn btn-outline btn-sm">Annuler</a> : null}
              </div>
            </form>
          ) : <Alert tone="amber">Seul un administrateur peut créer ou modifier des comptes.</Alert>}
        </Card>
      </div>

      <Card className="mt-4" title="Matrice des permissions" subtitle="Modules accessibles par rôle — appliquée à la navigation, aux pages et à l'API" bodyClassName="">
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr><th>Rôle</th><th className="num">Comptes</th><th>Modules autorisés</th></tr>
            </thead>
            <tbody>
              {ROLES.map((role) => (
                <tr key={role}>
                  <td className="font-semibold">{ROLE_LABELS[role]}</td>
                  <td className="num">{activeByRole.find((r) => r.role === role)?.count ?? 0}</td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {ROLE_PERMISSIONS[role].map((p) => (
                        <span key={p} className="rounded border border-line bg-canvas px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted">{p}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

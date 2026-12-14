import { redirect } from "next/navigation";
import { Logo } from "@/components/brand";
import { getSessionUser } from "@/lib/auth";
import { authDatabaseDiagnostic, demoAccountsByRole, ensureAuthSchema } from "@/lib/auth-schema";

const DEMO_PASSWORD = process.env.SEED_PASSWORD ?? "Cja@2026";
import { LoginForm } from "@/components/login-form";
import { BRAND, CJA_COLORS } from "@/lib/brand";
import { officialLogoUrl } from "@/lib/brand-assets";
import { ROLE_LABELS, ROLES } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string; ok?: string; next?: string; embed?: string }>;
}) {
  const sp = await searchParams;
  const user = await getSessionUser().catch(() => null);
  if (user && !sp.ok) redirect(sp.next && sp.next.startsWith("/") ? sp.next : "/");
  // Auto-réparation : crée la table users et les comptes si la base est neuve.
  let repair: { created: boolean; seeded: number; users: number } | null = null;
  let diagnostic: Awaited<ReturnType<typeof authDatabaseDiagnostic>> | null = null;
  try {
    repair = await ensureAuthSchema();
    diagnostic = await authDatabaseDiagnostic();
  } catch (error) {
    console.error("[login] réparation base impossible", error);
    diagnostic = await authDatabaseDiagnostic().catch(() => ({ ok: false, usersTable: false, users: 0, message: "Base injoignable" }));
  }
  const bootstrapped = Boolean(repair?.seeded);
  const accountsByRole = demoAccountsByRole();
  const logoSrc = officialLogoUrl();
  const embed = sp.embed === "true" || (sp.next?.includes("embed=true") ?? false);
  const nextTarget = sp.next ?? (embed ? "/?embed=true" : "/");
  const errors: Record<string, string> = {
    champs: "Renseignez votre e-mail et votre mot de passe.",
    identifiants: "E-mail ou mot de passe incorrect, ou compte désactivé.",
    session: "Votre session a expiré, merci de vous reconnecter.",
    acces: "Votre rôle ne donne pas accès à cette page.",
    base: "La base de données n'est pas accessible. Vérifiez PostgreSQL (DATABASE_URL) puis rechargez la page.",
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside
        className="relative hidden flex-col justify-between p-10 text-white lg:flex"
        style={{ background: `linear-gradient(160deg, ${CJA_COLORS.navyDeep} 0%, ${CJA_COLORS.navy} 55%, ${CJA_COLORS.bordeauxDark} 130%)` }}
      >
        <div className="flex items-center gap-3">
          <Logo src={logoSrc} size={44} />
          <div>
            <div className="text-[15px] font-bold leading-tight">{BRAND.legalName}</div>
            <div className="text-[10.5px] uppercase tracking-[0.16em] text-white/60">CJA ERP · Djerba — Tunisie</div>
          </div>
        </div>
        <div className="max-w-md">
          <h1 className="text-[30px] font-semibold leading-tight">Pilotez votre négoce aluminium en toute confiance.</h1>
          <p className="mt-3 text-[13px] leading-relaxed text-white/70">
            Profilés TPR, accessoires, volets roulants, moteurs, vitrages et machines : ventes, achats, stock multi-dépôts,
            caisse, découpe et comptabilité dans un seul ERP, en dinars tunisiens (3 décimales) avec TVA 19 %.
          </p>
          <ul className="mt-6 grid gap-2 text-[12px] text-white/75">
            {["Documents conformes : devis, BL, factures, avoirs, timbre fiscal", "Stock temps réel, seuils d'alerte et inventaires", "Rôles et permissions par poste de travail", "API REST et exports comptables"].map((f) => (
              <li key={f} className="flex items-start gap-2">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/15 text-[9px]">✓</span>
                {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="text-[10.5px] text-white/50">
          {BRAND.address} · {BRAND.postalCode} {BRAND.city} · {BRAND.phone}
          <br />
          {BRAND.email} · {BRAND.website}
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <Logo src={logoSrc} size={40} />
            <div>
              <div className="text-[14px] font-bold leading-tight">{BRAND.legalName}</div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-muted">CJA ERP</div>
            </div>
          </div>
          {embed ? (
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
              Mode aperçu intégré
            </div>
          ) : null}
          <h2 className="text-[22px] font-semibold tracking-tight">Connexion à CJA ERP</h2>
          <p className="mt-1 text-[12.5px] text-muted">Accédez à votre espace selon votre rôle : commercial, magasin, caisse, comptabilité…</p>

          {sp.err ? (
            <div className="mt-4 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-[12px] text-danger-700">
              {errors[sp.err] ?? "Connexion impossible."}
            </div>
          ) : null}
          {bootstrapped ? (
            <div className="mt-4 rounded-lg border border-success-200 bg-success-50 px-3 py-2 text-[11.5px] leading-snug text-success-700">
              <b>Base initialisée automatiquement.</b> {repair?.users} comptes créés (dont <span className="mono">admin@cja.com.tn</span> / <span className="mono">Cja@2026</span>).
            </div>
          ) : null}
          {diagnostic && !diagnostic.ok ? (
            <div className="mt-4 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-[11.5px] leading-snug text-danger-700">
              <b>Base de données indisponible.</b> {diagnostic.message}
              <div className="mt-1 text-[10.5px]">Vérifiez <span className="mono">DATABASE_URL</span> puis exécutez <span className="mono">node scripts/init-db.mjs --seed</span>.</div>
            </div>
          ) : null}
          {sp.next && sp.next !== "/" && !sp.next.startsWith("/?") ? (
            <div className="mt-4 rounded-lg border border-line bg-canvas px-3 py-2 text-[11px] leading-snug text-muted">
              Connectez-vous pour ouvrir <span className="mono text-ink">{sp.next}</span>.
            </div>
          ) : null}
          {bootstrapped ? (
            <div className="mt-4 rounded-lg border border-success-200 bg-success-50 px-3 py-2 text-[11.5px] leading-snug text-success-700">
              <b>Base initialisée automatiquement.</b> {repair?.users} comptes créés (dont <span className="mono">admin@cja.com.tn</span> / <span className="mono">Cja@2026</span>).
            </div>
          ) : null}
          {diagnostic && !diagnostic.ok ? (
            <div className="mt-4 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-[11.5px] leading-snug text-danger-700">
              <b>Base de données indisponible.</b> {diagnostic.message}
              <div className="mt-1 text-[10.5px]">Vérifiez <span className="mono">DATABASE_URL</span> puis exécutez <span className="mono">node scripts/init-db.mjs --seed</span>.</div>
            </div>
          ) : null}
          {sp.next ? (
            <div className="mt-4 rounded-lg border border-info-200 bg-info-50 px-3 py-2 text-[11px] leading-snug text-info-700">
              <b>Connexion requise</b> pour continuer. Après connexion, vous serez redirigé automatiquement vers{" "}
              <span className="mono">{sp.next}</span>. Si la session ne s&apos;ouvre pas dans ce cadre d&apos;aperçu,
              utilisez le bouton <b>Ouvrir dans un nouvel onglet</b> du formulaire.
            </div>
          ) : null}
          {bootstrapped ? (
            <div className="mt-4 rounded-lg border border-success-200 bg-success-50 px-3 py-2 text-[11.5px] leading-snug text-success-700">
              <b>Base initialisée automatiquement.</b> {repair?.users} comptes créés (dont <span className="mono">admin@cja.com.tn</span> / <span className="mono">Cja@2026</span>).
            </div>
          ) : null}
          {diagnostic && !diagnostic.ok ? (
            <div className="mt-4 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-[11.5px] leading-snug text-danger-700">
              <b>Base de données indisponible.</b> {diagnostic.message}
              <div className="mt-1 text-[10.5px]">Vérifiez <span className="mono">DATABASE_URL</span> puis exécutez <span className="mono">node scripts/init-db.mjs --seed</span>.</div>
            </div>
          ) : null}
          {sp.next ? (
            <div className="mt-4 rounded-lg border border-info-200 bg-info-50 px-3 py-2 text-[11px] leading-snug text-info-700">
              <b>Connexion requise.</b> Si cette page s&apos;affiche dans un cadre d&apos;aperçu et que la connexion boucle,
              ouvrez l&apos;application dans un nouvel onglet (les cookies de session y sont autorisés), puis reconnectez-vous.
            </div>
          ) : null}
          {sp.ok === "deconnexion" ? (
            <div className="mt-4 rounded-lg border border-success-200 bg-success-50 px-3 py-2 text-[12px] text-success-700">
              Vous êtes déconnecté. Vos données sont enregistrées.
            </div>
          ) : null}

          <LoginForm groups={accountsByRole} next={nextTarget} demoPassword={DEMO_PASSWORD} initialError={sp.err ? (errors[sp.err] ?? "Connexion impossible.") : null} />


          <p className="mt-3 text-center text-[10.5px] leading-snug text-muted">
            La connexion échoue ? Ouvrez cette page dans un onglet dédié :{" "}
            <a href="/login" target="_top" className="font-semibold text-petrol underline">
              /login en plein écran
            </a>
          </p>
          <p className="mt-2 text-center text-[10.5px] text-muted">
            {BRAND.legalName} · MF et mentions légales paramétrables dans l&apos;application.
          </p>
        </div>
      </main>
    </div>
  );
}

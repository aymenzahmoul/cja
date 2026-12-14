import { requirePermission } from "@/lib/auth";
import {
  Alert,
  Avatar,
  Badge,
  BarChart,
  Breadcrumbs,
  Button,
  Card,
  Checkbox,
  DeltaBadge,
  Donut,
  Empty,
  Field,
  Gauge,
  Icon,
  IconButton,
  InfoRow,
  Input,
  Kbd,
  Modal,
  Money,
  PageHeader,
  Pagination,
  Progress,
  RankList,
  Skeleton,
  Sparkline,
  Stat,
  StatusBadge,
  Steps,
  Tabs,
  Tooltip,
} from "@/components/ds";
import { FormShowcase, InteractiveShowcase } from "@/components/ds/showcase";
import {
  COLOR_GROUPS,
  MOTION_SCALE,
  RADIUS_SCALE,
  SHADOW_SCALE,
  SPACING_SCALE,
  TONE_CLASSES,
  TONES,
  TYPE_SCALE,
  Z_INDEX,
} from "@/components/ds/tokens";

export const dynamic = "force-dynamic";

const STOCK_STATUTS = ["brouillon", "envoye", "valide", "livre", "emise", "partiellement_payee", "payee", "annule", "en_cours", "termine", "disponible", "declassee", "a_encaisser"];

export default async function DesignSystemPage() {  await requirePermission("technique");

  return (
    <>
      <PageHeader
        eyebrow="Fondations · Administration"
        title="Design system ERP"
        subtitle="Système de design complet de Comptoir Jerba d'Aluminium : tokens, primitives, retours utilisateur, visualisation de données et règles d'usage. Toutes les pages de l'ERP consomment cette bibliothèque via @/components/ds."
      >
        <Button href="/parametres" variant="outline" icon="file">
          Paramètres
        </Button>
        <Button href="/" variant="primary" icon="dashboard">
          Retour au tableau de bord
        </Button>
      </PageHeader>

      <Breadcrumbs items={[{ label: "Administration", href: "/parametres" }, { label: "Design system" }]} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tokens documentés" value="48" hint="Couleurs, typo, espacements, ombres, motion" tone="teal" icon={<Icon name="spark" className="h-3.5 w-3.5" />} />
        <Stat label="Primitives" value="26" hint="Boutons, champs, badges, surfaces, navigation" tone="blue" icon={<Icon name="file" className="h-3.5 w-3.5" />} />
        <Stat label="Patterns métier" value="7" hint="Page, carte KPI, tableau, impression, formulaire" tone="violet" icon={<Icon name="chart" className="h-3.5 w-3.5" />} />
        <Stat label="Contraste" value="AA" hint="Texte ≥ 4.5:1, focus visible obligatoire" tone="green" icon={<Icon name="check" className="h-3.5 w-3.5" />} />
      </div>

      {/* ------------------------------- COULEURS ------------------------------ */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        {COLOR_GROUPS.map((group) => (
          <Card key={group.name} title={group.name} subtitle={group.description} bodyClassName="card-body space-y-2">
            {group.swatches.map((s) => (
              <div key={s.token} className="flex items-center gap-2.5">
                <span
                  className="h-9 w-9 shrink-0 rounded-md border border-black/5"
                  style={{ backgroundColor: s.value }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12px] font-semibold">{s.token}</span>
                    <span className="mono text-[10.5px] text-muted">{s.value}</span>
                  </div>
                  <div className="truncate text-[10.5px] text-muted">
                    <span className="mono">{s.cssVar}</span> · {s.usage}
                  </div>
                </div>
              </div>
            ))}
          </Card>
        ))}
      </div>

      <Card
        className="mt-4"
        title="Tons sémantiques"
        subtitle="Un ton = une intention. Le mapping statut → ton est centralisé dans lib/format (STATUS_TONES)."
        bodyClassName="card-body flex flex-wrap gap-2"
      >
        {TONES.map((tone) => (
          <div key={tone} className="rounded-lg border border-line p-2.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              <span className={`dot ${TONE_CLASSES[tone].dot}`} />
              {tone}
            </div>
            <div className="flex items-center gap-1.5">
              <Badge tone={tone}>badge</Badge>
              <span className={`inline-flex h-6 w-6 items-center justify-center rounded ${TONE_CLASSES[tone].soft} ${TONE_CLASSES[tone].text}`}>•</span>
              <span className={`h-6 w-1.5 rounded-full ${TONE_CLASSES[tone].bar}`} />
            </div>
          </div>
        ))}
      </Card>

      {/* ------------------------------ TYPOGRAPHIE ---------------------------- */}
      <Card
        className="mt-4"
        title="Échelle typographique"
        subtitle="Segoe UI (fallback système) · chiffres tabulaires activés pour les montants en TND à 3 décimales"
        bodyClassName="card-body space-y-3"
      >
        {TYPE_SCALE.map((t) => (
          <div key={t.name} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line/60 pb-2 last:border-0">
            <div className={t.className}>{t.name === "Chiffres" ? "1 234 567,890 TND" : t.name === "Monospace" ? "FAC-2026-0044" : `Comptoir Jerba d'Aluminium — ${t.name}`}</div>
            <div className="text-[10.5px] text-muted">
              <span className="mono">{t.size}</span> · {t.usage}
            </div>
          </div>
        ))}
      </Card>

      {/* --------------------------- ESPACES / RAYONS -------------------------- */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Espacements" subtitle="Base 4 px · grille de composition 8 px" bodyClassName="card-body">
          <ul className="space-y-1.5">
            {SPACING_SCALE.map((s) => (
              <li key={s.token} className="flex items-center gap-3 text-[11.5px]">
                <span className="mono w-10 text-muted">{s.token}</span>
                <span className="h-2.5 rounded bg-petrol/80" style={{ width: s.rem }} />
                <span className="text-muted">{s.px}</span>
                <span className="ml-auto truncate text-[10.5px] text-muted">{s.usage}</span>
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-4">
          <Card title="Rayons" subtitle="Arrondis cohérents selon la surface" bodyClassName="card-body grid grid-cols-3 gap-2">
            {RADIUS_SCALE.map((r) => (
              <div key={r.token} className="rounded-lg border border-line p-2 text-center">
                <div className="mx-auto mb-1 h-8 w-full border border-petrol/30 bg-petrol-soft" style={{ borderRadius: r.value }} />
                <div className="mono text-[10.5px] font-semibold">{r.token}</div>
                <div className="text-[9.5px] text-muted">{r.value}</div>
              </div>
            ))}
          </Card>
          <Card title="Ombres" subtitle="Élévation progressive" bodyClassName="card-body space-y-1.5">
            {SHADOW_SCALE.map((s) => (
              <div key={s.token} className="flex items-center justify-between gap-3 rounded-md bg-white px-2 py-1.5" style={{ boxShadow: s.value }}>
                <span className="mono text-[11px] font-semibold">{s.token}</span>
                <span className="truncate text-[10.5px] text-muted">{s.usage}</span>
              </div>
            ))}
          </Card>
        </div>
      </div>

      {/* -------------------------------- BOUTONS ------------------------------ */}
      <Card
        className="mt-4"
        title="Boutons"
        subtitle="7 variantes, 3 tailles, icônes optionnelles, état désactivé et chargement"
        bodyClassName="card-body space-y-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary">Action primaire</Button>
          <Button variant="dark">Sombre</Button>
          <Button variant="accent">Accent cuivre</Button>
          <Button variant="outline">Contour</Button>
          <Button variant="ghost">Discret</Button>
          <Button variant="danger">Supprimer</Button>
          <Button variant="success" icon="check">Valider</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="lg" icon="plus">Grand</Button>
          <Button size="md" icon="file">Standard</Button>
          <Button size="sm" variant="outline" icon="search">Petit</Button>
          <Button variant="outline" iconRight="chevron">Avec chevron</Button>
          <Button disabled>Désactivé</Button>
          <Button variant="outline" icon="plus" aria-disabled>Chargement…</Button>
          <IconButton name="close" label="Fermer le panneau" />
          <IconButton name="search" label="Rechercher" />
          <Tooltip label="Imprimer la fiche de découpe">
            <IconButton name="file" label="Imprimer" />
          </Tooltip>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <div className="rounded-lg border border-line p-2.5">
            <div className="eyebrow mb-1">À faire</div>
            <p className="text-[11px] text-muted">Une seule action primaire par zone. Les actions destructives utilisent la variante danger et demandent confirmation.</p>
          </div>
          <div className="rounded-lg border border-line p-2.5">
            <div className="eyebrow mb-1">Libellés</div>
            <p className="text-[11px] text-muted">Verbe à l&apos;infinitif : « Enregistrer », « Convertir en facture », « Solder ». Jamais de « OK ».</p>
          </div>
          <div className="rounded-lg border border-line p-2.5">
            <div className="eyebrow mb-1">Icônes</div>
            <p className="text-[11px] text-muted">Toujours accompagner une icône de son <span className="mono">aria-label</span>. Taille 14/16 px, couleur héritée.</p>
          </div>
        </div>
      </Card>

      {/* ------------------------------ FORMULAIRES ---------------------------- */}
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card title="Champs & formulaires" subtitle="Labels en capitales, aide, erreur et états désactivés" bodyClassName="card-body">
          <FormShowcase />
        </Card>
        <Card title="Composants interactifs" subtitle="Segmenté, modale, notifications, accordéon" bodyClassName="card-body">
          <InteractiveShowcase />
        </Card>
      </div>

      {/* -------------------------------- BADGES ------------------------------- */}
      <Card
        className="mt-4"
        title="Badges & statuts métier"
        subtitle="Badge générique (ton explicite) et StatusBadge (mapping automatique depuis le statut du document)"
        bodyClassName="card-body space-y-3"
      >
        <div className="flex flex-wrap gap-1.5">
          {STOCK_STATUTS.map((s) => (
            <StatusBadge key={s} statut={s} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <Badge tone="teal" dot>Disponible</Badge>
          <Badge tone="amber" dot>Partiellement payée</Badge>
          <Badge tone="red" dot>Impayé</Badge>
          <Badge tone="violet">Facture fournisseur</Badge>
          <Badge tone="slate">Brouillon</Badge>
          <span className="flex items-center gap-1.5 text-[11.5px] text-muted"><Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> recherche globale</span>
          <Avatar initials="DG" name="Direction générale" tone="teal" />
          <Avatar initials="MB" name="Mohamed El Bahr" tone="violet" />
          <Avatar initials="AD" name="Atelier découpe" tone="slate" />
        </div>
      </Card>

      {/* ------------------------------ VISUALISATION -------------------------- */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Graphique en barres" subtitle="Composant BarChart — séries multiples, légende, infobulles" bodyClassName="card-body">
          <BarChart
            labels={["Jan", "Fév", "Mar", "Avr", "Mai", "Juin"]}
            series={[
              { name: "Ventes HT", color: "#0b3b6f", values: [8608, 3866, 1589, 1669, 7970, 3903] },
              { name: "Achats HT", color: "#f04438", values: [4200, 3100, 2800, 1900, 5400, 2600] },
              { name: "Encaissé", color: "#7b1f35", values: [3900, 3700, 1200, 780, 5900, 3900] },
            ]}
            format={(v) => `${v.toLocaleString("fr-FR")} TND`}
          />
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-line px-3 py-2">
              <div className="eyebrow">Sparkline</div>
              <Sparkline values={[12, 18, 9, 24, 30, 22, 38, 45]} />
            </div>
            <div className="rounded-lg border border-line px-3 py-2">
              <div className="eyebrow mb-1">Jauge</div>
              <Gauge value={42000} max={55000} label="Encours / plafond" tone="amber" />
            </div>
            <div className="rounded-lg border border-line px-3 py-2">
              <div className="eyebrow mb-1">Variation</div>
              <div className="flex items-center gap-2 text-[15px] font-semibold">
                12 480,000 <span className="text-[10px] text-muted">TND</span>
                <DeltaBadge value={8.4} />
              </div>
              <div className="mt-1 text-[10.5px] text-muted">vs mois précédent</div>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Répartition" subtitle="Composant Donut" bodyClassName="card-body">
            <Donut
              segments={[
                { name: "Profilés", value: 62, color: "#0b3b6f" },
                { name: "Tôles", value: 21, color: "#1570ef" },
                { name: "Accessoires", value: 11, color: "#7b1f35" },
                { name: "Vitrages", value: 6, color: "#7f56d9" },
              ]}
            />
          </Card>
          <Card title="Classement" subtitle="Composant RankList" bodyClassName="card-body">
            <RankList
              items={[
                { id: 1, label: "PRF-COU-2R", value: 12840.5, meta: "Profilé coulissant 2 rails" },
                { id: 2, label: "PRF-OUV-70", value: 9420, meta: "Profilé ouvrant 70 mm" },
                { id: 3, label: "TOL-ALU-10", value: 6180.25, meta: "Tôle aluminium 1,0 mm" },
              ]}
            />
          </Card>
        </div>
      </div>

      {/* -------------------------------- TABLEAUX ----------------------------- */}
      <Card
        className="mt-4"
        title="Tableaux de données"
        subtitle="En-tête collant, chiffres alignés à droite en tabular-nums, actions de ligne"
        action={<Pagination page={1} pages={4} baseHref="/design-system" />}
        bodyClassName=""
      >
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr>
                <th>Numéro</th>
                <th>Client</th>
                <th>Date</th>
                <th className="num">Total HT</th>
                <th className="num">TVA 19 %</th>
                <th className="num">Total TTC</th>
                <th>Statut</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {[
                { n: "FAC-2026-0044", c: "Menuiserie El Bahr", d: "2026-02-12", ht: 1006.908, tva: 191.312, ttc: 1228.223, s: "partiellement_payee" },
                { n: "DEV-2026-0014", c: "AluMed Midoun", d: "2026-02-08", ht: 168.72, tva: 32.057, ttc: 200.777, s: "envoye" },
                { n: "BL-2026-0007", c: "Bâti Sud Construction", d: "2026-01-28", ht: 4280.5, tva: 813.295, ttc: 5093.795, s: "livre" },
                { n: "AV-2026-0005", c: "Atelier Ferjani", d: "2026-01-19", ht: 59.2, tva: 11.248, ttc: 70.448, s: "valide" },
              ].map((r) => (
                <tr key={r.n}>
                  <td className="mono text-[11.5px] font-semibold">{r.n}</td>
                  <td>{r.c}</td>
                  <td className="text-muted">{r.d}</td>
                  <td className="num"><Money value={r.ht} /></td>
                  <td className="num text-muted"><Money value={r.tva} /></td>
                  <td className="num font-semibold"><Money value={r.ttc} bold /></td>
                  <td><StatusBadge statut={r.s} /></td>
                  <td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline">Ouvrir</Button>
                      <Tooltip label="Imprimer / PDF"><IconButton name="file" label="Imprimer" /></Tooltip>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-ink font-semibold">
                <td colSpan={3}>Total</td>
                <td className="num"><Money value={5515.328} /></td>
                <td className="num"><Money value={1047.912} /></td>
                <td className="num"><Money value={6593.243} bold /></td>
                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="card-footer text-[11px] text-muted">
          <span>Règle : jamais plus de 8 colonnes sans défilement horizontal · totaux toujours en pied de tableau.</span>
          <span className="mono">Exercice 2026</span>
        </div>
      </Card>

      {/* ----------------------- ÉTATS, ALERTES, CHARGEMENT -------------------- */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="Alertes" subtitle="4 tons, avec ou sans titre" bodyClassName="card-body space-y-2">
          <Alert tone="green" title="Facture validée">Stock et TVA mis à jour pour FAC-2026-0044.</Alert>
          <Alert tone="amber" title="Stock sous seuil">PRF-MOU-40 : 0 ml disponible, réapprovisionnement proposé.</Alert>
          <Alert tone="red" title="Règlement refusé">Le montant doit être supérieur à zéro.</Alert>
          <Alert tone="blue">Les exports comptables sont disponibles au format CSV et logiciel.</Alert>
        </Card>

        <Card title="États de chargement" subtitle="Skeleton pour les listes, jamais de spinner plein écran" bodyClassName="card-body space-y-2">
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <div className="grid grid-cols-3 gap-2 pt-1">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
          <p className="pt-1 text-[10.5px] text-muted">Animation réduite automatiquement si <span className="mono">prefers-reduced-motion</span>.</p>
        </Card>

        <Card title="États vides" subtitle="Toujours proposer l'action suivante" bodyClassName="card-body">
          <Empty title="Aucun document pour cette catégorie" action={<Button size="sm" variant="primary" icon="plus">Créer un devis</Button>}>
            Les devis créés apparaîtront ici avec leur statut de validité.
          </Empty>
        </Card>
      </div>

      {/* ---------------------------- PATTERNS & RÈGLES ------------------------ */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card title="En-tête de page" subtitle="Pattern PageHeader" bodyClassName="card-body">
          <div className="rounded-lg border border-line p-3">
            <div className="eyebrow">Ventes · recouvrement</div>
            <div className="page-title">Relances & impayés</div>
            <p className="page-sub">Balance âgée par client et factures échues.</p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="outline">Exporter</Button>
              <Button size="sm" variant="primary" icon="plus">Nouvelle relance</Button>
            </div>
          </div>
          <ol className="mt-3 space-y-1 text-[11px] text-muted">
            <li>1. Sur-titre : module + sous-domaine.</li>
            <li>2. Titre : action ou objet de l&apos;écran.</li>
            <li>3. Sous-titre : une phrase métier, pas de jargon.</li>
            <li>4. Actions : secondaires à gauche, primaire à droite.</li>
          </ol>
        </Card>

        <Card title="Progression & étapes" subtitle="Steps + Progress pour les processus" bodyClassName="card-body space-y-3">
          <Steps
            items={[
              { label: "Devis", state: "done" },
              { label: "Commande", state: "done" },
              { label: "Livraison", state: "current" },
              { label: "Facture", state: "todo" },
            ]}
          />
          <div className="space-y-2 border-t border-line pt-3">
            <div className="flex items-center justify-between text-[11px]"><span className="text-muted">Ordre de découpe OD-2026-0011</span><span className="font-semibold">72 %</span></div>
            <Progress value={72} max={100} tone="teal" />
            <div className="flex items-center justify-between text-[11px]"><span className="text-muted">Encours client / plafond</span><span className="font-semibold text-amber-700">84 %</span></div>
            <Progress value={84} max={100} tone="amber" />
            <div className="flex items-center justify-between text-[11px]"><span className="text-muted">Stock critique</span><span className="font-semibold text-red-600">12 %</span></div>
            <Progress value={12} max={100} tone="red" />
          </div>
        </Card>

        <Card title="Fiche / définition" subtitle="InfoRow pour les données en lecture seule" bodyClassName="card-body">
          <InfoRow label="Raison sociale" value="Menuiserie El Bahr" />
          <InfoRow label="Matricule fiscal" value={<span className="mono">1122334/A/M/000</span>} />
          <InfoRow label="Niveau de prix" value="Demi-gros (pro)" />
          <InfoRow label="Conditions" value="30 jours" />
          <InfoRow label="Plafond de crédit" value={<Money value={25000} />} />
          <InfoRow label="Solde dû" value={<Money value={528.223} bold />} />
          <InfoRow label="Statut" value={<Badge tone="green" dot>Actif</Badge>} />
        </Card>
      </div>

      <Card className="mt-4" title="Motion & profondeur" subtitle="Micro-animations utiles uniquement — jamais décoratives" bodyClassName="card-body grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {MOTION_SCALE.map((m) => (
          <div key={m.token} className="rounded-lg border border-line p-2.5">
            <div className="mono text-[11px] font-semibold">{m.token}</div>
            <div className="mono text-[10px] text-muted">{m.value}</div>
            <div className="mt-1 text-[10.5px] text-muted">{m.usage}</div>
          </div>
        ))}
        <div className="rounded-lg border border-line p-2.5">
          <div className="eyebrow mb-1">Z-index</div>
          {Z_INDEX.map((z) => (
            <div key={z.token} className="flex justify-between text-[10.5px] text-muted">
              <span>{z.token}</span>
              <span className="mono">{z.value}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Utilisation dans le code" subtitle="Imports, conventions et bonnes pratiques" bodyClassName="card-body space-y-3">
          <pre className="code-block">{`import {
  PageHeader, Card, Stat, Button, Badge,
  StatusBadge, Money, Tabs, Alert,
} from "@/components/ds";

<PageHeader eyebrow="Ventes" title="Devis">
  <Button href="/ventes/nouveau?type=devis" icon="plus">
    Nouveau devis
  </Button>
</PageHeader>

<Card title="Documents" subtitle="12 devis en cours">
  <table className="tbl">…</table>
</Card>`}</pre>
          <div className="grid gap-2 text-[11px] text-muted sm:grid-cols-2">
            <p><b className="text-ink">Formats :</b> montants via <span className="mono">{"<Money />"}</span> ou <span className="mono">amount()</span> — 3 décimales + TND.</p>
            <p><b className="text-ink">Statuts :</b> toujours <span className="mono">{"<StatusBadge statut=… />"}</span> pour hériter du ton officiel.</p>
            <p><b className="text-ink">Icônes :</b> <span className="mono">{"<Icon name=\"…\" />"}</span> avec le jeu de tokens.</p>
            <p><b className="text-ink">Feedback :</b> Server Action → redirection <span className="mono">?ok=</span> → toast automatique.</p>
          </div>
        </Card>

        <Card title="Règles d'usage" subtitle="À faire / à éviter" bodyClassName="card-body space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-success-200 bg-success-50 p-2.5">
              <div className="mb-1 text-[11px] font-semibold text-success-700">À faire</div>
              <ul className="space-y-[3px] text-[10.5px] text-success-700">
                <li>• Une action primaire par écran.</li>
                <li>• Aligner les montants à droite, en tabular-nums.</li>
                <li>• Libellés métier en français.</li>
                <li>• Désactiver un bouton plutôt que masquer une règle.</li>
                <li>• Annoncer l&apos;impact stock avant validation.</li>
              </ul>
            </div>
            <div className="rounded-lg border border-danger-200 bg-danger-50 p-2.5">
              <div className="mb-1 text-[11px] font-semibold text-danger-700">À éviter</div>
              <ul className="space-y-[3px] text-[10.5px] text-danger-700">
                <li>• Couleurs codées en dur hors tokens.</li>
                <li>• Plus de 3 tons dans un même tableau.</li>
                <li>• Modale pour un formulaire long.</li>
                <li>• Information uniquement par la couleur.</li>
                <li>• Arrondi des montants à 2 décimales.</li>
              </ul>
            </div>
          </div>
          <div className="rounded-lg border border-line bg-canvas p-2.5 text-[11px] text-muted">
            <b className="text-ink">Accessibilité :</b> contraste texte ≥ 4,5:1, focus visible (anneau pétrole 3 px), navigation clavier complète,
            fermeture des modales par <Kbd>Échap</Kbd>, cibles tactiles ≥ 32 px, respect de <span className="mono">prefers-reduced-motion</span>.
          </div>
          <div className="rounded-lg border border-line p-2.5 text-[11px] text-muted">
            <b className="text-ink">Impression :</b> la classe <span className="mono">print-block</span> définit le contenu imprimable A4 ; barre latérale,
            en-tête et actions portent <span className="mono">no-print</span>. Utilisée par factures, BL, devis, relances et fiches de découpe.
          </div>
        </Card>
      </div>
    </>
  );
}

import { requirePermission } from "@/lib/auth";
import { Card, Field, InfoRow, PageHeader, Stat } from "@/components/ui";
import { resetDataAction, saveSettingsAction } from "@/lib/actions";
import { db } from "@/db";
import { documentSequences } from "@/db/schema";
import { getSettings } from "@/lib/data";
import { DOC_TYPES, amount, fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const NUMBERING_TYPES: { key: string; label: string }[] = [
  { key: "devis", label: DOC_TYPES.devis.label },
  { key: "commande_client", label: DOC_TYPES.commande_client.label },
  { key: "bl", label: DOC_TYPES.bl.label },
  { key: "facture", label: DOC_TYPES.facture.label },
  { key: "avoir", label: DOC_TYPES.avoir.label },
  { key: "demande_achat", label: DOC_TYPES.demande_achat.label },
  { key: "commande_fournisseur", label: DOC_TYPES.commande_fournisseur.label },
  { key: "reception", label: DOC_TYPES.reception.label },
  { key: "facture_fournisseur", label: DOC_TYPES.facture_fournisseur.label },
  { key: "ordre_decoupe", label: "Ordre de découpe" },
];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {  await requirePermission("parametres");

  const sp = await searchParams;
  const settings = await getSettings();
  const sequences = await db.select().from(documentSequences);
  const year = new Date().getFullYear();
  const numbering = (settings.numbering ?? {}) as Record<string, { prefix: string; padding: number }>;

  return (
    <>
      <PageHeader eyebrow="Administration" title="Paramètres de l'entreprise" subtitle="Identité, coordonnées fiscales, TVA, timbre fiscal, marge de chute et structure de numérotation des documents.">
        <span className="rounded-lg border border-line bg-white px-3 py-2 text-[11.5px] text-muted">Mis à jour le {fmtDate(String(settings.updatedAt))}</span>
      </PageHeader>

      {sp.ok ? <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">Paramètres enregistrés.</div> : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="TVA par défaut" value={amount(settings.tvaDefault)} suffix="%" tone="teal" icon="%" />
        <Stat label="Timbre fiscal" value={amount(settings.timbreFiscal)} suffix="TND" tone="violet" icon="₮" hint="Appliqué aux factures de vente" />
        <Stat label="Marge de chute" value={amount(settings.cutWasteMargin)} suffix="%" tone="amber" icon="✂" hint="Calcul des commandes sur mesure" />
        <Stat label="Délai de règlement" value={String(settings.paymentTermsDays)} suffix="jours" tone="blue" icon="◷" hint="Valeur par défaut clients" />
      </div>

      <form action={saveSettingsAction} className="mt-4 space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Identité de l'entreprise" subtitle="Reprise sur les documents imprimés">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Raison sociale" className="sm:col-span-2">
                <input name="companyName" defaultValue={settings.companyName} className="input" required />
              </Field>
              <Field label="Forme juridique">
                <input name="legalForm" defaultValue={settings.legalForm ?? ""} className="input" />
              </Field>
              <Field label="Matricule fiscal">
                <input name="matriculeFiscal" defaultValue={settings.matriculeFiscal ?? ""} className="input mono" />
              </Field>
              <Field label="Adresse" className="sm:col-span-2">
                <input name="address" defaultValue={settings.address ?? ""} className="input" />
              </Field>
              <Field label="Code postal">
                <input name="postalCode" defaultValue={settings.postalCode ?? ""} className="input" />
              </Field>
              <Field label="Ville">
                <input name="city" defaultValue={settings.city ?? ""} className="input" />
              </Field>
              <Field label="Téléphone">
                <input name="phone" defaultValue={settings.phone ?? ""} className="input" />
              </Field>
              <Field label="E-mail">
                <input name="email" defaultValue={settings.email ?? ""} className="input" />
              </Field>
              <Field label="Site web">
                <input name="website" defaultValue={settings.website ?? ""} className="input" />
              </Field>
              <Field label="Registre de commerce">
                <input name="rc" defaultValue={settings.rc ?? ""} className="input mono" />
              </Field>
              <Field label="Banque">
                <input name="bank" defaultValue={settings.bank ?? ""} className="input" />
              </Field>
              <Field label="RIB / IBAN">
                <input name="rib" defaultValue={settings.rib ?? ""} className="input mono" />
              </Field>
            </div>
          </Card>

          <div className="space-y-4">
            <Card title="Paramètres fiscaux & commerciaux" subtitle="Appliqués par défaut aux nouveaux documents">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="TVA par défaut (%)">
                  <input type="number" step="0.01" name="tvaDefault" defaultValue={settings.tvaDefault} className="input" />
                </Field>
                <Field label="Timbre fiscal (TND)">
                  <input type="number" step="0.001" name="timbreFiscal" defaultValue={settings.timbreFiscal} className="input" />
                </Field>
                <Field label="Délai de règlement (jours)">
                  <input type="number" min="0" name="paymentTermsDays" defaultValue={settings.paymentTermsDays} className="input" />
                </Field>
                <Field label="Marge de chute par défaut (%)">
                  <input type="number" step="0.5" min="0" name="cutWasteMargin" defaultValue={settings.cutWasteMargin} className="input" />
                </Field>
                <Field label="Mentions légales des factures" className="sm:col-span-2" hint="À valider avec le cabinet comptable de l'entreprise.">
                  <textarea name="legalMentions" defaultValue={settings.legalMentions ?? ""} rows={4} className="input" />
                </Field>
              </div>
            </Card>

            <Card title="Rappel réglementaire" subtitle="Tunisie — TVA & timbre">
              <div className="space-y-1 text-[11.5px] leading-snug text-muted">
                <p>• TVA par défaut : <b className="text-ink">{amount(settings.tvaDefault)} %</b> (taux normal).</p>
                <p>• Timbre fiscal appliqué aux factures : <b className="text-ink">{amount(settings.timbreFiscal)} TND</b>.</p>
                <p>• Mentions obligatoires : raison sociale, MF, RC, adresse, date, numéro de facture, désignation, quantités, prix HT, TVA et TTC.</p>
                <p>• Montants exprimés en dinars tunisiens avec 3 décimales (millimes).</p>
                <p className="pt-1">Les paramètres fiscaux sont indicatifs et doivent être confirmés par votre cabinet comptable.</p>
              </div>
            </Card>
          </div>
        </div>

        <Card title="Numérotation des documents" subtitle="Préfixe et nombre de chiffres — le compteur se réinitialise chaque année" bodyClassName="">
          <div className="scroll-x">
            <table className="tbl">
              <thead>
                <tr><th>Type de document</th><th>Préfixe</th><th>Chiffres</th><th>Dernier n° {year}</th><th>Prochain numéro</th></tr>
              </thead>
              <tbody>
                {NUMBERING_TYPES.map((t) => {
                  const rule = numbering[t.key] ?? { prefix: t.key.slice(0, 3).toUpperCase(), padding: 4 };
                  const seq = sequences.find((s) => s.documentType === t.key && s.year === year);
                  const next = `${rule.prefix}-${year}-${String((seq?.lastNumber ?? 0) + 1).padStart(rule.padding, "0")}`;
                  return (
                    <tr key={t.key}>
                      <td className="font-medium">{t.label}</td>
                      <td><input name={`prefix_${t.key}`} defaultValue={rule.prefix} className="input input-sm w-24 mono" maxLength={8} /></td>
                      <td><input type="number" min="1" max="8" name={`padding_${t.key}`} defaultValue={rule.padding} className="input input-sm w-16 text-right" /></td>
                      <td className="num text-muted">{seq?.lastNumber ?? 0}</td>
                      <td className="mono font-semibold text-petrol">{next}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-line px-4 py-3 text-[11px] text-muted">
            Exemple : DEV-{year}-0001, FAC-{year}-0001, BL-{year}-0001. Les compteurs sont indépendants par type et par exercice.
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-muted">Les modifications s&apos;appliquent aux prochains documents ; les documents existants conservent leurs numéros.</p>
          <button className="btn btn-primary" type="submit">Enregistrer les paramètres</button>
        </div>
      </form>

      <Card className="mt-4" title="Données de l&apos;application" subtitle="Catalogue par séries, stock, clients et documents — réservé à l&apos;administrateur">
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="rounded-lg border border-line p-3">
            <div className="text-[12.5px] font-semibold">Recharger le catalogue par séries</div>
            <p className="mt-1 text-[11.5px] leading-snug text-muted">
              Efface toutes les données puis recrée le catalogue (séries 67, 40, 45, accessoires, joints, vitrages, volets),
              le stock et une activité d&apos;exemple.
            </p>
            <details className="mt-2">
              <summary className="btn btn-outline btn-sm cursor-pointer list-none">Recharger…</summary>
              <form action={resetDataAction} className="mt-2 flex flex-wrap items-center gap-2">
                <input type="hidden" name="mode" value="demo" />
                <span className="text-[11px] text-danger-700">Toutes les données actuelles seront supprimées.</span>
                <button className="btn btn-danger btn-sm">Confirmer le rechargement</button>
              </form>
            </details>
          </div>
          <div className="rounded-lg border border-line p-3">
            <div className="text-[12.5px] font-semibold">Vider toutes les données</div>
            <p className="mt-1 text-[11.5px] leading-snug text-muted">
              Supprime articles, stock, clients, fournisseurs et documents pour saisir vos données réelles.
              Les dépôts, les comptes utilisateurs et les paramètres sont conservés.
            </p>
            <details className="mt-2">
              <summary className="btn btn-outline btn-sm cursor-pointer list-none">Vider…</summary>
              <form action={resetDataAction} className="mt-2 flex flex-wrap items-center gap-2">
                <input type="hidden" name="mode" value="vide" />
                <span className="text-[11px] text-danger-700">Action définitive.</span>
                <button className="btn btn-danger btn-sm">Confirmer la suppression</button>
              </form>
            </details>
          </div>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Informations société" subtitle="Aperçu des données utilisées sur les documents">
          <InfoRow label="Raison sociale" value={settings.companyName} />
          <InfoRow label="Adresse" value={`${settings.address}, ${settings.postalCode} ${settings.city}`} />
          <InfoRow label="Matricule fiscal" value={<span className="mono">{settings.matriculeFiscal}</span>} />
          <InfoRow label="RC" value={<span className="mono">{settings.rc}</span>} />
          <InfoRow label="Banque / RIB" value={`${settings.bank} — ${settings.rib}`} />
        </Card>
        <Card title="Compteurs de documents" subtitle={`Exercice ${year}`}>
          <div className="grid grid-cols-2 gap-2 text-[11.5px]">
            {NUMBERING_TYPES.map((t) => {
              const seq = sequences.find((s) => s.documentType === t.key && s.year === year);
              return (
                <div key={t.key} className="flex items-center justify-between rounded-lg border border-line px-2.5 py-1.5">
                  <span className="text-muted">{t.label}</span>
                  <span className="mono font-semibold">{seq?.lastNumber ?? 0}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </>
  );
}

import { Field } from "@/components/ui";
import { ImagePicker } from "@/components/image-picker";
import { saveArticleAction, saveClientAction, saveSupplierAction, saveWarehouseAction } from "@/lib/actions";
import { CATEGORIES_CLIENT, FAMILLES, NIVEAUX, UNITES, UNITES_LIST } from "@/lib/format";
import type { Article, Client, Supplier } from "@/db/schema";

export function ClientForm({ client }: { client?: Client }) {
  return (
    <form action={saveClientAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {client ? <input type="hidden" name="id" value={client.id} /> : null}
      <Field label="Code client">
        <input name="code" defaultValue={client?.code ?? ""} className="input" placeholder="CLI-0011" />
      </Field>
      <Field label="Raison sociale *" className="sm:col-span-1">
        <input name="raisonSociale" required defaultValue={client?.raisonSociale ?? ""} className="input" placeholder="Menuiserie ..." />
      </Field>
      <Field label="Matricule fiscal">
        <input name="matriculeFiscal" defaultValue={client?.matriculeFiscal ?? ""} className="input" placeholder="1234567/A/M/000" />
      </Field>
      <Field label="Catégorie">
        <select name="categorie" defaultValue={client?.categorie ?? "menuiserie"} className="input">
          {Object.entries(CATEGORIES_CLIENT).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
      </Field>
      <Field label="Niveau de prix" hint="Appliqué automatiquement aux lignes de vente.">
        <select name="niveauPrix" defaultValue={client?.niveauPrix ?? "demi_gros"} className="input">
          {Object.entries(NIVEAUX).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </Field>
      <Field label="Contact">
        <input name="contactNom" defaultValue={client?.contactNom ?? ""} className="input" placeholder="Nom du contact" />
      </Field>
      <Field label="Téléphone">
        <input name="telephone" defaultValue={client?.telephone ?? ""} className="input" placeholder="75 000 000" />
      </Field>
      <Field label="E-mail">
        <input type="email" name="email" defaultValue={client?.email ?? ""} className="input" placeholder="contact@..." />
      </Field>
      <Field label="Ville">
        <input name="ville" defaultValue={client?.ville ?? "Djerba"} className="input" />
      </Field>
      <Field label="Adresse" className="sm:col-span-2">
        <input name="adresse" defaultValue={client?.adresse ?? ""} className="input" />
      </Field>
      <Field label="Conditions de paiement (jours)">
        <input type="number" min="0" name="conditionsPaiement" defaultValue={client?.conditionsPaiement ?? 30} className="input" />
      </Field>
      <Field label="Plafond de crédit (TND)">
        <input type="number" step="0.001" min="0" name="plafondCredit" defaultValue={client?.plafondCredit ?? "0.000"} className="input" />
      </Field>
      <Field label="Notes" className="sm:col-span-2">
        <input name="notes" defaultValue={client?.notes ?? ""} className="input" />
      </Field>
      <div className="flex items-end gap-3">
        <label className="flex items-center gap-2 text-[12px] text-muted">
          <input type="checkbox" name="actif" defaultChecked={client?.actif ?? true} className="check" /> Client actif
        </label>
      </div>
      <div className="flex items-end justify-end">
        <button type="submit" className="btn btn-primary">{client ? "Enregistrer" : "Créer le client"}</button>
      </div>
    </form>
  );
}

export function SupplierForm({ supplier }: { supplier?: Supplier }) {
  return (
    <form action={saveSupplierAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {supplier ? <input type="hidden" name="id" value={supplier.id} /> : null}
      <Field label="Code fournisseur">
        <input name="code" defaultValue={supplier?.code ?? ""} className="input" placeholder="FRN-0006" />
      </Field>
      <Field label="Raison sociale *">
        <input name="raisonSociale" required defaultValue={supplier?.raisonSociale ?? ""} className="input" />
      </Field>
      <Field label="Matricule fiscal">
        <input name="matriculeFiscal" defaultValue={supplier?.matriculeFiscal ?? ""} className="input" />
      </Field>
      <Field label="Contact">
        <input name="contactNom" defaultValue={supplier?.contactNom ?? ""} className="input" />
      </Field>
      <Field label="Téléphone">
        <input name="telephone" defaultValue={supplier?.telephone ?? ""} className="input" />
      </Field>
      <Field label="E-mail">
        <input type="email" name="email" defaultValue={supplier?.email ?? ""} className="input" />
      </Field>
      <Field label="Adresse" className="sm:col-span-2">
        <input name="adresse" defaultValue={supplier?.adresse ?? ""} className="input" />
      </Field>
      <Field label="Ville">
        <input name="ville" defaultValue={supplier?.ville ?? ""} className="input" />
      </Field>
      <Field label="Délai de livraison habituel (jours)">
        <input type="number" min="0" name="delaiLivraison" defaultValue={supplier?.delaiLivraison ?? 15} className="input" />
      </Field>
      <Field label="Conditions d'achat" className="sm:col-span-2">
        <input name="conditionsAchat" defaultValue={supplier?.conditionsAchat ?? ""} className="input" />
      </Field>
      <Field label="Notes">
        <input name="notes" defaultValue={supplier?.notes ?? ""} className="input" />
      </Field>
      <div className="flex items-end gap-3">
        <label className="flex items-center gap-2 text-[12px] text-muted">
          <input type="checkbox" name="actif" defaultChecked={supplier?.actif ?? true} className="check" /> Fournisseur actif
        </label>
      </div>
      <div className="flex items-end justify-end">
        <button type="submit" className="btn btn-primary">{supplier ? "Enregistrer" : "Créer le fournisseur"}</button>
      </div>
    </form>
  );
}

export function ArticleForm({ article }: { article?: Article }) {
  return (
    <form action={saveArticleAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {article ? <input type="hidden" name="id" value={article.id} /> : null}
      <Field label="Référence *">
        <input name="reference" required defaultValue={article?.reference ?? ""} className="input mono" placeholder="67101" />
      </Field>
      <Field label="Série" hint="Ex. 67, 40, 45, ACC, VIT…">
        <input name="serie" defaultValue={article?.serie ?? ""} className="input" placeholder="67" />
      </Field>
      <Field label="Désignation *" className="sm:col-span-2">
        <input name="designation" required defaultValue={article?.designation ?? ""} className="input" />
      </Field>
      <Field label="Famille">
        <select name="famille" defaultValue={article?.famille ?? "profil"} className="input">
          {Object.entries(FAMILLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Field>
      <Field label="Unité de vente">
        <select name="unite" defaultValue={article?.unite ?? "ml"} className="input">
          {UNITES_LIST.map((u) => <option key={u} value={u}>{UNITES[u]}</option>)}
        </select>
      </Field>
      <Field label="Dimensions / format">
        <input name="dimension" defaultValue={article?.dimension ?? ""} className="input" placeholder="38 mm — barre 6 m" />
      </Field>
      <Field label="Longueur standard (mm)">
        <input type="number" step="0.1" name="longueurStandard" defaultValue={article?.longueurStandard ?? "6000.0"} className="input" />
      </Field>
      <Field label="Poids au mètre (kg/ml)" hint="Poids au m² pour les tôles et vitrages.">
        <input type="number" step="0.0001" name="poidsParMetre" defaultValue={article?.poidsParMetre ?? "0.0000"} className="input" />
      </Field>
      <Field label="Prix d'achat (TND)">
        <input type="number" step="0.001" name="prixAchat" defaultValue={article?.prixAchat ?? "0.000"} className="input" />
      </Field>
      <Field label="Prix gros (revendeur)">
        <input type="number" step="0.001" name="prixGros" defaultValue={article?.prixGros ?? "0.000"} className="input" />
      </Field>
      <Field label="Prix demi-gros (pro)">
        <input type="number" step="0.001" name="prixDemiGros" defaultValue={article?.prixDemiGros ?? "0.000"} className="input" />
      </Field>
      <Field label="Prix détail">
        <input type="number" step="0.001" name="prixDetail" defaultValue={article?.prixDetail ?? "0.000"} className="input" />
      </Field>
      <Field label="TVA (%)">
        <input type="number" step="0.01" name="tva" defaultValue={article?.tva ?? "19.00"} className="input" />
      </Field>
      <Field label="Seuil minimum de stock">
        <input type="number" step="0.001" name="seuilMin" defaultValue={article?.seuilMin ?? "0.000"} className="input" />
      </Field>
      <Field label="Emplacement">
        <input name="emplacement" defaultValue={article?.emplacement ?? ""} className="input" placeholder="A-01-01" />
      </Field>
      <Field label="Code-barres (EAN)">
        <input name="codeBarres" defaultValue={article?.codeBarres ?? ""} className="input mono" placeholder="2000012000000" />
      </Field>
      <Field label="Marque">
        <input name="marque" defaultValue={article?.marque ?? ""} className="input" placeholder="TPR, Alu Tunisie…" />
      </Field>
      <div className="sm:col-span-2">
        <span className="label">Photo du produit</span>
        <ImagePicker current={article?.imageUrl ?? null} />
      </div>
      <Field label="Motif de changement de prix" className="sm:col-span-2" hint="Historique conservé si les prix changent.">
        <input name="motifPrix" className="input" placeholder="Hausse fournisseur, révision tarifaire…" />
      </Field>
      <Field label="Notes">
        <input name="notes" defaultValue={article?.notes ?? ""} className="input" />
      </Field>
      <div className="flex items-end gap-3">
        <label className="flex items-center gap-2 text-[12px] text-muted">
          <input type="checkbox" name="actif" defaultChecked={article?.actif ?? true} className="check" /> Article actif
        </label>
        <button type="submit" className="btn btn-primary">{article ? "Enregistrer" : "Créer l'article"}</button>
      </div>
    </form>
  );
}

export function WarehouseForm() {
  return (
    <form action={saveWarehouseAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <Field label="Code">
        <input name="code" className="input" placeholder="DEP-01" />
      </Field>
      <Field label="Nom du dépôt *">
        <input name="nom" required className="input" placeholder="Dépôt Zarzis" />
      </Field>
      <Field label="Type">
        <select name="type" className="input">
          <option value="entrepot">Entrepôt</option>
          <option value="magasin">Magasin / atelier</option>
          <option value="chutes">Zone chutes</option>
        </select>
      </Field>
      <Field label="Adresse">
        <input name="adresse" className="input" />
      </Field>
      <div className="flex items-end">
        <button type="submit" className="btn btn-primary w-full">Ajouter le dépôt</button>
      </div>
    </form>
  );
}

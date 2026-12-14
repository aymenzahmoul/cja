"use client";

import { useState } from "react";
import { Accordion, Modal, SegmentedControl, ToastDemo } from "./feedback";
import { Button, Checkbox, Field, Input, Select, Switch, Textarea } from "./primitives";

export function FormShowcase() {
  const [switchOn, setSwitchOn] = useState(true);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Référence article" hint="Format attendu : famille-usage-dimension." required>
        <Input defaultValue="PRF-OUV-70" />
      </Field>
      <Field label="Champ en erreur" error="La quantité doit être supérieure à zéro.">
        <Input defaultValue="0" invalid />
      </Field>
      <Field label="Champ désactivé" hint="Valeur calculée par le système.">
        <Input defaultValue="19.000 TND" readOnly disabled />
      </Field>
      <Field label="Famille d'article">
        <Select
          defaultValue="profil"
          options={[
            { value: "profil", label: "Profilé" },
            { value: "tole", label: "Tôle" },
            { value: "accessoire", label: "Accessoire" },
            { value: "vitrage", label: "Vitrage" },
          ]}
        />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Observations">
          <Textarea rows={2} placeholder="Chantier, référence client, instructions de livraison…" />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Checkbox label="Client assujetti à la TVA (19 %)" defaultChecked />
        <Checkbox label="Envoyer le devis par e-mail" />
        <Switch
          label={switchOn ? "Stock mouvementé" : "Stock non mouvementé"}
          checked={switchOn}
          onChange={(e) => setSwitchOn(e.target.checked)}
        />
      </div>
    </div>
  );
}

export function InteractiveShowcase() {
  const [, setSegment] = useState("Tous");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl options={["Tous", "Ventes", "Achats", "Découpe"]} onChange={setSegment} />
        <Button variant="outline" size="sm" icon="search">
          Filtres
        </Button>
        <Modal
          trigger={
            <Button variant="primary" size="sm" icon="plus">
              Ouvrir une modale
            </Button>
          }
          title="Enregistrer un encaissement"
          description="Exemple de dialogue avec en-tête, corps formulaire et pied d'actions."
          footer={
            <>
              <Button variant="outline" size="sm">
                Annuler
              </Button>
              <Button variant="primary" size="sm" icon="check">
                Valider le règlement
              </Button>
            </>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Client">
              <Select options={[{ value: "1", label: "Menuiserie El Bahr" }, { value: "2", label: "AluMed Midoun" }]} />
            </Field>
            <Field label="Montant (TND)">
              <Input defaultValue="528.223" />
            </Field>
            <Field label="Mode de règlement">
              <Select options={[{ value: "cheque", label: "Chèque" }, { value: "virement", label: "Virement" }, { value: "traite", label: "Traite" }]} />
            </Field>
            <Field label="Échéance">
              <Input type="date" defaultValue="2026-03-15" />
            </Field>
          </div>
        </Modal>
      </div>
      <div className="rounded-lg border border-line bg-canvas px-3 py-2 text-[11.5px] text-muted">
        Les segments sont gérés côté client (état contrôlé, sans rechargement de page).
      </div>
      <ToastDemo />
      <Accordion
        items={[
          { title: "Quand utiliser une modale ?", content: "Uniquement pour une action courte et bloquante (saisie de règlement, confirmation de suppression). Les formulaires longs restent en page pleine." },
          { title: "Comment gérer les notifications ?", content: "Les Server Actions redirigent avec ?ok=… ou ?err=…. Le composant ToastHost affiche automatiquement le message puis nettoie l'URL." },
          { title: "Règle d'accessibilité", content: "Toujours fournir aria-label sur les boutons icône, un label sur chaque champ, et ne jamais transmettre une information uniquement par la couleur." },
        ]}
      />
    </div>
  );
}

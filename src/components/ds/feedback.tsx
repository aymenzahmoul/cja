"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "./primitives";
import { TONE_CLASSES, type DsTone } from "./tokens";

/* ---------------------------------- Modal -------------------------------- */

export function Modal({
  trigger,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const [open, setOpen] = useState(false);
  const widths = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" } as const;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <span onClick={() => setOpen(true)} className="contents">
        {trigger}
      </span>
      {open ? (
        <div className="ds-overlay" role="presentation" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cn("ds-modal", widths[size])}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-head">
              <div>
                <h2 className="card-title">{title}</h2>
                {description ? <p className="mt-0.5 text-[12px] text-muted">{description}</p> : null}
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="btn btn-ghost btn-sm">
                ✕
              </button>
            </div>
            {children ? <div className="card-body">{children}</div> : null}
            <div className="card-footer justify-end">
              {footer ?? (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>
                  Fermer
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

/* ---------------------------------- Toast -------------------------------- */

export type ToastItem = { id: number; tone: DsTone; title: string; message?: string };

const FLASH_OK: Record<string, string> = {
  "1": "Opération enregistrée avec succès.",
  depot: "Dépôt créé.",
  chute: "Statut de la chute mis à jour.",
  creation: "Session d'inventaire créée.",
  comptage: "Comptages enregistrés.",
  validation: "Inventaire validé et stock ajusté.",
  conversion: "Document converti et enchaîné.",
  statut: "Statut du document mis à jour.",
  reglement: "Règlement enregistré.",
  suppression: "Brouillon supprimé.",
  relance: "Relance envoyée au client.",
  pieces: "Pièces ajoutées à l'ordre.",
  existant: "Action déjà effectuée.",
  article: "Article ajouté au stock.",
  donnees: "Catalogue par séries rechargé.",
  vide: "Toutes les données ont été supprimées.",
  ouverture: "Caisse ouverte.",
  cloture: "Caisse clôturée et soldée.",
  mouvement: "Opération de caisse enregistrée.",
};

const FLASH_ERR: Record<string, string> = {
  raison: "La raison sociale est obligatoire.",
  champs: "Des champs obligatoires sont manquants.",
  depots: "Sélectionnez un dépôt valide.",
  depot: "Sélectionnez un dépôt valide.",
  chute: "Données de chute invalides.",
  session: "Session d'inventaire introuvable.",
  montant: "Le montant doit être supérieur à zéro.",
  type: "Type de document invalide.",
  lignes: "Ajoutez au moins une ligne valide.",
  conversion: "Conversion impossible.",
  introuvable: "Document introuvable.",
  stock: "Document déjà mouvementé : suppression impossible.",
  pieces: "Saisissez au moins une pièce.",
  statut: "Statut invalide.",
  reglement: "Règlement introuvable.",
  acces: "Accès refusé : votre rôle ne permet pas cette action.",
  droit: "Action réservée à un autre rôle.",
  role: "Rôle invalide.",
  motdepasse: "Mot de passe trop court (8 caractères minimum).",
  doublon: "Cet e-mail est déjà utilisé.",
  deja: "Une session est déjà ouverte.",
};

/** Affiche une notification flottante à partir des paramètres ?ok= / ?err=. */
export function ToastHost() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const ok = params.get("ok");
  const err = params.get("err");
  const [toast, setToast] = useState<ToastItem | null>(null);

  useEffect(() => {
    if (!ok && !err) return;
    const tone: DsTone = err ? "red" : "green";
    const message = err ? (FLASH_ERR[err] ?? "Une erreur est survenue.") : (FLASH_OK[ok ?? "1"] ?? "Opération effectuée.");
    setToast({ id: Date.now(), tone, title: err ? "Action incomplète" : "Enregistré", message });
    const timer = setTimeout(() => {
      setToast(null);
      router.replace(pathname, { scroll: false });
    }, 4600);
    return () => clearTimeout(timer);
  }, [ok, err, pathname, router]);

  if (!toast) return null;
  return (
    <div className="no-print pointer-events-none fixed bottom-4 right-4 z-[60] w-full max-w-sm px-1">
      <ToastCard toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export function ToastCard({ toast, onClose }: { toast: ToastItem; onClose?: () => void }) {
  return (
    <div className={cn("ds-toast pointer-events-auto border-line", TONE_CLASSES[toast.tone].badge)} role="status" aria-live="polite">
      <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white", TONE_CLASSES[toast.tone].dot)}>
        {toast.tone === "red" ? "!" : "✓"}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[12px] font-semibold text-ink">{toast.title}</div>
        {toast.message ? <div className="text-[11.5px] leading-snug text-muted">{toast.message}</div> : null}
      </div>
      {onClose ? (
        <button type="button" onClick={onClose} aria-label="Fermer la notification" className="text-[12px] text-muted hover:text-ink">
          ✕
        </button>
      ) : null}
    </div>
  );
}

/** Démo autonome de notifications (utilisée par la page design system). */
export function ToastDemo() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = (tone: DsTone, title: string, message: string) =>
    setItems((prev) => [...prev, { id: Date.now() + Math.random(), tone, title, message }]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => push("green", "Facture validée", "FAC-2026-0044 · stock et TVA mis à jour.")}>
          Succès
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => push("amber", "Stock sous seuil", "PRF-MOU-40 : 0 ml disponible.")}>
          Avertissement
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => push("red", "Règlement refusé", "Le montant doit être supérieur à zéro.")}>
          Erreur
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => push("blue", "Export prêt", "Journal des ventes au format CSV.")}>
          Information
        </button>
      </div>
      <div className="space-y-2">
        {items.length === 0 ? (
          <p className="text-[11.5px] text-muted">Aucune notification. Cliquez sur un bouton pour afficher un toast.</p>
        ) : (
          items.map((t) => <ToastCard key={t.id} toast={t} onClose={() => setItems((prev) => prev.filter((x) => x.id !== t.id))} />)
        )}
      </div>
    </div>
  );
}

/* ---------------------------- Contrôle segmenté --------------------------- */

export function SegmentedControl({ options, defaultValue, onChange }: { options: string[]; defaultValue?: string; onChange?: (value: string) => void }) {
  const [active, setActive] = useState(defaultValue ?? options[0]);
  return (
    <div className="inline-flex rounded-lg border border-line bg-white p-1">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => {
            setActive(o);
            onChange?.(o);
          }}
          className={cn("rounded-md px-2.5 py-1 text-[11.5px] font-semibold transition", active === o ? "bg-ink text-white" : "text-muted hover:text-ink")}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------- Accordéon ------------------------------ */

export function Accordion({ items }: { items: { title: string; content: ReactNode }[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line rounded-lg border border-line">
      {items.map((item, i) => (
        <div key={item.title}>
          <button
            type="button"
            onClick={() => setOpenIndex(openIndex === i ? null : i)}
            aria-expanded={openIndex === i}
            className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-[12.5px] font-semibold hover:bg-canvas"
          >
            {item.title}
            <span className="text-muted">{openIndex === i ? "−" : "+"}</span>
          </button>
          {openIndex === i ? <div className="px-3 pb-3 text-[11.5px] leading-relaxed text-muted">{item.content}</div> : null}
        </div>
      ))}
    </div>
  );
}

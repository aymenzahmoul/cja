"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Écran d'erreur applicatif (remplace la page anglaise par défaut
 * « This page couldn't load »). Propose une reprise sans perdre la session.
 */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[erreur applicative]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl py-10">
      <div className="card p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-danger-50 text-[20px] text-danger-600">!</div>
        <h1 className="text-[20px] font-semibold tracking-tight">Cette page n&apos;a pas pu être chargée</h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
          Une erreur est survenue pendant l&apos;affichage. Vos données sont enregistrées : vous pouvez réessayer ou revenir au
          tableau de bord. Si le problème persiste, rechargez la page — un redémarrage du serveur suffit généralement.
        </p>
        {error.digest ? <p className="mono mt-2 text-[10.5px] text-muted">Référence technique : {error.digest}</p> : null}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" className="btn btn-primary" onClick={() => reset()}>
            Réessayer
          </button>
          <button type="button" className="btn btn-outline" onClick={() => window.location.reload()}>
            Recharger la page
          </button>
          <Link href="/" className="btn btn-outline">
            Tableau de bord
          </Link>
          <Link href="/login" className="btn btn-ghost">
            Se reconnecter
          </Link>
        </div>
      </div>
    </div>
  );
}

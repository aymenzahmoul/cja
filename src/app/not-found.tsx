import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-14 text-center">
      <div className="card p-7">
        <div className="eyebrow">Erreur 404</div>
        <h1 className="mt-1 text-[22px] font-semibold tracking-tight">Page introuvable</h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
          Cette adresse ne correspond à aucun écran de CJA ERP. Le document a peut-être été supprimé ou l&apos;identifiant est erroné.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link href="/" className="btn btn-primary">Tableau de bord</Link>
          <Link href="/ventes" className="btn btn-outline">Ventes</Link>
          <Link href="/stock" className="btn btn-outline">Stock</Link>
          <Link href="/recherche" className="btn btn-ghost">Rechercher</Link>
        </div>
      </div>
    </div>
  );
}

import { BRAND } from "@/lib/brand";

/**
 * Logo CJA.
 * Affiche le logo OFFICIEL **si le fichier existe** (détection côté serveur,
 * `officialLogoUrl()`), sinon un lockup typographique neutre « CJA ».
 * Aucune requête réseau n'est émise vers un asset absent (zéro 404) et aucun
 * logo n'est généré ou redessiné.
 */
export function Logo({
  src = null,
  size = 36,
  variant = "dark",
}: {
  src?: string | null;
  size?: number;
  variant?: "dark" | "light";
}) {
  if (src) {
    return (
      <span
        className="flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white"
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={`${BRAND.legalName} — logo officiel`}
          width={size}
          height={size}
          className="h-full w-full object-contain"
          loading="eager"
          decoding="async"
        />
      </span>
    );
  }

  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-lg font-black tracking-tight"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: "linear-gradient(135deg, #0b3b6f 0%, #124a86 55%, #7b1f35 100%)",
        color: "#fff",
      }}
      aria-label={BRAND.legalName}
      title={`${BRAND.legalName} — emplacement réservé au logo officiel`}
    >
      CJA
    </span>
  );
}

export function Wordmark({ variant = "dark", subtitle = "CJA ERP · Djerba" }: { variant?: "dark" | "light"; subtitle?: string }) {
  const color = variant === "dark" ? "text-white" : "text-[color:var(--color-ink)]";
  return (
    <span className="min-w-0">
      <span className={`block truncate text-[12.5px] font-bold leading-tight ${color}`}>{BRAND.legalName}</span>
      <span className={`block truncate text-[9.5px] uppercase tracking-[0.14em] ${variant === "dark" ? "text-slate-400" : "text-muted"}`}>
        {subtitle}
      </span>
    </span>
  );
}

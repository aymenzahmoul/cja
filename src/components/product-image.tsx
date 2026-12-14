import type { ReactNode } from "react";
import { serieInfo } from "@/lib/catalogue";

type Imageable = {
  reference?: string | null;
  designation: string;
  famille: string;
  serie?: string | null;
  imageUrl?: string | null;
};

const METAL = "#cfd8e3";
const EDGE = "#4a6076";
const base = { fill: METAL, stroke: EDGE, strokeWidth: 1.6, strokeLinejoin: "round" as const };
const hollow = { fill: "#ffffff", opacity: 0.8 };

/** Forme du schéma d'après la famille et la désignation de l'article. */
function shapeFor(article: Imageable): string {
  const d = article.designation.toLowerCase();
  const f = article.famille;
  if (f === "vitrage") return "vitrage";
  if (f === "moteur") return /t[ée]l[ée]commande/.test(d) ? "telecommande" : "moteur";
  if (f === "volet") return /coffre/.test(d) ? "coffre" : /coulisse/.test(d) ? "coulisse" : "lame";
  if (f === "joint") return /silicone|cartouche/.test(d) ? "silicone" : "joint";
  if (f === "accessoire" || f === "quincaillerie") {
    if (/poign/.test(d)) return "poignee";
    if (/paumelle|charni/.test(d)) return "paumelle";
    if (/roulette|galet/.test(d)) return "roulette";
    if (/serrure/.test(d)) return "serrure";
    if (/cr[ée]mone/.test(d)) return "cremone";
    if (/[ée]querre/.test(d)) return "equerre";
    if (/vis/.test(d)) return "vis";
    if (/but[ée]e|amortisseur/.test(d)) return "butee";
    return "fermeture";
  }
  if (/parclose/.test(d)) return "parclose";
  if (/rail/.test(d)) return "rail";
  if (/chicane|battement/.test(d)) return "chicane";
  if (/traverse|meneau/.test(d)) return "traverse";
  if (/seuil|rejet|bavette/.test(d)) return "seuil";
  if (/couvre|tap[ée]e|[ée]largisseur/.test(d)) return "couvrejoint";
  if (/montant|moustiquaire/.test(d)) return "montant";
  if (/dormant/.test(d)) return "dormant";
  if (/ouvrant/.test(d)) return "ouvrant";
  if (/tube rect/.test(d)) return "tuberect";
  if (/corni/.test(d)) return "corniere";
  if (/plat/.test(d)) return "plat";
  return "tube";
}

function Shape({ kind, accent }: { kind: string; accent: string }): ReactNode {
  switch (kind) {
    case "dormant":
      return (
        <>
          <path d="M10 12h44v11H23v29H10z" {...base} />
          <rect x="14" y="16" width="34" height="3" {...hollow} />
          <rect x="14" y="22" width="5" height="26" {...hollow} />
        </>
      );
    case "ouvrant":
      return (
        <>
          <path d="M10 14h30v10H29v17h25v10H17V24h-7z" {...base} />
          <rect x="21" y="18" width="15" height="3" {...hollow} />
          <rect x="21" y="28" width="5" height="19" {...hollow} />
        </>
      );
    case "traverse":
      return (
        <>
          <path d="M9 14h46v11H39v27H25V25H9z" {...base} />
          <rect x="13" y="18" width="38" height="3" {...hollow} />
          <rect x="29" y="29" width="6" height="19" {...hollow} />
        </>
      );
    case "parclose":
      return <path d="M20 18h10v20h16v9H20z" {...base} />;
    case "rail":
      return <path d="M7 44h50v9H7z M13 44V27h6v17z M29 44V22h6v22z M45 44V27h6v17z" {...base} />;
    case "chicane":
      return <path d="M14 12h12v29h24v11H14z M38 12h12v19H38z" {...base} />;
    case "montant":
      return (
        <>
          <rect x="21" y="8" width="22" height="48" rx="2" {...base} />
          <rect x="25" y="12" width="14" height="17" {...hollow} />
          <rect x="25" y="34" width="14" height="18" {...hollow} />
        </>
      );
    case "tuberect":
      return (
        <>
          <rect x="8" y="18" width="48" height="28" rx="2" {...base} />
          <rect x="14" y="24" width="36" height="16" {...hollow} />
        </>
      );
    case "corniere":
      return <path d="M14 10h9v34h31v9H14z" {...base} />;
    case "plat":
      return <rect x="8" y="26" width="48" height="10" rx="1" {...base} />;
    case "seuil":
      return <path d="M7 42h50v9H7z M7 42l9-11h12v11z" {...base} />;
    case "couvrejoint":
      return <path d="M12 24h40v6H36v14h-8V30H12z" {...base} />;
    case "poignee":
      return (
        <>
          <rect x="22" y="12" width="8" height="40" rx="3" {...base} />
          <path d="M30 20h17a7 7 0 0 1 0 14H30z" {...base} fill={accent} />
        </>
      );
    case "paumelle":
      return (
        <>
          <rect x="12" y="16" width="15" height="32" rx="1" {...base} />
          <rect x="37" y="16" width="15" height="32" rx="1" {...base} />
          <rect x="28.5" y="11" width="7" height="42" rx="3" {...base} fill={accent} />
        </>
      );
    case "roulette":
      return (
        <>
          <path d="M16 14h32v9H16z" {...base} />
          <circle cx="32" cy="38" r="13" {...base} fill={accent} />
          <circle cx="32" cy="38" r="4" fill="#fff" />
        </>
      );
    case "serrure":
      return (
        <>
          <rect x="18" y="10" width="28" height="44" rx="3" {...base} />
          <circle cx="32" cy="26" r="5" fill={accent} />
          <rect x="30" y="27" width="4" height="12" fill={accent} />
        </>
      );
    case "cremone":
      return (
        <>
          <rect x="27" y="6" width="10" height="52" rx="2" {...base} />
          <path d="M37 26h16a5 5 0 0 1 0 10H37z" {...base} fill={accent} />
        </>
      );
    case "equerre":
      return <path d="M12 12h14v26h26v14H12z" {...base} />;
    case "vis":
      return <path d="M24 12h16v8H24z M28 20h8v26l-4 8-4-8z" {...base} />;
    case "butee":
      return <rect x="14" y="23" width="36" height="18" rx="9" {...base} fill={accent} />;
    case "fermeture":
      return (
        <>
          <rect x="14" y="22" width="36" height="20" rx="4" {...base} />
          <circle cx="40" cy="32" r="5" fill={accent} />
        </>
      );
    case "joint":
      return (
        <>
          <circle cx="32" cy="32" r="20" fill="none" stroke="#2f3b4a" strokeWidth="4" />
          <circle cx="32" cy="32" r="12" fill="none" stroke="#2f3b4a" strokeWidth="4" />
          <circle cx="32" cy="32" r="4" fill={accent} />
        </>
      );
    case "silicone":
      return (
        <>
          <path d="M24 22h16v32H24z" {...base} />
          <path d="M28 22l2-12h4l2 12z" {...base} fill={accent} />
        </>
      );
    case "vitrage":
      return (
        <>
          <rect x="12" y="10" width="40" height="44" rx="2" fill="#dff1f7" stroke="#6aa9c4" strokeWidth="1.6" />
          <path d="M18 27l12-12M18 40l23-23" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "lame":
      return (
        <>
          {[11, 22, 33, 44].map((y) => (
            <rect key={y} x="9" y={y} width="46" height="8" rx="4" {...base} />
          ))}
        </>
      );
    case "coffre":
      return (
        <>
          <rect x="10" y="16" width="44" height="30" rx="4" {...base} />
          <circle cx="32" cy="31" r="9" fill="#fff" stroke={EDGE} strokeWidth="1.4" />
        </>
      );
    case "coulisse":
      return (
        <>
          <rect x="20" y="8" width="24" height="48" rx="1" {...base} />
          <rect x="26" y="8" width="12" height="44" {...hollow} />
        </>
      );
    case "moteur":
      return (
        <>
          <rect x="7" y="24" width="45" height="16" rx="8" {...base} />
          <rect x="52" y="28" width="6" height="8" {...base} fill={accent} />
          <path d="M18 24v16M26 24v16" stroke={EDGE} strokeWidth="1.2" />
        </>
      );
    case "telecommande":
      return (
        <>
          <rect x="22" y="8" width="20" height="48" rx="6" {...base} />
          <circle cx="32" cy="20" r="4" fill={accent} />
          <circle cx="32" cy="33" r="3" fill="#fff" />
          <circle cx="32" cy="44" r="3" fill="#fff" />
        </>
      );
    default:
      return (
        <>
          <rect x="12" y="12" width="40" height="40" rx="2" {...base} />
          <rect x="19" y="19" width="26" height="26" {...hollow} />
        </>
      );
  }
}

/**
 * Image d'un article : la photo enregistrée si elle existe, sinon un schéma
 * indicatif de la forme (dormant, ouvrant, rail, poignée, vitrage…).
 */
export function ProductImage({ article, size = 44, className = "" }: { article: Imageable; size?: number; className?: string }) {
  const info = serieInfo(article.serie);
  if (article.imageUrl) {
    return (
      <span
        className={`inline-flex shrink-0 overflow-hidden rounded-lg border border-line bg-white ${className}`}
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={article.imageUrl}
          alt={`${article.reference ?? ""} ${article.designation}`.trim()}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </span>
    );
  }
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line ${className}`}
      style={{ width: size, height: size, background: `linear-gradient(145deg, #ffffff 0%, ${info.tone}14 100%)` }}
      title={`${article.designation} — schéma indicatif`}
    >
      <svg viewBox="0 0 64 64" width={size * 0.82} height={size * 0.82} role="img" aria-label={`Schéma ${article.designation}`}>
        <Shape kind={shapeFor(article)} accent={info.tone} />
      </svg>
    </span>
  );
}

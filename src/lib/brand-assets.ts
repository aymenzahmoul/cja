import "server-only";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { BRAND } from "./brand";

/**
 * Retourne l'URL du logo officiel CJA **uniquement si le fichier est présent**
 * dans `public/brand/`. Évite les requêtes 404 inutiles (le navigateur ne doit
 * jamais demander un asset absent) tout en branchant automatiquement le logo
 * officiel dès que l'équipe le dépose.
 *
 * Aucun logo n'est généré : sans fichier officiel, le composant <Logo /> affiche
 * le lockup typographique neutre « CJA ».
 */
export function officialLogoUrl(): string | null {
  for (const candidate of BRAND.assetCandidates) {
    try {
      if (existsSync(join(process.cwd(), "public", candidate))) return candidate;
    } catch {
      // système de fichiers indisponible (runtime edge) : on reste en fallback
      return null;
    }
  }
  return null;
}

/** Sous-ensemble des fichiers publics réellement présents (évite toute requête 404). */
export function existingPublicFiles(paths: string[]): Set<string> {
  const found = new Set<string>();
  for (const path of new Set(paths)) {
    try {
      if (path && existsSync(join(process.cwd(), "public", path))) found.add(path);
    } catch {
      /* système de fichiers indisponible */
    }
  }
  return found;
}

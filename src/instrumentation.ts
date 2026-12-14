/**
 * Exécuté une fois au démarrage du serveur. L'application se met seule en état,
 * quelle que soit la base trouvée (vierge, partielle ou déjà remplie) :
 *  1. structure complète de la base (tables et index manquants) ;
 *  2. comptes utilisateurs (un par rôle) ;
 *  3. coordonnées de la société et catalogue par séries si la base est vide.
 * Ne bloque jamais le démarrage : les erreurs sont journalisées.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { ensureAppSchema } = await import("./lib/seed");
    await ensureAppSchema();
  } catch (error) {
    console.error("[démarrage] structure :", error instanceof Error ? error.message : error);
  }
  try {
    const { ensureAuthSchema } = await import("./lib/auth-schema");
    const report = await ensureAuthSchema();
    if (report.created || report.seeded) {
      console.log(`[démarrage] comptes vérifiés — ${report.users} compte(s)${report.seeded ? ` (${report.seeded} créés)` : ""}.`);
    }
  } catch (error) {
    console.error("[démarrage] comptes :", error instanceof Error ? error.message : error);
  }
  try {
    const { autoSeedIfNeeded } = await import("./lib/seed");
    const result = await autoSeedIfNeeded();
    if (result.seeded) console.log(`[démarrage] catalogue par séries chargé (${result.reason}).`);
  } catch (error) {
    console.error("[démarrage] données :", error instanceof Error ? error.message : error);
  }
}

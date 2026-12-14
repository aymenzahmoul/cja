"use client";

const BODY: React.CSSProperties = {
  margin: 0,
  background: "#f3f6fa",
  color: "#071a2e",
  fontFamily: "Segoe UI, system-ui, -apple-system, sans-serif",
};

/**
 * Filet de sécurité global : rendu même si le layout racine échoue.
 * Remplace l'écran anglais « This page couldn't load » par un message CJA ERP.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="fr">
      <body style={BODY}>
        <div style={{ display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div
            style={{
              maxWidth: 480,
              width: "100%",
              background: "#fff",
              border: "1px solid #dde5ef",
              borderRadius: 14,
              padding: 26,
              textAlign: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                width: 46,
                height: 46,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "50%",
                background: "#fef3f2",
                color: "#d92d20",
                fontSize: 20,
                marginBottom: 10,
              }}
            >
              !
            </div>
            <h1 style={{ margin: "0 0 6px", fontSize: 19, fontWeight: 600 }}>CJA ERP — page indisponible</h1>
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: "#5b7089" }}>
              L&apos;application n&apos;a pas pu afficher cette page. Vos données sont intactes. Rechargez la page ;
              si le message persiste, vérifiez que le serveur est démarré puis reconnectez-vous.
            </p>
            {error.digest ? (
              <p style={{ margin: "8px 0 0", fontSize: 11, color: "#5b7089", fontFamily: "ui-monospace, monospace" }}>
                Réf. {error.digest}
              </p>
            ) : null}
            <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 16, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => reset()}
                style={{
                  cursor: "pointer",
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 14px",
                  background: "#0b3b6f",
                  color: "#fff",
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                Réessayer
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  cursor: "pointer",
                  borderRadius: 8,
                  padding: "9px 14px",
                  background: "#fff",
                  border: "1px solid #dde5ef",
                  color: "#071a2e",
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                Recharger
              </button>
              <a
                href="/login"
                style={{
                  borderRadius: 8,
                  padding: "9px 14px",
                  background: "#fff",
                  border: "1px solid #dde5ef",
                  color: "#0b3b6f",
                  fontSize: 12.5,
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Se reconnecter
              </a>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}

"use client";

import { useEffect, useState } from "react";
import { clientSession, nativeFetch, withSessionToken } from "@/lib/session-client";

type Account = { email: string; label: string };
type Group = { role: string; label: string; accounts: Account[] };
type LoginPayload = {
  ok?: boolean;
  data?: { redirect?: string; redirectWithToken?: string; token?: string };
  error?: { message?: string };
};

function storageSummary() {
  const test = (name: "sessionStorage" | "localStorage") => {
    try {
      window[name].setItem("cja_test", "1");
      window[name].removeItem("cja_test");
      return "oui";
    } catch {
      return "non";
    }
  };
  return `stockage de session : ${test("sessionStorage")}, stockage local : ${test("localStorage")}`;
}

export function LoginForm({
  groups,
  next,
  demoPassword,
  initialError,
}: {
  groups: Group[];
  next: string;
  demoPassword: string;
  initialError?: string | null;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<string>(groups[0]?.role ?? "");
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [diag, setDiag] = useState<string | null>(null);

  /**
   * Restauration de session : si un jeton est mémorisé dans le navigateur, on le
   * valide auprès du serveur et on rouvre directement la page demandée, sans
   * redemander le mot de passe. En cas d'échec, une ligne de diagnostic explique pourquoi.
   */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session = clientSession();
    const bounced = params.has("next");
    if (params.get("ok") === "deconnexion" || params.has("err")) {
      session?.clear();
      return;
    }
    if (params.has("ok")) return;
    const token = session?.token;
    if (!token) {
      if (bounced) setDiag(`Diagnostic : aucune session mémorisée dans ce navigateur (${storageSummary()}).`);
      return;
    }

    let cancelled = false;
    setRestoring(true);
    (async () => {
      let status = 0;
      let channels = "";
      const options: RequestInit = { headers: { "x-cja-session": token }, credentials: "include", cache: "no-store" };
      const query = `?s=${encodeURIComponent(token)}`;
      try {
        const probe = await nativeFetch()(`/api/auth/diagnostic${query}`, options);
        const json = (await probe.json().catch(() => null)) as { data?: { channels?: string[] } } | null;
        channels = (json?.data?.channels ?? []).join(", ");
        const res = await nativeFetch()(`/api/v1/auth/me${query}`, options);
        status = res.status;
      } catch {
        status = 0;
      }
      if (cancelled) return;
      if (status >= 200 && status < 300) {
        window.location.replace(withSessionToken(next, token));
        return;
      }
      if (status === 0 && !/[?&]sr=1/.test(next)) {
        // Vérification impossible depuis ce cadre : on tente directement la page, une seule fois.
        window.location.replace(withSessionToken(`${next}${next.includes("?") ? "&" : "?"}sr=1`, token));
        return;
      }
      if (status === 401 || status === 403) session?.clear();
      setRestoring(false);
      setDiag(`Diagnostic : session mémorisée non acceptée (code ${status || "réseau"} · canaux reçus par le serveur : ${channels || "aucun"}).`);
      if (status === 0 || status >= 500) {
        setError("Serveur momentanément injoignable. Rechargez la page dans quelques secondes.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [next]);

  /** Connexion via API JSON, mémorisation du jeton, puis navigation complète. */
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setInfo("Connexion en cours…");
    try {
      const response = await nativeFetch()("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, next }),
        credentials: "same-origin",
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as LoginPayload | null;
      if (!response.ok || !payload?.ok) {
        setBusy(false);
        setInfo(null);
        setError(payload?.error?.message ?? "Connexion impossible. Vérifiez vos identifiants.");
        return;
      }
      // La session est mémorisée dans le navigateur et voyage dans l'adresse :
      // elle reste active sur toutes les pages jusqu'à la déconnexion.
      if (payload.data?.token) clientSession()?.set(payload.data.token);
      setInfo("Connexion réussie, ouverture de l'espace…");
      window.location.assign(payload.data?.redirectWithToken ?? payload.data?.redirect ?? "/");
    } catch {
      setBusy(false);
      setInfo(null);
      setError("Serveur injoignable. L'application redémarre peut-être : rechargez la page dans quelques secondes.");
    }
  }

  if (restoring) {
    return (
      <div className="mt-5 rounded-lg border border-info-200 bg-info-50 px-4 py-5 text-center">
        <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-2 border-info-200 border-t-info-600" />
        <div className="text-[12.5px] font-semibold text-info-700">Session retrouvée</div>
        <div className="mt-0.5 text-[11.5px] text-info-700">Ouverture de votre espace CJA ERP…</div>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="mt-5 grid gap-3" noValidate>
        <label className="field block">
          <span className="label">Adresse e-mail</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="username"
            className="input"
            placeholder="prenom.nom@cja.com.tn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field block">
          <span className="label">Mot de passe</span>
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error ? (
          <div className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-[11.5px] leading-snug text-danger-700">{error}</div>
        ) : null}
        {info && !error ? (
          <div className="rounded-lg border border-info-200 bg-info-50 px-3 py-2 text-[11.5px] leading-snug text-info-700">{info}</div>
        ) : null}
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
          {busy ? "Connexion…" : "Se connecter"}
        </button>
        <p className="text-center text-[10.5px] text-muted">Vous restez connecté sur toutes les pages jusqu&apos;à la déconnexion.</p>
        {diag ? <p className="mono rounded-md border border-line bg-canvas px-2 py-1.5 text-[10px] leading-snug text-muted">{diag}</p> : null}
      </form>

      <div className="mt-5 rounded-lg border border-line bg-canvas p-3">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">Connexion rapide — un compte par rôle</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setEmail("");
              setPassword("");
              setError(null);
              setInfo(null);
            }}
          >
            Effacer
          </button>
        </div>

        <div className="mb-2 flex flex-wrap gap-1">
          {groups.map((g) => (
            <button
              key={g.role}
              type="button"
              onClick={() => setRole(g.role)}
              className={`rounded-md border px-2 py-1 text-[10.5px] font-semibold transition ${
                role === g.role ? "border-petrol bg-petrol text-white" : "border-line bg-white text-muted hover:border-petrol hover:text-petrol"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <ul className="space-y-1">
          {groups
            .find((g) => g.role === role)
            ?.accounts.map((account) => (
              <li key={account.email}>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(account.email);
                    setPassword(demoPassword);
                    setError(null);
                    setInfo(`Identifiants de « ${account.label} » pré-remplis — cliquez sur Se connecter.`);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-md border border-line bg-white px-2 py-1.5 text-left hover:border-petrol hover:bg-petrol-soft"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[11.5px] font-semibold">{account.label}</span>
                    <span className="mono block truncate text-[10px] text-muted">{account.email}</span>
                  </span>
                  <span className="shrink-0 text-[10px] font-semibold text-petrol">Utiliser</span>
                </button>
              </li>
            ))}
        </ul>

        <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted">
          <span>
            Mot de passe : <span className="mono text-ink">{demoPassword}</span>
          </span>
          <span>
            {groups.length} rôles · {groups.reduce((s, g) => s + g.accounts.length, 0)} comptes
          </span>
        </div>
      </div>
    </>
  );
}

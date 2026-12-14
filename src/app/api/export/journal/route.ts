import { getAccountingJournal } from "@/lib/data";
import { fmtDate, num } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const kindParam = url.searchParams.get("kind") ?? "ventes";
  const kind = (["ventes", "achats", "tresorerie"] as const).includes(kindParam as "ventes")
    ? (kindParam as "ventes" | "achats" | "tresorerie")
    : "ventes";
  const format = url.searchParams.get("format") === "logiciel" ? "logiciel" : "csv";
  const journal = await getAccountingJournal(kind);
  const stamp = new Date().toISOString().slice(0, 10);
  const codeJournal = kind === "ventes" ? "VE" : kind === "achats" ? "AC" : "BQ";

  let body: string;
  let contentType: string;
  if (format === "logiciel") {
    const lines = journal.rows.map((r) =>
      [
        codeJournal,
        r.date.replace(/-/g, ""),
        r.compte.split(" ")[0],
        r.libelle.replace(/[;|\r\n]/g, " ").slice(0, 60),
        num(r.debit) ? num(r.debit).toFixed(3).replace(".", ",") : "",
        num(r.credit) ? num(r.credit).toFixed(3).replace(".", ",") : "",
        r.piece,
      ].join(";"),
    );
    body = [
      "Journal;Date;Compte;Libelle;Debit;Credit;Piece",
      ...lines,
      `Total;;;;${journal.rows.reduce((s, r) => s + r.debit, 0).toFixed(3)};${journal.rows.reduce((s, r) => s + r.credit, 0).toFixed(3)};`,
    ].join("\r\n");
    contentType = "text/plain; charset=utf-8";
  } else {
    const escape = (v: string | number) => {
      const s = String(v ?? "");
      return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    body = [
      ["Date", "Piece", "Libelle", "Compte", "Debit", "Credit"].join(";"),
      ...journal.rows.map((r) =>
        [fmtDate(r.date), escape(r.piece), escape(r.libelle), escape(r.compte), num(r.debit).toFixed(3), num(r.credit).toFixed(3)].join(";"),
      ),
      ["TOTAUX", "", "", "", journal.rows.reduce((s, r) => s + r.debit, 0).toFixed(3), journal.rows.reduce((s, r) => s + r.credit, 0).toFixed(3)].join(";"),
    ].join("\r\n");
    contentType = "text/csv; charset=utf-8";
  }

  const filename = `journal-${kind}-${stamp}.${format === "logiciel" ? "txt" : "csv"}`;
  return new Response(`\uFEFF${body}`, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

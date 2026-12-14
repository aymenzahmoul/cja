/* Génération de fichiers CSV / format logiciel comptable (UTF-8 BOM, séparateur ;). */

export type Column<T> = { key: string; label: string; value: (row: T) => string | number | null | undefined };

function escapeCell(value: string | number | null | undefined) {
  const s = String(value ?? "");
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv<T>(rows: T[], columns: Column<T>[]) {
  const lines = [columns.map((c) => escapeCell(c.label)).join(";")];
  for (const row of rows) {
    lines.push(columns.map((c) => escapeCell(c.value(row))).join(";"));
  }
  return `\uFEFF${lines.join("\r\n")}`;
}

export function csvResponse<T>(filename: string, rows: T[], columns: Column<T>[]) {
  return new Response(toCsv(rows, columns), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export function accountingFileResponse(
  filename: string,
  rows: { date: string; piece: string; libelle: string; compte: string; debit: number; credit: number }[],
  format: "csv" | "logiciel",
  codeJournal: string,
) {
  if (format === "logiciel") {
    const lines = rows.map((r) =>
      [
        codeJournal,
        r.date.replace(/-/g, ""),
        r.compte.split(" ")[0],
        r.libelle.replace(/[;|\r\n]/g, " ").slice(0, 60),
        r.debit ? r.debit.toFixed(3).replace(".", ",") : "",
        r.credit ? r.credit.toFixed(3).replace(".", ",") : "",
        r.piece,
      ].join(";"),
    );
    const body = [
      "Journal;Date;Compte;Libelle;Debit;Credit;Piece",
      ...lines,
      `Total;;;;${rows.reduce((s, r) => s + r.debit, 0).toFixed(3)};${rows.reduce((s, r) => s + r.credit, 0).toFixed(3)};`,
    ].join("\r\n");
    return new Response(`\uFEFF${body}`, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}.txt"`,
        "Cache-Control": "no-store",
      },
    });
  }
  return csvResponse(
    `${filename}.csv`,
    rows,
    [
      { key: "date", label: "Date", value: (r) => r.date },
      { key: "piece", label: "Piece", value: (r) => r.piece },
      { key: "libelle", label: "Libelle", value: (r) => r.libelle },
      { key: "compte", label: "Compte", value: (r) => r.compte },
      { key: "debit", label: "Debit", value: (r) => r.debit.toFixed(3) },
      { key: "credit", label: "Credit", value: (r) => r.credit.toFixed(3) },
    ],
  );
}

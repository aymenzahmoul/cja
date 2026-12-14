import { getAccountingJournal } from "@/lib/data";
import { handle, jsonOk } from "@/lib/api/http";
import { serialize } from "@/lib/api/serialize";
import { accountingFileResponse } from "@/lib/api/csv";

export const dynamic = "force-dynamic";

const KINDS = ["ventes", "achats", "tresorerie"] as const;
type Kind = (typeof KINDS)[number];

export async function GET(request: Request) {
  return handle(request, async () => {
    const url = new URL(request.url);
    const kindParam = url.searchParams.get("kind") ?? "ventes";
    const kind: Kind = (KINDS as readonly string[]).includes(kindParam) ? (kindParam as Kind) : "ventes";
    const format = url.searchParams.get("format");
    const journal = await getAccountingJournal(kind);
    const rows = journal.rows.map((r) => ({
      date: r.date,
      piece: r.piece,
      libelle: r.libelle,
      compte: r.compte,
      debit: Number(r.debit),
      credit: Number(r.credit),
    }));

    if (format === "csv" || format === "logiciel") {
      const codeJournal = kind === "ventes" ? "VE" : kind === "achats" ? "AC" : "BQ";
      return accountingFileResponse(`journal-${kind}-${new Date().toISOString().slice(0, 10)}`, rows, format, codeJournal);
    }

    return jsonOk(
      { kind, title: journal.title, columns: journal.columns, rows: serialize(rows) },
      {
        lignes: rows.length,
        totaux: {
          debit: rows.reduce((s, r) => s + r.debit, 0),
          credit: rows.reduce((s, r) => s + r.credit, 0),
        },
        exports: {
          csv: `/api/v1/accounting/journal?kind=${kind}&format=csv`,
          logiciel: `/api/v1/accounting/journal?kind=${kind}&format=logiciel`,
        },
      },
    );
  });
}

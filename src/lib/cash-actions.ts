"use server";

import { db } from "@/db";
import { cashSessions, payments } from "@/db/schema";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { requireUser } from "./auth";
import { canWrite } from "./rbac";
import { num, todayISO } from "./format";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const amountOf = (fd: FormData, k: string) => {
  const v = Number(String(fd.get(k) ?? "0").replace(",", "."));
  return Number.isFinite(v) ? v : 0;
};

export async function openCashSessionAction(fd: FormData) {
  const user = await requireUser();
  if (!canWrite(user.role, "caisse.write")) redirect("/caisse?err=droit");
  const date = str(fd, "date") || todayISO();
  const existing = await db.select().from(cashSessions).where(and(eq(cashSessions.date, date), eq(cashSessions.statut, "ouverte"))).limit(1);
  if (existing.length) redirect("/caisse?err=deja");
  await db.insert(cashSessions).values({
    date,
    userId: user.id,
    fondCaisse: amountOf(fd, "fondCaisse").toFixed(3),
    statut: "ouverte",
    notes: str(fd, "notes") || null,
  });
  revalidatePath("/caisse");
  redirect("/caisse?ok=ouverture");
}

export async function closeCashSessionAction(fd: FormData) {
  const user = await requireUser();
  if (!canWrite(user.role, "caisse.write")) redirect("/caisse?err=droit");
  const id = Number(fd.get("id") ?? 0);
  if (!id) redirect("/caisse?err=session");
  const session = (await db.select().from(cashSessions).where(eq(cashSessions.id, id)).limit(1))[0];
  if (!session) redirect("/caisse?err=session");
  const rows = await db.select().from(payments).where(eq(payments.date, session.date));
  const entrees = rows.filter((p) => p.sens === "encaissement").reduce((s, p) => s + num(p.montant), 0);
  const sorties = rows.filter((p) => p.sens === "decaissement").reduce((s, p) => s + num(p.montant), 0);
  await db
    .update(cashSessions)
    .set({
      statut: "cloturee",
      totalEntrees: entrees.toFixed(3),
      totalSorties: sorties.toFixed(3),
      soldeCompte: (num(session.fondCaisse) + entrees - sorties).toFixed(3),
      closedAt: new Date(),
      notes: session.notes,
    })
    .where(eq(cashSessions.id, id));
  revalidatePath("/caisse");
  redirect("/caisse?ok=cloture");
}

export async function cashMovementAction(fd: FormData) {
  const user = await requireUser();
  if (!canWrite(user.role, "caisse.write")) redirect("/caisse?err=droit");
  const montant = amountOf(fd, "montant");
  if (montant <= 0) redirect("/caisse?err=montant");
  const sens = str(fd, "sens") === "decaissement" ? "decaissement" : "encaissement";
  await db.insert(payments).values({
    date: str(fd, "date") || todayISO(),
    sens,
    mode: str(fd, "mode") || "espece",
    montant: montant.toFixed(3),
    clientId: sens === "encaissement" ? Number(fd.get("clientId") ?? 0) || null : null,
    supplierId: sens === "decaissement" ? Number(fd.get("supplierId") ?? 0) || null : null,
    reference: str(fd, "reference") || (sens === "encaissement" ? "Encaissement caisse" : "Décaissement caisse"),
    notes: str(fd, "notes") || null,
    statut: "encaisse",
  });
  revalidatePath("/caisse");
  revalidatePath("/comptabilite");
  redirect("/caisse?ok=mouvement");
}

#!/usr/bin/env node
/**
 * Création des utilisateurs CJA ERP (rôles + mot de passe).
 * Mot de passe de démonstration : Cja@2026 (à changer en production).
 *   node scripts/seed-users.mjs
 */
import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync } from "node:fs";
import pg from "pg";

let url = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:5432/app_db";
try {
  const env = readFileSync(new URL("../.env", import.meta.url), "utf8");
  const m = env.match(/DATABASE_URL=(.+)/);
  if (m) url = m[1].trim().replace(/^"|"$/g, "");
} catch {}

const PASSWORD = process.env.SEED_PASSWORD ?? "Cja@2026";
const hash = (password) => {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
};

const USERS = [
  ["Direction CJA", "admin@cja.com.tn", "admin", "+216 75 668 326"],
  ["Salma Khemiri", "admin2@cja.com.tn", "admin", "+216 75 668 327"],
  ["Ahmed Ben Salah", "commercial@cja.com.tn", "responsable_commercial", "+216 98 100 210"],
  ["Ines Mabrouk", "commercial2@cja.com.tn", "responsable_commercial", "+216 98 100 211"],
  ["Ridha Khlifi", "magasinier@cja.com.tn", "magasinier", "+216 97 220 114"],
  ["Walid Sassi", "magasinier2@cja.com.tn", "magasinier", "+216 97 220 115"],
  ["Sami Trabelsi", "vendeur@cja.com.tn", "vendeur", "+216 96 330 918"],
  ["Faten Jlassi", "vendeur2@cja.com.tn", "vendeur", "+216 96 330 919"],
  ["Nadia Bouzid", "caisse@cja.com.tn", "caissier", "+216 95 440 552"],
  ["Hatem Ayari", "caisse2@cja.com.tn", "caissier", "+216 95 440 553"],
  ["Lotfi Gargouri", "comptable@cja.com.tn", "comptable", "+216 94 550 730"],
  ["Amel Baccouche", "comptable2@cja.com.tn", "comptable", "+216 94 550 731"],
  ["Mounir Ferchichi", "achats@cja.com.tn", "responsable_achats", "+216 93 660 128"],
  ["Karim Louati", "achats2@cja.com.tn", "responsable_achats", "+216 93 660 129"],
];

const client = new pg.Client({ connectionString: url });
await client.connect();
for (const [nom, email, role, telephone] of USERS) {
  const initials = nom.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  await client.query(
    `insert into users (nom, email, password_hash, role, telephone, initials, actif)
     values ($1, $2, $3, $4, $5, $6, true)
     on conflict (email) do update set nom = excluded.nom, role = excluded.role, initials = excluded.initials, actif = true`,
    [nom, email, hash(PASSWORD), role, telephone, initials],
  ).catch(async (error) => {
    if (String(error.message).includes("no unique or exclusion constraint")) {
      const exists = await client.query("select id from users where email = $1", [email]);
      if (exists.rowCount === 0) {
        await client.query(
          `insert into users (nom, email, password_hash, role, telephone, initials, actif) values ($1,$2,$3,$4,$5,$6,true)`,
          [nom, email, hash(PASSWORD), role, telephone, initials],
        );
      }
      return;
    }
    throw error;
  });
}
await client.query(`create unique index if not exists users_email_uidx on users (lower(email))`).catch(() => {});
const { rows } = await client.query("select role, count(*)::int n from users group by role order by role");
console.table(rows);
console.log(`✅ ${USERS.length} utilisateurs prêts — mot de passe : ${PASSWORD}`);
await client.end();

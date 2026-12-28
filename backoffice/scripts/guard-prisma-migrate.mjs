#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const args = new Set(process.argv.slice(2));
const allowLocal = args.has("--allow-local");
const dryRun = args.has("--dry-run");

function block(message, details = []) {
  console.error("❌ Prisma migrate bloqué (backoffice).");
  console.error(message);
  for (const line of details) console.error(`- ${line}`);
  console.error("");
  console.error("Règle: Fastify (Tarteel principal) est l'unique propriétaire des migrations Prisma.");
  console.error("Backoffice autorisé: `npm run prisma:generate` uniquement.");
  process.exit(1);
}

if (!allowLocal) {
  block("Les migrations Prisma ne doivent pas être lancées depuis le backoffice.", [
    "Utilise le backend Fastify principal pour créer/appliquer les migrations.",
    "Pour le backoffice, utilise uniquement: npm run prisma:generate",
    "Mode local exceptionnel (DB jetable uniquement): npm run prisma:migrate:local-only",
  ]);
}

const optIn = process.env.ALLOW_BACKOFFICE_MIGRATE_DEV;
if (optIn !== "1") {
  block("Opt-in manquant pour le mode local.", [
    "Variable requise: ALLOW_BACKOFFICE_MIGRATE_DEV=1",
    "Aucune migration ne sera lancée sans opt-in explicite.",
  ]);
}

const rawUrl = process.env.DATABASE_URL;
if (!rawUrl || rawUrl.trim() === "") {
  block("DATABASE_URL manquante.", [
    "Fournis une DATABASE_URL locale valide dans l'environnement.",
    "Cible autorisée uniquement: localhost ou 127.0.0.1.",
  ]);
}

let parsed;
try {
  parsed = new URL(rawUrl);
} catch {
  block("DATABASE_URL invalide.", [
    "L'URL n'a pas pu être analysée.",
    "Cible autorisée uniquement: localhost ou 127.0.0.1.",
  ]);
}

const protocol = parsed.protocol.toLowerCase();
const host = parsed.hostname.toLowerCase();
const allowedHosts = new Set(["localhost", "127.0.0.1"]);
const allowedProtocols = new Set(["postgresql:", "postgres:"]);

if (!allowedProtocols.has(protocol)) {
  block("Protocole DATABASE_URL non autorisé pour ce mode.", [
    `Protocole détecté: ${protocol || "(vide)"}`,
    "Protocoles attendus: postgresql: ou postgres:",
  ]);
}

if (!allowedHosts.has(host)) {
  block("Cible DB non locale refusée.", [
    `Hôte détecté: ${host || "(vide)"}`,
    "Hôtes autorisés uniquement: localhost, 127.0.0.1",
    "Les connexions staging/production sont interdites pour cette commande.",
  ]);
}

const dbName = parsed.pathname.replace(/^\//, "");
if (!dbName) {
  block("Nom de base manquant dans DATABASE_URL.", [
    "Une base locale explicite est requise.",
  ]);
}

console.log("✅ Garde-fou Prisma: contrôles OK pour mode local-only.");
console.log(`- Hôte autorisé détecté: ${host}`);
console.log(`- Base détectée: ${dbName}`);
console.log("- Aucune URL complète affichée.");

if (dryRun) {
  console.log("Dry-run: décision validée, aucune migration Prisma lancée.");
  process.exit(0);
}

console.log("Lancement de `prisma migrate dev` (mode local-only explicitement autorisé)...");
const result = spawnSync("npx", ["prisma", "migrate", "dev"], {
  stdio: "inherit",
  env: process.env,
  shell: false,
});

if (result.error) {
  console.error("❌ Échec de lancement de prisma migrate dev.");
  process.exit(1);
}
process.exit(result.status ?? 1);

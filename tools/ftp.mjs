// Strumenti FTP per l'hosting Altervista di hanktheprank.
//
//   node tools/ftp.mjs check                     -> prova il login e mostra cosa c'è sul server
//   node tools/ftp.mjs backup [cartella]         -> scarica TUTTO il server sul PC (default: ../hanktheprank-backup-wordpress-AAAA-MM-GG)
//   node tools/ftp.mjs remove-wordpress <backup> --yes
//                                                -> cancella i file di WordPress dal server (solo dopo un backup completo)
//   node tools/ftp.mjs deploy                    -> carica a mano la cartella site/ (di solito lo fa GitHub a ogni push)
//
// La password si legge da .deploy.env (FTP_PASSWORD=...), escluso da git, oppure dalla variabile d'ambiente FTP_PASSWORD.

import { Client } from "basic-ftp";
import fs from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOST = "ftp.hanktheprank.altervista.org";
const USER = "hanktheprank";

// File e cartelle di WordPress che vengono rimossi. Tutto il resto resta sul server.
const WP_ITEMS = new Set([
  "wp-admin", "wp-content", "wp-includes", "index.php", ".htaccess", "xmlrpc.php",
  "license.txt", "licenza.html", "readme.html", "wp-activate.php", "wp-blog-header.php",
  "wp-comments-post.php", "wp-config.php", "wp-config-sample.php", "wp-cron.php", "wp-links-opml.php",
  "wp-load.php", "wp-login.php", "wp-mail.php", "wp-settings.php", "wp-signup.php", "wp-trackback.php",
]);

function password() {
  if (process.env.FTP_PASSWORD) return process.env.FTP_PASSWORD;
  const f = path.join(ROOT, ".deploy.env");
  if (existsSync(f)) {
    const m = readFileSync(f, "utf8").match(/^FTP_PASSWORD=(.*)$/m);
    if (m && m[1].trim()) return m[1].trim();
  }
  console.error("✗ Password mancante: scrivila in .deploy.env dopo FTP_PASSWORD=");
  process.exit(1);
}

async function connect() {
  const client = new Client(60_000);
  try {
    await client.access({ host: HOST, user: USER, password: password(), secure: false });
  } catch (e) {
    console.error(`✗ Login FTP fallito: ${e.message}`);
    process.exit(1);
  }
  return client;
}

const isDir = (e) => e.isDirectory;
const fmt = (n) => n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`;

async function walk(client, dir, out = []) {
  for (const e of await client.list(dir)) {
    if (e.name === "." || e.name === "..") continue;
    const p = path.posix.join(dir, e.name);
    if (isDir(e)) { out.push({ path: p, dir: true }); await walk(client, p, out); }
    else if (e.isFile) out.push({ path: p, size: e.size });
  }
  return out;
}

async function check() {
  const client = await connect();
  console.log(`✓ Login riuscito su ${HOST} come ${USER}\n`);
  const list = (await client.list("/")).filter((e) => e.name !== "." && e.name !== "..");
  for (const e of list) console.log(`  ${isDir(e) ? "[cartella]" : "          "} ${e.name}${isDir(e) ? "" : `  (${fmt(e.size)})`}`);
  const wp = list.filter((e) => WP_ITEMS.has(e.name)).length;
  const ours = list.some((e) => e.name === "index.html") && list.some((e) => e.name === "assets");
  console.log(`\n${wp ? `WordPress presente (${wp} elementi riconosciuti).` : "Nessun file di WordPress trovato."}${ours ? " Il nuovo sito è già caricato." : ""}`);
  client.close();
}

async function backup(dest) {
  const today = new Date().toISOString().slice(0, 10);
  dest = path.resolve(dest || path.join(ROOT, "..", `hanktheprank-backup-wordpress-${today}`));
  if (dest.startsWith(ROOT + path.sep)) { console.error("✗ Il backup non va dentro il progetto (finirebbe su git)."); process.exit(1); }
  let client = await connect();
  console.log(`Elenco i file sul server…`);
  const items = await walk(client, "/");
  const files = items.filter((i) => !i.dir);
  const total = files.reduce((s, f) => s + f.size, 0);
  console.log(`${files.length} file, ${fmt(total)} → ${dest}`);
  let done = 0, skipped = 0;
  for (const f of files) {
    const local = path.join(dest, ...f.path.split("/").filter(Boolean));
    if (existsSync(local) && (await fs.stat(local)).size === f.size) { skipped++; done++; continue; } // ripresa
    await fs.mkdir(path.dirname(local), { recursive: true });
    for (let attempt = 1; ; attempt++) {
      try { await client.downloadTo(local, f.path); break; }
      catch (e) {
        if (attempt >= 3) throw e;
        console.warn(`  ! riprovo ${f.path}: ${e.message}`);
        client.close(); client = await connect();
      }
    }
    if (++done % 200 === 0) console.log(`  ${done}/${files.length}`);
  }
  for (const d of items.filter((i) => i.dir)) await fs.mkdir(path.join(dest, ...d.path.split("/").filter(Boolean)), { recursive: true });
  client.close();
  // verifica: ogni file deve esistere con la stessa dimensione
  const bad = [];
  for (const f of files) {
    const local = path.join(dest, ...f.path.split("/").filter(Boolean));
    if (!existsSync(local) || (await fs.stat(local)).size !== f.size) bad.push(f.path);
  }
  if (bad.length) { console.error(`✗ ${bad.length} file non corrispondono, ad es. ${bad.slice(0, 5).join(", ")}. Rilancia il backup.`); process.exit(1); }
  await fs.writeFile(path.join(dest, ".backup-completo.json"), JSON.stringify({ host: HOST, date: new Date().toISOString(), files: files.length, bytes: total }, null, 2));
  console.log(`✓ Backup completo e verificato: ${files.length} file (${fmt(total)})${skipped ? `, ${skipped} già presenti` : ""}\n  ${dest}`);
}

async function removeWordpress(backupDir, yes) {
  const marker = backupDir && path.join(path.resolve(backupDir), ".backup-completo.json");
  if (!marker || !existsSync(marker)) { console.error("✗ Indica la cartella di un backup completo (creata con il comando backup)."); process.exit(1); }
  const client = await connect();
  const list = (await client.list("/")).filter((e) => WP_ITEMS.has(e.name));
  if (!list.length) { console.log("Nessun file di WordPress da rimuovere."); client.close(); return; }
  console.log("Da rimuovere:\n" + list.map((e) => `  ${e.name}${isDir(e) ? "/" : ""}`).join("\n"));
  if (!yes) { console.log("\n(prova: aggiungi --yes per cancellare davvero)"); client.close(); return; }
  for (const e of list) {
    const p = "/" + e.name;
    if (isDir(e)) await client.removeDir(p); else await client.remove(p);
    console.log(`  ✓ rimosso ${e.name}`);
  }
  client.close();
  console.log("✓ WordPress rimosso.");
}

async function deploy() {
  const site = path.join(ROOT, "site");
  const client = await connect();
  console.log("Carico site/ sul server…");
  await client.uploadFromDir(site, "/");
  client.close();
  console.log("✓ Sito caricato.");
}

const [cmd, ...args] = process.argv.slice(2);
const run = { check: () => check(), backup: () => backup(args[0]), "remove-wordpress": () => removeWordpress(args.find((a) => !a.startsWith("--")), args.includes("--yes")), deploy: () => deploy() }[cmd];
if (!run) { console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(2, 9).map((l) => l.slice(3)).join("\n")); process.exit(1); }
await run();

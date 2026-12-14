// Build the static Hanktheprank site from data/site.json.
//
//   node tools/build.mjs            -> download missing assets + generate site/
//   node tools/build.mjs --offline  -> generate only (skip downloads)
//
// Pages keep the old WordPress URLs (/<slug>/), each written as <slug>/index.html.
// Links point to ".../index.html" explicitly so the site also works when opened from disk.

import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "site");
const OFFLINE = process.argv.includes("--offline");
const data = JSON.parse(await fs.readFile(path.join(ROOT, "data", "site.json"), "utf8"));

const FONT_BASE = "https://hanktheprank.altervista.org/wp-content/uploads/";
const FONTS = [
  "2024/09/Sk-Modernist-Regular.otf",
  "2024/09/Sk-Modernist-Bold.otf",
  "2024/09/Sk-Modernist-Mono.otf",
];

// ---------- assets ----------
const assetMap = new Map(); // remote url -> local path relative to site/
function localImg(url) {
  if (!url) return null;
  if (!assetMap.has(url)) {
    const name = decodeURIComponent(url.split("/").pop()).replace(/[^\w.-]+/g, "-");
    assetMap.set(url, `assets/img/${name}`);
  }
  return assetMap.get(url);
}

async function download(url, dest) {
  const abs = path.join(OUT, dest);
  if (existsSync(abs)) return "skip";
  if (OFFLINE) return "missing";
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (site rebuild)" } });
  if (!res.ok) { console.warn(`  ! ${res.status} ${url}`); return "fail"; }
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, Buffer.from(await res.arrayBuffer()));
  return "ok";
}

// ---------- helpers ----------
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tidy = (s) => s.replace(/\s+([,.;:!?])/g, "$1").replace(/\s{2,}/g, " ").trim();
const P = data.projects;

function rel(depth, target) { return "../".repeat(depth) + target; }
function pageHref(depth, slug) { return rel(depth, slug ? `${slug}/index.html` : "index.html"); }

const ICONS = {
  LinkedIn: '<svg viewBox="0 0 448 512" aria-hidden="true"><path d="M100.3 448H7.4V148.9h92.9zM53.8 108.1C24.1 108.1 0 83.5 0 53.8a53.8 53.8 0 0 1 107.6 0c0 29.7-24.1 54.3-53.8 54.3zM447.9 448h-92.7V302.4c0-34.7-.7-79.2-48.3-79.2-48.3 0-55.7 37.7-55.7 76.7V448h-92.8V148.9h89.1v40.8h1.3c12.4-23.5 42.7-48.3 87.9-48.3 94 0 111.3 61.9 111.3 142.3V448z"/></svg>',
  Instagram: '<svg viewBox="0 0 448 512" aria-hidden="true"><path d="M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z"/></svg>',
  YouTube: '<svg viewBox="0 0 576 512" aria-hidden="true"><path d="M549.7 124.1c-6.3-23.7-24.8-42.3-48.3-48.6C458.8 64 288 64 288 64S117.2 64 74.6 75.5c-23.5 6.3-42 24.9-48.3 48.6C14.9 167 14.9 256.4 14.9 256.4s0 89.4 11.4 132.3c6.3 23.6 24.8 41.5 48.3 47.8C117.2 448 288 448 288 448s170.8 0 213.4-11.5c23.5-6.3 42-24.2 48.3-47.8 11.4-42.9 11.4-132.3 11.4-132.3s0-89.4-11.4-132.3zM232.2 337.6V175.2l142.7 81.2-142.7 81.2z"/></svg>',
};
const PLAY = '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="none" stroke="currentColor" stroke-width="3"/><path d="M32 25l24 15-24 15z" fill="currentColor"/></svg>';

// ---------- layout ----------
function layout({ depth, title, description, body, active }) {
  const nav = [["", "HOME", "home"], ["about", "ABOUT", "about"], ["contacts", "CONTACT", "contact"]]
    .map(([slug, label, key]) => `<a href="${pageHref(depth, slug)}"${active === key ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<link rel="icon" href="${rel(depth, localImg(data.logo))}">
<link rel="stylesheet" href="${rel(depth, "assets/css/style.css")}">
</head>
<body>
<a class="skip" href="#content">Vai al contenuto</a>
<header class="site-header">
  <div class="site-header__inner">
    <a class="logo" href="${pageHref(depth, "")}" aria-label="${esc(data.name)} — home"><img src="${rel(depth, localImg(data.logo))}" alt="${esc(data.name)}" width="553" height="612"></a>
    <button class="menu-toggle" aria-expanded="false" aria-controls="main-nav" aria-label="Apri menu"><span></span><span></span><span></span></button>
    <nav id="main-nav" class="main-nav" aria-label="Menu principale">${nav}</nav>
  </div>
</header>
<main id="content">
${body}
</main>
<div class="lightbox" hidden role="dialog" aria-modal="true" aria-label="Video">
  <button class="lightbox__close" aria-label="Chiudi">&times;</button>
  <div class="lightbox__frame"></div>
</div>
<script src="${rel(depth, "assets/js/main.js")}" defer></script>
</body>
</html>
`;
}

function card(depth, slug, cats = []) {
  const p = P[slug];
  return `<a class="card" href="${pageHref(depth, slug)}" data-cats="${cats.join(" ")}">
      <img src="${rel(depth, localImg(p.thumb))}" alt="${esc(p.title)}" width="960" height="960" loading="lazy">
      <span class="card__title">${esc(p.title)}</span>
    </a>`;
}

function ytEmbed(id) {
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1&playsinline=1`;
}

function videoBlock(id, poster, depth, title) {
  return `<button class="video" data-yt="${id}" aria-label="Riproduci video: ${esc(title)}">
      <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" onerror="this.src='${rel(depth, localImg(poster))}'">
      <span class="video__play">${PLAY}</span>
    </button>`;
}

function gallery(depth, p) {
  const slides = p.gallery.map((g) => {
    const img = `<img src="${rel(depth, localImg(g.image))}" alt="" loading="lazy">`;
    if (g.yt) return `<button class="slide" data-yt="${g.yt}" aria-label="Riproduci video">${img}<span class="video__play">${PLAY}</span></button>`;
    if (g.video) return `<a class="slide" href="${esc(g.video)}" target="_blank" rel="noopener" aria-label="Apri video">${img}<span class="video__play">${PLAY}</span></a>`;
    return `<button class="slide" data-img="${rel(depth, localImg(g.image))}" aria-label="Ingrandisci immagine">${img}</button>`;
  }).join("\n      ");
  return `<section class="carousel" aria-label="Galleria">
    <button class="carousel__btn carousel__btn--prev" aria-label="Precedente">&#8249;</button>
    <div class="carousel__track">
      ${slides}
    </div>
    <button class="carousel__btn carousel__btn--next" aria-label="Successivo">&#8250;</button>
  </section>`;
}

// ---------- pages ----------
function homePage() {
  const depth = 0;
  const filters = [`<button class="filter is-active" data-filter="all" aria-pressed="true">All</button>`]
    .concat(data.filters.map((f) => `<button class="filter" data-filter="${f.key}" aria-pressed="false">${esc(f.label)}</button>`)).join("");
  const cards = data.home.map((h) => card(depth, h.slug, h.cats)).join("\n    ");
  return layout({
    depth, active: "home",
    title: `PERSONAL WORKS - ${data.name}`,
    description: `${data.name} — portfolio di videomaking, motion graphic e illustrazione di ${data.owner}.`,
    body: `<h1 class="sr-only">Personal works</h1>
  <div class="filters" role="group" aria-label="Filtra i lavori">${filters}</div>
  <div class="grid" id="works">
    ${cards}
  </div>`,
  });
}

function projectPage(slug) {
  const depth = 1;
  const p = P[slug];
  const tags = p.tags.map((t) => `<li>${esc(t)}</li>`).join("");
  const desc = p.desc.map((d) => `<p>${esc(tidy(d))}</p>`).join("\n      ");
  let media = "";
  if (p.gallery.length) media = gallery(depth, p);
  else if (p.videos.length) media = `<section class="videos">${p.videos.map((v) => videoBlock(v, p.cover, depth, p.title)).join("")}</section>`;
  const children = p.children.length
    ? `<div class="grid grid--center">${p.children.map((c) => card(depth, c)).join("\n    ")}</div>` : "";
  return layout({
    depth,
    title: `${p.title} - ${data.name}`,
    description: p.desc[0] ? tidy(p.desc[0]).slice(0, 155) : `${p.title} — ${data.name}`,
    body: `<article class="project">
    <div class="project__head">
      <img class="project__cover" src="${rel(depth, localImg(p.cover))}" alt="${esc(p.title)}" width="960" height="960">
      <h1 class="project__title">${esc(p.title)}${p.subtitle ? `<span>${esc(p.subtitle)}</span>` : ""}</h1>
      <div class="project__desc">
      ${desc}
      </div>
      ${tags ? `<ul class="project__tags">${tags}</ul>` : ""}
    </div>
    ${media}
    ${children}
  </article>`,
  });
}

function aboutPage() {
  const depth = 1;
  const a = data.about;
  return layout({
    depth, active: "about",
    title: `ABOUT - ${data.name}`,
    description: tidy(a.paragraphs[0]).slice(0, 155),
    body: `<section class="about">
    <img class="about__photo" src="${rel(depth, localImg(a.image))}" alt="${esc(data.owner)}">
    <div class="about__text">
      <h1>${esc(a.title)}</h1>
      ${a.paragraphs.map((t) => `<p>${esc(tidy(t))}</p>`).join("\n      ")}
    </div>
  </section>`,
  });
}

function contactPage() {
  const depth = 1;
  const c = data.contact;
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/></svg>';
  const socials = data.socials.map((s) => `<li><a class="channel" href="${esc(s.url)}" target="_blank" rel="noopener">
            <span class="channel__icon">${ICONS[s.name]}</span><span class="channel__label">${esc(s.name)}</span>${ARROW}</a></li>`).join("\n          ");
  return layout({
    depth, active: "contact",
    title: `CONTACT - ${data.name}`,
    description: `Contatta ${data.name}: ${data.email} · ${data.phone}`,
    body: `<section class="contact">
    <header class="contact__intro">
      <p class="eyebrow">Disponibile per nuovi progetti</p>
      <h1>${esc(c.title)}</h1>
      <p class="contact__lead">${esc(c.intro)}</p>
    </header>

    <form id="contact-form" class="contact-form" name="contatti" method="post" data-netlify="true" netlify-honeypot="bot-field" data-email="${esc(data.email)}" novalidate>
        <input type="hidden" name="subject" value="Nuovo messaggio dal sito Hanktheprank (%{submissionId})">
        <div class="field">
          <label for="f-name">Nome</label>
          <input id="f-name" name="name" required autocomplete="name" placeholder="Come ti chiami?">
          <p class="field__error" id="f-name-err"></p>
        </div>
        <div class="field">
          <label for="f-email">Email</label>
          <input id="f-email" name="email" type="email" required autocomplete="email" placeholder="nome@esempio.com">
          <p class="field__error" id="f-email-err"></p>
        </div>
        <div class="field field--full">
          <label for="f-msg">Messaggio</label>
          <textarea id="f-msg" name="message" rows="5" required maxlength="2000" placeholder="Di cosa hai bisogno? Tempi, budget, idee…"></textarea>
          <p class="field__error" id="f-msg-err"></p>
        </div>
        <input class="hp" type="text" name="bot-field" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="contact-form__foot">
          <button type="submit" class="btn btn--solid"><span class="btn__label">Invia messaggio</span>${ARROW}</button>
          <p class="form-note" role="status" aria-live="polite"></p>
        </div>
      </form>

    <div class="phone" aria-hidden="true">
          <img src="${rel(depth, localImg(c.image))}" alt="" width="768" height="1426">
          <div class="phone__screen">
            <span class="phone__status"><span>HTP</span><span>▮▮▮▯</span></span>
            <span class="phone__title">Nuovo SMS</span>
            <span class="phone__text">Scrivi il tuo messaggio…</span>
          </div>
    </div>

    <nav class="channels" aria-label="Altri contatti">
      <p class="eyebrow">Oppure scrivimi direttamente</p>
      <ul>
          <li><a class="channel" href="mailto:${esc(data.email)}">
            <span class="channel__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3z M3 6l9 7 9-7" fill="none" stroke="currentColor" stroke-width="2"/></svg></span><span class="channel__label">${esc(data.email)}</span>${ARROW}</a>
            <button type="button" class="copy" data-copy="${esc(data.email)}">Copia</button></li>
          <li><a class="channel" href="tel:${esc(data.phoneHref)}">
            <span class="channel__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h10v20H7z M10 18h4" fill="none" stroke="currentColor" stroke-width="2"/></svg></span><span class="channel__label">${esc(data.phone)}</span>${ARROW}</a></li>
          ${socials}
      </ul>
    </nav>
  </section>`,
  });
}

function framePage() {
  const depth = 1;
  const imgs = data.frame.images.map((u) => `<button class="photo" data-img="${rel(depth, localImg(u))}" aria-label="Ingrandisci foto"><img src="${rel(depth, localImg(u))}" alt="" loading="lazy"></button>`).join("\n    ");
  return layout({
    depth,
    title: `Frame - ${data.name}`,
    description: `Frame — fotografie di ${data.owner}.`,
    body: `<h1 class="page-title">${esc(data.frame.title)}</h1>
  <div class="masonry">
    ${imgs}
  </div>`,
  });
}

// ---------- write ----------
async function write(rp, html) {
  const abs = path.join(OUT, rp);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, html);
}

const outputs = [["index.html", homePage()], ["about/index.html", aboutPage()], ["contacts/index.html", contactPage()], ["frame/index.html", framePage()]];
for (const slug of Object.keys(P)) outputs.push([`${slug}/index.html`, projectPage(slug)]);
// SEO: indirizzo canonico di ogni pagina (siteUrl in data/site.json)
const SITE = data.siteUrl.replace(/\/$/, "");
const pageUrl = (rp) => `${SITE}/${rp.replace(/index\.html$/, "")}`;
for (const [rp, html] of outputs) {
  const url = pageUrl(rp);
  await write(rp, html.replace("</head>", `<link rel="canonical" href="${url}">\n<meta property="og:url" content="${url}">\n</head>`));
}
console.log(`✓ ${outputs.length} pagine generate in site/`);

// sitemap, robots, redirect dai vecchi indirizzi WordPress, pagina 404
await write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${outputs.map(([rp]) => `  <url><loc>${pageUrl(rp)}</loc></url>`).join("\n")}
</urlset>
`);
await write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
await write("_redirects", `# Vecchi indirizzi del sito WordPress che nel sito nuovo non esistono (301 = spostato definitivamente)
${data.redirects.map(([from, to]) => `${from.padEnd(42)} ${to.padEnd(24)} 301`).join("\n")}
`);
await write("404.html", `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pagina non trovata - ${esc(data.name)}</title>
<meta name="robots" content="noindex">
<link rel="icon" href="/${localImg(data.logo)}">
<link rel="stylesheet" href="/assets/css/style.css">
</head>
<body>
<main id="content" class="notfound">
  <a class="logo" href="/" aria-label="${esc(data.name)} — home"><img src="/${localImg(data.logo)}" alt="${esc(data.name)}" width="553" height="612"></a>
  <h1>404</h1>
  <p>Questa pagina non esiste o è stata spostata.</p>
  <a class="btn btn--solid" href="/">Torna ai lavori</a>
</main>
</body>
</html>
`);

// assets (after pages, so assetMap is complete)
const jobs = [...assetMap.entries()].map(([u, d]) => [u, d]);
for (const f of FONTS) jobs.push([FONT_BASE + f, `assets/fonts/${f.split("/").pop()}`]);
const stats = { ok: 0, skip: 0, fail: 0, missing: 0 };
const queue = [...jobs];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) { const [u, d] = queue.shift(); stats[await download(u, d)]++; }
}));
console.log(`✓ asset: ${stats.ok} scaricati, ${stats.skip} già presenti, ${stats.fail} falliti${stats.missing ? `, ${stats.missing} mancanti (offline)` : ""}`);

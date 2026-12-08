#!/usr/bin/env node
// Génère README.md, CHANGELOG.md et les images SVG (style GitHub Changelog) à partir de changelog.yml
// + des derniers articles Medium (flux RSS). Usage : node scripts/changelog.mjs
// FEED_FILE=chemin.json → utilise un fichier local au lieu du flux (tests hors ligne).
import fs from "node:fs/promises";
import path from "node:path";
import YAML from "yaml";

const ROOT = process.cwd();
const ASSETS = "assets/changelog";
const CACHE = ".github/medium-cache.json";
const REPO = "seydinalimamoulayeyade/seydinalimamoulayeyade";
const cfg = YAML.parse(await fs.readFile(path.join(ROOT, "changelog.yml"), "utf8"));

// ---------- Thèmes & typographie ----------
const SANS = `'Mona Sans','Hubot Sans',-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif`;
const MONO = `'Monaspace Neon',ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace`;
const THEMES = {
  dark: { fg: "#f0f6fc", muted: "#9198a1", pillBg: "#262c36", pillFg: "#b7bdc8", line: "#3d444d", chipBg: "#151b23" },
  light: { fg: "#1f2328", muted: "#59636e", pillBg: "#eff2f5", pillFg: "#59636e", line: "#d1d9e0", chipBg: "#f6f8fa" },
};
const ACCENT = "#1D9E75";
const TYPES = {
  release: { label: "RELEASE", color: "#3fb950" },
  improvement: { label: "IMPROVEMENT", color: "#4493f8" },
  announcement: { label: "ANNOUNCEMENT", color: "#ab7df8" },
  article: { label: "ARTICLE", color: "#f0883e" },
  upcoming: { label: "COMING SOON", color: ACCENT },
};
const W = 880;
const MONTHS = ["JANV", "FÉVR", "MARS", "AVR", "MAI", "JUIN", "JUIL", "AOÛT", "SEPT", "OCT", "NOV", "DÉC"];
const MONTHS_FULL = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const monoW = (s, size, ls = 0) => [...s].length * (size * 0.6 + ls);
const sansW = (s, size) => [...s].reduce((w, c) => w + size * (/[A-ZÀ-Ý0-9%]/.test(c) ? 0.66 : /[ .,:'’il|]/.test(c) ? 0.3 : 0.56), 0);
const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
const svg = (w, h, body, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${extra}>${body}</svg>\n`;

// ---------- Icônes (16×16) ----------
const ICONS = {
  globe: (c) => `<circle cx="8" cy="8" r="6.2" fill="none" stroke="${c}" stroke-width="1.4"/><ellipse cx="8" cy="8" rx="2.6" ry="6.2" fill="none" stroke="${c}" stroke-width="1.2"/><path d="M2 8h12" stroke="${c}" stroke-width="1.2"/>`,
  release: (c) => `<path d="M8 1.5 9.6 6.4 14.5 8 9.6 9.6 8 14.5 6.4 9.6 1.5 8 6.4 6.4Z" fill="${c}"/>`,
  improvement: (c) => `<rect x="3" y="1.8" width="10" height="12.4" rx="1.6" fill="none" stroke="${c}" stroke-width="1.4"/><path d="M8 5.2v5.2M5.4 7.8h5.2" stroke="${c}" stroke-width="1.4"/>`,
  announcement: (c) => `<path d="M2.5 6.2h2.6l6.4-3.4v10.4l-6.4-3.4H2.5Z" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/><path d="M5.4 9.8l1 3.6" stroke="${c}" stroke-width="1.4"/>`,
  article: (c) => `<path d="M10.8 2.4l2.8 2.8-7.6 7.6-3.4.6.6-3.4Z" fill="none" stroke="${c}" stroke-width="1.4" stroke-linejoin="round"/>`,
};
const icon = (name, color, x, y) => `<g transform="translate(${x} ${y})">${ICONS[name](color)}</g>`;

// ---------- Composants SVG ----------
function hero() {
  const p = cfg.profile;
  const t = THEMES.dark;
  const H = 360;
  const AMBER = "#d29922", GREEN = "#3fb950";
  const grid = `<pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#ffffff" stroke-opacity="0.06"/></pattern>`;
  const glow = `<radialGradient id="r" cx="0.12" cy="0" r="0.75"><stop offset="0" stop-color="${ACCENT}" stop-opacity="0.22"/><stop offset="1" stop-color="${ACCENT}" stop-opacity="0"/></radialGradient>`;
  const fade = `<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#010409" stop-opacity="0"/><stop offset="1" stop-color="#010409" stop-opacity="0.9"/></linearGradient>`;
  // Titre « tapé » puis curseur clignotant
  const type = `<clipPath id="tp"><rect x="0" y="60" height="90" width="0"><animate attributeName="width" from="0" to="${W}" begin="0.3s" dur="1.6s" fill="freeze" calcMode="spline" keySplines="0.4 0 0.2 1" keyTimes="0;1"/></rect></clipPath>`;

  // ---- Pipeline de carrière façon GitHub Actions ----
  const jobs = cfg.pipeline?.jobs || [];
  const n = jobs.length, gap = 18, x0 = 40, bw = (W - 80 - gap * (n - 1)) / n, by = 232, bh = 66;
  const done = jobs.filter((j) => j.status === "success").length;
  const running = jobs.filter((j) => j.status === "running").length;
  const queued = n - done - running;
  const statusIcon = (s, cx, cy) => {
    if (s === "success")
      return `<circle cx="${cx}" cy="${cy}" r="7" fill="${GREEN}"/><path d="M${cx - 3.2} ${cy}l2.2 2.2 4-4.4" fill="none" stroke="#010409" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (s === "running")
      return `<circle cx="${cx}" cy="${cy}" r="6" fill="none" stroke="${AMBER}" stroke-opacity="0.3" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="6" fill="none" stroke="${AMBER}" stroke-width="2" stroke-linecap="round" stroke-dasharray="12 26"><animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="1s" repeatCount="indefinite"/></circle>`;
    return `<circle cx="${cx}" cy="${cy}" r="6" fill="none" stroke="${t.muted}" stroke-width="1.6" stroke-dasharray="2.4 2.4"/>`;
  };
  let pipe = "";
  jobs.forEach((j, i) => {
    const x = x0 + i * (bw + gap);
    const border = j.status === "running" ? AMBER : "#30363d";
    // connecteur vers le job suivant
    if (i < n - 1) {
      const cx1 = x + bw, cx2 = x + bw + gap, cy = by + bh / 2;
      const next = jobs[i + 1].status;
      const live = next === "running";
      pipe += `<path d="M${cx1} ${cy}H${cx2}" stroke="${live ? AMBER : next === "queued" ? "#30363d" : "#3d444d"}" stroke-width="1.5" ${live ? `stroke-dasharray="3 3"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="0.8s" repeatCount="indefinite"/></path>` : "/>"}`;
      pipe += `<circle cx="${cx1}" cy="${cy}" r="2.5" fill="${border}"/>`;
    }
    pipe += `<rect x="${x + 0.5}" y="${by + 0.5}" width="${bw - 1}" height="${bh - 1}" rx="7" fill="#0d1117" stroke="${border}"${j.status === "queued" ? ' stroke-dasharray="4 3"' : ""}/>`;
    pipe += statusIcon(j.status, x + 17, by + 19);
    pipe += `<text x="${x + 31}" y="${by + 23}" font-family="${MONO}" font-size="11.5" font-weight="700" fill="${j.status === "queued" ? t.muted : t.fg}">${esc(j.id)}</text>`;
    pipe += `<text x="${x + 12}" y="${by + 43}" font-family="${SANS}" font-size="11.5" fill="${j.status === "queued" ? t.muted : "#c9d1d9"}">${esc(j.label)}</text>`;
    pipe += `<text x="${x + 12}" y="${by + 57}" font-family="${MONO}" font-size="9" letter-spacing="0.6" fill="${j.status === "running" ? AMBER : t.muted}">${esc(j.when)}</text>`;
  });
  const pipeHead = `<text x="40" y="214" font-family="${MONO}" font-size="10.5" letter-spacing="1" fill="${t.muted}"><tspan fill="${t.fg}" font-weight="700">▸ ${esc(cfg.pipeline?.file || "career.yml")}</tspan>   ON: PUSH · BRANCH: MAIN</text>
<text x="${W - 40}" y="214" text-anchor="end" font-family="${MONO}" font-size="10.5" letter-spacing="1" fill="${t.muted}"><tspan fill="${GREEN}">✓ ${done} SUCCESS</tspan>  ·  <tspan fill="${AMBER}">● ${running} RUNNING</tspan>  ·  ${queued} QUEUED</text>`;

  const right = `${p.location}  |  ${p.badge || p.headline}`.toUpperCase();
  const body = `<defs>${grid}${glow}${fade}${type}<clipPath id="c"><rect width="${W}" height="${H}" rx="12"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="#010409"/><rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#r)"/><rect y="${H / 2}" width="${W}" height="${H / 2}" fill="url(#f)"/></g>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="11.5" fill="none" stroke="#30363d"/>
<text x="40" y="46" font-family="${MONO}" font-size="11" letter-spacing="1.6" font-weight="700" fill="${t.fg}"><tspan fill="${ACCENT}">●</tspan> ${esc(p.prompt.toUpperCase())}</text>
<g clip-path="url(#tp)"><text x="40" y="124" font-family="${SANS}" font-size="60" font-weight="700" letter-spacing="-1.5" fill="${t.fg}">${esc(p.title)}<tspan dx="6" font-family="${MONO}" fill="${ACCENT}" font-weight="400">_<animate attributeName="fill-opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1.1s" repeatCount="indefinite"/></tspan></text></g>
<text x="${W - 40}" y="46" text-anchor="end" font-family="${MONO}" font-size="10.5" letter-spacing="1" fill="${t.muted}">${esc(right)}</text>
<text x="40" y="158" font-family="${SANS}" font-size="15" fill="${t.muted}"><tspan fill="${t.fg}" font-weight="600">${esc(p.bio)}</tspan> — ${esc(p.description)}</text>
<path d="M40 182.5H${W - 40}" stroke="#30363d"/>
${pipeHead}
${pipe}
<text x="40" y="${H - 26}" font-family="${MONO}" font-size="10.5" letter-spacing="1" fill="${t.muted}"><tspan fill="${ACCENT}" font-weight="700">STACK</tspan>  ${esc(p.stack.join(" · ").toUpperCase())}</text>`;
  return svg(W, H, body);
}

function linkChip(label, t) {
  const txt = `${label.toUpperCase()} ↗`;
  const w = Math.round(monoW(txt, 11, 1) + 28);
  return {
    w,
    svg: svg(w, 34, `<rect x="0.5" y="0.5" width="${w - 1}" height="33" rx="6" fill="${t.chipBg}" stroke="${t.line}"/>
<text x="14" y="21.5" font-family="${MONO}" font-size="11" letter-spacing="1" font-weight="600" fill="${t.fg}">${esc(txt)}</text>`),
  };
}

function monthHeading(text, t) {
  return svg(W, 66, `<text x="0" y="46" font-family="${SANS}" font-size="26" font-weight="700" letter-spacing="-0.4" fill="${t.fg}">${esc(text)}</text>`);
}

function entrySvg(e, t) {
  const type = TYPES[e.type] || TYPES.release;
  const date = e.dateLabel;
  const dw = date ? monoW(date, 12, 0.6) + 12 : 0;
  const pw = monoW(type.label, 11, 0.6) + 14;
  const upcoming = e.type === "upcoming";
  const pill = upcoming
    ? `<rect x="${dw + 0.5}" y="10.5" width="${pw}" height="21" rx="4" fill="none" stroke="${ACCENT}" stroke-dasharray="3 2"/>`
    : `<rect x="${dw}" y="10" width="${pw}" height="22" rx="4" fill="${t.pillBg}"/>`;
  const labels = (e.labels || []).map((l) => String(l).toUpperCase());
  let right = labels.slice(0, 2).join(" · ");
  if (labels.length > 2) right += `   … +${labels.length - 2}`;
  const rw = monoW(right, 11, 1);
  let title = e.title;
  const max = W - rw - 32;
  while (sansW(title, 17) > max && title.length > 8) title = title.slice(0, -2).trimEnd() + "…";
  if (title !== e.title) title = title.replace(/…+$/, "…");
  return svg(W, 92, `${date ? `<text x="0" y="26" font-family="${MONO}" font-size="12" letter-spacing="0.6" font-weight="600" fill="${t.muted}">${esc(date)}</text>` : ""}
${pill}<text x="${dw + 7}" y="25.5" font-family="${MONO}" font-size="11" letter-spacing="0.6" font-weight="600" fill="${upcoming ? ACCENT : t.pillFg}">${esc(type.label)}</text>
<text x="0" y="64" font-family="${SANS}" font-size="17" font-weight="600" fill="${t.fg}">${esc(title)}</text>
<text x="${W}" y="63" text-anchor="end" font-family="${MONO}" font-size="11" letter-spacing="1" fill="${t.muted}">${esc(right)}</text>
<path d="M0 90.5H${W}" stroke="${t.line}"/>`);
}

// ---------- Données ----------
function parseDate(d) {
  const s = String(d);
  const [y, m, day] = s.split("-").map(Number);
  return { y, m, day: day || null, key: `${y}-${String(m).padStart(2, "0")}-${String(day || 0).padStart(2, "0")}` };
}

async function loadMedium() {
  let items = [];
  try {
    if (process.env.FEED_FILE) {
      items = JSON.parse(await fs.readFile(process.env.FEED_FILE, "utf8"));
    } else {
      const res = await fetch(cfg.medium.feed, { headers: { "user-agent": "profile-changelog-bot" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const pick = (block, tag) => {
        const m = block.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`));
        return m ? m[1].trim() : "";
      };
      items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, b]) => ({
        title: pick(b, "title"),
        url: pick(b, "link").split("?")[0],
        date: new Date(pick(b, "pubDate")).toISOString().slice(0, 10),
        labels: [...b.matchAll(/<category>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/category>/g)].map((m) => m[1]).slice(0, 2),
      }));
    }
    await fs.writeFile(path.join(ROOT, CACHE), JSON.stringify(items, null, 2) + "\n");
  } catch (err) {
    console.warn(`⚠ Flux Medium indisponible (${err.message}) : utilisation du cache.`);
    try { items = JSON.parse(await fs.readFile(path.join(ROOT, CACHE), "utf8")); } catch { items = []; }
  }
  return items.map((a) => ({ ...a, type: "article", labels: ["MEDIUM", ...(a.labels || [])] }));
}

// ---------- Génération ----------
const files = new Map(); // chemin relatif → contenu
const put = (name, content) => (files.set(`${ASSETS}/${name}`, content), `${ASSETS}/${name}`);
const themed = (base, make) => {
  const d = put(`${base}-dark.svg`, make(THEMES.dark));
  const l = put(`${base}-light.svg`, make(THEMES.light));
  return { d, l };
};
const picture = ({ d, l }, alt, width) =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="${d}"><img src="${l}" alt="${esc(alt)}" width="${width}"></picture>`;
const linked = (inner, url) => (url ? `<a href="${esc(url)}">${inner}</a>` : inner);

const articles = await loadMedium();
const entries = [...cfg.entries, ...articles]
  .map((e) => {
    const d = parseDate(e.date);
    return { ...e, ...d, dateLabel: d.day ? `${MONTHS[d.m - 1]}.${d.day}` : `${MONTHS[d.m - 1]}.` };
  })
  .sort((a, b) => b.key.localeCompare(a.key));

function renderTimeline(list) {
  const out = [];
  let month = "";
  for (const e of list) {
    const mk = `${e.y}-${e.m}`;
    if (mk !== month) {
      month = mk;
      const label = `${MONTHS_FULL[e.m - 1]} ${e.y}`;
      out.push(picture(themed(`m-${slug(label)}`, (t) => monthHeading(label, t)), label, W));
    }
    const pic = picture(themed(`e-${e.key}-${slug(e.title)}`, (t) => entrySvg(e, t)), `${e.dateLabel} ${TYPES[e.type]?.label} — ${e.title}`, W);
    out.push(linked(pic, e.url));
  }
  return out.join("\n");
}

const heroPath = put("hero.svg", hero());
const chipsHtml = cfg.links
  .map((l) => {
    const c = linkChip(l.label, THEMES.dark);
    const pics = themed(`link-${slug(l.label) || "terminal"}`, (t) => linkChip(l.label, t).svg);
    return linked(picture(pics, l.label, c.w), l.url);
  })
  .join("\n");

const upcoming = (cfg.upcoming || []).map((u) => ({ ...u, type: "upcoming", dateLabel: "", key: `up-${slug(u.title)}` }));
const upcomingHtml = upcoming.length
  ? [picture(themed("m-a-venir", (t) => monthHeading("À venir", t)), "À venir", W),
     ...upcoming.map((u) => linked(picture(themed(`e-${u.key}`, (t) => entrySvg(u, t)), `COMING SOON — ${u.title}`, W), u.url))].join("\n")
  : "";

const max = cfg.readme?.max_entries ?? 12;
const moreChip = (() => {
  const c = linkChip("Voir tout le changelog", THEMES.dark);
  return linked(picture(themed("link-full-changelog", (t) => linkChip("Voir tout le changelog", t).svg), "Voir tout le changelog", c.w), "CHANGELOG.md");
})();
const snakeHeading = picture(themed("m-activite", (t) => monthHeading("Activité", t)), "Activité", W);
const snake = `<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/${REPO}/output/github-contribution-grid-snake-dark.svg"><img alt="Snake des contributions" src="https://raw.githubusercontent.com/${REPO}/output/github-contribution-grid-snake.svg"></picture>`;

const header = `<!-- Fichier généré par scripts/changelog.mjs : modifie changelog.yml, pas ce fichier. -->`;
const showTimeline = cfg.readme?.show_timeline ?? true;
const stats = cfg.readme?.stats_card
  ? `<p align="center"><a href="https://github.com/seydinalimamoulayeyade?tab=repositories"><img src="${esc(cfg.readme.stats_card)}" alt="Statistiques GitHub" width="500"></a></p>\n\n`
  : "";
const timeline = showTimeline
  ? `${upcomingHtml}\n\n${renderTimeline(entries.slice(0, max))}\n\n${entries.length > max ? `<p align="right">${moreChip}</p>\n\n` : ""}`
  : "";
const readme = `${header}
<a href="https://virtual-voyager-portfolio.vercel.app/"><img src="${heroPath}" alt="${esc(cfg.profile.name)} — ${esc(cfg.profile.bio)}, ${esc(cfg.profile.location)}" width="${W}"></a>

${chipsHtml}

${timeline}${snakeHeading}

${stats}${snake}
`;
const changelog = `${header}
<a href="README.md"><img src="${heroPath}" alt="${esc(cfg.profile.name)}" width="${W}"></a>

${renderTimeline(entries)}
`;

// Écriture : on repart d'un dossier d'images propre pour ne pas garder d'orphelins.
await fs.rm(path.join(ROOT, ASSETS), { recursive: true, force: true });
await fs.mkdir(path.join(ROOT, ASSETS), { recursive: true });
for (const [p, c] of files) await fs.writeFile(path.join(ROOT, p), c);
await fs.writeFile(path.join(ROOT, "README.md"), readme);
await fs.writeFile(path.join(ROOT, "CHANGELOG.md"), changelog);
console.log(`✔ ${entries.length} entrées (${articles.length} articles Medium), ${files.size} images, README + CHANGELOG générés.`);

if (!window.__coasting24Loaded) {
window.__coasting24Loaded = true;
// Seitenhintergrund und Karten-Look für die Coasting24-Themes.
// Firefox kennt @container style(...) nicht: deshalb liest das Modul die
// Theme-Schalter (--coasting24, --coasting-page) selbst und setzt das CSS nur dann ein.
function c24Var(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim().replace(/^["']|["']$/g, "");
}
const c24Styles = new Set();
function c24Snow(el) {
  const v = el && el.isConnected ? getComputedStyle(el).getPropertyValue("--coasting24-snow") : c24Var("--coasting24-snow");
  return v.trim().replace(/^["']|["']$/g, "") === "on";
}
// pro Karte: eine Ansicht kann ein eigenes Theme haben (theme: in der Ansicht)
function c24WxIcons(el) {
  const v = el && el.isConnected ? getComputedStyle(el).getPropertyValue("--coasting24-wxicons") : c24Var("--coasting24-wxicons");
  return v.trim().replace(/^["']|["']$/g, "") === "on";
}
function c24On(el) {
  // noch nicht eingehängt: das Theme der Seite gilt (vermeidet kurzes Aufblitzen)
  const v = el && el.isConnected ? getComputedStyle(el).getPropertyValue("--coasting24") : c24Var("--coasting24");
  return v.trim().replace(/^["']|["']$/g, "") === "on";
}
function c24Apply() {
  const on = c24Var("--coasting24") === "on";
  const page = c24Var("--coasting-page") === "on";
  style.textContent = page ? "home-assistant { --lovelace-background: var(--coasting-page-bg) !important; }" : "";
  for (const s of c24Styles) {
    if (!s.isConnected) { c24Styles.delete(s); continue; }
    s.textContent = c24On(s.__host) && (!s.__gate || s.__gate(s.__host)) ? s.__css : "";
  }
}
const style = document.createElement("style");
style.id = "halcyon-coasting-bg";
document.head.appendChild(style);
// Theme-Wechsel: HA setzt die Theme-Variablen als Inline-Style auf <html>
new MutationObserver(() => c24Apply()).observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"] });
c24Apply();

// Theme-Menü: lange Namen wie "Coasting24 Lavender" umbrechen statt abschneiden.
const MENU_CSS = `.list button { height: auto !important; min-height: 38px; padding-top: 6px !important; padding-bottom: 6px !important; }
.list button span { white-space: normal !important; line-height: 1.15; }
.list button span small.c24 { display: block; font-size: 0.72em; opacity: 0.6; font-weight: 500; }`;
// "Sage Coasting24" -> "Sage" groß, "Coasting24" klein darunter
function relabel(root) {
  root.querySelectorAll(".list button span").forEach((sp) => {
    if (sp.querySelector("small.c24")) return;
    const m = sp.textContent.trim().match(/^(\S+) Coasting24$/);
    if (!m) return;
    sp.textContent = m[1];
    const sm = document.createElement("small");
    sm.className = "c24";
    sm.textContent = "Coasting24";
    sp.appendChild(sm);
  });
}
function patchMenu(el, tries = 0) {
  const root = el.shadowRoot;
  if (!root) { if (tries < 300) setTimeout(() => patchMenu(el, tries + 1), 30); return; }
  if (root.__c24) return;
  root.__c24 = true;
  const ensure = () => {
    relabel(root);
    if (root.getElementById("c24-menu")) return;
    const s = document.createElement("style");
    s.id = "c24-menu";
    s.textContent = MENU_CSS;
    root.appendChild(s);
  };
  ensure();
  new MutationObserver(ensure).observe(root, { childList: true, subtree: true });
}
function scan(root) {
  root.querySelectorAll("*").forEach((e) => {
    if (e.localName === "halcyon-theme-menu") patchMenu(e);
    if (e.shadowRoot) scan(e.shadowRoot);
  });
}
customElements.whenDefined("halcyon-theme-menu").then(() => {
  const C = customElements.get("halcyon-theme-menu");
  const orig = C.prototype.connectedCallback;
  C.prototype.connectedCallback = function (...a) {
    if (orig) orig.apply(this, a);
    requestAnimationFrame(() => patchMenu(this));
  };
  scan(document);
});

// Karten-Look der Coasting24-Themes: wird in Halcyons Karten eingesetzt, wirkt nur bei --coasting24: on
const C24_CARD_CSS = {
 "halcyon-welcome-card": ".pp { width: 56px; height: 56px; } .bg::before { display: none; } ha-card { position: relative; } ha-card::after { content: \"\"; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 30; box-shadow: var(--halcyon-card-shadow); } .bg, .wrap > video { opacity: 0.72; } .wrap .bg { background: linear-gradient(165deg, color-mix(in srgb, var(--halcyon-accent) 38%, #ffffff) 0%, color-mix(in srgb, var(--halcyon-accent) 68%, #ffffff) 50%, color-mix(in srgb, var(--halcyon-accent) 92%, #ffffff) 100%) !important; opacity: 0.5 !important; } .wrap .bg::after { opacity: 0.42; }",
  "halcyon-media-card": ".blur { opacity: 0.35 !important; } .wrap.art::after { background: linear-gradient(90deg, rgba(0,0,0,.26), rgba(0,0,0,.1)) !important; }",
 "halcyon-weather-card": "[style*=\"color:#f5d76e\"] { color: color-mix(in srgb, #f5d76e, var(--halcyon-text) 38%) !important; } [style*=\"--c:#f5d76e\"] { --c: color-mix(in srgb, #f5d76e, var(--halcyon-text) 38%) !important; } [style*=\"color:#b9c4ff\"] { color: color-mix(in srgb, #b9c4ff, var(--halcyon-text) 40%) !important; } [style*=\"--c:#b9c4ff\"] { --c: color-mix(in srgb, #b9c4ff, var(--halcyon-text) 40%) !important; } [style*=\"color:#f2c76b\"] { color: color-mix(in srgb, #f2c76b, var(--halcyon-text) 38%) !important; } [style*=\"--c:#f2c76b\"] { --c: color-mix(in srgb, #f2c76b, var(--halcyon-text) 38%) !important; } [style*=\"color:#a9b6cc\"] { color: color-mix(in srgb, #a9b6cc, var(--halcyon-text) 45%) !important; } [style*=\"--c:#a9b6cc\"] { --c: color-mix(in srgb, #a9b6cc, var(--halcyon-text) 45%) !important; } [style*=\"color:#b7c0cf\"] { color: color-mix(in srgb, #b7c0cf, var(--halcyon-text) 45%) !important; } [style*=\"--c:#b7c0cf\"] { --c: color-mix(in srgb, #b7c0cf, var(--halcyon-text) 45%) !important; } [style*=\"color:#6fb8ff\"] { color: color-mix(in srgb, #6fb8ff, var(--halcyon-text) 40%) !important; } [style*=\"--c:#6fb8ff\"] { --c: color-mix(in srgb, #6fb8ff, var(--halcyon-text) 40%) !important; } [style*=\"color:#5a9dff\"] { color: color-mix(in srgb, #5a9dff, var(--halcyon-text) 35%) !important; } [style*=\"--c:#5a9dff\"] { --c: color-mix(in srgb, #5a9dff, var(--halcyon-text) 35%) !important; } [style*=\"color:#c79bff\"] { color: color-mix(in srgb, #c79bff, var(--halcyon-text) 35%) !important; } [style*=\"--c:#c79bff\"] { --c: color-mix(in srgb, #c79bff, var(--halcyon-text) 35%) !important; } [style*=\"color:#e3ecff\"] { color: color-mix(in srgb, #e3ecff, var(--halcyon-text) 55%) !important; } [style*=\"--c:#e3ecff\"] { --c: color-mix(in srgb, #e3ecff, var(--halcyon-text) 55%) !important; } [style*=\"color:#cfe0ff\"] { color: color-mix(in srgb, #cfe0ff, var(--halcyon-text) 50%) !important; } [style*=\"--c:#cfe0ff\"] { --c: color-mix(in srgb, #cfe0ff, var(--halcyon-text) 50%) !important; } [style*=\"color:#5ec4b6\"] { color: color-mix(in srgb, #5ec4b6, var(--halcyon-text) 38%) !important; } [style*=\"--c:#5ec4b6\"] { --c: color-mix(in srgb, #5ec4b6, var(--halcyon-text) 38%) !important; } [style*=\"color:#ff7a90\"] { color: color-mix(in srgb, #ff7a90, var(--halcyon-text) 28%) !important; } [style*=\"--c:#ff7a90\"] { --c: color-mix(in srgb, #ff7a90, var(--halcyon-text) 28%) !important; } [style*=\"color:#7ee2a8\"] { color: color-mix(in srgb, #7ee2a8, var(--halcyon-text) 42%) !important; } [style*=\"--c:#7ee2a8\"] { --c: color-mix(in srgb, #7ee2a8, var(--halcyon-text) 42%) !important; } [style*=\"color:#9cc2ff\"] { color: color-mix(in srgb, #9cc2ff, var(--halcyon-text) 42%) !important; } [style*=\"--c:#9cc2ff\"] { --c: color-mix(in srgb, #9cc2ff, var(--halcyon-text) 42%) !important; } [style*=\"color:#6fd3ff\"] { color: color-mix(in srgb, #6fd3ff, var(--halcyon-text) 42%) !important; } [style*=\"--c:#6fd3ff\"] { --c: color-mix(in srgb, #6fd3ff, var(--halcyon-text) 42%) !important; } [style*=\"color:#ffb36b\"] { color: color-mix(in srgb, #ffb36b, var(--halcyon-text) 32%) !important; } [style*=\"--c:#ffb36b\"] { --c: color-mix(in srgb, #ffb36b, var(--halcyon-text) 32%) !important; } .sw-d em { color: color-mix(in srgb, #6fd3ff, var(--halcyon-text) 42%) !important; } :host(:not([data-c24-popup])) ha-card { position: relative;} :host(:not([data-c24-popup])) ha-card::after { content: \"\"; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 30; box-shadow: var(--halcyon-card-shadow);} :host(:not([data-c24-popup])) .bg, .wrap > video { opacity: 0.72;} :host([data-c24-band]:not([data-c24-popup])) .bg { display: none !important; } :host([data-c24-band]:not([data-c24-popup])) ha-card { background: transparent !important; border: none !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; } :host([data-c24-band]:not([data-c24-popup])) ha-card::after { display: none !important; } :host([data-c24-band]:not([data-c24-popup])) .wrap { color: var(--halcyon-text, var(--primary-text-color)) !important; } :host([data-c24-band]:not([data-c24-popup])) .wrap * { text-shadow: none !important; } :host([data-c24-band]:not([data-c24-popup])) .wrap .muted { color: var(--halcyon-muted, var(--secondary-text-color)) !important; } :host(:not([data-c24-popup])) .days.glass { background: var(--ha-card-background) !important; border: 1px solid var(--ha-card-border-color, rgba(255,255,255,.2)) !important; box-shadow: var(--halcyon-card-shadow) !important; backdrop-filter: blur(calc(18px * var(--halcyon-blur, 1))) saturate(1.6) !important; -webkit-backdrop-filter: blur(calc(18px * var(--halcyon-blur, 1))) saturate(1.6) !important; color: var(--halcyon-text, var(--primary-text-color)) !important; } :host([data-c24-band]:not([data-c24-popup])) .days.glass { background: none !important; border: none !important; box-shadow: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; } :host([data-c24-band]:not([data-c24-popup])) .wrap .muted, :host([data-c24-band]:not([data-c24-popup])) .days small { color: color-mix(in srgb, var(--halcyon-text, #fff) 72%, var(--halcyon-muted, #999)) !important; } :host([data-c24-band]:not([data-c24-popup])) .days b { color: var(--halcyon-text, var(--primary-text-color)) !important; } :host([data-c24-band]:not([data-c24-popup])) .wrap .now *, :host([data-c24-band]:not([data-c24-popup])) .wrap .days * { text-shadow: 0 0 2px color-mix(in srgb, var(--halcyon-bg, #fff) 88%, transparent), 0 0 8px color-mix(in srgb, var(--halcyon-bg, #fff) 88%, transparent), 0 0 18px color-mix(in srgb, var(--halcyon-bg, #fff) 88%, transparent), 0 0 30px color-mix(in srgb, var(--halcyon-bg, #fff) 88%, transparent) !important; } :host([data-c24-band]:not([data-c24-popup])) .wrap ha-icon[icon] { filter: drop-shadow(0 1px 2px rgba(0,0,0,.28)) drop-shadow(0 2px 8px rgba(0,0,0,.22)) !important; }",
 "halcyon-modes-card": "button.m, button.m.on { box-shadow: var(--coasting24-button-shadow) !important; }",
 "halcyon-devices-card": ".tog.k-input_boolean, button.tab.on { box-shadow: var(--coasting24-button-shadow) !important; } button.tab:not(.on) { box-shadow: none !important; }",
 "halcyon-theme-menu": "button.open { box-shadow: var(--coasting24-button-shadow) !important; }"
};

// Sofort beim Anlegen des Shadow-Roots einsetzen, damit nichts kurz im Halcyon-Look aufblitzt
const c24Attach = Element.prototype.attachShadow;
Element.prototype.attachShadow = function (...a) {
  const root = c24Attach.apply(this, a);
  if (C24_CARD_CSS[this.localName]) queueMicrotask(() => c24PatchCard(this));
  if (this.localName === "halcyon-theme-menu") queueMicrotask(() => patchMenu(this));
  if (C24_IS_CARD(this.localName)) queueMicrotask(() => c24PatchSnow(this));
  return root;
};

// Schneehaube auf der Oberkante jeder Halcyon-Karte (Theme-Schalter coasting24-snow: "on")
const C24_SNOW_SVG = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 26"><path fill="#fff" d="M0 9C11.5 5.7 34.5 5.7 46.0 7.6C54.0 2.5 70.0 2.5 78.0 9.3C84.8 5.0 98.2 5.0 105.0 10.5C115.0 5.1 135.0 5.1 145.0 9.7C157.5 3.8 182.5 3.8 195.0 9.5C202.2 1.6 216.8 1.6 224.0 7.6C237.2 5.2 263.8 5.2 277.0 8.6C287.2 4.0 307.8 4.0 318.0 10.5C327.5 5.7 346.5 5.7 356.0 7.6C372.0 6.3 404.0 6.3 420.0 9.0L420 13.5L404.3 13.6C404.3 23.1 395.7 23.1 395.7 13.6Q381.7 14.4 367.7 13.2Q354.2 13.9 340.7 12.7Q319.2 14.0 297.7 12.8L268.7 14.2C268.7 23.7 260.7 23.7 260.7 14.2Q250.7 14.9 240.7 13.7L206.6 12.8C206.6 22.6 198.9 22.6 198.9 12.8L180.4 13.5C180.4 18.0 173.4 18.0 173.4 13.5Q151.9 14.2 130.4 13.0L107.3 13.1C107.3 17.6 101.4 17.6 101.4 13.1L78.6 13.3C78.6 18.1 70.2 18.1 70.2 13.3Q58.7 15.2 47.2 14.0L22.5 14.2C22.5 17.7 16.0 17.7 16.0 14.2Q8.0 14.7 0.0 13.5Z"/></svg>');
const C24_SNOW_CSS = `:host(:not([data-c24-popup])) { position: relative; }
:host(:not([data-c24-popup]))::after { content: ""; position: absolute; z-index: 4; pointer-events: none;
  top: -8px; left: 12px; right: 12px; height: 26px;
  background: url("${C24_SNOW_SVG}") repeat-x var(--c24-snow-x, 0px) 0 / 420px 26px;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 22px, #000 calc(100% - 22px), transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0, #000 22px, #000 calc(100% - 22px), transparent 100%);
  filter: drop-shadow(0 1.5px 1.5px rgba(60, 80, 100, .22)); }`;
function c24PatchSnow(el, tries = 0) {
  const root = el.shadowRoot;
  if (!root) { if (tries < 300) setTimeout(() => c24PatchSnow(el, tries + 1), 30); return; }
  let n = el, inDash = false;
  for (let i = 0; i < 12 && n; i++) { if (n.localName === "hui-card" || n.localName === "hui-section") { inDash = true; break; } n = n.parentNode || n.host; }
  if (!inDash) el.setAttribute("data-c24-popup", "");
  // jede Karte zeigt einen anderen Ausschnitt des Musters
  if (!el.style.getPropertyValue("--c24-snow-x")) el.style.setProperty("--c24-snow-x", -Math.floor(Math.random() * 420) + "px");
  const ensure = () => {
    const had = root.getElementById("c24-snow");
    const t = c24On(el) && c24Snow(el) ? C24_SNOW_CSS : "";
    if (had) { if (had.textContent !== t) had.textContent = t; return; }
    const s = document.createElement("style");
    s.id = "c24-snow"; s.__css = C24_SNOW_CSS; s.__host = el; s.__gate = c24Snow;
    c24Styles.add(s);
    s.textContent = t;
    root.appendChild(s);
  };
  ensure();
  const ensureIcons = () => {
    const had = root.getElementById("c24-wxicons");
    const t = c24On(el) && c24WxIcons(el) ? C24_WXICON_CSS : "";
    if (had) { if (had.textContent !== t) had.textContent = t; return; }
    const s = document.createElement("style");
    s.id = "c24-wxicons"; s.__css = C24_WXICON_CSS; s.__host = el; s.__gate = c24WxIcons;
    c24Styles.add(s);
    s.textContent = t;
    root.appendChild(s);
  };
  ensureIcons();
  if (!root.__c24icons) { root.__c24icons = true; new MutationObserver(ensureIcons).observe(root, { childList: true }); }
  if (!root.__c24snow) { root.__c24snow = true; new MutationObserver(ensure).observe(root, { childList: true }); }
}
// Wettersymbole: der eigens gezeichnete Satz aus dem HaCasa-Fork (src/wx-hero.js, "Alternativ"),
// statt der MDI-Symbole (Theme-Schalter coasting24-wxicons: "on").
const C24H_at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const C24H_cloud = (x, y, s = 1) => C24H_at(x, y, s, '<path fill="url(#c)" d="M17 36A12 12 0 1 1 28.5 18.5 9.3 9.3 0 1 1 33 36z"/>');
const C24H_sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#s)"/>`;
const C24H_moon = (x, y, s) => C24H_at(x, y, s, '<path fill="url(#m)" d="M27.5 7.5A17 17 0 1 0 41 29.2 14.2 14.2 0 0 1 27.5 7.5z"/>');
const C24H_drops = (...l) => `<path fill="#4aa8fa" d="${l.map(([x, y]) => `M${x} ${y}c2.1 2.9 3.7 5 3.7 7.2a3.7 3.7 0 0 1-7.4 0c0-2.2 1.6-4.3 3.7-7.2z`).join("")}"/>`;   // x, y: the tip
const C24H_flake = (x, y, r) => `<path d="${[90, 30, 150].map(a => { const c = Math.cos(a * Math.PI / 180) * r, s = Math.sin(a * Math.PI / 180) * r; return `M${(x - c).toFixed(1)} ${(y - s).toFixed(1)}l${(2 * c).toFixed(1)} ${(2 * s).toFixed(1)}`; }).join("")}" stroke="#4aa8fa" stroke-width="2.6" stroke-linecap="round"/>`;
const C24H_ball = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="#4aa8fa"/>`;
const C24H_bolt = (x, y, s) => C24H_at(x, y, s, '<path d="M5 0h8L9.8 7H15L4 21l2.2-10H1z" fill="url(#s)" stroke="url(#s)" stroke-width="2.4" stroke-linejoin="round"/>');
const C24H_line = (d, c) => `<path d="${d}" stroke="${c}" stroke-width="3.8" stroke-linecap="round"/>`;
const C24H_UP = C24H_cloud(1, -8);   // a cloud with something falling out of it
const C24H_ART = {
  sunny: () => C24H_sun(24, 24.5, 15),
  "clear-night": () => C24H_moon(-1, 0, 1),
  partlycloudy: () => C24H_sun(31.5, 17.5, 11.5) + C24H_cloud(-2.5, 7.5, .95),
  "partlycloudy-night": () => C24H_moon(13, 1, .78) + C24H_cloud(-2.5, 7.5, .95),
  cloudy: () => C24H_cloud(-1.5, -1.5, 1.08),
  fog: () => C24H_UP + C24H_line("M10 35.5h28M16 43h16", "#a9b9d6"),
  rainy: () => C24H_UP + C24H_drops([18.5, 32.5], [29.5, 32.5]),
  pouring: () => C24H_UP + C24H_drops([13.5, 31.5], [24, 35], [34.5, 31.5]),
  lightning: () => C24H_UP + C24H_bolt(16, 23, 1),
  "lightning-rainy": () => C24H_UP + C24H_drops([35, 32.5]) + C24H_bolt(13.5, 23, 1),
  snowy: () => C24H_UP + C24H_flake(24, 38.5, 5.4),
  "snowy-rainy": () => C24H_UP + C24H_drops([16.5, 32.5]) + C24H_flake(31, 38.4, 5),
  hail: () => C24H_UP + C24H_ball(18, 37.5) + C24H_ball(30, 37.5),
  windy: () => C24H_line("M6 20h23a6 6 0 1 0-5.4-8.6", "url(#w)") + C24H_line("M6 30h30a6 6 0 1 1-5.4 8.6", "url(#w)"),
  "windy-variant": () => C24H_UP + C24H_line("M8 36h24a3.8 3.8 0 1 1-3.4 5.5", "url(#w)"),
};
const C24H_grad = (id, y1, y2, a, b) => `<linearGradient id="${id}" x1="0" y1="${y1}" x2="0" y2="${y2}" gradientUnits="userSpaceOnUse"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const C24H_box = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
// cloud, sun and bolt, moon, wind
const C24H_DEFS = { c: C24H_grad("c", 12, 36, "#f4f7fc", "#cfd9ec"), s: C24H_box("s", "#ffd957", "#ffb02e"), m: C24H_box("m", "#dbe7ff", "#9db8f0"), w: C24H_grad("w", 8, 44, "#a9c3ec", "#7f9fd6") };
function c24HeroIcon(k) {
  const b = (C24H_ART[k] || C24H_ART.cloudy)();
  return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" viewBox="1.5 2 45 45"><defs>${Object.keys(C24H_DEFS).filter((id) => b.includes(`url(#${id})`)).map((id) => C24H_DEFS[id]).join("")}</defs>${b}</svg>`);
}
const C24_WX_ICONS = { "weather-sunny": "sunny", "weather-night": "clear-night", "weather-cloudy": "cloudy", "weather-fog": "fog", "weather-hail": "hail",
  "weather-lightning": "lightning", "weather-lightning-rainy": "lightning-rainy", "weather-partly-cloudy": "partlycloudy",
  "weather-night-partly-cloudy": "partlycloudy-night", "weather-pouring": "pouring", "weather-rainy": "rainy", "weather-snowy": "snowy",
  "weather-snowy-rainy": "snowy-rainy", "weather-windy": "windy", "weather-windy-variant": "windy-variant" };
const C24_WXICON_CSS = Object.entries(C24_WX_ICONS).map(([k, f]) => `ha-icon[icon="mdi:${k}"] { color: transparent !important; background: url("${c24HeroIcon(f)}") center / contain no-repeat; filter: none !important; }`).join("\n");
const C24_IS_CARD = (t) => /^halcyon-[a-z-]+-card$/.test(t);
function scanSnow(root) {
  root.querySelectorAll("*").forEach((e) => {
    if (C24_IS_CARD(e.localName)) c24PatchSnow(e);
    if (e.shadowRoot) scanSnow(e.shadowRoot);
  });
}
function c24PatchCard(el, tries = 0) {
  const css = C24_CARD_CSS[el.localName];
  if (!css) return;
  const root = el.shadowRoot;
  // Halcyon legt den Shadow-Root teils erst beim ersten Rendern an: nachfassen
  if (!root) { if (tries < 300) setTimeout(() => c24PatchCard(el, tries + 1), 30); return; }
  // Popups (z. B. Wetter-Detail) liegen in einem Dialog statt in hui-card
  let n = el, inDash = false;
  for (let i = 0; i < 12 && n; i++) { if (n.localName === "hui-card" || n.localName === "hui-section") { inDash = true; break; } n = n.parentNode || n.host; }
  if (!inDash) el.setAttribute("data-c24-popup", "");
  const ensure = () => {
    const had = root.getElementById("c24-card");
    if (had) { const t = c24On(el) ? css : ""; if (had.textContent !== t) had.textContent = t; return; }
    const s = document.createElement("style");
    s.id = "c24-card";
    s.__css = css;
    s.__host = el;
    c24Styles.add(s);
    s.textContent = c24On(el) ? css : "";
    root.appendChild(s);
  };
  ensure();
  if (!root.__c24card) { root.__c24card = true; new MutationObserver(ensure).observe(root, { childList: true }); }
}
for (const tag of Object.keys(C24_CARD_CSS)) {
  customElements.whenDefined(tag).then(() => {
    const K = customElements.get(tag);
    const orig = K.prototype.connectedCallback;
    K.prototype.connectedCallback = function (...a) {
      if (orig) orig.apply(this, a);
      c24PatchCard(this);
    };
    scanCards(document, tag);
  });
}
function scanCards(root, tag) {
  root.querySelectorAll("*").forEach((e) => {
    if (e.localName === tag) c24PatchCard(e);
    if (e.shadowRoot) scanCards(e.shadowRoot, tag);
  });
}

// Fallback: nach Seitenwechsel im Dashboard alle Karten erneut prüfen
function c24Sweep(times = 12) {
  let i = 0;
  const run = () => { Object.keys(C24_CARD_CSS).forEach((t) => scanCards(document, t)); scanSnow(document); c24Apply(); if (++i < times) setTimeout(run, 1000); };
  setTimeout(run, 300);
}
window.addEventListener("location-changed", () => c24Sweep(6));
c24Sweep(15);

// Wetterfilm als breites Band hinter dem ganzen Dashboard (Theme-Schalter coasting24-wxband: "on").
// Der Film behält 16:9, läuft über die volle Breite der Ansicht und blendet nach unten aus.
// Er folgt dem Film der ersten Halcyon-Wetterkarte der Ansicht; die Karte selbst bleibt unverändert.
function c24Deep(root, pred, depth = 0) {
  if (!root || depth > 14) return null;
  for (const e of root.querySelectorAll("*")) {
    if (pred(e)) return e;
    if (e.shadowRoot) { const f = c24Deep(e.shadowRoot, pred, depth + 1); if (f) return f; }
  }
  return null;
}
function c24ViewBox() {
  try {
    const ha = document.querySelector("home-assistant");
    const main = ha && ha.shadowRoot && ha.shadowRoot.querySelector("home-assistant-main");
    const panel = main && main.shadowRoot && main.shadowRoot.querySelector("ha-panel-lovelace");
    const root = panel && panel.shadowRoot && panel.shadowRoot.querySelector("hui-root");
    return root && root.shadowRoot && root.shadowRoot.querySelector("#view");
  } catch (e) { return null; }
}
const C24_BAND_MASK = "linear-gradient(180deg, #000 0%, #000 34%, rgba(0,0,0,.55) 58%, rgba(0,0,0,.18) 78%, transparent 100%), linear-gradient(90deg, transparent 0, #000 6%, #000 94%, transparent 100%)";
function c24Band() {
  const box = c24ViewBox();
  const old = box && box.querySelector(":scope > .c24-wxband");
  const view = box && box.querySelector(":scope > hui-view");
  const on = box && c24On(box) && (() => {
    const v = getComputedStyle(box).getPropertyValue("--coasting24-wxband").trim().replace(/^["']|["']$/g, "");
    return v === "on";
  })();
  const card = on && view ? c24Deep(view, (e) => e.localName === "halcyon-weather-card" && e.shadowRoot && !e.hasAttribute("data-c24-popup")) : null;
  const vid = card && card.shadowRoot.querySelector(".bg video");
  const bgEl = card && card.shadowRoot.querySelector(".bg");
  const src = vid && (vid.currentSrc || vid.getAttribute("src"));
  const poster = bgEl && (getComputedStyle(bgEl).backgroundImage.match(/url\("?([^")]+)"?\)/) || [])[1];
  if (c24Band.__card && c24Band.__card !== card) c24Band.__card.removeAttribute("data-c24-band");
  c24Band.__card = card;
  if (!card || (!src && !poster)) {
    if (card) card.removeAttribute("data-c24-band");
    if (old) old.remove();
    if (view && view.style.getPropertyValue("--c24-band")) { view.style.removeProperty("position"); view.style.removeProperty("z-index"); view.style.removeProperty("--c24-band"); }
    return;
  }
  let band = old;
  if (!band) {
    band = document.createElement("div");
    band.className = "c24-wxband";
    band.setAttribute("aria-hidden", "true");
    band.style.cssText = "position:absolute;left:0;right:0;top:0;aspect-ratio:16/9;z-index:0;pointer-events:none;overflow:hidden;"
      + "-webkit-mask-image:" + C24_BAND_MASK + ";mask-image:" + C24_BAND_MASK + ";-webkit-mask-composite:source-in;mask-composite:intersect;";
    const v = document.createElement("video");
    v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    v.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:center/cover no-repeat;";
    band.appendChild(v);
    box.insertBefore(band, box.firstChild);
  }
  const bv = band.firstChild;
  band.style.opacity = "0.85";
  if (poster && bv.__poster !== poster) { bv.__poster = poster; bv.poster = poster; bv.style.backgroundImage = `url("${poster}")`; }
  if (src && bv.__src !== src) { bv.__src = src; bv.src = src; bv.play().catch(() => {}); }
  if (!src && bv.__src) { bv.__src = ""; bv.removeAttribute("src"); bv.load(); }
  if (!card.hasAttribute("data-c24-band")) card.setAttribute("data-c24-band", "");
  view.style.position = "relative"; view.style.zIndex = "1"; view.style.setProperty("--c24-band", "1");
}
setInterval(c24Band, 2000);
c24Band();
// Geräte-Karte: Einträge mit all_rooms: true (z. B. der Filter „Aktive“) auf jedem Raum-Tab zeigen.
// Halcyon filtert Tabs streng nach Raum; hier bekommt der Eintrag den Raum des gerade gewählten Tabs.
customElements.whenDefined("halcyon-devices-card").then(() => {
  const K = customElements.get("halcyon-devices-card");
  const orig = K.prototype._list;
  if (!orig || K.prototype.__c24AllRooms) return;
  K.prototype.__c24AllRooms = true;
  K.prototype._list = function (...a) {
    const l = orig.apply(this, a);
    if (!Array.isArray(l) || !l.some((x) => x && x.all_rooms)) return l;
    // ans Ende: Halcyon ordnet die Raum-Tabs nach erstem Vorkommen in der Liste
    const rest = l.filter((x) => !(x && x.all_rooms));
    const glob = l.filter((x) => x && x.all_rooms).map((x) => ({ ...x, area: this._room || null }));
    // auf "Alle" (kein Raum) vorne lassen, sonst fällt sie unter die Zeilenbegrenzung
    return this._room ? [...rest, ...glob] : [...glob, ...rest];
  };
});

}

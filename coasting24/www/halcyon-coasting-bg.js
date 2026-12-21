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
    s.textContent = c24On(s.__host) && (!s.__snow || c24Snow(s.__host)) ? s.__css : "";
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
 "halcyon-welcome-card": ".pp { width: 56px; height: 56px; } .bg::before { display: none; } ha-card { position: relative; } ha-card::after { content: \"\"; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 30; box-shadow: var(--halcyon-card-shadow); } .bg, .wrap > video { opacity: 0.72; } .wrap .bg { background: linear-gradient(165deg, color-mix(in srgb, var(--halcyon-accent) 38%, #ffffff) 0%, color-mix(in srgb, var(--halcyon-accent) 68%, #ffffff) 50%, color-mix(in srgb, var(--halcyon-accent) 92%, #ffffff) 100%) !important; opacity: 0.85 !important; } .wrap .bg::after { opacity: 0.42; }",
 "halcyon-weather-card": "[style*=\"color:#f5d76e\"] { color: color-mix(in srgb, #f5d76e, var(--halcyon-text) 38%) !important; } [style*=\"--c:#f5d76e\"] { --c: color-mix(in srgb, #f5d76e, var(--halcyon-text) 38%) !important; } [style*=\"color:#b9c4ff\"] { color: color-mix(in srgb, #b9c4ff, var(--halcyon-text) 40%) !important; } [style*=\"--c:#b9c4ff\"] { --c: color-mix(in srgb, #b9c4ff, var(--halcyon-text) 40%) !important; } [style*=\"color:#f2c76b\"] { color: color-mix(in srgb, #f2c76b, var(--halcyon-text) 38%) !important; } [style*=\"--c:#f2c76b\"] { --c: color-mix(in srgb, #f2c76b, var(--halcyon-text) 38%) !important; } [style*=\"color:#a9b6cc\"] { color: color-mix(in srgb, #a9b6cc, var(--halcyon-text) 45%) !important; } [style*=\"--c:#a9b6cc\"] { --c: color-mix(in srgb, #a9b6cc, var(--halcyon-text) 45%) !important; } [style*=\"color:#b7c0cf\"] { color: color-mix(in srgb, #b7c0cf, var(--halcyon-text) 45%) !important; } [style*=\"--c:#b7c0cf\"] { --c: color-mix(in srgb, #b7c0cf, var(--halcyon-text) 45%) !important; } [style*=\"color:#6fb8ff\"] { color: color-mix(in srgb, #6fb8ff, var(--halcyon-text) 40%) !important; } [style*=\"--c:#6fb8ff\"] { --c: color-mix(in srgb, #6fb8ff, var(--halcyon-text) 40%) !important; } [style*=\"color:#5a9dff\"] { color: color-mix(in srgb, #5a9dff, var(--halcyon-text) 35%) !important; } [style*=\"--c:#5a9dff\"] { --c: color-mix(in srgb, #5a9dff, var(--halcyon-text) 35%) !important; } [style*=\"color:#c79bff\"] { color: color-mix(in srgb, #c79bff, var(--halcyon-text) 35%) !important; } [style*=\"--c:#c79bff\"] { --c: color-mix(in srgb, #c79bff, var(--halcyon-text) 35%) !important; } [style*=\"color:#e3ecff\"] { color: color-mix(in srgb, #e3ecff, var(--halcyon-text) 55%) !important; } [style*=\"--c:#e3ecff\"] { --c: color-mix(in srgb, #e3ecff, var(--halcyon-text) 55%) !important; } [style*=\"color:#cfe0ff\"] { color: color-mix(in srgb, #cfe0ff, var(--halcyon-text) 50%) !important; } [style*=\"--c:#cfe0ff\"] { --c: color-mix(in srgb, #cfe0ff, var(--halcyon-text) 50%) !important; } [style*=\"color:#5ec4b6\"] { color: color-mix(in srgb, #5ec4b6, var(--halcyon-text) 38%) !important; } [style*=\"--c:#5ec4b6\"] { --c: color-mix(in srgb, #5ec4b6, var(--halcyon-text) 38%) !important; } [style*=\"color:#ff7a90\"] { color: color-mix(in srgb, #ff7a90, var(--halcyon-text) 28%) !important; } [style*=\"--c:#ff7a90\"] { --c: color-mix(in srgb, #ff7a90, var(--halcyon-text) 28%) !important; } [style*=\"color:#7ee2a8\"] { color: color-mix(in srgb, #7ee2a8, var(--halcyon-text) 42%) !important; } [style*=\"--c:#7ee2a8\"] { --c: color-mix(in srgb, #7ee2a8, var(--halcyon-text) 42%) !important; } [style*=\"color:#9cc2ff\"] { color: color-mix(in srgb, #9cc2ff, var(--halcyon-text) 42%) !important; } [style*=\"--c:#9cc2ff\"] { --c: color-mix(in srgb, #9cc2ff, var(--halcyon-text) 42%) !important; } [style*=\"color:#6fd3ff\"] { color: color-mix(in srgb, #6fd3ff, var(--halcyon-text) 42%) !important; } [style*=\"--c:#6fd3ff\"] { --c: color-mix(in srgb, #6fd3ff, var(--halcyon-text) 42%) !important; } [style*=\"color:#ffb36b\"] { color: color-mix(in srgb, #ffb36b, var(--halcyon-text) 32%) !important; } [style*=\"--c:#ffb36b\"] { --c: color-mix(in srgb, #ffb36b, var(--halcyon-text) 32%) !important; } .sw-d em { color: color-mix(in srgb, #6fd3ff, var(--halcyon-text) 42%) !important; } :host(:not([data-c24-popup])) ha-card { position: relative;} :host(:not([data-c24-popup])) ha-card::after { content: \"\"; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 30; box-shadow: var(--halcyon-card-shadow);} :host(:not([data-c24-popup])) .bg, .wrap > video { opacity: 0.72;} :host(:not([data-c24-popup])) ha-card { border: none !important; box-shadow: none !important; outline: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; background: transparent !important; overflow: visible !important; } :host(:not([data-c24-popup])) ha-card::after { display: none !important; } :host(:not([data-c24-popup])) .wrap { overflow: visible !important; } :host(:not([data-c24-popup])) .bg { inset: -90px !important; width: auto !important; height: auto !important; border-radius: 0 !important; -webkit-mask-image: url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20560%20388%22%20preserveAspectRatio%3D%22none%22%3E%3Cfilter%20id%3D%22b%22%20filterUnits%3D%22userSpaceOnUse%22%20x%3D%220%22%20y%3D%220%22%20width%3D%22560%22%20height%3D%22388%22%3E%3CfeGaussianBlur%20stdDeviation%3D%2230%22%2F%3E%3C%2Ffilter%3E%3Crect%20x%3D%2274%22%20y%3D%2272%22%20width%3D%22412%22%20height%3D%22244%22%20rx%3D%2244%22%20fill%3D%22%23000%22%20filter%3D%22url%28%23b%29%22%2F%3E%3C%2Fsvg%3E\"); mask-image: url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20560%20388%22%20preserveAspectRatio%3D%22none%22%3E%3Cfilter%20id%3D%22b%22%20filterUnits%3D%22userSpaceOnUse%22%20x%3D%220%22%20y%3D%220%22%20width%3D%22560%22%20height%3D%22388%22%3E%3CfeGaussianBlur%20stdDeviation%3D%2230%22%2F%3E%3C%2Ffilter%3E%3Crect%20x%3D%2274%22%20y%3D%2272%22%20width%3D%22412%22%20height%3D%22244%22%20rx%3D%2244%22%20fill%3D%22%23000%22%20filter%3D%22url%28%23b%29%22%2F%3E%3C%2Fsvg%3E\"); -webkit-mask-size: 100% 100%; mask-size: 100% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; } :host(:not([data-c24-popup])) .bg::after { background: radial-gradient(60% 70% at 30% 50%, rgba(13,16,22,.32), rgba(13,16,22,.08) 60%, rgba(13,16,22,0) 100%) !important; } :host(:not([data-c24-popup])) { position: relative; z-index: -1; }",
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
    s.id = "c24-snow"; s.__css = C24_SNOW_CSS; s.__host = el; s.__snow = true;
    c24Styles.add(s);
    s.textContent = t;
    root.appendChild(s);
  };
  ensure();
  if (!root.__c24snow) { root.__c24snow = true; new MutationObserver(ensure).observe(root, { childList: true }); }
}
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

// Coasting24 cards for Halcyon: two cards of their own, next to Halcyon's Welcome and Weather cards.
//   custom:coasting24-welcome-card   the greeting, with the glass edge of the other cards and a lighter shade on its sky
//   custom:coasting24-weather-card   the weather without a box: its film runs behind the whole dashboard, with drawn icons
// They extend Halcyon's cards and take the same options. Nothing in Halcyon is changed, so its own cards look as always.
(async () => {
  if (window.__coasting24Cards) return;
  window.__coasting24Cards = true;
  await Promise.all(["halcyon-welcome-card", "halcyon-weather-card"].map((t) => customElements.whenDefined(t)));
  const Welcome = customElements.get("halcyon-welcome-card"), Weather = customElements.get("halcyon-weather-card");

  const EDGE = `
    ha-card { position:relative; }
    ha-card::after { content:""; position:absolute; inset:0; z-index:30; pointer-events:none; border-radius:inherit; box-shadow:var(--halcyon-card-shadow, none); }`;

  // ---------- Welcome
  // Halcyon's page styles make its Welcome card as tall as what it shows on a phone, by its name. The same for this one
  const TALL = new CSSStyleSheet();
  TALL.replaceSync(`
    .card:has(> hui-card > coasting24-welcome-card[np][narrow]) { grid-row:auto !important; height:auto !important; }
    @container (max-width:600px) { .card:has(> hui-card > coasting24-welcome-card[phead]) { grid-row:auto !important; height:auto !important; } }
    @media (max-width:640px) { .card:has(> hui-card > coasting24-welcome-card:is([pnow], [pmedia]):not([np])) { grid-row:auto !important; height:auto !important; } }`);
  // only_active: a small reading with nothing going on stays away: a closed window, an alarm that is off, nobody at home.
  // Sensors with a number, such as a temperature, always show
  const QUIET = new Set(["off", "closed", "locked", "disarmed", "not_home", "idle", "standby", "paused", "docked", "0", "", "unavailable", "unknown"]);
  const idOf = (x) => (typeof x === "string" ? x : x?.entity);
  class Coasting24Welcome extends Welcome {
    static getStubConfig(hass) { return { ...Welcome.getStubConfig(hass), type: "custom:coasting24-welcome-card" }; }
    static getConfigForm() {
      const f = Welcome.getConfigForm(), at = f.schema.findIndex((x) => x.name === "entities") + 1;
      return { ...f, schema: [...f.schema.slice(0, at), { name: "only_active", selector: { boolean: {} } }, ...f.schema.slice(at)],
        computeLabel: (s, ...a) => (s.name === "only_active" ? "Small readings only while active" : f.computeLabel(s, ...a)),
        computeHelper: (s, ...a) => (s.name === "only_active" ? "A closed window or an alarm that is off stays away. Temperatures and other numbers always show." : f.computeHelper(s, ...a)) };
    }
    _html() {
      const c = this._c;
      if (!c.only_active) return super._html();
      const active = (x) => { const id = idOf(x), s = this._h.states[id]; return /^(sensor|number|input_number)\./.test(id || "") || (s && !QUIET.has(s.state)); };
      this._c = { ...c, entities: (c.entities || []).filter(active) };
      try { return super._html(); } finally { this._c = c; }
    }
    connectedCallback() {
      super.connectedCallback?.();
      const root = this.closest("hui-card")?.getRootNode();
      if (root?.adoptedStyleSheets && root !== document && !root.adoptedStyleSheets.includes(TALL)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, TALL];
    }
  }
  Coasting24Welcome.css = Welcome.css + EDGE + `
    .wrap .bg::after { opacity:.21; }
    .wrap .pp { width:56px; height:56px; }`;

  // ---------- Weather
  const A_at = (x, y, s, body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
  const A_cloud = (x, y, s = 1) => A_at(x, y, s, '<path fill="url(#c)" d="M17 36A12 12 0 1 1 28.5 18.5 9.3 9.3 0 1 1 33 36z"/>');
  const A_sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#s)"/>`;
  const A_moon = (x, y, s) => A_at(x, y, s, '<path fill="url(#m)" d="M27.5 7.5A17 17 0 1 0 41 29.2 14.2 14.2 0 0 1 27.5 7.5z"/>');
  const A_drops = (...l) => `<path fill="#4aa8fa" d="${l.map(([x, y]) => `M${x} ${y}c2.1 2.9 3.7 5 3.7 7.2a3.7 3.7 0 0 1-7.4 0c0-2.2 1.6-4.3 3.7-7.2z`).join("")}"/>`;   // x, y: the tip
  const A_flake = (x, y, r) => `<path d="${[90, 30, 150].map(a => { const c = Math.cos(a * Math.PI / 180) * r, s = Math.sin(a * Math.PI / 180) * r; return `M${(x - c).toFixed(1)} ${(y - s).toFixed(1)}l${(2 * c).toFixed(1)} ${(2 * s).toFixed(1)}`; }).join("")}" stroke="#4aa8fa" stroke-width="2.6" stroke-linecap="round"/>`;
  const A_ball = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="#4aa8fa"/>`;
  const A_bolt = (x, y, s) => A_at(x, y, s, '<path d="M5 0h8L9.8 7H15L4 21l2.2-10H1z" fill="url(#s)" stroke="url(#s)" stroke-width="2.4" stroke-linejoin="round"/>');
  const A_line = (d, c) => `<path d="${d}" stroke="${c}" stroke-width="3.8" stroke-linecap="round"/>`;
  const A_UP = A_cloud(1, -8);   // a cloud with something falling out of it
  const A_ART = {
    sunny: () => A_sun(24, 24.5, 15),
    "clear-night": () => A_moon(-1, 0, 1),
    partlycloudy: () => A_sun(31.5, 17.5, 11.5) + A_cloud(-2.5, 7.5, .95),
    "partlycloudy-night": () => A_moon(13, 1, .78) + A_cloud(-2.5, 7.5, .95),
    cloudy: () => A_cloud(-1.5, -1.5, 1.08),
    fog: () => A_UP + A_line("M10 35.5h28M16 43h16", "#a9b9d6"),
    rainy: () => A_UP + A_drops([18.5, 32.5], [29.5, 32.5]),
    pouring: () => A_UP + A_drops([13.5, 31.5], [24, 35], [34.5, 31.5]),
    lightning: () => A_UP + A_bolt(16, 23, 1),
    "lightning-rainy": () => A_UP + A_drops([35, 32.5]) + A_bolt(13.5, 23, 1),
    snowy: () => A_UP + A_flake(24, 38.5, 5.4),
    "snowy-rainy": () => A_UP + A_drops([16.5, 32.5]) + A_flake(31, 38.4, 5),
    hail: () => A_UP + A_ball(18, 37.5) + A_ball(30, 37.5),
    windy: () => A_line("M6 20h23a6 6 0 1 0-5.4-8.6", "url(#w)") + A_line("M6 30h30a6 6 0 1 1-5.4 8.6", "url(#w)"),
    "windy-variant": () => A_UP + A_line("M8 36h24a3.8 3.8 0 1 1-3.4 5.5", "url(#w)"),
  };
  const A_grad = (id, y1, y2, a, b) => `<linearGradient id="${id}" x1="0" y1="${y1}" x2="0" y2="${y2}" gradientUnits="userSpaceOnUse"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const A_box = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  // cloud, sun and bolt, moon, wind
  const A_DEFS = { c: A_grad("c", 12, 36, "#f4f7fc", "#cfd9ec"), s: A_box("s", "#ffd957", "#ffb02e"), m: A_box("m", "#dbe7ff", "#9db8f0"), w: A_grad("w", 8, 44, "#a9c3ec", "#7f9fd6") };
  // on a brightened film white clouds would vanish: blue-grey ones, a deeper sun and wind
  const A_DEFS_LIGHT = { ...A_DEFS, c: A_grad("c", 12, 36, "#c3d1e8", "#7f97bf"), s: A_box("s", "#ffc42e", "#f29100"), m: A_box("m", "#9db4e6", "#6683c4"), w: A_grad("w", 8, 44, "#7f9fd6", "#5876b0") };
  function drawnIcon(k, defs = A_DEFS) {
    const b = (A_ART[k] || A_ART.cloudy)();
    return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" viewBox="1.5 2 45 45"><defs>${Object.keys(A_DEFS).filter((id) => b.includes(`url(#${id})`)).map((id) => defs[id]).join("")}</defs>${b}</svg>`);
  }
  const ICONS = { "weather-sunny": "sunny", "weather-night": "clear-night", "weather-cloudy": "cloudy", "weather-fog": "fog", "weather-hail": "hail",
    "weather-lightning": "lightning", "weather-lightning-rainy": "lightning-rainy", "weather-partly-cloudy": "partlycloudy",
    "weather-night-partly-cloudy": "partlycloudy-night", "weather-pouring": "pouring", "weather-rainy": "rainy", "weather-snowy": "snowy",
    "weather-snowy-rainy": "snowy-rainy", "weather-windy": "windy", "weather-windy-variant": "windy-variant" };
  const ICONS_CSS = Object.entries(ICONS).map(([k, f]) => `ha-icon[icon="mdi:${k}"] { color: transparent !important; background: url("${drawnIcon(f)}") center / contain no-repeat; filter: none !important; }`).join("\n");

  const ICONS_LIGHT_CSS = Object.entries(ICONS).map(([k, f]) => `:host([tone="light"]) ha-icon[icon="mdi:${k}"] { background-image: url("${drawnIcon(f, A_DEFS_LIGHT)}") !important; }`).join("\n");

  const TEXT = "var(--halcyon-text, var(--primary-text-color))", PAGE = "var(--halcyon-bg, var(--primary-background-color))";
  // tone: how the film is set for the words on it. light: brightened under dark words, dark: dimmed under light words,
  // night: a night film on a light page stays dark, with white words
  const VEIL = { light: "rgba(244,247,249,.6)", dark: "rgba(14,18,24,.55)", night: "rgba(14,18,24,.3)" };
  const GLOW = [3, 10].map((r) => `0 0 ${r}px color-mix(in srgb, var(--c24-glow) 80%, transparent)`).join(", ");
  // band: while the film runs behind the dashboard, the card is only its words and icons, in the page's colours
  const WEATHER_CSS = EDGE + `
    .bg, .wrap > video { opacity:.72; }
    .days.glass { background:var(--ha-card-background, var(--card-background-color)); border:1px solid var(--ha-card-border-color, rgba(255,255,255,.2)); box-shadow:var(--halcyon-card-shadow, none); color:${TEXT};
      backdrop-filter:blur(calc(18px * var(--halcyon-blur, 1))) saturate(1.6); -webkit-backdrop-filter:blur(calc(18px * var(--halcyon-blur, 1))) saturate(1.6); }
    :host([band]) .bg, :host([band]) ha-card::after { display:none !important; }
    :host([band]) ha-card { background:transparent !important; border:none !important; box-shadow:none !important; backdrop-filter:none !important; -webkit-backdrop-filter:none !important; }
    :host([band]) { --c24-text:${TEXT}; --c24-glow:${PAGE}; }
    :host([band][tone="night"]) { --c24-text:#fff; --c24-glow:#0e1218; }
    :host([band]) .wrap { color:var(--c24-text); }
    :host([band]) .wrap .muted, :host([band]) .days small { color:color-mix(in srgb, var(--c24-text) 88%, #888); font-weight:calc(550 + var(--halcyon-weight-shift, 0)); }
    :host([band]) .days.glass { color:var(--c24-text); background:none; border:none; box-shadow:none; backdrop-filter:none; -webkit-backdrop-filter:none; }
    :host([band]) .wrap > div:not(.bg), :host([band]) .wrap > div:not(.bg) * { text-shadow:${GLOW}; }
    :host([band]) .wrap ha-icon[icon] { filter:drop-shadow(0 1px 2px rgba(0,0,0,.28)) drop-shadow(0 2px 8px rgba(0,0,0,.22)) !important; }
    /* with the next five days: everything fits a card of four rows */
    :host([band]) .wrap:has(.days) { padding-top:18px; padding-bottom:12px; gap:4px; }
    :host([band]) .wrap:has(.days) .now { position:relative; }
    :host([band]) .wrap:has(.days) .now > div { width:100%; }
    :host([band]) .wrap:has(.days) .now > ha-icon.big { position:absolute; right:0; top:0; bottom:0; margin:auto 0; }
    :host([band]) .wrap:has(.days) .t { font-size:clamp(44px, 5vw, 60px); }
    :host([band]) .wrap:has(.days) .days.glass { padding:4px 6px; }
    :host([band]) .wrap:has(.days) .days .d { gap:2px; }
`;
  // the pop-up's light colours, mixed with the theme's text colour so they read on a light page: [colour, how much text colour]
  const LIGHT = { "#f5d76e": 38, "#b9c4ff": 40, "#f2c76b": 38, "#a9b6cc": 45, "#b7c0cf": 45, "#6fb8ff": 40, "#5a9dff": 35, "#c79bff": 35, "#e3ecff": 55, "#cfe0ff": 50, "#5ec4b6": 38, "#ff7a90": 28, "#7ee2a8": 42, "#9cc2ff": 42, "#6fd3ff": 42, "#ffb36b": 32 };
  const mixed = (c, n) => `color-mix(in srgb, ${c}, var(--halcyon-text) ${n}%)`;
  const POPUP_CSS = Object.entries(LIGHT).map(([c, n]) => `[style*="color:${c}"] { color:${mixed(c, n)} !important; } [style*="--c:${c}"] { --c:${mixed(c, n)} !important; }`).join("\n")
    + `\n.sw-d em { color:${mixed("#6fd3ff", 42)} !important; }\n${ICONS_CSS}`;

  const MASK = "linear-gradient(180deg, #000 0%, #000 34%, rgba(0,0,0,.55) 58%, rgba(0,0,0,.18) 78%, transparent 97%), linear-gradient(90deg, transparent 0, #000 6%, #000 94%, transparent 100%)";
  const still = matchMedia("(prefers-reduced-motion: reduce)"), cards = new Set();
  const LABELS = { band: "Film behind the whole dashboard" }, HELP = { band: "Off: the film stays in the card. The first weather card on a page gets the film." };
  class Coasting24Weather extends Weather {
    static getStubConfig(hass) { return { ...Weather.getStubConfig(hass), type: "custom:coasting24-weather-card" }; }
    static getConfigForm() {
      const f = Weather.getConfigForm();
      return { ...f, schema: [...f.schema, { name: "band", selector: { boolean: {} }, default: true }],
        computeLabel: (s, ...a) => LABELS[s.name] ?? f.computeLabel(s, ...a), computeHelper: (s, ...a) => HELP[s.name] ?? f.computeHelper(s, ...a) };
    }
    connectedCallback() { cards.add(this); super.connectedCallback(); }
    disconnectedCallback() {
      cards.delete(this); super.disconnectedCallback(); this._unband();
      for (const c of cards) c._film(); // another weather card on the page may take the film over
    }
    // Halcyon calls this after each draw and as the card comes and goes: the film goes behind the dashboard, or stays in the card
    _film() {
      const bg = this.shadowRoot.querySelector(".bg[data-clip]"), at = this._c?.band !== false && bg && this.isConnected ? this._page() : null;
      if (!at || (at.box.__c24Weather && at.box.__c24Weather !== this)) { this._unband(); super._film(); return; }
      if (this._at && this._at.view !== at.view) this._unband();
      this._vid?.pause(); this._vid?.remove(); this._vid = null;
      let band = this._bandEl;
      if (!band) {
        band = this._bandEl = document.createElement("div"); band.className = "coasting24-band"; band.setAttribute("aria-hidden", "true");
        band.style.cssText = `position:absolute; inset:0 0 auto 0; aspect-ratio:16/9; z-index:0; pointer-events:none; overflow:hidden; opacity:.85; background:center/cover no-repeat; -webkit-mask-image:${MASK}; mask-image:${MASK}; -webkit-mask-composite:source-in; mask-composite:intersect; -webkit-mask-repeat:no-repeat; mask-repeat:no-repeat;`;
        const veil = document.createElement("div"); veil.className = "veil"; veil.style.cssText = "position:absolute; inset:0; transition:background .6s;"; band.append(veil);
        this._size = new ResizeObserver(() => this._tone()); this._size.observe(band); this._size.observe(this);
      }
      if (band.parentNode !== at.box) at.box.prepend(band);
      at.box.__c24Weather = this; this._at = at;
      Object.assign(at.view.style, { position: "relative", zIndex: "1" });
      band.style.backgroundImage = bg.style.backgroundImage;
      let v = band.querySelector("video");
      if (still.matches) v?.remove();
      else {
        if (!v || v.dataset.src !== bg.dataset.clip) {
          v?.remove(); v = document.createElement("video");
          v.muted = v.loop = v.autoplay = v.playsInline = v.disablePictureInPicture = true;
          for (const a of ["muted", "playsinline", "disableremoteplayback"]) v.setAttribute(a, "");
          v.style.cssText = "position:absolute; inset:0; width:100%; height:100%; object-fit:cover;";
          v.dataset.src = v.src = bg.dataset.clip; band.prepend(v);
        }
        if (v.paused) v.play().catch(() => {});
      }
      this.toggleAttribute("band", true); this._tone();
    }
    _tone() {
      const band = this._bandEl; if (!band) return;
      const wide = band.clientWidth, high = `${Math.floor(wide * 9 / 16)}px`; // whole pixels: half a pixel shows as a thin line under the film
      if (wide && band.style.height !== high) { band.style.aspectRatio = "auto"; band.style.height = high; }
      let tone = this._h?.themes?.darkMode ? "dark" : "light";
      // white words need the dark film behind all of the card: further down the film fades into the light page
      if (tone === "light" && /night/.test(this.shadowRoot.querySelector(".bg[data-clip]")?.dataset.clip || "")) {
        const b = band.getBoundingClientRect(), c = this.getBoundingClientRect();
        if (b.height && c.height && c.bottom - b.top <= b.height * .5) tone = "night";
      }
      if (this.getAttribute("tone") !== tone) this.setAttribute("tone", tone);
      band.querySelector(".veil").style.background = VEIL[tone];
    }
    // the dashboard page this card is on, or null in a pop-up, a preview or another kind of page
    _page() {
      for (let n = this, i = 0; n && i < 40; i++) { if (n.localName === "hui-view") { const box = n.parentElement; return box?.id === "view" ? { view: n, box } : null; } n = n.parentNode || n.host; }
      return null;
    }
    _unband() {
      this.toggleAttribute("band", false); this.removeAttribute("tone"); this._size?.disconnect(); this._size = null;
      const at = this._at; if (!at) return;
      this._at = null; this._bandEl?.remove(); this._bandEl = null;
      if (at.box.__c24Weather === this) at.box.__c24Weather = null;
      at.view.style.removeProperty("position"); at.view.style.removeProperty("z-index");
    }
    // the pop-up is Halcyon's own; only the one opened from this card gets the drawn icons and the darker colours
    _more(id) {
      super._more(id);
      if (id !== this._c.entity) return;
      const all = [document, document.querySelector("home-assistant")?.shadowRoot].flatMap((r) => (r ? [...r.querySelectorAll("halcyon-popup")] : []));
      const card = all.at(-1)?.shadowRoot?.querySelector("halcyon-weather-card");
      if (card?._c && !card._c.css?.includes(POPUP_CSS)) card.setConfig({ ...card._c, css: (card._c.css || "") + POPUP_CSS });
    }
  }
  Coasting24Weather.css = Weather.css + WEATHER_CSS + ICONS_CSS + "\n" + ICONS_LIGHT_CSS;

  window.customCards = window.customCards || [];
  for (const [tag, cls, name, description] of [
    ["coasting24-welcome-card", Coasting24Welcome, "Coasting24 Welcome", "Halcyon's Welcome card with the glass edge and the clear sky of the Coasting24 themes."],
    ["coasting24-weather-card", Coasting24Weather, "Coasting24 Weather", "The weather without a box: its film runs behind the whole dashboard, with drawn icons."],
  ]) {
    if (!customElements.get(tag)) customElements.define(tag, cls);
    if (!window.customCards.some((c) => c.type === tag)) window.customCards.push({ type: tag, name, description, preview: true });
  }
})();

// Draws real cards in a made-up home, taps them, and checks which service each tap calls.
// Run by tests/test_cards.mjs, which prints what this page sends back.
import { home, SERVICES } from "./home.js";
import { sweeps } from "./sweeps.js";

const ha = document.createElement("home-assistant");
document.body.append(ha);
const errors = [];
// a browser says "ResizeObserver loop" when it lays something out one frame later, as on a slow computer: not a script that failed
addEventListener("error", (e) => { if (!/^ResizeObserver loop/.test(e.message)) errors.push(e.message || "a script failed"); });
addEventListener("unhandledrejection", (e) => errors.push(e.reason?.message || String(e.reason)));
await import("/halcyon_static/halcyon-cards.js");
// the editors load the first time one is asked for, as when Home Assistant opens Edit card, and not before
const lazy = !customElements.get("halcyon-card-editor");
const firstEditor = await customElements.get("halcyon-light-card").getConfigElement();

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const show = (v) => JSON.stringify(v);
const same = (a, b) => show(a) === show(b);
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
const fail = (text) => { throw new Error(text); };

// A new home and a new card. A card keeps a device under a spinner after a tap and ignores more taps until its state
// changes, also in the next card, so every device changes state once in between.
function card(name, config, change = {}) {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home();
  for (const [id, state] of Object.entries(change)) hass.states[id] = { ...hass.states[id], state };
  const el = document.createElement(`halcyon-${name}-card`);
  el.setConfig({ type: `custom:halcyon-${name}-card`, ...config });
  el.hass = { ...hass, states: Object.fromEntries(Object.entries(hass.states).map(([id, s]) => [id, { ...s, state: "changed" }])) };
  el.hass = hass;
  document.body.append(el);
  return el;
}
const find = (el, selector) => el.shadowRoot.querySelector(selector) || fail(`nothing to tap at ${selector}`);
const tap = (el, selector) => find(el, selector).click();
// exactly these calls, in this order: [["lock.unlock", { entity_id: ... }]]
function called(...want) {
  const got = ha.hass.calls.map((c) => [c.service, sorted(c.data)]), exp = want.map(([s, d]) => [s, sorted(d)]);
  if (!same(got, exp)) fail(`called ${show(got)}, expected ${show(exp)}`);
}
const popup = async (id) => {
  card("light", { entity: "light.hall" }).remove(); // a new home, with nothing waiting
  window.Halcyon.popup(id);
  await wait(20);
  return document.querySelector("halcyon-popup") || fail("no pop-up opened");
};

// runs fn with the clock at this time of today
const at = (time, fn) => {
  const Real = Date, t = new Real(); t.setHours(...time.split(":").map(Number), 0, 0);
  window.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [t.getTime()])); } static now() { return t.getTime(); } };
  try { return fn(); } finally { window.Date = Real; }
};

const tests = {};
const test = (name, run) => { if (tests[name]) fail(`two tests called ${name}`); tests[name] = run; };
const on = (e, more) => ({ entity_id: e, ...more });

// ---------- Locks: lock or unlock by state. There is no lock.toggle.
for (const [id, service] of [["lock.front_door", "lock.unlock"], ["lock.back_door", "lock.lock"]]) {
  const was = service === "lock.unlock" ? "a locked" : "an unlocked";
  test(`Devices card: ${was} lock calls ${service}`, () => { tap(card("devices", { entities: [id] }), `[data-act=toggle][data-e="${id}"]`); called([service, on(id)]); });
  test(`Room card: ${was} lock calls ${service}`, () => { tap(card("room", { name: "Hall", entities: [id] }), `[data-act=toggle][data-e="${id}"]`); called([service, on(id)]); });
  test(`Security card: its button on ${was} lock calls ${service}`, () => { tap(card("security", { entities: [id], action: id }), ".wide"); called([service, on(id)]); });
  test(`Adaptive card: ${was} lock calls ${service}`, () => { tap(card("adaptive", { entity: id }), `[data-svc="${service}"]`); called([service, on(id)]); });
  test(`Pop-up: ${was} lock calls ${service}`, async () => { const p = await popup(id); const b = p.shadowRoot.querySelector(`[data-svc="${service}"]`) || p.shadowRoot.querySelector("halcyon-control-card, halcyon-adaptive-card")?.shadowRoot.querySelector(`[data-svc="${service}"]`); (b || fail("no button")).click(); called([service, on(id)]); });
}

// ---------- One switch on a Devices card, for every kind of device
for (const [id, service, more] of [
  ["light.desk", "light.toggle"], ["switch.kettle", "switch.toggle"], ["input_boolean.guests", "input_boolean.toggle"], ["fan.bedroom", "fan.toggle"],
  ["humidifier.bedroom", "humidifier.toggle"], ["cover.blinds", "cover.toggle"], ["valve.garden", "valve.toggle"], ["media_player.speaker", "media_player.toggle"],
  ["scene.movie", "scene.turn_on"], ["script.good_night", "script.turn_on"], ["button.restart", "button.press"],
  ["climate.living_room", "climate.turn_off"], ["climate.bedroom", "climate.turn_on"], ["climate.office", "climate.set_hvac_mode", { hvac_mode: "heat_cool" }],
  ["vacuum.robot", "vacuum.start"], ["vacuum.upstairs", "vacuum.return_to_base"],
]) test(`Devices card: ${id} calls ${service}`, () => { tap(card("devices", { entities: [id] }), `[data-act=toggle][data-e="${id}"]`); called([service, on(id, more)]); });

// ---------- Settings a theme can leave out
test("Settings a theme can leave out: each is drawn where it says, and without them nothing changes", () => {
  const root = document.documentElement, css = (el, sel, prop, part) => getComputedStyle(find(el, sel), part)[prop];
  const looks = () => {
    const mode = css(card("modes", { entities: ["scene.movie", "input_boolean.guests"] }), ".m", "boxShadow");
    const d = card("devices", { style: "large", entities: [{ entity: "light.desk", room: "Office" }, { entity: "switch.kettle", room: "Kitchen" }] }, { "switch.kettle": "unavailable" });
    return { mode, tab: css(d, ".tab.on", "boxShadow"), gone: css(d, ".dev.gone", "boxShadow") };
  };
  const own = { "--halcyon-button-shadow": "inset 0 0 0 1px rgb(4, 5, 6)", "--halcyon-offline-line": "rgb(7, 8, 9)" }, was = looks();
  if (was.mode !== "none" || was.tab !== "none" || !was.gone.includes("rgba(127, 127, 127, 0.2)")) fail(`without them: ${show(was)}`);
  try {
    for (const [k, v] of Object.entries(own)) root.style.setProperty(k, v);
    const now = looks(); if (!now.mode.includes("rgb(4, 5, 6)") || !now.tab.includes("rgb(4, 5, 6)") || !now.gone.includes("rgb(7, 8, 9)")) fail(show(now));
  } finally { for (const k of Object.keys(own)) root.style.removeProperty(k); }
});

// ---------- Holding a tile
const press = (el, type, more) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, cancelable: true, isPrimary: true, pointerId: 7, pointerType: "touch", button: type === "pointermove" ? -1 : 0, clientX: 50, clientY: 50, ...more }));
async function hold(el, selector, ms = 560, move = 0) {
  const b = find(el, selector); press(b, "pointerdown"); if (move) { await wait(60); press(b, "pointermove", { clientY: 50 + move }); }
  await wait(ms); press(b, "pointerup", { clientY: 50 + move }); b.click(); await wait(300); // the click a browser sends after it
}
const RUN = { action: "perform-action", perform_action: "script.turn_on", target: { entity_id: "script.good_night" } }, ran = ["script.turn_on", on("script.good_night")];
const KETTLE = { entities: [{ entity: "switch.kettle", hold_action: RUN }], style: "large" }, SWITCH_OF = "[data-act=toggle]";
const opened = () => document.querySelectorAll("halcyon-popup").length;
test("Editors: not loaded with the cards, and there once one is opened, with all they need", () => {
  if (!lazy) fail("halcyon-editor.js was loaded with the cards");
  if (firstEditor.localName !== "halcyon-card-editor" || firstEditor.card !== customElements.get("halcyon-light-card")) fail("the light card got no editor of its own");
  for (const tag of ["halcyon-card-editor", "halcyon-canvas-editor", "halcyon-canvas-studio", "halcyon-strategy-editor", "ha-selector-halcyon_colour"]) if (!customElements.get(tag)) fail(`${tag} is missing`);
  const none = Object.entries(window.__halcyonShared).filter(([, v]) => v === undefined).map(([k]) => k);
  if (none.length) fail(`window.__halcyonShared has nothing for ${none.join(", ")}`);
});
test("Devices card: a hold runs the action, not the tap", async () => { await hold(card("devices", KETTLE), ".dev"); called(ran); if (opened()) fail("the tap's pop-up opened too"); });
test("Devices card: a hold on the tile's switch doesn't switch it", async () => { await hold(card("devices", KETTLE), SWITCH_OF); called(ran); });
test("Devices card: a hold on a compact tile", async () => { await hold(card("devices", { ...KETTLE, style: "compact" }), SWITCH_OF); called(ran); });
test("Devices card: a short press is a tap", async () => { await hold(card("devices", KETTLE), SWITCH_OF, 200); called(["switch.toggle", on("switch.kettle")]); });
test("Devices card: a finger that moves isn't a hold", async () => { const el = card("devices", KETTLE), b = find(el, ".dev"); press(b, "pointerdown"); press(b, "pointermove", { clientY: 64 }); await wait(560); press(b, "pointerup", { clientY: 64 }); called(); });
test("Devices card: a finger that shakes a little still holds", async () => { await hold(card("devices", KETTLE), ".dev", 560, 6); called(ran); });
test("Devices card: a scroll calls a hold off", async () => { const b = find(card("devices", KETTLE), ".dev"); press(b, "pointerdown"); await wait(100); press(b, "pointercancel"); await wait(500); called(); });
test("Devices card: the tap after a hold works", async () => { const el = card("devices", KETTLE); await hold(el, ".dev"); tap(el, SWITCH_OF); called(ran, ["switch.toggle", on("switch.kettle")]); });
test("Devices card: hold_action on the card works on the held device", async () => { await hold(card("devices", { entities: ["light.desk", "switch.kettle"], hold_action: { action: "toggle" } }), '[data-act=more][data-e="switch.kettle"]'); called(["switch.toggle", on("switch.kettle")]); });
test("Devices card: hold_action none on a tile leaves the card's out", async () => { await hold(card("devices", { entities: [{ entity: "switch.kettle", hold_action: { action: "none" } }], hold_action: RUN }), SWITCH_OF); called(["switch.toggle", on("switch.kettle")]); });
test("Devices card: a hold opens a pop-up of your own, and it stays open", async () => {
  await hold(card("devices", { entities: [{ entity: "switch.kettle", hold_action: { action: "fire-dom-event", halcyon_popup: "input_select.mode", halcyon_popup_options: { name: "Coffee", buttons: [{ name: "Go", tap_action: RUN }] } } }] }), "[data-act=more]");
  const c = document.querySelector("halcyon-popup")?.shadowRoot.querySelector("halcyon-control-card") || fail("no pop-up");
  tap(c, "[data-act=hact]"); called(ran);
});
test("Devices card: the phone's own menu stays away while you hold, and only then", () => {
  const b = find(card("devices", KETTLE), ".dev"), menu = (t) => !b.dispatchEvent(new PointerEvent("contextmenu", { bubbles: true, composed: true, cancelable: true, pointerType: t }));
  const before = menu("touch"); press(b, "pointerdown"); const during = menu("touch"); press(b, "pointerup"); if (before || !during || menu("mouse")) fail(`${before}, ${during}`); });

// ---------- Pop-ups go inside Home Assistant's own element: outside it, its icons can't follow a device's state
test("Pop-up: it opens inside Home Assistant's element, and goes when it closes", async () => {
  card("light", { entity: "light.hall" }).remove();
  const real = document.createElement("home-assistant"), root = real.attachShadow({ mode: "open" }); real.hass = ha.hass; ha.before(real); // one with a shadow root, as in a running Home Assistant
  try {
    window.Halcyon.popup("lock.front_door"); await wait(20);
    const p = root.querySelector("halcyon-popup") || fail("it isn't in Home Assistant's element"); if (opened()) fail("it is on the page itself");
    let asked = null; real.addEventListener("hass-more-info", (e) => { asked = e.detail.entityId; });
    tap(p, "[data-act=ha]"); await wait(50);
    if (asked !== "lock.front_door") fail("All settings didn't ask for Home Assistant's own dialog"); if (root.querySelector("halcyon-popup")) fail("it is still there after closing");
  } finally { real.remove(); }
});

// ---------- TV remotes: every integration has its own names for the keys
const KEYS = ["up", "down", "left", "right", "ok", "back", "home", "vol_up", "vol_down", "mute"];
for (const [name, id, codes] of [
  ["Android TV Remote", "remote.tv", "DPAD_UP DPAD_DOWN DPAD_LEFT DPAD_RIGHT DPAD_CENTER BACK HOME VOLUME_UP VOLUME_DOWN VOLUME_MUTE"],
  ["ADB", "remote.tv_adb", "UP DOWN LEFT RIGHT CENTER BACK HOME VOLUME_UP VOLUME_DOWN MUTE"],
  ["Roku", "remote.roku", "up down left right select back home volume_up volume_down volume_mute"],
]) KEYS.forEach((key, i) => test(`Remote card, ${name}: ${key} sends ${codes.split(" ")[i]}`, () => {
  tap(card("remote", { entity: id }), `[data-k=${key}]`);
  called(["remote.send_command", on(id, { command: codes.split(" ")[i] })]);
}));
test("Remote card, LG: OK goes through webostv.button", () => { tap(card("remote", { entity: "media_player.lg" }), "[data-k=ok]"); called(["webostv.button", on("media_player.lg", { button: "ENTER" })]); });
test("Remote card: your own command wins", () => { tap(card("remote", { entity: "remote.tv", commands: { ok: "ENTER" } }), "[data-k=ok]"); called(["remote.send_command", on("remote.tv", { command: "ENTER" })]); });
test("Remote card: the player takes the volume when it can", () => { tap(card("remote", { entity: "remote.tv", media: "media_player.speaker" }), "[data-k=vol_up]"); called(["media_player.volume_up", on("media_player.speaker")]); });
test("Remote card: mute asks for the other state", () => { tap(card("remote", { entity: "remote.tv", media: "media_player.speaker" }), "[data-k=mute]"); called(["media_player.volume_mute", on("media_player.speaker", { is_volume_muted: true })]); });
test("Remote card: an app starts as an activity", () => { tap(card("remote", { entity: "remote.tv" }), '[data-app="Music"]'); called(["remote.turn_on", on("remote.tv", { activity: "Music" })]); });

// ---------- The other cards
test("Climate card: plus raises by one step", () => { tap(card("climate", { entity: "climate.living_room" }), "[data-act=up]"); called(["climate.set_temperature", on("climate.living_room", { temperature: 21.5 })]); });
test("Climate card: minus lowers by one step", () => { tap(card("climate", { entity: "climate.living_room", dial: "ticks" }), "[data-act=down]"); called(["climate.set_temperature", on("climate.living_room", { temperature: 20.5 })]); });
test("Climate card: a mode", () => { tap(card("climate", { entity: "climate.living_room" }), "[data-mode=cool]"); called(["climate.set_hvac_mode", on("climate.living_room", { hvac_mode: "cool" })]); });
test("Adaptive card: two quick taps on plus make one call", async () => {
  const el = card("adaptive", { entity: "climate.living_room" });
  tap(el, '[data-act=step][data-d="1"]'); tap(el, '[data-act=step][data-d="1"]');
  await wait(700);
  called(["climate.set_temperature", on("climate.living_room", { temperature: 22 })]);
});
test("Light card: the bulb", () => { tap(card("light", { entity: "light.desk" }), "[data-act=toggle]"); called(["light.toggle", on("light.desk")]); });
test("Light card: a colour", () => { tap(card("light", { entity: "light.desk" }), "[data-act=color]"); called(["light.turn_on", on("light.desk", { rgb_color: [255, 180, 107] })]); });
const slide = (el, part) => {
  const bar = find(el, ".slider"), r = bar.getBoundingClientRect();
  bar.setPointerCapture = () => {}; // a made-up pointer can't be captured
  for (const type of ["pointerdown", "pointermove", "pointerup"]) bar.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: r.left + r.width * part, clientY: r.top + 5, bubbles: true, composed: true }));
};
test("Light card: the slider calls once, when you let go", () => { slide(card("light", { entity: "light.desk" }), 0.75); called(["light.turn_on", on("light.desk", { brightness_pct: 75 })]); });
test("Light card: the slider lets a vertical swipe scroll without changing the light", () => {
  const el = card("light", { entity: "light.desk" }), bar = find(el, ".slider"), r = bar.getBoundingClientRect();
  if (getComputedStyle(bar).touchAction !== "pan-y") fail("the slider blocks the browser's vertical scroll");
  const before = bar.getAttribute("aria-valuenow"), x = Math.round(r.left + r.width * (before === "25" ? 0.75 : 0.25));
  bar.setPointerCapture = () => {}; // a made-up pointer can't be captured
  press(bar, "pointerdown", { clientX: x });
  if (bar.getAttribute("aria-valuenow") === before) fail("the preview did not move");
  press(bar, "pointercancel", { clientX: x });
  const again = find(el, ".slider");
  if (again.getAttribute("aria-valuenow") !== before || again.querySelector("b").textContent !== `${before}%`) fail("the preview did not reset");
  press(again, "pointerup", { clientX: x });
  called();
});
test("Light card: the slider at zero turns it off", () => { slide(card("light", { entity: "light.desk" }), 0); called(["light.turn_off", on("light.desk")]); });
test("Media card: play or pause", () => { tap(card("media", { entity: "media_player.speaker" }), '[data-svc="media_player.media_play_pause"]'); called(["media_player.media_play_pause", on("media_player.speaker")]); });
// phone_media: on a phone a row for each player, in place of the large player
for (const phone of [true, false]) for (const now of [true, false]) test(`Welcome card, phone_media on a ${phone ? "phone" : "computer"}${now ? " with phone_now" : ""}`, () => {
  const real = window.matchMedia; window.matchMedia = (q) => (q.includes("640") ? { matches: phone } : real(q));
  try {
    const el = card("welcome", { weather: "weather.home", media: ["media_player.speaker", "media_player.kitchen"], player: true, phone_media: true, ...(now ? { phone_now: true } : {}) });
    const rows = [...el.shadowRoot.querySelectorAll(".pm .pr")].map((b) => b.dataset.e), want = phone ? ["media_player.speaker"] : [];
    if (now && phone && el.shadowRoot.querySelectorAll(".pnow .pm .pr").length !== 1) fail("no row in the now card");
    if (!same([...new Set(rows)], want)) fail(`rows for ${show(rows)}, expected ${show(want)}`);
    if (el.hasAttribute("np") === phone) fail(phone ? "the large player shows" : "the large player is missing");
  } finally { window.matchMedia = real; }
});
test("Media card: the volume", () => {
  const vol = find(card("media", { entity: "media_player.speaker" }), "input.vol");
  vol.value = 25; vol.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  called(["media_player.volume_set", on("media_player.speaker", { volume_level: 0.25 })]);
});
// speakers: Bath leads a group with Attic, Patio is on its own
const joins = (el) => [...el.shadowRoot.querySelectorAll("[data-act=join]")].map((b) => `${b.dataset.e.split(".")[1]} ${b.getAttribute("aria-checked")}`).join(", ");
const mate = (id) => `[data-act=join][data-e="media_player.${id}"]`, GROUP = { entity: "media_player.bath", group: true };
test("Media card: group lists the other speakers that can join", () => { const got = joins(card("media", GROUP)); if (got !== "attic true, patio false") fail(got); });
test("Media card: no speakers without group, or for a player that can't join", () => {
  const got = [joins(card("media", { entity: "media_player.bath" })), joins(card("media", { entity: "media_player.speaker", group: true }))].join(""); if (got) fail(got); });
test("Media card: speakers limits the list", () => { const got = joins(card("media", { entity: "media_player.bath", speakers: ["media_player.patio", "media_player.speaker"] })); if (got !== "patio false") fail(got); });
test("Media card: a speaker joins, and the others stay", () => { tap(card("media", GROUP), mate("patio")); called(["media_player.join", on("media_player.bath", { group_members: ["media_player.attic", "media_player.patio"] })]); });
test("Media card: a speaker leaves", () => { const el = card("media", GROUP); tap(el, mate("attic")); called(["media_player.unjoin", on("media_player.attic")]); if (joins(el) !== "attic false, patio false") fail(joins(el)); });
test("Media card: joining from a speaker that follows goes to the leader", () => { tap(card("media", { entity: "media_player.attic", group: true }), mate("patio")); called(["media_player.join", on("media_player.bath", { group_members: ["media_player.attic", "media_player.patio"] })]); });
test("Media card: a first speaker joins a player on its own", () => { tap(card("media", { entity: "media_player.patio", group: true }), mate("bath")); called(["media_player.join", on("media_player.patio", { group_members: ["media_player.bath"] })]); });
test("Media card: a refused join goes back", async () => { const el = card("media", GROUP); el.hass.callService = () => Promise.reject(new Error("no")); tap(el, mate("patio")); const at = joins(el); await wait(20);
  if (at !== "attic true, patio true" || joins(el) !== "attic true, patio false") fail(`${at}, then ${joins(el)}`); });
test("Pop-up: a player's speakers", async () => { const c = (await popup("media_player.bath")).shadowRoot.querySelector("halcyon-control-card"); tap(c, mate("patio")); called(["media_player.join", on("media_player.bath", { group_members: ["media_player.attic", "media_player.patio"] })]); });
test("Adaptive card: speakers: false leaves them out", () => { const got = joins(card("adaptive", { entity: "media_player.bath", speakers: false })); if (got) fail(got); });
test("Modes card: a scene", () => { tap(card("modes", { entities: ["scene.movie"] }), "[data-act=toggle]"); called(["scene.turn_on", on("scene.movie")]); });
test("Modes card: a dropdown's option", () => { tap(card("modes", { entity: "input_select.mode" }), '[data-o="Night"]'); called(["input_select.select_option", on("input_select.mode", { option: "Night" })]); });
for (const [what, item, shows] of [
  ["without conditions", {}, true], ["in its state", { when: "Day", when_entity: "input_select.mode" }, true], ["in one of its states", { when: ["Night", "Day"], when_entity: "input_select.mode" }, true],
  ["in another state", { when: "Night", when_entity: "input_select.mode" }, false], ["before a time", { before: "09:00" }, true], ["after a time", { after: "09:00" }, false],
  ["from its time on", { after: "08:30" }, true], ["until its time", { before: "08:30" }, false], ["past midnight", { after: "22:00", before: "09:00" }, true], ["between two times", { after: "07:00", before: "08:00" }, false],
  ["a time YAML read as minutes", { before: 600 }, true], ["the time but not the state", { before: "09:00", when: "Night", when_entity: "input_select.mode" }, false],
]) test(`Modes card: a button ${what} ${shows ? "shows" : "is hidden"}`, () => at("08:30", () => {
  const el = card("modes", { entities: ["script.good_night", { entity: "scene.movie", ...item }] });
  if (!!el.shadowRoot.querySelector('[data-e="scene.movie"]') !== shows) fail(shows ? "it is hidden" : "it shows");
  if (el.hidden) fail("the card hid itself with a button left");
}));
test("Modes card: gone while no button is due, back in time", () => {
  let el; const told = [];
  at("09:00", () => { el = card("modes", { entities: [{ entity: "scene.movie", before: "09:00" }] }); el.addEventListener("card-visibility-changed", (ev) => told.push(ev.detail.value)); });
  if (!el.hidden) fail("the card still shows");
  el._far = true; at("08:59", () => el._paint());
  if (el.hidden || !same(told, [true])) fail("the card didn't come back");
  tap(el, "[data-act=toggle]"); called(["scene.turn_on", on("scene.movie")]);
});
// ---------- Conditions on items: visibility, Home Assistant's own conditions, on an item of any list
const MODE = { entity: "input_select.mode" }; // its state is Day
for (const [what, visibility, shows] of [
  ["a state it is in", [{ condition: "state", ...MODE, state: "Day" }], true],
  ["one of its states", [{ condition: "state", ...MODE, state: ["Night", "Day"] }], true],
  ["a state it isn't in", [{ condition: "state", ...MODE, state: "Night" }], false],
  ["state_not", [{ condition: "state", ...MODE, state_not: "Day" }], false],
  ["the state of an attribute", [{ condition: "state", entity: "media_player.lg", attribute: "source", state: "Films" }], true],
  ["the older way without condition", [{ entity: "input_select.mode", state: "Day" }], true],
  ["the item's own entity", [{ condition: "state", state: "off" }], true],
  ["an entity missing", [{ condition: "state", entity: "light.nowhere", state: "on" }], false],
  ["a single condition, not a list", { condition: "state", ...MODE, state: "Day" }, true],
  ["above a number", [{ condition: "numeric_state", entity: "sensor.temperature", above: 20 }], true],
  ["below a number", [{ condition: "numeric_state", entity: "sensor.temperature", below: 20 }], false],
  ["between two numbers", [{ condition: "numeric_state", entity: "sensor.temperature", above: 21, below: 22 }], true],
  ["a number from an attribute", [{ condition: "numeric_state", entity: "media_player.kitchen", attribute: "volume_level", above: 0.5 }], false],
  ["a list attribute counts its items", [{ condition: "numeric_state", entity: "media_player.bath", attribute: "group_members", above: 1 }], true],
  ["an empty list counts 0", [{ condition: "numeric_state", entity: "media_player.patio", attribute: "group_members", below: 2 }], true],
  ["a state that isn't a number", [{ condition: "numeric_state", ...MODE, above: 0 }], false],
  ["after a time", [{ condition: "time", after: "08:00" }], true],
  ["before a time", [{ condition: "time", before: "08:00" }], false],
  ["past midnight", [{ condition: "time", after: "22:00", before: "09:00" }], true],
  ["on another weekday", [{ condition: "time", weekdays: [] }], true],
  ["a user", [{ condition: "user", users: ["ana"] }], true],
  ["another user", [{ condition: "user", users: ["bo"] }], false],
  ["a screen it fits", [{ condition: "screen", media_query: "(min-width: 1px)" }], true],
  ["a screen it doesn't fit", [{ condition: "screen", media_query: "(max-width: 1px)" }], false],
  ["or", [{ condition: "or", conditions: [{ condition: "state", ...MODE, state: "Night" }, { condition: "user", users: ["ana"] }] }], true],
  ["and", [{ condition: "and", conditions: [{ condition: "state", ...MODE, state: "Day" }, { condition: "user", users: ["bo"] }] }], false],
  ["not", [{ condition: "not", conditions: [{ condition: "state", ...MODE, state: "Night" }] }], true],
  ["every one of a list", [{ condition: "state", ...MODE, state: "Day" }, { condition: "time", before: "08:00" }], false],
  ["an empty list", [], true],
]) test(`Visibility: a Modes button with ${what} ${shows ? "shows" : "is hidden"}`, () => at("08:30", () => {
  const el = card("modes", { entities: ["script.good_night", { entity: "switch.kettle", visibility }] });
  if (!!el.shadowRoot.querySelector('[data-e="switch.kettle"]') !== shows) fail(shows ? "it is hidden" : "it shows");
}));
test("Visibility: a weekday it isn't is hidden", () => {
  const today = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date().getDay()];
  const el = card("modes", { entities: ["script.good_night", { entity: "switch.kettle", visibility: [{ condition: "time", weekdays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"].filter((d) => d !== today) }] }] });
  if (el.shadowRoot.querySelector('[data-e="switch.kettle"]')) fail("it shows");
});
// Group shows while the speaker plays alone, Ungroup while it is in a group
const GROUPING = (id) => ({ entities: [
  { entity: "script.good_night", name: "Group", visibility: [{ condition: "numeric_state", entity: id, attribute: "group_members", below: 2 }] },
  { entity: "input_boolean.guests", name: "Ungroup", visibility: [{ condition: "numeric_state", entity: id, attribute: "group_members", above: 1 }] }] });
const names = (el) => [...el.shadowRoot.querySelectorAll("button.m b")].map((b) => b.textContent).join(", ");
test("Visibility: Ungroup while a speaker is in a group", () => { const got = names(card("modes", GROUPING("media_player.bath"))); if (got !== "Ungroup") fail(`shows ${got}`); });
test("Visibility: Group while a speaker plays alone", () => { const got = names(card("modes", GROUPING("media_player.patio"))); if (got !== "Group") fail(`shows ${got}`); });
test("Visibility: a button comes back when its condition holds", () => {
  const el = card("modes", GROUPING("media_player.patio")), h = ha.hass, p = h.states["media_player.patio"];
  el.hass = { ...h, states: { ...h.states, "media_player.patio": { ...p, attributes: { ...p.attributes, group_members: ["media_player.patio", "media_player.bath"] }, last_updated: new Date().toISOString() } } };
  if (names(el) !== "Ungroup") fail(`shows ${names(el)}`);
  tap(el, "[data-act=toggle]"); called(["input_boolean.toggle", on("input_boolean.guests")]);
});
test("Visibility: the Modes card steps aside with every button hidden", () => {
  const el = card("modes", { entities: [{ entity: "scene.movie", visibility: [{ condition: "user", users: ["bo"] }] }] });
  if (!el.hidden) fail("the card still shows");
});
test("Visibility: the editor's preview shows every item", () => {
  const el = card("modes", { entities: ["script.good_night", { entity: "switch.kettle", visibility: [{ condition: "user", users: ["bo"] }] }] });
  el._pk = true; el._redraw();
  if (!el.shadowRoot.querySelector('[data-e="switch.kettle"]')) fail("it is hidden");
});
test("Visibility: a template condition shows once Home Assistant answers true", async () => {
  const el = card("modes", { entities: ["script.good_night", { entity: "switch.kettle", visibility: [{ condition: "template", value_template: "{{ is_state('switch.kettle', 'off') }}" }] }] });
  if (el.shadowRoot.querySelector('[data-e="switch.kettle"]')) fail("it shows before the answer");
  let answer; const h = ha.hass;
  el._untext(); el.hass = { ...h, connection: { ...h.connection, subscribeMessage: (cb) => { answer = cb; return Promise.resolve(() => {}); } } };
  answer?.({ result: true }); await wait(0);
  if (!el.shadowRoot.querySelector('[data-e="switch.kettle"]')) fail("it is hidden after the answer");
});
test("Visibility: an Adaptive card button runs its own action when one before it is hidden", () => {
  const el = card("adaptive", { entity: "switch.kettle", sections: ["buttons"], buttons: [
    { name: "Hidden", visibility: [{ condition: "user", users: ["bo"] }], tap_action: { action: "perform-action", perform_action: "scene.turn_on", target: { entity_id: "scene.movie" } } },
    { name: "Shown", tap_action: RUN }] });
  tap(el, "[data-act=hact]"); called(ran);
});
// ---------- The Adaptive card's top button: head_actions, the first one that holds, ahead of head_states, head_action_on and head_action
const runs = (id) => ({ action: "perform-action", perform_action: "button.press", target: { entity_id: id } }), pressed = (id) => ["button.press", on(id)];
const POWER = { entity: "switch.kettle", state: "off", action: "perform-action", perform_action: "switch.turn_on", target: { entity_id: "switch.kettle" }, icon: "mdi:power", name: "Power on" };
const VACUUM = { entity: "vacuum.upstairs", head_states: { cleaning: { ...runs("button.pause"), icon: "mdi:pause", name: "Pause" }, paused: { ...runs("button.resume"), icon: "mdi:play", name: "Resume" } }, head_action: runs("button.start"), head_name: "Start it" };
const HEAD = "[data-act=hact][data-k=head]";
// the top button's name and icon, then what a tap on it calls
const top = (el, name, icon, ...calls) => {
  const b = find(el, HEAD), got = [b.getAttribute("aria-label"), b.querySelector("ha-icon").getAttribute("icon")];
  if (!same(got, [name, icon])) fail(`shows ${show(got)}, expected ${show([name, icon])}`);
  b.click(); called(...calls);
};
test("Top button: head_actions turns the power on first, then head_states pauses and resumes", () => {
  const config = { ...VACUUM, head_actions: [POWER] }, power = ["switch.turn_on", on("switch.kettle")];
  top(card("adaptive", config), "Power on", "mdi:power", power);
  top(card("adaptive", config, { "vacuum.upstairs": "paused" }), "Power on", "mdi:power", power);
  top(card("adaptive", config, { "switch.kettle": "on" }), "Pause", "mdi:pause", pressed("button.pause"));
  top(card("adaptive", config, { "switch.kettle": "on", "vacuum.upstairs": "paused" }), "Resume", "mdi:play", pressed("button.resume"));
});
test("Top button: head_actions turns the power on while the card's own entity is unavailable", () => {
  for (const entity of ["vacuum.upstairs", "sensor.temperature"]) top(card("adaptive", { ...VACUUM, entity, head_actions: [POWER] }, { [entity]: "unavailable" }), "Power on", "mdi:power", ["switch.turn_on", on("switch.kettle")]);
});
test("Top button: head_actions redraws when the other entity changes", () => {
  const el = card("adaptive", { ...VACUUM, head_actions: [POWER] }), hass = ha.hass;
  if (find(el, HEAD).getAttribute("aria-label") !== "Power on") fail("it doesn't start with Power on");
  hass.states = { ...hass.states, "switch.kettle": { ...hass.states["switch.kettle"], state: "on" } };
  el.hass = { ...hass };
  top(el, "Pause", "mdi:pause", pressed("button.pause"));
});
test("Top button: a tap runs the head action it shows, also when the state has changed since", () => {
  const el = card("adaptive", { ...VACUUM, head_actions: [POWER] }), b = find(el, HEAD);
  el._h.states["switch.kettle"] = { ...el._h.states["switch.kettle"], state: "on" }; // not drawn yet
  b.click(); called(["switch.turn_on", on("switch.kettle")]);
});
test("Top button: the first of the head_actions that holds wins", () => {
  const list = [{ ...POWER, state: "on" }, { ...runs("button.second"), name: "Second", icon: "mdi:numeric-2" }, { ...runs("button.third"), name: "Third" }];
  top(card("adaptive", { ...VACUUM, head_actions: list }), "Second", "mdi:numeric-2", pressed("button.second"));
});
test("Top button: head_actions with a list of states, on the card's own entity", () => {
  const config = { ...VACUUM, head_actions: [{ state: ["cleaning", "returning"], ...runs("button.stop"), name: "Stop", icon: "mdi:stop" }] };
  top(card("adaptive", config), "Stop", "mdi:stop", pressed("button.stop"));
  top(card("adaptive", config, { "vacuum.upstairs": "returning" }), "Stop", "mdi:stop", pressed("button.stop"));
  top(card("adaptive", config, { "vacuum.upstairs": "paused" }), "Resume", "mdi:play", pressed("button.resume"));
});
test("Top button: head_actions with not_state, one state or a list", () => {
  for (const not_state of ["on", ["on", "unavailable"]]) {
    const config = { ...VACUUM, head_actions: [{ ...POWER, state: undefined, not_state }] };
    top(card("adaptive", config), "Power on", "mdi:power", ["switch.turn_on", on("switch.kettle")]);
    top(card("adaptive", config, { "switch.kettle": "on" }), "Pause", "mdi:pause", pressed("button.pause"));
  }
});
test("Top button: head_actions with both state and not_state needs both", () => {
  const config = { ...VACUUM, head_actions: [{ ...POWER, state: ["off", "on"], not_state: "on" }] };
  top(card("adaptive", config), "Power on", "mdi:power", ["switch.turn_on", on("switch.kettle")]);
  top(card("adaptive", config, { "switch.kettle": "on" }), "Pause", "mdi:pause", pressed("button.pause"));
});
test("Top button: no head_actions hold, and head_action runs", () => {
  const config = { ...VACUUM, head_states: undefined, head_actions: [{ ...POWER, state: "on" }] };
  top(card("adaptive", config), "Start it", "mdi:power", pressed("button.start"));
});
test("Top button: without head_actions, head_states, head_action_on and head_action work as before", () => {
  top(card("adaptive", VACUUM), "Pause", "mdi:pause", pressed("button.pause"));
  const config = { ...VACUUM, head_name: undefined, head_action_on: runs("button.hold") };
  top(card("adaptive", { ...config, head_states: undefined }), "Pause", "mdi:pause", pressed("button.hold"));
  top(card("adaptive", config, { "vacuum.upstairs": "docked" }), "Start", "mdi:power", pressed("button.start"));
});

test("Visibility: an Adaptive card block with conditions", () => {
  const el = card("adaptive", { entity: "switch.kettle", sections: ["head", { part: "buttons", visibility: [{ condition: "state", entity: "switch.kettle", state: "on" }] }], buttons: [{ name: "Run", tap_action: RUN }] });
  if (el.shadowRoot.querySelector("[data-act=hact]")) fail("the block shows");
  const shown = card("adaptive", { entity: "switch.kettle", sections: ["head", { part: "buttons", visibility: [{ condition: "state", entity: "switch.kettle", state: "off" }] }], buttons: [{ name: "Run", tap_action: RUN }] });
  tap(shown, "[data-act=hact]"); called(ran);
});
test("Visibility: a block keeps its conditions when blocks are dragged in the editor", () => {
  card("light", { entity: "light.hall" }).remove();
  const cfg = { type: "custom:halcyon-adaptive-card", entity: "switch.kettle", sections: ["head", { part: "buttons", visibility: [{ condition: "user", users: ["bo"] }] }] };
  const ed = document.createElement("halcyon-card-editor"); ed.card = customElements.get("halcyon-adaptive-card"); ed.setConfig(cfg); document.body.append(ed);
  let saved = null; ed.addEventListener("config-changed", (e) => { saved = e.detail.config; });
  dispatchEvent(new CustomEvent("halcyon-edit-move", { detail: { type: cfg.type, key: "sections", order: ["buttons", "head"], card: JSON.stringify(cfg) } }));
  ed.remove();
  if (!same(saved?.sections, [cfg.sections[1], "head"])) fail(`saved ${show(saved?.sections)}`);
});
test("Visibility: a button in a pop-up of your own", async () => {
  card("light", { entity: "light.hall" }).remove(); // a switch of its own, so its pop-up options stay out of the other tests
  ha.hass.states["switch.lamp"] = { ...ha.hass.states["switch.kettle"], entity_id: "switch.lamp" };
  window.Halcyon.popup("switch.lamp", { buttons: [{ name: "Hidden", visibility: [{ condition: "user", users: ["bo"] }], tap_action: RUN }, { name: "Shown", tap_action: RUN }] });
  await wait(20);
  const c = document.querySelector("halcyon-popup")?.shadowRoot.querySelector("halcyon-control-card") || fail("no card in the pop-up");
  const got = [...c.shadowRoot.querySelectorAll("[data-act=hact]")].map((b) => b.textContent.trim()).join(", ");
  document.querySelector("halcyon-popup").remove();
  if (got !== "Shown") fail(`shows ${got}`);
});
test("Visibility: a Room card's device with conditions", () => {
  const el = card("room", { name: "Hall", entities: ["light.desk", { entity: "lock.front_door", visibility: [{ condition: "state", state: "unlocked" }] }] });
  if (el.shadowRoot.querySelector('[data-e="lock.front_door"]')) fail("it shows");
  if (!el.shadowRoot.querySelector('[data-e="light.desk"]')) fail("the other device is gone");
});
test("Visibility: the older when still works beside it", () => {
  const el = card("modes", { entities: ["script.good_night", { entity: "switch.kettle", when: "Day", when_entity: "input_select.mode", visibility: [{ condition: "user", users: ["ana"] }] }] });
  if (!el.shadowRoot.querySelector('[data-e="switch.kettle"]')) fail("it is hidden");
});
test("Security card: as tall as its list, so no device is out of sight", () => {
  const el = card("security", { alarm: "alarm_control_panel.home", entities: ["lock.front_door", "lock.back_door", "cover.blinds", "valve.garden", "light.hall", "binary_sensor.window"] });
  if (el.getGridOptions().rows !== "auto") fail("the card has a fixed height");
  const box = find(el, ".list").getBoundingClientRect(), out = [...el.shadowRoot.querySelectorAll(".r")].filter((r) => { const b = r.getBoundingClientRect(); return b.right > box.right + 1 || b.bottom > box.bottom + 1; });
  if (out.length) fail(`${out.length} devices out of sight`);
});
// the card's two top lines: "All secure / Everything is closed"
const securityLines = (el) => `${find(el, ".al .tx b").textContent.trim()} / ${find(el, ".al .tx small").textContent.trim()}`;
const securitySays = (config, change) => securityLines(card("security", config, change));
test("Security card: all secure when every lock and door is closed", () => {
  const says = securitySays({ entities: ["lock.front_door", "binary_sensor.window"] }, { "binary_sensor.window": "off" });
  if (says !== "All secure / Everything is closed") fail(`it says: ${says}`);
});
for (const state of ["unavailable", "unknown"]) test(`Security card: a lock that is ${state} is not counted as closed`, () => {
  const el = card("security", { entities: ["lock.front_door", "binary_sensor.window"] }, { "lock.front_door": state, "binary_sensor.window": "off" });
  const says = securityLines(el);
  if (says !== "1 needs a look / 1 can't be checked") fail(`it says: ${says}`);
  if (!find(el, ".lk").classList.contains("warn")) fail("the shield still looks like all is well");
  if (!find(el, '[data-e="lock.front_door"] b').classList.contains("bad")) fail("the lock's row looks closed");
  if (!find(el, '[data-e="binary_sensor.window"] b').classList.contains("ok")) fail("the window's row doesn't look closed");
});
test("Security card: a door sensor that is not in Home Assistant is not counted as closed", () => {
  const says = securitySays({ entities: ["lock.front_door", "binary_sensor.gone"] });
  if (says !== "1 needs a look / 1 can't be checked") fail(`it says: ${says}`);
});
test("Security card: something open goes before what can't be checked", () => {
  const says = securitySays({ entities: ["lock.front_door", "lock.back_door", "binary_sensor.window"] }, { "lock.front_door": "unavailable", "binary_sensor.window": "off" });
  if (says !== "2 need a look / Something is open") fail(`it says: ${says}`);
});
test("Security card: with an alarm, the line under it says what can't be checked", () => {
  const says = securitySays({ alarm: "alarm_control_panel.home", entities: ["lock.front_door", "binary_sensor.window"] }, { "lock.front_door": "unavailable", "binary_sensor.window": "off" });
  if (says !== "Disarmed / 1 can't be checked") fail(`it says: ${says}`);
});
test("Security card: a camera or a lamp that is off is not something to check", () => {
  const says = securitySays({ entities: ["lock.front_door", "light.hall", "switch.kettle"] }, { "switch.kettle": "unavailable" });
  if (says !== "All secure / Everything is closed") fail(`it says: ${says}`);
});
test("Security card: your own line can be a template, also under an alarm", () => {
  const el = card("security", { alarm: "alarm_control_panel.home", message: "{{ 1 }}" });
  if (find(el, ".al .tx small").textContent.includes("{{")) fail("the template is shown as it was written");
});
test("Security card: arm away", () => { tap(card("security", { alarm: "alarm_control_panel.home" }), "[data-svc=alarm_arm_away]"); called(["alarm_control_panel.alarm_arm_away", on("alarm_control_panel.home")]); });
test("Vacuum card: clean", () => { tap(card("vacuum", { entity: "vacuum.robot" }), '[data-svc="vacuum.start"]'); called(["vacuum.start", on("vacuum.robot")]); });
for (const [list, entity] of [["buttons", "script.good_night"], ["rooms", "script.good_night"], ["picks", "input_boolean.guests"]]) test(`Adaptive card: a done mark on ${list}`, () => {
  const one = (name, done) => ({ name, entity, script: entity, action: "script.turn_on", done }), l = [one("On", { entity: "input_boolean.guests" }), one("State", { entity: "input_select.mode", state: "Day" }), one("Not yet", { entity: "input_select.mode", state: "Night" }), one("Gone", { entity: "sensor.gone" }), one("None")];
  const got = [...card("adaptive", { entity: "vacuum.robot", sections: [list], [list]: l }).shadowRoot.querySelectorAll(".chips button")].map((b) => [!!b.querySelector(".did"), b.getAttribute("aria-label")]);
  if (!same(got, [[true, "On, done"], [true, "State, done"], [false, null], [false, null], [false, null]])) fail(`got ${show(got)}`);
});
test("Vacuum card: pause while it cleans", () => { tap(card("vacuum", { entity: "vacuum.upstairs" }), '[data-svc="vacuum.pause"]'); called(["vacuum.pause", on("vacuum.upstairs")]); });
test("Favourites card: a favourite plays on its own speaker", () => {
  tap(card("favorites", { favorites: [{ name: "Jazz", media_content_id: "http://example.com/jazz.mp3", media_content_type: "music", target: "media_player.speaker" }] }), "[data-act=fav]");
  called(["media_player.play_media", on("media_player.speaker", { media_content_id: "http://example.com/jazz.mp3", media_content_type: "music" })]);
});

// ---------- Favourites card: one list for the whole dashboard
// a dashboard page of its own around the test, as Home Assistant builds it, with this configuration
const dashboard = async (lovelace, run) => {
  const made = (tag) => document.createElement(tag), top = made("home-assistant"), main = made("home-assistant-main"), panel = made("ha-panel-lovelace"), root = made("hui-root"); ha.before(top);
  for (const [a, b] of [[top, main], [main, panel], [panel, root]]) a.attachShadow({ mode: "open" }).append(b); root.lovelace = lovelace; top.hass = ha.hass;
  try { await run(root); } finally { top.remove(); }
};
const favNames = (el) => [...el.shadowRoot.querySelectorAll(".fi b")].map((b) => b.textContent);
const ROCK = { name: "Rock", media_content_id: "http://example.com/rock.mp3", media_content_type: "music" }, RAIN = { name: "Rain", media_content_id: "http://example.com/rain.mp3", media_content_type: "music" };
test("Favourites card: a card with no list of its own shows the dashboard's, from its settings or from the first card that has one", async () => {
  const other = { type: "custom:halcyon-favorites-card", favorites: [ROCK, RAIN] }, views = [{ title: "Home", sections: [{ cards: [{ type: "custom:halcyon-favorites-card", favorites: [] }] }] }, { title: "Music", sections: [{ type: "grid", cards: [{ type: "vertical-stack", cards: [other] }] }] }];
  await dashboard({ config: { views } }, () => { for (const own of [{}, { favorites: [] }, { favorites: "x" }]) { const names = favNames(card("favorites", own)); if (!same(names, ["Rock", "Rain"])) fail(`with ${show(own)}: ${show(names)}`); }
    if (!same(favNames(card("favorites", { favorites: [{ name: "Mine", media_content_id: "http://example.com/mine.mp3" }] })), ["Mine"])) fail("its own list lost to the dashboard's"); });
  await dashboard({ config: { views }, rawConfig: { halcyon: { favorites: [{ name: "Jazz", media_content_id: "http://example.com/jazz.mp3", media_content_type: "music" }] }, views } }, () => { if (!same(favNames(card("favorites", {})), ["Jazz"])) fail("the list in the dashboard's settings doesn't come first"); });
  await dashboard({ config: { halcyon: { favorites: [] }, views: [{ cards: [{ type: "custom:halcyon-favorites-card" }] }] } }, () => { const el = card("favorites", {}); if (favNames(el).length || !find(el, ".none")) fail("a list out of nowhere"); });
  const el = card("favorites", {}); if (favNames(el).length) fail("a list where there is no dashboard"); // a pop-up on another page
});
test("Favourites card: a shared favourite plays, with the card's own speakers", async () => {
  await dashboard({ config: { halcyon: { favorites: [ROCK] }, views: [] } }, () => { const el = card("favorites", { speakers: ["media_player.speaker"] }); tap(el, "[data-act=fav]"); tap(el, "[data-act=favto]");
    called(["media_player.play_media", on("media_player.speaker", { media_content_id: ROCK.media_content_id, media_content_type: "music" })]); });
});
test("Favourites card: the dashboard's list follows when it is changed", async () => {
  await dashboard({ config: { halcyon: { favorites: [ROCK] }, views: [] } }, (root) => { const el = card("favorites", {}); if (!same(favNames(el), ["Rock"])) fail(show(favNames(el)));
    root.lovelace = { config: { halcyon: { favorites: [ROCK, RAIN] }, views: [] } }; el.hass = { ...ha.hass }; if (!same(favNames(el), ["Rock", "Rain"])) fail(`after a change: ${show(favNames(el))}`); });
});
test("Favourites card: its editor says where the list comes from", async () => {
  const notes = (c) => customElements.get("halcyon-favorites-card").editorNotes(c, ha.hass).map((n) => n.text);
  await dashboard({ config: { views: [{ title: "Music", cards: [{ type: "custom:halcyon-favorites-card", favorites: [ROCK, RAIN] }] }] } }, () => { const n = notes({ favorites: [] }); if (n.length !== 1 || !n[0].includes("2 favourites") || !n[0].includes("on Music")) fail(show(n)); if (notes({ favorites: [ROCK] }).some((x) => x.includes("dashboard"))) fail("a note on a card with its own list"); });
  await dashboard({ config: { halcyon: { favorites: [ROCK] }, views: [] } }, () => { const n = notes({}); if (n.length !== 1 || !n[0].includes("one favourite") || !n[0].includes("halcyon: favorites")) fail(show(n)); });
  if (notes({}).length) fail("a note without a dashboard list");
});

test("Editors say what a card reads from Pi-hole or asks other sites, in What this card needs", async () => { await dashboard({ config: { views: [] } }, () => {
  const names = (tag, c) => (customElements.get(tag).editorNeeds(c, ha.hass) || []).filter((x) => x.fyi).map((x) => x.name);
  const same1 = (got, want, what) => { if (got.join() !== want.join()) fail(`${what}: ${show(got)}`); };
  same1(names("halcyon-adaptive-card", { sections: ["pi_hint", "pi_lists"] }), ["Pi-hole top lists"], "Pi-hole parts");
  same1(names("halcyon-adaptive-card", { lists: [{ source: "pihole", list: "blocked" }] }), ["Pi-hole top lists"], "a list from Pi-hole");
  same1(names("halcyon-adaptive-card", { pihole: { queries: "sensor.queries" } }), [], "only the integration's sensors");
  same1(names("halcyon-page-card", { side: { sections: ["pi_devices"] } }), ["Pi-hole top lists"], "a page with Pi-hole parts");
  same1(names("halcyon-media-card", { entity: "media_player.x", lookup: true }), ["Posters from other sites"], "poster lookup on");
  same1(names("halcyon-media-card", { entity: "media_player.x" }), [], "poster lookup off");
  });
});

test("Adaptive card editor: the Pi-hole blocks are in the Blocks list for a Pi-hole, and only then", async () => {
  const blocks = (c, h) => { const f = customElements.get("halcyon-adaptive-card").getConfigForm(c, h); const sec = JSON.stringify(f.schema).match(/"name":"sections"[^]*?"options":(\[[^\]]*\])/); return sec ? JSON.parse(sec[1]).map((o) => o.value) : []; };
  await dashboard({ config: { views: [] } }, () => {
    const h = { ...ha.hass, states: { ...ha.hass.states, "switch.pi_hole": { entity_id: "switch.pi_hole", state: "on", attributes: { friendly_name: "Pi-hole" } } }, entities: { ...ha.hass.entities, "switch.pi_hole": { entity_id: "switch.pi_hole", platform: "pi_hole" } } };
    const withPi = blocks({ entity: "switch.pi_hole" }, h), without = blocks({ entity: Object.keys(ha.hass.states).find((id) => id.startsWith("light.")) }, h);
    for (const x of ["pi_head", "pi_tiles", "pi_lists", "pi_devices"]) if (!withPi.includes(x)) fail(`a Pi-hole is missing ${x}: ${show(withPi)}`);
    if (without.some((x) => x.startsWith("pi_"))) fail(`a lamp offers Pi-hole blocks: ${show(without)}`);
    if (!blocks({ sections: ["pi_lists"] }, h).includes("pi_lists")) fail("a card that already has pi_lists loses it from the list");
  });
});

// ---------- Adaptive card: power right now
// sensors of a home with solar, a battery and a grid meter, in watts unless a unit says otherwise
const watts = (list) => Object.fromEntries(Object.entries(list).map(([id, v]) => [`sensor.${id}`, { entity_id: `sensor.${id}`, state: String(Array.isArray(v) ? v[0] : v), attributes: { friendly_name: id, device_class: id === "level" ? "battery" : "power", unit_of_measurement: Array.isArray(v) ? v[1] : id === "level" ? "%" : "W" } }]));
const powerCard = (flow, list, more = {}) => { const el = card("adaptive", { entity: "light.desk", sections: ["flow"], flow, ...more }); el.hass = ha.hass = { ...ha.hass, states: { ...ha.hass.states, ...watts(list) } }; return el; };
const flowTiles = (el) => [...el.shadowRoot.querySelectorAll(".pft")].map((t) => `${t.querySelector("b").textContent} ${t.querySelector("small").textContent}`);
const flowShares = (el) => [...el.shadowRoot.querySelectorAll(".pfl span")].map((x) => x.textContent);
const ALL = { solar: "sensor.sun", grid: "sensor.grid", battery: "sensor.bat", battery_level: "sensor.level" };
test("Adaptive card, power right now: the sun runs the home, charges the battery and the rest is sold", () => {
  const el = powerCard(ALL, { sun: 4200, grid: -900, bat: -1300, level: 64 });
  if (!same(flowTiles(el), ["4.20 kW Solar", "1.30 kW Battery 64%, charging", "900 W To the grid", "2.00 kW Home"])) fail(show(flowTiles(el)));
  if (!same(flowShares(el), ["Solar 100%"])) fail(show(flowShares(el)));
  if (find(el, ".pfb").getAttribute("aria-label") !== "Where the home's power comes from now: Solar 100%") fail(find(el, ".pfb").getAttribute("aria-label"));
});
test("Adaptive card, power right now: in the evening the battery and the grid share the home, and the percents add up to 100", () => {
  const el = powerCard(ALL, { sun: 0, grid: 1000, bat: 2000, level: 31 });
  if (!same(flowTiles(el), ["0 W Solar", "2.00 kW Battery 31%, in use", "1.00 kW From the grid", "3.00 kW Home"])) fail(show(flowTiles(el)));
  if (!same(flowShares(el), ["Battery 67%", "Grid 33%"])) fail(show(flowShares(el)));
  const three = flowShares(powerCard(ALL, { sun: 1000, grid: 1000, bat: 1000, level: 50 })); if (!same(three, ["Solar 34%", "Battery 33%", "Grid 33%"])) fail(show(three));
});
test("Adaptive card, power right now: kilowatts, sensors that count the other way, several sensors added up, and a home meter of its own", () => {
  let el = powerCard({ solar: ["sensor.sun", "sensor.sun2"], grid: "sensor.grid", grid_invert: true, battery: "sensor.bat", battery_invert: true }, { sun: [1.5, "kW"], sun2: 500, grid: -400, bat: 300 });
  if (!same(flowTiles(el), ["2.00 kW Solar", "300 W Battery, charging", "400 W From the grid", "2.10 kW Home"])) fail(show(flowTiles(el)));
  el = powerCard({ grid: "sensor.grid", home: "sensor.house" }, { grid: 800, house: 650 });
  if (!same(flowTiles(el), ["800 W From the grid", "650 W Home"]) || el.shadowRoot.querySelector(".pfb")) fail(`a home with only a grid: ${show(flowTiles(el))}`);
  el = powerCard({ solar: "sensor.sun", grid: "sensor.grid" }, { sun: 3, grid: -2 }); // a meter's noise at night
  if (!same(flowTiles(el), ["0 W Solar", "0 W Grid", "0 W Home"]) || el.shadowRoot.querySelector(".pfb")) fail(`noise: ${show(flowTiles(el))}`);
});
test("Adaptive card, power right now: a tile opens its sensor, and a sensor that is away is left out", async () => {
  const el = powerCard(ALL, { sun: 900, grid: 100, bat: "unavailable", level: "unknown" });
  if (!same(flowTiles(el), ["900 W Solar", "100 W From the grid", "1.00 kW Home"])) fail(show(flowTiles(el)));
  if (find(el, ".pft.h").localName !== "div") fail("the home is a button with nothing to open");
  const was = opened(); tap(el, "button.pft.g"); await wait(20); if (opened() !== was + 1) fail("the grid's tile opens nothing"); document.querySelectorAll("halcyon-popup").forEach((x) => x.remove());
  const none = powerCard(ALL, { sun: "unavailable", grid: "unknown" }); if (flowTiles(none).length || !find(none, ".pfn")) fail("no word that there is nothing to show");
});
test("Adaptive card, power right now: flow: true takes the sensors from Home Assistant's Energy settings", async () => {
  const prefs = { energy_sources: [{ type: "solar", stat_energy_from: "sensor.sun_kwh", stat_rate: "sensor.sun" }, { type: "grid", stat_energy_from: "sensor.grid_kwh", stat_rate: "sensor.grid" }, { type: "battery", stat_rate: "sensor.bat", stat_soc: "sensor.level" }, { type: "gas", stat_energy_from: "sensor.gas" }] };
  card("adaptive", { entity: "light.desk" }); let asks = 0; // (a clean page)
  const el = document.createElement("halcyon-adaptive-card"); el.setConfig({ type: "custom:halcyon-adaptive-card", entity: "light.desk", flow: true, flow_title: "Now" }); document.body.append(el);
  el.hass = ha.hass = { ...ha.hass, states: { ...ha.hass.states, ...watts({ sun: 2500, grid: -500, bat: 0, level: 100 }) }, callWS: (m) => { if (m.type === "energy/get_prefs") asks++; return Promise.resolve(m.type === "energy/get_prefs" ? prefs : []); } };
  await wait(30);
  if (!same(flowTiles(el), ["2.50 kW Solar", "0 W Battery 100%", "500 W To the grid", "2.00 kW Home"])) fail(show(flowTiles(el)));
  if (find(el, ".pf > small").textContent !== "Now") fail("the heading");
  el.hass = ha.hass = { ...ha.hass, states: { ...ha.hass.states, ...watts({ sun: 2600, grid: -600, bat: 0, level: 100 }) } }; await wait(30);
  if (flowTiles(el)[0] !== "2.60 kW Solar") fail(`it doesn't follow its sensors: ${show(flowTiles(el))}`);
  if (asks !== 1) fail(`asked ${asks} times`);
  // a card that gets its states before it is placed, as on a dashboard, finds them too
  const late = document.createElement("halcyon-adaptive-card"); late.setConfig({ type: "custom:halcyon-adaptive-card", entity: "light.desk", flow: true }); late.hass = ha.hass; document.body.append(late); await wait(30);
  if (flowTiles(late)[0] !== "2.60 kW Solar") fail(`placed after its states: ${show(flowTiles(late))}`);
});

const JAZZ = { name: "Jazz", media_content_id: "http://example.com/jazz.mp3", media_content_type: "music" }, jazz = (id) => ["media_player.play_media", on(id, { media_content_id: JAZZ.media_content_id, media_content_type: "music" })];
test("Adaptive card: a favourite plays on the card's player", () => { tap(card("adaptive", { entity: "media_player.kitchen", favorites: [JAZZ] }), "[data-act=fav]"); called(jazz("media_player.kitchen")); });
test("Adaptive card: a favourite with a target plays there", () => { tap(card("adaptive", { entity: "media_player.kitchen", favorites: [{ ...JAZZ, target: "media_player.speaker" }] }), "[data-act=fav]"); called(jazz("media_player.speaker")); });
test("Adaptive card: favourites without a player to play on don't show", () => { if (card("adaptive", { entity: "switch.kettle", favorites: [JAZZ] }).shadowRoot.querySelector("[data-act=fav]")) fail("it shows"); });

// ---------- The pop-up
test("Pop-up: favourites from popups play on its player, under what plays", async () => {
  card("devices", { entities: ["media_player.speaker"], popups: { "media_player.speaker": { favorites_title: "Radio", favorites: [JAZZ] } } });
  const c = (await popup("media_player.speaker")).shadowRoot.querySelector("halcyon-control-card"), sec = find(c, ".sec:has([data-act=fav])");
  if (sec.querySelector("small").textContent !== "Radio") fail(sec.textContent);
  if (!sec.previousElementSibling?.matches(".tvh")) fail("not under the player");
  tap(c, "[data-act=fav]"); called(jazz("media_player.speaker"));
});
test("Pop-up: the buttons of a cover", async () => { const p = await popup("cover.blinds"), c = p.shadowRoot.querySelector("halcyon-control-card, halcyon-adaptive-card") || p; tap(c, '[data-svc="cover.close_cover"]'); called(["cover.close_cover", on("cover.blinds")]); });
test("Pop-up: Install makes a backup first", async () => { tap(await popup("update.app"), "[data-act=install]"); called(["update.install", on("update.app", { backup: true })]); });
test("Pop-up: Install without a backup", async () => { const p = await popup("update.app"); tap(p, "[data-act=backup]"); tap(p, "[data-act=install]"); called(["update.install", on("update.app", { backup: false })]); });
test("Pop-up: Skip an update", async () => { tap(await popup("update.app"), '[data-svc="update.skip"]'); called(["update.skip", on("update.app")]); });
test("Pop-up: show a skipped update again", async () => { tap(await popup("update.skipped"), '[data-svc="update.clear_skipped"]'); called(["update.clear_skipped", on("update.skipped")]); });

// ---------- One tap, one action
test("A second tap while the device is still changing does nothing", () => { const el = card("devices", { entities: ["light.desk"] }); tap(el, "[data-act=toggle]"); tap(el, "[data-act=toggle]"); called(["light.toggle", on("light.desk")]); });
const inside = async (type, entities) => {
  const page = card("page", { title: "Page", entity: "light.desk", more: [{ type: `custom:halcyon-${type}-card`, entities }] });
  for (let i = 0; i < 50; i++) { const el = page.shadowRoot.querySelector(`halcyon-${type}-card`) || page.querySelector(`halcyon-${type}-card`); if (el?.shadowRoot.querySelector("[data-act]")) return el; await wait(20); }
  return fail("the card inside the page didn't show");
};
window.loadCardHelpers = async () => ({ createCardElement: (c) => { const el = document.createElement(c.type.replace("custom:", "")); el.setConfig(c); return el; } });
test("Modes card: slim buttons, and back to a panel", () => {
  const el = card("modes", { style: "compact", entities: ["scene.movie", "script.good_night"] }), q = (s) => el.shadowRoot.querySelector(s);
  if (!el.hasAttribute("slim") || !q(".row.slim")) fail("the buttons aren't slim");
  if (el.getGridOptions().rows !== "auto") fail("the card doesn't take its buttons' height");
  tap(el, '[data-e="scene.movie"]'); called(["scene.turn_on", on("scene.movie")]);
  el.setConfig({ type: "custom:halcyon-modes-card", style: "chips", entities: ["scene.movie"] }); el._paint();
  if (el.hasAttribute("slim") || q(".row.slim")) fail("the buttons stayed slim");
});
test("Modes card: a small icon shows whether another device is on, and the button's own icon can change with it", () => {
  const config = { style: "chips", entities: [{ entity: "script.good_night", icon: "mdi:bed", icon_on: "mdi:sleep", indicator: "input_boolean.guests" }] };
  const icons = (state) => { const el = card("modes", config, { "input_boolean.guests": state }), q = (s) => el.shadowRoot.querySelector(s); return [q(".bubble ha-icon").getAttribute("icon"), q(".ind").getAttribute("icon"), q(".ind").classList.contains("lit"), q(".m").classList.contains("on"), /: /.test(q(".ind").getAttribute("aria-label"))]; };
  if (!same(icons("on"), ["mdi:sleep", "mdi:check-circle", true, false, true])) fail(`while on: ${show(icons("on"))}`);
  if (!same(icons("off"), ["mdi:bed", "mdi:circle-outline", false, false, true])) fail(`while off: ${show(icons("off"))}`);
  const el = card("modes", config); tap(el, ".ind"); called(["script.turn_on", on("script.good_night")]);
});
test("Modes card: the small icon follows its device, also on an option of a dropdown", async () => {
  const el = card("modes", { entity: "input_select.mode", options: { Night: { indicator: "input_boolean.guests", indicator_icon: "mdi:robot", indicator_icon_off: "mdi:robot-off" } } }, { "input_boolean.guests": "off" });
  const icon = () => [...el.shadowRoot.querySelectorAll(".ind")].map((x) => x.getAttribute("icon"));
  if (!same(icon(), ["mdi:robot-off"])) fail(`off: ${show(icon())}`);
  const h = ha.hass; el.hass = { ...h, states: { ...h.states, "input_boolean.guests": { ...h.states["input_boolean.guests"], state: "on" } } }; await wait(30);
  if (!same(icon(), ["mdi:robot"])) fail(`on: ${show(icon())}`);
});
test("Modes card editor: Icons saves into the button or the option, and clearing takes it off", () => {
  const C = customElements.get("halcyon-modes-card"), h = home(), type = "custom:halcyon-modes-card";
  const save = (old, i, v) => { const c = { ...old, ...(old.entities ? { entities: old.entities.map((x) => x.entity || x) } : {}), ...C.editorData(old, h) }; c[`ed_icons_${i}`] = v; C.editorSave(c, old, h); return c; };
  const list = { type, entities: ["scene.movie", { entity: "script.good_night", name: "Night" }] };
  const one = save(list, 1, { icon: "mdi:bed", indicator: "input_boolean.guests" });
  if (!same(one, { type, entities: ["scene.movie", { entity: "script.good_night", name: "Night", icon: "mdi:bed", indicator: "input_boolean.guests" }] })) fail(`saved ${show(one)}`);
  const two = save({ type, entities: [{ entity: "scene.movie", icon: "mdi:tv" }] }, 0, {}); if (!same(two.entities, ["scene.movie"])) fail(`cleared ${show(two)}`);
  const drop = { type, entity: "input_select.mode", options: { Night: "Sleep" } }, three = save(drop, 1, { icon: "mdi:bed" });
  if (!same(three.options, { Night: { name: "Sleep", icon: "mdi:bed" } })) fail(`option ${show(three)}`);
  if (!same(save(three, 1, {}).options, { Night: "Sleep" })) fail("the name was lost with the icon");
  const moved = { ...list, entities: ["script.good_night", "scene.movie"], ...C.editorData(list, h) }; C.editorSave(moved, list, h);
  if (!same(moved, { type, entities: ["script.good_night", "scene.movie"] })) fail(`dragged ${show(moved)}`);
});
test("Page card: a scene in a card inside it runs once", async () => { tap(await inside("modes", ["scene.movie"]), "[data-act=toggle]"); called(["scene.turn_on", on("scene.movie")]); });
test("Page card: a switch in a card inside it toggles once", async () => { tap(await inside("devices", ["switch.kettle"]), "[data-act=toggle]"); called(["switch.toggle", on("switch.kettle")]); });

// ---------- The "now" card on a phone: repairs and updates are for administrators
for (const admin of [true, false]) test(`Welcome card: ${admin ? "an administrator sees" : "others don't see"} waiting updates`, () => {
  const el = card("welcome", { weather: "weather.home", phone_now: true });
  el.hass = { ...ha.hass, user: { name: "Ana", is_admin: admin } }; el._redraw();
  if (!!el.shadowRoot.querySelector('.nr[data-path="/config/updates"]') !== admin) fail(admin ? "no row for the update" : "the update shows");
});

// ---------- Weather that is offline, and readings a service doesn't give: a word or a dash, never "unavailable", NaN° or -0°
// a home whose weather service has this state and these attributes, and forecasts these days and hours
const sky = (state, attributes, days = [], hours = []) => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home();
  hass.states["weather.home"] = { ...hass.states["weather.home"], state, attributes: { ...(attributes || hass.states["weather.home"].attributes), friendly_name: "Home" } };
  hass.connection = { ...hass.connection, subscribeMessage: (cb, q) => { if (q.type === "weather/subscribe_forecast") setTimeout(() => cb({ forecast: q.forecast_type === "hourly" ? hours : days }), 0); return Promise.resolve(() => {}); } };
  return hass;
};
const drawn = async (name, config, hass) => { const el = document.createElement(`halcyon-${name}-card`); el.setConfig({ type: `custom:halcyon-${name}-card`, ...config }); el.hass = hass; document.body.append(el); await wait(30); return el; };
const allOf = (el) => el.shadowRoot.textContent.replace(/\s+/g, " ").trim();
const never = (el, ...words) => { const t = allOf(el); for (const w of words) if (t.includes(w)) fail(`it says "${w}": ${t.slice(0, 200)}`); };
const tomorrow = (n = 0) => new Date(Date.now() + n * 864e5).toISOString();
for (const state of ["unavailable", "unknown"]) {
  test(`Welcome card: weather that is ${state} isn't a sentence about outside`, async () => {
    const el = await drawn("welcome", { weather: "weather.home" }, sky(state, {})), said = find(el, ".hero p, p").textContent;
    if (/outside|unavailable|unknown|–/.test(said)) fail(`it says: ${said}`);
  });
  test(`Welcome card on a phone: weather that is ${state} says Offline`, async () => {
    const el = await drawn("welcome", { weather: "weather.home", phone_now: true }, sky(state, {}));
    reads(el, ".nt.out", "Offline", "–"); never(el, state, "–°", "NaN");
  });
  test(`Weather card: weather that is ${state} says Offline`, async () => {
    for (const forecast of [true, false]) { const el = await drawn("weather", { entity: "weather.home", forecast }, sky(state, {})); reads(el, ".wrap", "Offline", "–"); never(el, state, "–°", "NaN"); }
  });
  test(`Weather pop-up: weather that is ${state} says Offline`, async () => {
    const el = await drawn("weather", { entity: "weather.home", detail: true }, sky(state, {}, [{ datetime: tomorrow(), condition: "rainy", temperature: 9, templow: 3 }, { datetime: tomorrow(1), condition: "sunny", temperature: 11, templow: 4 }]));
    reads(el, ".sw-dt", "Offline"); reads(el, ".sw-dtemp b", "–"); never(el, state, "NaN", "–°");
  });
}
test("Weather card: a forecast without a low shows the high alone", async () => {
  const days = [{ datetime: tomorrow(), condition: "rainy", temperature: 9 }, { datetime: tomorrow(1), condition: "sunny", temperature: 11 }];
  const el = await drawn("weather", { entity: "weather.home" }, sky("rainy", { temperature: 8, humidity: 70 }, days));
  reads(el, ".now", "H 9°"); never(el, "L –", "–°", "NaN");
  const phone = await drawn("welcome", { weather: "weather.home", phone_now: true }, sky("rainy", { temperature: 8 }, days));
  reads(phone, ".nt.out", "H 9°"); never(phone, "L –", "NaN");
});
test("Weather pop-up: a day without a low, or an hour without a temperature, is never NaN°", async () => {
  const days = [{ datetime: tomorrow(), condition: "rainy", temperature: 9 }, { datetime: tomorrow(1), condition: "sunny" }, { datetime: tomorrow(2), condition: "sunny", temperature: 12, templow: 5 }];
  const hours = [0, 1, 2].map((n) => ({ datetime: new Date(Date.now() + n * 36e5).toISOString(), condition: "rainy", ...(n === 1 ? {} : { temperature: 8 + n }) }));
  const el = await drawn("weather", { entity: "weather.home", detail: true }, sky("rainy", { temperature: 8, humidity: 70 }, days, hours));
  never(el, "NaN", "–°"); reads(el, ".sw-dtemp", "8°", "↑ 9°"); if (/↓/.test(find(el, ".sw-dtemp").textContent)) fail(`a low that isn't there: ${find(el, ".sw-dtemp").textContent}`);
  tap(el, '.sw-d[data-i="1"]'); await wait(20); never(el, "NaN", "–°");
});
test("Readings just below zero are 0°, not -0°", async () => {
  const el = await drawn("weather", { entity: "weather.home", forecast: false }, sky("snowy", { temperature: -0.4 }));
  const t = find(el, ".t").textContent; if (t !== "0°") fail(`-0.4° is shown as ${t}`);
  const cold = await drawn("weather", { entity: "weather.home", forecast: false }, sky("snowy", { temperature: -0.6 }));
  if (!/^[-−]1°$/.test(find(cold, ".t").textContent)) fail(`-0.6° is shown as ${find(cold, ".t").textContent}`);
});
test("Devices card: a large tile is a group with two buttons side by side, its switch and its name, never one inside the other", async () => {
  const el = card("devices", { style: "large", entities: ["light.desk", "sensor.temperature"] }), tiles = [...el.shadowRoot.querySelectorAll(".dev")];
  const inner = (x) => x.matches("button, [role=button], [role=switch], [tabindex]"), nested = [...el.shadowRoot.querySelectorAll("button, [role=button], [role=switch]")].filter((b) => { for (let n = b.parentElement; n; n = n.parentElement) if (inner(n)) return true; return false; });
  if (nested.length) fail(`${nested.length} buttons sit inside another: ${nested[0].outerHTML.slice(0, 80)}`);
  if (tiles.length !== 2 || tiles.some((t) => t.getAttribute("role") !== "group" || !t.getAttribute("aria-label") || !t.querySelector("button.dm"))) fail(`the tiles are ${tiles.map((t) => t.outerHTML.slice(0, 120)).join(" ")}`);
  // the name opens the device, with a tap and so with Enter or Space; so does a tap anywhere else on the tile; the switch only switches
  const was = opened(); tap(el, ".dev .dm"); await wait(20); if (opened() !== was + 1) fail("the name opens nothing");
  document.querySelectorAll("halcyon-popup").forEach((x) => x.remove()); tap(el, ".dev .dd, .dev .dt .bubble"); await wait(20); if (opened() !== 1) fail("a tap on the tile opens nothing");
  document.querySelectorAll("halcyon-popup").forEach((x) => x.remove()); tap(el, ".dev .sw"); await wait(20); if (opened()) fail("the switch opens the device"); called(["light.toggle", { entity_id: "light.desk" }]);
});
// ---------- A person's own words (docs/reference/languages.md) on the cards that were English only until 1.13
test("A person's own words show on the Adaptive, Energy, Network, Remote and Favourites cards, with English for the rest", async () => {
  const own = { "adaptive.mode": "Stand", "mode.heat": "Verwarmen", "adaptive.mode_to": "{mode} naar {t}°", "choice.auto": "Vanzelf", "network.download": "Ophalen",
    "network.devices.one": "{n} toestel", "network.devices.other": "{n} toestellen", ok: "Goed", not_available: "{name} is weg", "fav.one": "Favoriet",
    "energy.where_it_went": "Waar het bleef", "energy.most": "Meeste: {name}", "energy.share_of": "{p}% van {what}" };
  const nl = () => { const h = home(); return { ...h, language: "nl", locale: { ...h.locale, language: "nl" }, callWS: async (q) => (q.type === "halcyon/texts" ? { texts: own, problems: [] } : {}) }; };
  const text = (el) => el.shadowRoot.textContent.replace(/\s+/g, " ");
  const says = (el, what, ...parts) => { const t = text(el); for (const p of parts) if (!t.includes(p)) fail(`${what} doesn't say "${p}": ${t.slice(0, 400)}`); };
  const not = (el, what, ...parts) => { const t = text(el); for (const p of parts) if (t.includes(p)) fail(`${what} still says "${p}": ${t.slice(0, 400)}`); };
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  // a thermostat: a heading, a mode that is read through a table of names, and a sentence with the mode and the temperature in it
  let el = await drawn("adaptive", { entity: "climate.living_room" }, nl()); await wait(30);
  says(el, "the thermostat", "Stand", "Verwarmen naar 21°", "Cool"); not(el, "the thermostat", "Heat to", "Mode");
  // a fan: its presets by their own names
  el = await drawn("adaptive", { entity: "fan.bedroom" }, nl()); says(el, "the fan", "Vanzelf", "Sleep"); not(el, "the fan", "Auto");
  // the Network card, with a number that picks its form
  const h = nl(), add = (id, state, attributes) => { h.states[id] = { ...h.states["sensor.temperature"], entity_id: id, state, attributes: { friendly_name: id, ...attributes } }; };
  add("sensor.dl", "42.5", { unit_of_measurement: "Mbit/s", device_class: "data_rate" }); add("sensor.ul", "8.1", { unit_of_measurement: "Mbit/s", device_class: "data_rate" }); add("binary_sensor.wan", "on", { device_class: "connectivity" });
  el = await drawn("network", { download: "sensor.dl", upload: "sensor.ul", online: "binary_sensor.wan", devices: ["person.ana"] }, h);
  says(el, "the Network card", "Ophalen", "1 toestel", "Upload"); not(el, "the Network card", "Download", "1 device");
  // the Energy page (detail: true), with a sentence that has a name in it and one that has two parts in it
  const e = nl(), H = 36e5, top = Math.floor(Date.now() / H) * H, words = e.callWS;
  e.states["sensor.kwh"] = { ...e.states["sensor.temperature"], entity_id: "sensor.kwh", state: "50", attributes: { friendly_name: "kwh", unit_of_measurement: "kWh", device_class: "energy", state_class: "total_increasing" } };
  e.states["sensor.pw"] = { ...e.states["sensor.temperature"], entity_id: "sensor.pw", state: "120", attributes: { friendly_name: "pw", unit_of_measurement: "W", device_class: "power" } };
  e.callWS = async (q) => { if (q.type === "energy/get_prefs") throw new Error("No prefs"); if (q.type !== "recorder/statistics_during_period") return words(q);
    const from = new Date(q.start_time).getTime(), step = q.period === "hour" ? H : 24 * H, rows = [];
    for (let at = top - 24 * 40 * H; at <= top; at += step) if (at >= from) rows.push({ start: at, end: at + step, change: 0.5, sum: at / H, state: at / H });
    return Object.fromEntries(q.statistic_ids.map((id) => [id, rows])); };
  el = await drawn("energy", { entity: "sensor.kwh", detail: true, power: "sensor.pw", price: 0.2, devices: [{ entity: "sensor.kwh", power: "sensor.pw", name: "Kettle" }] }, e); el.hass = { ...e }; await wait(80);
  says(el, "the Energy page", "Waar het bleef", "Meeste: Kettle", "100% van ", "Tariff"); not(el, "the Energy page", "Where it went", "Most: ", "% of ");
  // a remote, and one whose device is gone
  says(await drawn("remote", { entity: "remote.tv" }, nl()), "the remote", "Goed");
  says(await drawn("remote", { entity: "remote.gone" }, nl()), "a remote without its device", "remote.gone is weg");
  // a favourite without a name is called Favourite in the person's words; an app without a name keeps the app's name
  el = await drawn("favorites", { favorites: [{ media_content_id: "http://example.com/jazz.mp3", media_content_type: "music", target: "media_player.speaker" }, { app: "Netflix", target: "media_player.lg" }] }, nl());
  says(el, "the Favourites card", "Favoriet", "Netflix"); // (the heading above them stays "Favourites": the file has no word for it)
  if (/Favourite(?!s)/.test(text(el))) fail(`the Favourites card still says "Favourite": ${text(el).slice(0, 300)}`);
  if ((text(el).match(/Favoriet/g) || []).length !== 1) fail(`the app is called Favoriet too: ${text(el).slice(0, 300)}`);
  // what a sensor measures comes from Home Assistant's own words, which need no file; a kind it has no word for stays as it is
  const ha = { ...nl(), localize: (k) => ({ "component.sensor.entity_component.temperature.name": "Temperatuur" })[k] || "" };
  ha.states["sensor.co2"] = { ...ha.states["sensor.temperature"], entity_id: "sensor.co2", state: "640", attributes: { friendly_name: "co2", unit_of_measurement: "ppm", device_class: "carbon_dioxide" } };
  el = await drawn("adaptive", { entity: "switch.kettle", sections: ["tiles"], tiles: [{ entity: "sensor.temperature" }, { entity: "sensor.co2" }] }, ha);
  says(el, "a sensor tile", "Temperatuur", "Carbon dioxide"); not(el, "a sensor tile", "Temperature");
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  el = await drawn("adaptive", { entity: "climate.living_room" }, home()); says(el, "the thermostat in English", "Heat to 21°", "Mode"); not(el, "the thermostat in English", "Stand");
});
// ---------- Numbers as the person's Home Assistant profile says (Number format), and values that aren't numbers
test("Numbers follow the number format in the person's profile, not the browser's language", async () => {
  const shown = async (locale) => { const h = sky("sunny", { temperature: 1234.4 }); h.locale = { ...h.locale, ...locale }; return find(await drawn("weather", { entity: "weather.home", forecast: false }, h), ".t").textContent; };
  const got = [await shown({ number_format: "comma_decimal" }), await shown({ number_format: "decimal_comma" }), await shown({ number_format: "space_comma" }), await shown({ number_format: "none" }), await shown({ number_format: "language", language: "de" })];
  const want = ["1,234°", "1.234°", /^1[\u202f\u00a0 ]234°$/, "1234°", "1.234°"];
  got.forEach((g, i) => { if (want[i] instanceof RegExp ? !want[i].test(g) : g !== want[i]) fail(`shows ${show(got)}`); });
  // and a card that is already drawn follows a change of the profile
  const h = sky("sunny", { temperature: 1234.4 }), el = await drawn("weather", { entity: "weather.home", forecast: false }, h);
  el.hass = { ...h, locale: { ...h.locale, number_format: "decimal_comma" } }; await wait(0);
  if (find(el, ".t").textContent !== "1.234°") fail(`after the change it shows ${find(el, ".t").textContent}`);
  await shown({}); // (back to the home's own format for the tests that follow)
});
test("A brightness or a volume that isn't a number is left out, never NaN%", () => {
  for (const [name, config, id, attributes] of [["devices", { style: "large", entities: ["light.desk"] }, "light.desk", { brightness: "unknown" }], ["devices", { style: "large", entities: ["media_player.speaker"] }, "media_player.speaker", { volume_level: "unknown" }],
    ["media", { entity: "media_player.speaker" }, "media_player.speaker", { volume_level: "unknown" }], ["adaptive", { entity: "media_player.speaker" }, "media_player.speaker", { volume_level: "unknown" }], ["adaptive", { entity: "light.desk" }, "light.desk", { brightness: "unknown" }]]) {
    const el = card(name, config), h = ha.hass; h.states[id] = { ...h.states[id], state: id.startsWith("light") ? "on" : "playing", last_updated: "2027-01-01T00:00:00Z", attributes: { ...h.states[id].attributes, ...attributes } }; el.hass = { ...h };
    const text = el.shadowRoot.textContent + [...el.shadowRoot.querySelectorAll("[aria-label], [style], [value], [aria-valuetext]")].map((x) => `${x.getAttribute("aria-label")} ${x.getAttribute("style")} ${x.getAttribute("value")} ${x.getAttribute("aria-valuetext")}`).join(" ");
    if (/NaN/.test(text)) fail(`${name} with ${show(attributes)} says NaN: ${text.match(/.{0,40}NaN.{0,20}/)[0]}`);
  }
});
test("A picture's address with a quote or a bracket stays inside its url() and breaks no styling", () => {
  const el = card("welcome", { image: "/local/it's (1).jpg\"); color:red; x:url(" }), bg = el.shadowRoot.querySelector("[style*=background-image]") || fail("the picture isn't drawn");
  if (bg.style.color || !/it%27s%20%281%29\.jpg/.test(bg.style.backgroundImage)) fail(`the style is ${bg.getAttribute("style")}`);
});
test("Canvas card: a piece that can be tapped says its name and its value to a screen reader", () => {
  const el = canvas([{ type: "text", entity: "sensor.temperature", name: "Hall", tap_action: { action: "more-info" } }, { type: "text", text: "Night", name: "Night", tap_action: { action: "perform-action", perform_action: "scene.turn_on", target: { entity_id: "scene.night" } } }]);
  const [a, b] = [...el.shadowRoot.querySelectorAll("[data-act=piece]")].map((x) => x.getAttribute("aria-label"));
  if (!/^Hall, .+/.test(a) || b !== "Night") fail(`they say ${show([a, b])}`);
});
test("Adaptive card: draws again each minute while nothing plays, and every 5 seconds while something does", () => {
  const draws = (id, state) => { const el = card("adaptive", { entity: id }), h = ha.hass; h.states[id] = { ...h.states[id], state }; el.hass = { ...h }; let n = 0; const html = el._html.bind(el); el._html = () => { n++; return html(); };
    const Real = Date; let t = Math.ceil(Real.now() / 60000) * 60000 + 1000; window.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } };
    try { el._paint(); n = 0; for (let i = 0; i < 6; i++) { t += 5000; el._paint(); } } finally { window.Date = Real; } return n; };
  const quiet = draws("media_player.speaker", "paused"), playing = draws("media_player.speaker", "playing");
  if (quiet !== 0 || playing !== 6) fail(`in 30 seconds it drew ${quiet} times while paused and ${playing} times while playing`);
});
test("Welcome and Media cards: the picture of what plays has a name for a screen reader", async () => {
  const media = card("media", { entity: "media_player.speaker" }), cover = find(media, "button.cover").getAttribute("aria-label");
  if (!cover) fail("the Media card's picture has no name");
  const el = card("welcome", { weather: "weather.home", media: ["media_player.speaker"], player: true }), pic = el.shadowRoot.querySelector("button.npp");
  if (!pic) fail("the Welcome card has no player"); if (!pic.getAttribute("aria-label")) fail("the Welcome card's picture has no name");
});

// ---------- Memory: a card that left the page for good is let go. Four kinds of card were in a list that kept them, and the
// home as they last saw it, until an answer came that often never does
// draws a card, takes it off the page and gives back only a weak reference to it
const gone = async (tag, config) => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home();
  let el = document.createElement(tag); el.setConfig({ type: `custom:${tag}`, ...config }); el.hass = hass; document.body.append(el);
  await wait(30); el.hass = { ...hass }; await wait(10);
  const ref = new WeakRef(el); el.remove(); el = null;
  return ref;
};
test("Memory: the Right now, Health, Today and ad-blocking cards are let go once they leave the page", async () => {
  if (typeof gc !== "function") fail("this browser has no gc(): node tests/test_cards.mjs starts it with one");
  const refs = [];
  for (const [tag, config] of [["halcyon-right-now-card", {}], ["halcyon-health-card", {}], ["halcyon-today-card", {}], ["halcyon-ad-blocking", { entity: "switch.kettle", pihole: {} }], ["halcyon-room-card", { name: "Desk", entities: ["light.desk"] }]]) refs.push([tag, await gone(tag, config)]);
  card("light", { entity: "light.hall" }).remove(); // a new home: nothing of the last one is the page's any more
  let held = refs;
  for (let i = 0; i < 30 && held.length; i++) { await wait(40); gc(); await wait(10); held = held.filter(([, r]) => r.deref()); }
  if (held.length) fail(`still in memory after they left: ${held.map(([tag]) => tag).join(", ")}`);
});

// ---------- A browser whose storage is blocked, missing or full (a private window, a kiosk app, a full disk): the page styling
// and the theme menu still load. Each runs in a page of its own, an empty frame, with the storage it is given
const STORAGE = {
  blocked: () => { throw new DOMException("The operation is insecure.", "SecurityError"); },
  missing: () => null,
  full: () => ({ getItem: () => null, removeItem() {}, setItem() { throw new DOMException("The quota has been exceeded.", "QuotaExceededError"); } }),
};
const frameWith = async (storage, script) => {
  document.querySelectorAll("body > iframe").forEach((x) => x.remove());
  const f = document.createElement("iframe"), soon = (what) => wait(8000).then(() => fail(`${what} didn't load in 8 seconds`));
  f.srcdoc = "<!doctype html><title>An empty page</title>";
  await Promise.race([new Promise((ok) => { f.onload = ok; document.body.append(f); }), soon("the empty page")]);
  const w = f.contentWindow, failed = [];
  for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(w, k, { configurable: true, get: storage });
  w.addEventListener("error", (e) => failed.push(e.message)); w.addEventListener("unhandledrejection", (e) => failed.push(e.reason?.message || String(e.reason)));
  const s = w.document.createElement("script"); s.type = "module"; s.src = new URL(`/halcyon_static/${script}`, location.href).href;
  await Promise.race([new Promise((ok) => { s.onload = s.onerror = ok; w.document.head.append(s); }), soon(script)]);
  await wait(250);
  return { w, failed };
};
for (const [kind, storage] of Object.entries(STORAGE)) {
  test(`Storage that is ${kind}: the page styling still loads`, async () => {
    const { w, failed } = await frameWith(storage, "halcyon-ui.js");
    if (failed.length) fail(`the script stopped: ${failed[0]}`);
    const rules = w.document.adoptedStyleSheets.reduce((n, sh) => n + sh.cssRules.length, 0);
    if (rules < 5) fail(`the page has ${rules} rules of Halcyon's styling`);
  });
  test(`Storage that is ${kind}: the theme menu still loads`, async () => {
    const { w, failed } = await frameWith(storage, "halcyon-theme-menu.js");
    if (failed.length) fail(`the script stopped: ${failed[0]}`);
    if (!w.customElements.get("halcyon-theme-menu")) fail("there is no theme menu");
  });
}

// ---------- The option "Style Home Assistant's own pages" off: the page stays as Home Assistant has it, and the bar on phones is still there
for (const off of [false, true]) {
  test(`Page styling ${off ? "off: only the bottom bar is left" : "on: the pages and the bottom bar"}`, async () => {
    const sheet = await (await fetch("/halcyon_static/halcyon-ui.css")).text(), dash = location.pathname.split("/")[1] || "";
    const kept = { selectedTheme: JSON.stringify({ theme: "Halcyon Modern" }), "halcyon-ui-css": sheet, [`halcyon-phone-nav:${dash}`]: JSON.stringify([{ path: "home", icon: "mdi:home", name: "Home" }, { path: "rooms", icon: "mdi:sofa", name: "Rooms" }]) };
    const { w, failed } = await frameWith(() => ({ getItem: (k) => kept[k] ?? null, setItem() {}, removeItem() {} }), `halcyon-ui.js?v=test${off ? "&pages=off" : ""}`);
    if (failed.length) fail(`the script stopped: ${failed[0]}`);
    const nav = w.document.querySelector("#halcyon-nav"); if (!nav) fail("there is no bottom bar");
    const rules = (tag) => { const el = w.document.createElement(tag); el.attachShadow({ mode: "open" }); w.__halcyonStyle(el); return el.shadowRoot.adoptedStyleSheets.flatMap((sh) => [...sh.cssRules]).map((r) => r.cssText).join(""); };
    const page = w.document.adoptedStyleSheets.reduce((n, sh) => n + sh.cssRules.length, 0), bar = rules("hui-root");
    if (!bar.includes("halcyon-phone-nav") || !bar.includes("position: fixed")) fail("the dashboard has no room for the bar");
    if (bar.includes(".exit-edit-mode") === off) fail(`the dashboard's header is ${off ? "still" : "not"} styled`);
    for (const tag of ["ha-sidebar", "hass-subpage", "ha-dialog"]) if (!!rules(tag) === off) fail(`${tag} is ${off ? "still" : "not"} styled`);
    if (page > 0 === off) fail(`the page has ${page} rules of Halcyon's styling`);
    if ("halcyonPage" in w.document.documentElement.dataset === off) fail("the page's mark is wrong");
  });
}

// ---------- Every button on every card: one tap makes one call at most, to a service Home Assistant has, for a device the card shows
// ---------- Drag and drop in the editor's preview: a device dragged onto another takes its place in the list
const ROOM3 = { name: "Desk", entities: ["light.desk", "lock.front_door", "cover.blinds"] };
const centre = (el) => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; };
const pointer = (target, type, at, more = {}) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, button: 0, isPrimary: true, pointerType: "mouse", ...at, ...more }));
const moves = () => { const got = []; const hear = (e) => got.push(e.detail); addEventListener("halcyon-edit-move", hear); return [got, () => removeEventListener("halcyon-edit-move", hear)]; };
test("Editor preview: a device dragged onto another moves there, and the drop switches nothing", () => {
  const el = card("room", ROOM3); el.setAttribute("hx-pick", "");
  const from = find(el, '[data-act=toggle][data-e="light.desk"]'), to = find(el, '[data-act=toggle][data-e="cover.blinds"]'), [got, stop] = moves();
  pointer(from, "pointerdown", centre(from)); pointer(window, "pointermove", { clientX: centre(from).clientX + 20, clientY: centre(from).clientY });
  if (!el.hasAttribute("hx-drag")) { stop(); fail("the drag didn't start"); }
  pointer(window, "pointermove", centre(to)); pointer(window, "pointerup", centre(to)); from.click(); stop();
  if (!same(got, [{ type: "custom:halcyon-room-card", key: "entities", id: "light.desk", to: "cover.blinds" }])) fail(`moves ${show(got)}`);
  if (el.hasAttribute("hx-drag") || el.shadowRoot.querySelector("[hx-dragging], [hx-drop]")) fail("the drag left its marks behind");
  called();
});
test("Editor preview: a dragged tile stays under the pointer, also in a preview scaled to fit", () => {
  const box = document.createElement("div"); box.className = "element-preview"; box.style.zoom = ".5";
  const el = card("room", { ...ROOM3, css: "* { transition:all .25s !important; }" }); document.body.append(box); box.append(el); el.setAttribute("hx-pick", "");
  const from = find(el, '[data-act=toggle][data-e="light.desk"]'), at = centre(from), was = from.getBoundingClientRect();
  pointer(from, "pointerdown", at); pointer(window, "pointermove", { clientX: at.clientX + 40, clientY: at.clientY + 60 });
  const now = from.getBoundingClientRect(), moved = [now.left - was.left, now.top - was.top];
  dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  if (Math.abs(moved[0] - 40) > 2 || Math.abs(moved[1] - 60) > 2) fail(`the pointer moved 40, 60 and the tile ${moved.map((x) => Math.round(x))}`);
});
test("Editor preview: Escape, or dropping a device back on its own place, moves nothing", () => {
  const el = card("room", ROOM3); el.setAttribute("hx-pick", "");
  const from = find(el, '[data-act=toggle][data-e="light.desk"]'), to = find(el, '[data-act=toggle][data-e="cover.blinds"]'), [got, stop] = moves();
  pointer(from, "pointerdown", centre(from)); pointer(window, "pointermove", centre(to));
  dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); pointer(window, "pointerup", centre(to));
  pointer(from, "pointerdown", centre(from)); pointer(window, "pointermove", { clientX: centre(from).clientX + 8, clientY: centre(from).clientY }); pointer(window, "pointerup", centre(from));
  stop(); if (got.length) fail(`moves ${show(got)}`);
});
test("Editor preview: a quick swipe of a finger scrolls, and drags nothing", () => {
  const el = card("room", ROOM3); el.setAttribute("hx-pick", "");
  const from = find(el, '[data-act=toggle][data-e="light.desk"]'), [got, stop] = moves();
  pointer(from, "pointerdown", centre(from), { pointerType: "touch" }); pointer(window, "pointermove", { clientX: centre(from).clientX, clientY: centre(from).clientY + 40 }, { pointerType: "touch" });
  pointer(window, "pointerup", centre(from), { pointerType: "touch" }); stop();
  if (got.length || el.hasAttribute("hx-drag")) fail("a swipe started a drag");
});
test("Editor preview: on the dashboard itself, a device can't be dragged", () => {
  const el = card("room", ROOM3), from = find(el, '[data-act=toggle][data-e="light.desk"]'), to = find(el, '[data-act=toggle][data-e="cover.blinds"]'), [got, stop] = moves();
  pointer(from, "pointerdown", centre(from)); pointer(window, "pointermove", centre(to)); pointer(window, "pointerup", centre(to)); stop();
  if (got.length) fail(`moves ${show(got)}`);
});
test("Editor: a device dropped in the preview moves in its list and keeps its own options", () => {
  card("light", { entity: "light.hall" }).remove();
  const ed = document.createElement("halcyon-card-editor"); ed.card = customElements.get("halcyon-room-card");
  ed.setConfig({ type: "custom:halcyon-room-card", name: "Desk", entities: [{ entity: "light.desk", name: "Lamp" }, "lock.front_door", "cover.blinds"] });
  document.body.append(ed);
  let saved = null; ed.addEventListener("config-changed", (e) => { saved = e.detail.config; });
  dispatchEvent(new CustomEvent("halcyon-edit-move", { detail: { type: "custom:halcyon-room-card", key: "entities", id: "light.desk", to: "cover.blinds" } }));
  ed.remove();
  if (!same(saved?.entities, ["lock.front_door", "cover.blinds", { entity: "light.desk", name: "Lamp" }])) fail(`saved ${show(saved)}`);
});

// The Adaptive card's own parts
const THERMO = { entity: "climate.living_room" }, BLOCKS = { entity: "climate.living_room", sections: ["head", "target", "modes"] };
test("Editor preview: a part of the Adaptive card dragged onto another takes its place, and switches nothing", () => {
  const el = card("adaptive", BLOCKS); el.setAttribute("hx-pick", "");
  const parts = [...el._dragParts().values()].map((x) => x[0]); if (parts.length !== 3) fail(`${parts.length} parts`);
  const [head, , modes] = parts, [got, stop] = moves(), button = modes.querySelector("button") || modes;
  pointer(button, "pointerdown", centre(button)); pointer(window, "pointermove", { clientX: centre(button).clientX, clientY: centre(button).clientY - 20 });
  if (!el.hasAttribute("hx-drag")) { stop(); fail("the drag didn't start"); }
  pointer(window, "pointermove", centre(head)); pointer(window, "pointerup", centre(head)); button.click(); stop();
  if (!same(got.map((x) => [x.type, x.key, x.order]), [["custom:halcyon-adaptive-card", "sections", ["modes", "head", "target"]]])) fail(`moves ${show(got)}`);
  if (el.hasAttribute("hx-drag") || el.shadowRoot.querySelector("[hx-dragging], [hx-drop]")) fail("the drag left its marks behind");
  called();
});
test("Editor preview: an Adaptive card with the usual blocks sends the whole order", () => {
  const el = card("adaptive", THERMO); el.setAttribute("hx-pick", "");
  const before = [...el._order], parts = [...el._dragParts()], [from, [a]] = parts[0], [to, [b]] = parts.at(-1), [got, stop] = moves();
  pointer(a, "pointerdown", centre(a)); pointer(window, "pointermove", centre(b)); pointer(window, "pointerup", centre(b)); stop();
  const want = [...before]; want.splice(to, 0, ...want.splice(from, 1));
  if (!same(got[0]?.order, want) || !before.includes("more")) fail(`moves ${show(got)}`);
});
test("Editor preview: a block of the Adaptive card keeps its visibility when the blocks are dragged", () => {
  const when = { part: "modes", visibility: [{ condition: "state", entity: "climate.living_room", state: "heat" }] };
  const el = card("adaptive", { ...BLOCKS, sections: ["head", "target", when] }); el.setAttribute("hx-pick", "");
  const [head, , modes] = [...el._dragParts().values()].map((x) => x[0]), [got, stop] = moves();
  pointer(modes, "pointerdown", centre(modes)); pointer(window, "pointermove", centre(head)); pointer(window, "pointerup", centre(head)); stop();
  if (!same(got[0]?.order, [when, "head", "target"])) fail(`moves ${show(got)}`);
});
test("Editor preview: Escape, or a drop on its own place, leaves the Adaptive card's parts alone", () => {
  const el = card("adaptive", BLOCKS); el.setAttribute("hx-pick", "");
  const [head, , modes] = [...el._dragParts().values()].map((x) => x[0]), [got, stop] = moves();
  pointer(modes, "pointerdown", centre(modes)); pointer(window, "pointermove", centre(head)); dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); pointer(window, "pointerup", centre(head));
  pointer(modes, "pointerdown", centre(modes)); pointer(window, "pointermove", { clientX: centre(modes).clientX + 8, clientY: centre(modes).clientY }); pointer(window, "pointerup", centre(modes));
  stop(); if (got.length) fail(`moves ${show(got)}`);
});
test("Editor preview: a part moves after a hold of the finger, and on the dashboard not at all", async () => {
  const el = card("adaptive", BLOCKS), [head, , modes] = [...el._dragParts().values()].map((x) => x[0]), [got, stop] = moves(), touch = { pointerType: "touch" };
  pointer(modes, "pointerdown", centre(modes)); pointer(window, "pointermove", centre(head)); pointer(window, "pointerup", centre(head));
  if (got.length) { stop(); fail("moved on the dashboard"); }
  el.setAttribute("hx-pick", ""); pointer(modes, "pointerdown", centre(modes), touch); await wait(420);
  pointer(window, "pointermove", centre(head), touch); pointer(window, "pointerup", centre(head), touch); stop();
  if (got.length !== 1) fail(`moves ${show(got)}`);
});
test("Editor preview: a card says what can be dragged on it, for the tip", () => {
  const says = (name, config) => card(name, config).hxDrags;
  const got = [says("room", ROOM3), says("adaptive", BLOCKS), says("adaptive", { ...BLOCKS, tiles: ["sensor.temperature", "lock.front_door"], sections: ["head", "tiles"] }), says("adaptive", { ...BLOCKS, sections: ["head"] }), says("light", { entity: "light.desk" })];
  if (!same(got, ["device", "part", "both", "", ""])) fail(show(got));
});
test("Editor: parts moved in the preview are saved as sections, only for the card being edited", () => {
  const ed = document.createElement("halcyon-card-editor"), config = { type: "custom:halcyon-adaptive-card", ...THERMO }; ed.card = customElements.get("halcyon-adaptive-card");
  ed.setConfig(config); document.body.append(ed);
  const saved = []; ed.addEventListener("config-changed", (e) => saved.push(e.detail.config));
  const send = (c) => dispatchEvent(new CustomEvent("halcyon-edit-move", { detail: { type: config.type, key: "sections", order: ["target", "head"], card: show(c) } }));
  send({ ...config, entity: "climate.bedroom" }); send(config); ed.remove();
  if (!same(saved, [{ ...config, sections: ["target", "head"] }])) fail(`saved ${show(saved)}`);
});

// ---------- Cameras: what shows while one connects and when it fails. The server's made-up cameras are named after what they do
const GARDEN = "camera.garden";
function camera(name, kind, config = {}, state = "idle") {
  card("light", { entity: "light.hall" }).remove();
  const hass = ha.hass, el = document.createElement(`halcyon-${name}-card`);
  el.setConfig({ type: `custom:halcyon-${name}-card`, ...(name === "camera" ? { entity: GARDEN } : { entity: "switch.kettle", camera: GARDEN, sections: ["camera"] }), ...config });
  el.be = (now, st = "idle") => { el.hass = ha.hass = { ...hass, states: { ...hass.states, ...(now ? { [GARDEN]: { ...hass.states["light.hall"], entity_id: GARDEN, state: st, attributes: { friendly_name: "Garden", entity_picture: `/api/camera_proxy/camera.${now}?token=${now}` }, last_updated: `${now} ${st}` } } : {}) } }; };
  el.be(kind, state); document.body.append(el);
  return el;
}
const slotOf = (el) => find(el, "[data-s]"), sees = (el) => slotOf(el).dataset.s;
const until = async (what, test, ms = 4000) => { for (let t = 0; t < ms; t += 20) { if (test()) return; await wait(20); } fail(`${what} didn't happen`); };
// every img in the card, and whether the browser would show its broken-picture icon for one
const noIcon = (el) => { for (const im of el.shadowRoot.querySelectorAll("img")) if (im.complete && !im.naturalWidth && getComputedStyle(im).display !== "none" && getComputedStyle(im).opacity !== "0") fail("the broken-picture icon shows"); };
for (const config of [{}, { title: "Garden" }]) {
  const what = config.title ? "in a frame" : "without a frame";
  test(`Camera card ${what}: the loader, and no Live badge, until the picture is there`, async () => {
    const el = camera("camera", "wait", config); await wait(60);
    if (sees(el) !== "loading") fail(`it is ${sees(el)}`); reads(el, ".cs[role=status]", "Connecting to the camera…"); noIcon(el);
    const dot = find(el, ".lv, .chip i"); if (getComputedStyle(dot).display !== "none") fail("it says Live");
    el.be("ok"); await until("the picture", () => sees(el) === "ok");
    if (find(el, ".cs").textContent || getComputedStyle(dot.isConnected ? dot : find(el, ".lv, .chip i")).display === "none") fail("the loader stays, or Live is missing"); if (!find(el, ".cam img").naturalWidth) fail("no picture");
  });
  for (const [kind, words] of [["403", "The camera's link has expired"], ["404", "Can't find this camera"], ["503", "The camera isn't answering"]])
    test(`Camera card ${what}: an answer of ${kind} says what's wrong, and Retry works`, async () => {
      const el = camera("camera", kind, config); await until("the message", () => sees(el) === "error");
      reads(el, ".cs", words, "Retry"); noIcon(el); if (el.shadowRoot.querySelector(".cam .rt")) fail("a button in a button");
      tap(el, "[data-act=camretry]"); if (sees(el) !== "loading") fail("Retry doesn't show the loader"); if (opened()) fail("Retry opened the camera");
      await until("the message again", () => sees(el) === "error"); el.be("ok"); await until("the picture", () => sees(el) === "ok");
    });
}
test("Camera card: an unavailable and a missing camera say so, without Retry", async () => {
  const el = camera("camera", "ok", {}, "unavailable"); reads(el, ".cs", "The camera is offline"); if (el.shadowRoot.querySelector(".rt, img")) fail("there is a Retry or a picture");
  el.be("ok"); await until("the picture", () => sees(el) === "ok");
  el.be(null); reads(el, ".cs", "Can't find this camera"); if (el.shadowRoot.querySelector(".rt, img")) fail("there is a Retry or a picture");
});
test("Camera card: a redraw keeps the picture and the message", async () => {
  const el = camera("camera", "ok"); await until("the picture", () => sees(el) === "ok"); const im = find(el, ".cam img"), box = find(el, ".cs");
  el._redraw(); if (find(el, ".cam img") !== im || find(el, ".cs") !== box || sees(el) !== "ok") fail("it was made again");
});
test("Camera card: a failed next picture keeps the last one under the message", async () => {
  const el = camera("camera", "ok"); await until("the picture", () => sees(el) === "ok"); const im = find(el, ".cam img");
  el.be("503"); await until("the message", () => sees(el) === "error"); if (find(el, ".cam img") !== im) fail("the last picture is gone"); noIcon(el);
});
test("Camera card: taken off the page and put back, it loads again", async () => {
  const el = camera("camera", "ok"); await until("the picture", () => sees(el) === "ok"); el.remove(); document.body.append(el); await until("the picture again", () => sees(el) === "ok" && el.shadowRoot.querySelector(".cam img"));
});
test("Camera card: a camera that answers is offline when the browser is, and comes back with it", async () => {
  const el = camera("camera", "ok"); await until("the picture", () => sees(el) === "ok");
  dispatchEvent(new Event("offline")); reads(el, ".cs", "Can't reach Home Assistant"); dispatchEvent(new Event("online")); await until("the picture", () => sees(el) === "ok");
});
test("Camera card: live video says when it didn't start, and Retry makes a new player", async () => {
  const el = camera("camera", "ok", { live: true }); if (sees(el) !== "loading") fail(`it is ${sees(el)}`);
  const player = find(el, "ha-camera-stream"); player.append(document.createElement("ha-alert")); await until("the message", () => sees(el) === "error"); reads(el, ".cs", "Live video didn't start");
  tap(el, ".rt"); const again = find(el, "ha-camera-stream"); if (again === player) fail("it is the same player");
  const inner = document.createElement("div"), im = new Image(); inner.attachShadow({ mode: "open" }).append(im); im.src = "/api/camera_proxy/camera.ok"; again.append(inner); await until("the video", () => sees(el) === "ok");
});
test("Adaptive card: its camera shows the loader, then the stream", async () => {
  const el = camera("adaptive", "ok"); reads(el, ".pcam", "Connecting to the camera…"); await until("the stream", () => sees(el) === "ok");
  if (!find(el, ".pcam img").src.includes("/camera_proxy_stream/")) fail("it isn't the stream"); if (find(el, ".pcam").dataset.act !== "more") fail("a tap doesn't open the camera");
});
test("Adaptive card: a tap on a camera that failed tries again", async () => {
  const el = camera("adaptive", "503"); await until("the message", () => sees(el) === "error"); noIcon(el);
  reads(el, ".pcam", "The camera isn't answering", "Tap to retry"); if (find(el, ".pcam").getAttribute("aria-label") !== "Camera can't load. Retry") fail("its name doesn't say so");
  el._redraw(); if (sees(el) !== "error") fail("a redraw lost the message");
  tap(el, ".pcam"); if (sees(el) !== "loading" || find(el, ".pcam").dataset.act !== "more") fail("the tap doesn't try again"); if (opened()) fail("the tap opened the camera");
  el.be("503", "unavailable"); reads(el, ".pcam", "The camera is offline", "Home Assistant can't reach it.");
});
test("Pictures that can't load are hidden on the other cards", async () => {
  const el = card("adaptive", { entity: "switch.kettle", sections: ["picture"], picture: "/nothing-here.png" }), im = find(el, ".pic img");
  await until("hiding it", () => getComputedStyle(im).display === "none"); if (find(el, ".pic").getBoundingClientRect().height < 100) fail("its place collapsed");
});

// ---------- Covers and valves as a row (controls: true), and the Adaptive card's up, stop and down in its head (actions_inline)
let bump = 0;
const moved = async (el, attrs) => { const h = ha.hass, s = h.states["cover.blinds"];
  h.states["cover.blinds"] = { ...s, ...attrs, attributes: { ...s.attributes, ...(attrs.attributes || {}) }, last_updated: new Date(Date.now() + ++bump * 1000).toISOString() }; el.hass = { ...h, states: { ...h.states } }; await wait(20); };
for (const [kind, config] of [["room", { name: "Desk", entities: ["light.desk", { entity: "cover.blinds", controls: true }] }],
  ["devices", { entities: ["light.desk", { entity: "cover.blinds", controls: true }] }]]) {
  test(`${kind} card: a cover with controls is a row with up, stop and down`, () => {
    const el = card(kind, config), row = find(el, ".crow");
    if (el.shadowRoot.querySelector('.tog [data-e="cover.blinds"]')) fail("the cover is still a tile as well");
    if (!/60\s?%/.test(row.querySelector(".tx small").textContent)) fail(`the row says "${row.querySelector(".tx small").textContent}", without its position`);
    tap(el, '.crow [data-svc="cover.open_cover"]'); called(["cover.open_cover", on("cover.blinds")]);
  });
  test(`${kind} card: up greys out on a cover that is fully open, down on one that is closed`, async () => {
    const el = card(kind, config);
    await moved(el, { state: "open", attributes: { current_position: 100 } });
    if (!find(el, '[data-svc="cover.open_cover"]').disabled || find(el, '[data-svc="cover.close_cover"]').disabled) fail("at 100% only up should be grey");
    await moved(el, { state: "closed", attributes: { current_position: 0 } });
    if (find(el, '[data-svc="cover.open_cover"]').disabled || !find(el, '[data-svc="cover.close_cover"]').disabled) fail("at 0% only down should be grey");
  });
}
test("Room card: stop still works while the cover waits after a tap on down", () => {
  const el = card("room", { entities: [{ entity: "cover.blinds", controls: true }] });
  tap(el, '[data-svc="cover.close_cover"]'); tap(el, '[data-svc="cover.stop_cover"]');
  called(["cover.close_cover", on("cover.blinds")], ["cover.stop_cover", on("cover.blinds")]);
});
test("Room card: a cover without stop gets no stop button", async () => {
  const el = card("room", { entities: [{ entity: "cover.blinds", controls: true }] });
  await moved(el, { attributes: { supported_features: 3 } });
  if (el.shadowRoot.querySelector('[data-svc="cover.stop_cover"]')) fail("a stop button on a cover that can't stop");
});
test("Room card editor: Up, stop and down sets controls on the cover, and taking it out takes it off", () => {
  const C = customElements.get("halcyon-room-card"), old = { type: "custom:halcyon-room-card", entities: ["light.desk", { entity: "cover.blinds", name: "Blinds" }] };
  if (!same(C.editorData(old).ed_move_rows, [])) fail("nothing has controls yet");
  const on1 = { ...old, entities: ["light.desk", "cover.blinds"], ed_move_rows: ["cover.blinds", "light.desk"] }; C.editorSave(on1, old);
  if (!same(on1.entities, ["light.desk", { entity: "cover.blinds", name: "Blinds", controls: true }]) || "ed_move_rows" in on1) fail(`saved ${show(on1)}`);
  const off = { ...on1, entities: ["light.desk", "cover.blinds"], ed_move_rows: [] }; C.editorSave(off, on1);
  if (!same(off.entities, ["light.desk", { entity: "cover.blinds", name: "Blinds" }])) fail(`saved ${show(off)}`);
});
test("Adaptive card: actions_inline puts up, stop and down in the head", () => {
  const el = card("adaptive", { entity: "cover.blinds", actions_inline: true, sections: ["head", "actions"] });
  find(el, '.hd .cbs [data-svc="cover.stop_cover"]');
  if (el.shadowRoot.querySelector(".chips")) fail("the Move row is still there");
  tap(el, '.hd [data-svc="cover.close_cover"]'); called(["cover.close_cover", on("cover.blinds")]);
});
test("Adaptive card: a valve's head buttons open and close the valve", () => {
  const el = card("adaptive", { entity: "valve.garden", actions_inline: true });
  const b = el.shadowRoot.querySelector('.hd [data-svc="valve.open_valve"]:not(:disabled), .hd [data-svc="valve.close_valve"]:not(:disabled)') || fail("no valve button to tap");
  b.click(); called([b.dataset.svc, on("valve.garden")]);
});

// ---------- The Room card's climate and shade block: a thermostat line, a shutters line for all of them, windows as warnings
const SHADE = { name: "Desk", climate: "climate.living_room", shutters: ["cover.blinds", "cover.blinds_2"], windows: [{ entity: "binary_sensor.window", name: "Door", cover: "cover.blinds_2" }] };
test("Room card: the shutters line moves all of them at once", () => {
  const el = card("room", SHADE);
  tap(el, '[data-act=shade][data-op=open]'); called(["cover.open_cover", on(["cover.blinds", "cover.blinds_2"])]);
});
test("Room card: − on the climate line lowers the target by one step", () => {
  const el = card("room", SHADE), t = ha.hass.states["climate.living_room"].attributes.temperature;
  tap(el, '[data-act=temp][data-d="-1"]');
  const got = ha.hass.calls[0]; if (got?.service !== "climate.set_temperature" || !(got.data.temperature < t)) fail(`called ${show(ha.hass.calls)}`);
});
test("Room card: an open door holds its shutter up, and the climate line warns while it heats", async () => {
  const el = card("room", SHADE, { "binary_sensor.window": "on", "climate.living_room": "heat" });
  await wait(20);
  tap(el, '[data-act=shade][data-op=close]'); called(["cover.close_cover", on(["cover.blinds"])]);
  if (!el.shadowRoot.querySelector(".shade small.warn")) fail("no warning for the open door");
});
test("Room card: a tap on Shutters lists each one, with down waiting for the open door", async () => {
  const el = card("room", SHADE, { "binary_sensor.window": "on" });
  tap(el, '.tx[data-act=shade-list]'); await wait(20);
  const rows = el.shadowRoot.querySelectorAll(".crows.each .crow"); if (rows.length !== 2) fail(`${rows.length} rows`);
  if (!find(el, '.crows.each [data-e="cover.blinds_2"][data-svc="cover.close_cover"]').disabled) fail("down isn't waiting for the open door");
});
test("Room card: Shade moves the shutters to its position", () => {
  const el = card("room", { ...SHADE, shade_position: 40, windows: [] });
  const b = [...el.shadowRoot.querySelectorAll(".pre button")].find((x) => x.dataset.p === "40") || fail("no Shade button at 40%");
  b.click(); called(["cover.set_cover_position", on(["cover.blinds", "cover.blinds_2"], { position: 40 })]);
});

// ---------- The Shutters card: a room's shutters on the Climate card's dial
const SHUT = { name: "Desk", entities: ["cover.blinds", "cover.blinds_2"] };
for (const dial of ["arc", "ticks"]) test(`Shutters card, ${dial}: the dial shows where they stand together, and the buttons move all of them`, () => {
  const el = card("shutters", { ...SHUT, dial });
  if (!/70\s*%/.test(find(el, ".mid, .tt").textContent)) fail(`the dial says ${find(el, ".mid, .tt").textContent}`);
  if (el.shadowRoot.querySelectorAll(".each .crow").length !== 2) fail("no row for each shutter");
  tap(el, ".pm2 [data-op=close]"); called(["cover.close_cover", on(["cover.blinds", "cover.blinds_2"])]);
});
test("Shutters card: Shade moves them to its position, and a row moves one", () => {
  const el = card("shutters", { ...SHUT, shade_position: 40 }), b = [...el.shadowRoot.querySelectorAll(".hv button")].find((x) => x.dataset.p === "40") || fail("no Shade button at 40%");
  b.click(); called(["cover.set_cover_position", on(["cover.blinds", "cover.blinds_2"], { position: 40 })]);
  const one = card("shutters", SHUT); tap(one, '.each [data-e="cover.blinds_2"][data-svc="cover.close_cover"]'); called(["cover.close_cover", on("cover.blinds_2")]);
});
test("Shutters card: an open door keeps its shutter up", () => {
  const el = card("shutters", { ...SHUT, windows: SHADE.windows }, { "binary_sensor.window": "on" });
  if (!el.shadowRoot.querySelector(".shd .warn")) fail("no word about the open door");
  tap(el, ".pm2 [data-op=close]"); called(["cover.close_cover", on(["cover.blinds"])]);
});
test("Shutters card: a tap on the name hides and shows the rows, and list: false starts without them", async () => {
  const el = card("shutters", SHUT), rows = () => el.shadowRoot.querySelectorAll(".each .crow").length;
  tap(el, ".shd"); await wait(20); if (rows()) fail("the rows are still there");
  tap(el, ".shd"); await wait(20); if (rows() !== 2) fail("the rows didn't come back");
  if (card("shutters", { ...SHUT, list: false }).shadowRoot.querySelector(".each")) fail("list: false shows the rows");
});
test("Shutters card: one that is offline doesn't count, and with all of them offline nothing can be tapped", () => {
  if (!/80\s*%/.test(find(card("shutters", SHUT, { "cover.blinds": "unavailable" }), ".mid").textContent)) fail("the offline one counts");
  const el = card("shutters", SHUT, { "cover.blinds": "unavailable", "cover.blinds_2": "unavailable" });
  if (el.shadowRoot.querySelector(".pm2 button:not(:disabled)")) fail("a button works with nothing to move");
});

const SWEEP = {
  welcome: [{ weather: "weather.home", media: ["media_player.speaker"], remote: "remote.tv_adb", player: true }, { recent: "sensor.recent" }],
  "right-now": [{ open_after: 0 }], health: [{}], weather: [{ entity: "weather.home" }], sensor: [{ entity: "sensor.temperature" }], people: [{ entities: ["person.ana"] }],
  room: [{ name: "Desk", entities: ["light.desk", "lock.front_door", "cover.blinds"] }, { name: "Desk", entities: ["light.desk", { entity: "cover.blinds", controls: true }, { entity: "valve.garden", controls: true }] }, SHADE],
  shutters: [SHUT, { ...SHUT, dial: "ticks", windows: SHADE.windows }, { entities: ["cover.blinds"] }],
  climate: [{ entity: "climate.living_room" }, { entity: "climate.bedroom", dial: "ticks" }],
  media: [{ entity: "media_player.speaker" }, { entity: "media_player.tv" }, { entity: "media_player.speaker", detail: true, recent: "sensor.recent" }],
  favorites: [{ favorites: [{ name: "Jazz", media_content_id: "http://example.com/jazz.mp3" }] }],
  modes: [{ entities: ["scene.movie", "script.good_night", "input_boolean.guests"] }, { entity: "input_select.mode" }, { style: "chips", entities: [{ entity: "script.good_night", indicator: "input_boolean.guests" }] }],
  security: [{ alarm: "alarm_control_panel.home", entities: ["lock.front_door", "binary_sensor.window"], action: "lock.back_door" }],
  light: [{ entity: "light.desk" }, { entity: "light.hall" }], vacuum: [{ entity: "vacuum.robot" }, { entity: "vacuum.upstairs" }],
  todo: [{ entity: "todo.shopping" }],
  "energy-tips": [{ entity: "sensor.temperature", power: "sensor.temperature" }],
  diagram: [{ title: "Map", nodes: [{ name: "Hub", entity: "light.desk", children: [{ name: "Lock", entity: "lock.front_door", items: ["light.hall", { name: "Site", url: "https://example.com" }] }] }] }],
  canvas: [{ pieces: [{ type: "switcher", entities: ["light.desk", "light.hall"] }, { type: "switch", entity: "light.desk" }, { type: "switch", entity: "climate.bedroom" }, { type: "player", entity: "media_player.speaker", controls: true }, { type: "callout", entity: "vacuum.robot" }, { type: "room", layout: "row", name: "Study", lights: ["light.desk"] }, { type: "button", look: "pill", entity: "scene.movie" }] }, { pieces: [{ type: "name", entity: "light.desk" }, { type: "reading", entity: "sensor.temperature" }, { type: "button", entity: "light.desk" }, { type: "button", entity: "lock.front_door" }, { type: "icon", entity: "switch.kettle" }, { type: "spot", entity: "light.hall" }, { type: "room", lights: ["light.desk"] }, { type: "line", entity: "light.desk" }] }],
  devices: [{ entities: ["light.desk", "lock.front_door", "climate.living_room", "vacuum.robot", "media_player.speaker"] }, { entities: ["light.desk", { entity: "cover.blinds", controls: true }] }],
  remote: [{ entity: "remote.tv" }, { entity: "remote.tv_adb", media: "media_player.speaker" }, { entity: "media_player.lg" }],
  adaptive: ["light.desk", "switch.kettle", "lock.front_door", "lock.back_door", "cover.blinds", "valve.garden", "fan.bedroom", "humidifier.bedroom", "climate.living_room", "climate.bedroom",
    "media_player.speaker", "media_player.bath", "media_player.tv", "media_player.lg", "remote.tv_adb", "vacuum.robot", "vacuum.upstairs"].map((entity) => ({ entity }))
    .concat([{ entity: "cover.blinds", actions_inline: true }, { entity: "valve.garden", actions_inline: true }]),
};
// the rest of a tap's rules: calls is what it did, and the answer is a list of what's wrong with that
const check = (label) => {
  const calls = ha.hass.calls, problems = calls.length > 1 ? [`${label}: one tap made ${calls.length} calls, ${show(calls)}`] : [];
  for (const { service, data } of calls) {
    const [d, s] = service.split(".");
    if (!SERVICES[d]?.includes(s)) problems.push(`${label}: Home Assistant has no ${service}`);
    for (const id of [data.entity_id].flat()) if (!ha.hass.states[id]) problems.push(`${label}: ${service} called for ${id ? `${id}, which isn't in this home` : "no device"}`);
  }
  return problems;
};
const ACTIONS = "[data-act]:not([data-act=nav], [data-act=url])", nameOf = (b) => `${b.dataset.act} ${b.dataset.svc || b.dataset.k || b.dataset.e || ""}`.trim();
let buttons = 0;
for (const [name, configs] of Object.entries(SWEEP)) for (const config of configs) {
  const of = config.entity || config.alarm || "";
  test(`Every button: ${name} card${of ? `, ${of}` : ""}${configs.filter((c) => (c.entity || c.alarm || "") === of).length > 1 ? ` (${configs.indexOf(config) + 1})` : ""}`, async () => {
    const actions = (el) => [...el.shadowRoot.querySelectorAll(ACTIONS)];
    const count = actions(card(name, config)).length, problems = [];
    if (!count && !["sensor", "weather", "health"].includes(name)) fail("it has no buttons at all");
    for (let i = 0; i < count; i++) {
      const el = card(name, config), b = actions(el)[i]; if (!b) continue;
      b.click(); buttons++;
      if (b.dataset.act === "step" || b.dataset.act === "nvjump") await wait(600); // these wait for more taps before they call
      problems.push(...check(nameOf(b)));
    }
    if (problems.length) fail(problems.join("\n"));
  });
}
// kinds whose pop-up draws its own buttons
for (const id of ["lock.front_door", "lock.back_door", "cover.blinds", "valve.garden", "switch.kettle", "input_boolean.guests", "scene.movie", "script.good_night", "button.restart", "lawn_mower.garden", "update.app", "update.skipped"])
  test(`Every button: pop-up, ${id}`, async () => {
    const actions = (p) => [...p.shadowRoot.querySelectorAll(`.body ${ACTIONS}`)].filter((b) => b.dataset.act !== "ha" && b.dataset.act !== "close");
    const count = actions(await popup(id)).length, problems = [];
    if (!count) fail("it has no buttons at all");
    for (let i = 0; i < count; i++) { const b = actions(await popup(id))[i]; if (!b) continue; b.click(); buttons++; problems.push(...check(nameOf(b))); }
    if (problems.length) fail(problems.join("\n"));
  });

// ---------- Energy card: the grid's carbon
const CO2 = "sensor.co2_intensity", FOSSIL = "sensor.fossil_share", METER = "sensor.home_energy";
// a home with Electricity Maps: 2 kWh in the first hour of today at 100 g, 1 kWh in the second, which has no reading; now is 300 g
async function carbon(config, state = "300", unit = "gCO2eq/kWh") {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const add = (id, value, unit_of_measurement, reg, more = {}) => { hass.states[id] = { ...hass.states["sensor.temperature"], entity_id: id, state: value, attributes: { friendly_name: id, unit_of_measurement, ...more } }; hass.entities[id] = { entity_id: id, ...reg }; };
  add(CO2, state, unit, { platform: "co2signal", translation_key: "carbon_intensity", device_id: "grid" });
  add(FOSSIL, "26.8", "%", { platform: "co2signal", translation_key: "fossil_fuel_percentage", device_id: "grid" });
  add(METER, "50", "kWh", { platform: "demo" }, { device_class: "energy", state_class: "total_increasing" });
  hass.callWS = async (q) => (q.type !== "recorder/statistics_during_period" || q.period !== "hour" ? {} : q.statistic_ids.includes(CO2) ? { [CO2]: [{ start: d0.getTime(), mean: unit.startsWith("kg") ? 0.1 : 100 }] }
    : { [METER]: [{ start: d0.getTime(), change: 2 }, { start: d0.getTime() + 36e5, change: 1 }] });
  const el = document.createElement("halcyon-energy-card");
  el.setConfig({ type: "custom:halcyon-energy-card", entity: METER, ...config }); el.hass = hass; document.body.append(el);
  await wait(30); return el;
}
const reads = (el, selector, ...want) => { const t = find(el, selector).textContent.replace(/\s+/g, " "); for (const w of want) if (!t.includes(w)) fail(`says "${t}", without "${w}"`); };
const none = (el) => { if (el.shadowRoot.querySelector(".co2, .co2l")) fail("it shows the grid's carbon"); };
test("Energy page: finds Electricity Maps and adds up the home's CO2 by the hour", async () => reads(await carbon({ detail: true }), ".co2", "300 g/kWh", "Mixed", "73% low-carbon", "About 300 g of CO₂"));
test("Energy page: the grid's carbon is above Right now", async () => { const h = [...(await carbon({ detail: true })).shadowRoot.querySelectorAll(".side h3")].map((x) => x.textContent); if (!h[0].includes("Grid carbon") || !h[1].includes("Right now")) fail(`the headings are ${show(h)}`); });
test("Energy page: carbon: false hides the grid's carbon", async () => none(await carbon({ detail: true, carbon: false })));
test("Energy page: a carbon sensor already under entities isn't shown twice", async () => none(await carbon({ detail: true, entities: [CO2] })));
test("Energy card: no grid carbon unless you ask", async () => { none(await carbon({})); none(await carbon({ carbon: {} })); });
test("Energy card: carbon: true finds the sensor", async () => reads(await carbon({ carbon: true }), ".co2l", "300 g/kWh", "Mixed", "300 g CO₂ today"));
for (const [state, limits, want] of [["149", {}, "Clean"], ["150", {}, "Mixed"], ["400", {}, "Mixed"], ["401", {}, "Dirty"], ["90", { clean_below: 50, dirty_above: 80 }, "Dirty"], ["unavailable", {}, "No reading right now"]])
  test(`Energy card: ${state} g/kWh with limits ${show(limits)} is ${want}`, async () => reads(await carbon({ carbon: { entity: CO2, ...limits } }, state), ".co2l em", want));
test("Energy card: a sensor in kg/kWh reads as grams", async () => reads(await carbon({ carbon: { entity: CO2 } }, "0.3", "kg/kWh"), ".co2l", "300 g/kWh", "300 g CO₂ today"));
test("Energy card: a tap on the grid's carbon opens its panel", async () => {
  tap(await carbon({ carbon: true }), ".co2l"); await wait(60);
  const panel = document.querySelector("halcyon-popup")?.shadowRoot.querySelector("halcyon-control-card") || fail("no panel opened");
  reads(panel, ".co2h", "300", "73% low-carbon, 27% fossil fuels"); reads(panel, ".bento", "Your home today", "300");
  for (const r of ["week", "month", "day"]) { tap(panel, `[data-act=edrange][data-r=${r}]`); if (!panel.shadowRoot.querySelector(`[data-r=${r}].on`)) fail(`${r} isn't chosen`); }
});

// ---------- Energy tips card: tips from the home's own history, and the rest behind a button
async function tips(config, hourly = 0.5) {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), now = Date.now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  hass.states[METER] = { ...hass.states["sensor.temperature"], entity_id: METER, state: "50", attributes: { friendly_name: "Home", unit_of_measurement: "kWh", device_class: "energy", state_class: "total_increasing" } };
  const rows = (n, step, change) => Array.from({ length: n }, (_, i) => ({ start: d0.getTime() - (n - i) * step, change })).concat(step > 864e5 - 1 ? [] : [{ start: d0.getTime(), change }]).filter((r) => r.start + step <= now || step > 864e5 - 1);
  hass.callWS = async (q) => (q.type === "energy/get_prefs" ? Promise.reject(new Error("No prefs")) : q.type !== "recorder/statistics_during_period" ? {} : { [METER]: q.period === "hour" ? rows(14 * 24, 36e5, hourly) : rows(40, 864e5, 24 * hourly) });
  const el = document.createElement("halcyon-energy-tips-card");
  el.setConfig({ type: "custom:halcyon-energy-tips-card", entity: METER, ...config }); el.hass = hass; document.body.append(el);
  await wait(30); return el;
}
const tipIds = (el) => [...el.shadowRoot.querySelectorAll(".tp")].map((x) => x.dataset.tip);
test("Energy tips card: the month, the cheap rate and the always-on use, from the history", async () => {
  const el = await tips({ tariff: { day_price: 0.25, night_price: 0.12 } }), ids = tipIds(el);
  if (ids[0] !== "forecast" || !same(ids.slice(1).sort(), ["cheap_rate", "standby"])) fail(`shows ${show(ids)}`);
  reads(el, ".sts", "Today", "Last 7 days", "This month"); reads(el, "[data-tip=standby]", "500 W");
});
test("Energy tips card: max shows that many, and the button the rest", async () => {
  const el = await tips({ tariff: { day_price: 0.25, night_price: 0.12 }, max: 1 });
  if (tipIds(el).length !== 1) fail(`shows ${show(tipIds(el))}`);
  reads(el, "[data-act=all]", "2 more tips"); tap(el, "[data-act=all]");
  if (tipIds(el).length !== 3) fail(`after the tap it shows ${show(tipIds(el))}`); reads(el, "[data-act=all]", "Fewer tips");
});
test("Energy tips card: hide leaves a tip out, and no tariff means no money", async () => {
  const el = await tips({ hide: ["standby"] });
  if (!same(tipIds(el), ["forecast"])) fail(`shows ${show(tipIds(el))}`);
  if (/€/.test(el.shadowRoot.textContent)) fail("it shows money without a price");
});
test("Energy tips card: the visual editor has the tariff, the tips to leave out, and saves a change", async () => {
  card("light", { entity: "light.hall" }).remove();
  const ed = document.createElement("halcyon-card-editor"), config = { type: "custom:halcyon-energy-tips-card", entity: METER, tariff: { day_price: 0.25 }, hide: ["peak"] };
  ed.card = customElements.get("halcyon-energy-tips-card"); ed.hass = ha.hass;
  localStorage.setItem("halcyon-editor-all", "1"); // All settings: every part, set or not
  ed.setConfig(config); document.body.append(ed); await wait(30);
  const form = ed.querySelector("ha-form") || (localStorage.removeItem("halcyon-editor-all"), fail("no form")), flat = (list) => list.flatMap((x) => [x, ...flat(x.schema || [])]), fields = flat(form.schema);
  for (const want of ["entity", "devices", "max", "outdoor", "hvac", "hide", "export_price"]) if (!fields.some((f) => f.name === want)) fail(`the form has no ${want}`);
  if (!fields.some((f) => f.type === "expandable" && f.name === "tariff")) fail("the form has no Tariff");
  const more = fields.find((f) => f.title === "More settings"); if (more && flat(more.schema).some((f) => f.name === "tariff")) fail("the tariff is under More settings too");
  let saved = null; ed.addEventListener("config-changed", (e) => { saved = e.detail.config; });
  form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, max: 2 } } })); ed.remove(); localStorage.removeItem("halcyon-editor-all");
  if (saved?.max !== 2 || !same(saved.hide, ["peak"]) || saved.tariff?.day_price !== 0.25) fail(`saved ${show(saved)}`);
});
test("Energy tips card: with no history yet it says how long tips take", async () => reads(await tips({}, 0), ".msg", "Tips need about a week"));

// ---------- Canvas card: what a tap on each piece does, and where pieces go
const canvas = (pieces, more) => card("canvas", { pieces, ...more });
for (const [id, service] of [["light.desk", "light.toggle"], ["lock.front_door", "lock.unlock"], ["scene.movie", "scene.turn_on"]])
  test(`Canvas card: a button for ${id} calls ${service}`, () => { tap(canvas([{ type: "button", entity: id }]), ".k-button"); called([service, on(id)]); });
for (const [id, value, service, data] of [["light.desk", 30, "light.turn_on", { brightness_pct: 30 }], ["light.desk", 0, "light.turn_off", {}], ["cover.blinds", 20, "cover.set_cover_position", { position: 20 }],
  ["media_player.speaker", 50, "media_player.volume_set", { volume_level: 0.5 }], ["climate.living_room", 22, "climate.set_temperature", { temperature: 22 }]])
  test(`Canvas card: a slider for ${id} at ${value} calls ${service}`, () => {
    const s = find(canvas([{ type: "slider", entity: id }]), "input[type=range]"); s.value = value; s.dispatchEvent(new Event("change", { bubbles: true, composed: true })); called([service, on(id, data)]);
  });
test("Canvas card: a slider's fill follows the handle while it is dragged, also when the range doesn't start at 0", () => {
  const s = find(canvas([{ type: "slider", entity: "climate.living_room" }]), "input[type=range]"), lo = +s.min, hi = +s.max;
  if (lo === 0 && hi === 100) fail("the test needs a range that is not 0 to 100");
  for (const v of [lo + (hi - lo) / 4, lo + (hi - lo) / 2]) {
    s.value = v; s.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    const want = ((s.value - lo) / (hi - lo)) * 100, got = parseFloat(s.style.getPropertyValue("--p"));
    if (Math.abs(got - want) > 0.01) fail(`at ${s.value} of ${lo} to ${hi} the fill is ${got}%, expected ${want}%`);
  }
});
test("Canvas card: a piece runs its own action", () => { tap(canvas([{ type: "text", text: "Night", tap_action: { action: "perform-action", perform_action: "scene.turn_on", target: { entity_id: "scene.movie" } } }]), ".k-text"); called(["scene.turn_on", on("scene.movie")]); });
test("Canvas card: a piece opens the pop-up designed for it, and its buttons work", async () => {
  tap(canvas([{ type: "button", entity: "light.desk", tap_action: { action: "popup" }, popup: { title: "Desk", pieces: [{ type: "button", entity: "light.hall" }] } }]), ".k-button"); await wait(60);
  called(); const pop = document.querySelector("halcyon-popup") || fail("no pop-up opened"); reads(pop, "header", "Desk");
  tap(pop.shadowRoot.querySelector("halcyon-canvas-card"), ".k-button"); called(["light.toggle", on("light.hall")]);
});
test("Canvas card: a spot on a light switches it, and one on a lock only shows more", () => {
  tap(canvas([{ type: "spot", entity: "light.desk" }]), ".k-spot"); called(["light.toggle", on("light.desk")]);
  tap(canvas([{ type: "spot", entity: "lock.front_door" }]), ".k-spot"); called();
});
test("Canvas card: a room is lit by its lights and opens a pop-up with them", async () => {
  const el = canvas([{ type: "room", name: "Study", lights: ["light.desk", "light.hall"], temperature: "sensor.temperature" }]);
  if (!find(el, ".rm").getAttribute("style")?.includes("--fill")) fail("a room with a light on isn't lit");
  reads(el, ".rh", "Study");
  tap(el, ".k-room"); await wait(60); called();
  const pop = document.querySelector("halcyon-popup") || fail("no pop-up opened"); reads(pop, "header", "Study");
  const btns = pop.shadowRoot.querySelector("halcyon-canvas-card").shadowRoot.querySelectorAll(".k-button"); if (btns.length !== 2) fail(`the pop-up has ${btns.length} buttons, expected 2`);
  btns[1].click(); called(["light.toggle", on("light.hall")]); pop.shadowRoot.querySelector("dialog")?.close();
});
test("Canvas card: a room, spot and line that follow a device show when it is down or off", () => {
  const el = card("canvas", { pieces: [{ type: "room", entity: "switch.kettle", name: "Kettle" }, { type: "spot", entity: "switch.kettle" }, { type: "line", entity: "switch.kettle" }] }, { "switch.kettle": "unavailable" });
  find(el, ".rm.bad"); find(el, ".sp.bad"); if (!find(el, ".lnb").getAttribute("style").includes("red")) fail("a line to a device that is down isn't red");
  find(canvas([{ type: "line", entity: "switch.kettle" }]), ".lnb.ls-dashed");
});
// the look picked with the Diagram card's switch is kept on this screen: each test starts from the card's own
const dgFresh = () => { for (const k of Object.keys(localStorage)) if (k.startsWith("halcyon-diagram:")) localStorage.removeItem(k); };
test("Diagram card: a box opens more about its device, an item its own tap, and a box that is down is counted", () => {
  dgFresh();
  const nodes = [{ name: "Hub", entity: "switch.kettle", children: [{ name: "Desk", entity: "light.desk", items: [{ name: "Night", tap_action: { action: "perform-action", perform_action: "scene.turn_on", target: { entity_id: "scene.movie" } } }] }] }];
  const el = card("diagram", { title: "Map", nodes }, { "switch.kettle": "unavailable" });
  reads(el, ".hd", "1 of 2 down"); find(el, ".box.down"); find(el, ".dot.up");
  tap(el, ".it"); called(["scene.turn_on", on("scene.movie")]);
  tap(el, ".kids .bh"); called(["scene.turn_on", on("scene.movie")]);
});
test("Diagram card: a list from an attribute reads names, addresses and who is online", () => {
  dgFresh();
  const el = card("diagram", { nodes: [{ name: "Devices", items_from: { entity: "sensor.temperature", attribute: "devices" } }] });
  el.hass = { ...el._h, states: { ...el._h.states, "sensor.temperature": { ...el._h.states["sensor.temperature"], last_updated: new Date().toISOString(), attributes: { devices: [{ name: "Alex-s-iPhone", ip: "10.0.0.2", online: true }, { hostname: "printer", online: false }] } } } };
  reads(el, ".list", "Alex's iPhone", "10.0.0.2", "printer"); if (el.shadowRoot.querySelectorAll(".it.off").length !== 1) fail("the printer isn't faded as offline");
});
test("Diagram card: the switch shows the canvas, where each box and item is a tile with its own tap, and back", () => {
  dgFresh();
  const nodes = [{ name: "Hub", entity: "switch.kettle", children: [{ name: "Desk", entity: "light.desk", items: [{ name: "Night", tap_action: { action: "perform-action", perform_action: "scene.turn_on", target: { entity_id: "scene.movie" } } }] }] }];
  const el = card("diagram", { title: "Board", nodes }, { "switch.kettle": "unavailable" });
  tap(el, '.sw [data-v="canvas"]'); find(el, ".cvs"); reads(el, ".hd", "1 of 2 down"); find(el, ".nd.hub.down");
  if (el.shadowRoot.querySelectorAll(".nd").length !== 3) fail("not every box and item is a tile");
  tap(el, '.nd[data-k="n0.0/0"]'); called(["scene.turn_on", on("scene.movie")]);
  tap(el, '[data-z="in"]'); tap(el, '[data-z="out"]'); tap(el, '[data-z="fit"]'); called(["scene.turn_on", on("scene.movie")]);
  if (localStorage.getItem(el._vk()) !== "canvas") fail("the canvas isn't kept for next time");
  tap(el, '.sw [data-v="list"]'); find(el, ".tree"); dgFresh();
  if (card("diagram", { title: "Board", nodes, view: "canvas", toggle: false }).shadowRoot.querySelector(".sw, .tree")) fail("view: canvas without the switch still shows the switch or the list");
});
test("Diagram card: items show their address, a list leaves out what it is told to, and a device that isn't online is faded", () => {
  dgFresh();
  const el = card("diagram", { nodes: [{ name: "Server", items: [{ name: "Photos", url: "http://192.168.1.10:2283/" }], items_from: { entity: "sensor.temperature", attribute: "devices", exclude: ["Router"] } }] });
  el.hass = { ...el._h, states: { ...el._h.states, "sensor.temperature": { ...el._h.states["sensor.temperature"], last_updated: new Date().toISOString(), attributes: { devices: [{ name: "Router", ip: "10.0.0.1", online: true }, { name: "Phone", ip: "10.0.0.2", online: false }] } } } };
  reads(el, ".list", "192.168.1.10:2283", "Phone"); if (find(el, ".list").textContent.includes("Router")) fail("the router is still listed");
  find(el, ".it.off"); if (el.shadowRoot.querySelector(".it.down")) fail("a device that is away is down");
  if (card("diagram", { addresses: false, nodes: [{ name: "Server", items: [{ name: "Photos", url: "http://192.168.1.10:2283" }] }] }).shadowRoot.querySelector(".list small")) fail("addresses: false still shows it");
});
test("Diagram card: uptime says how long a device has been up, from a sensor, from the entity's own state or from a list, and never for one that is down", () => {
  dgFresh();
  const ago = (min) => new Date(Date.now() - min * 60000).toISOString();
  const put = (el, extra) => { el.hass = { ...el._h, states: { ...el._h.states, ...extra } }; return el; };
  const st = (id, state, attributes = {}, changed = ago(0)) => ({ entity_id: id, state, attributes, last_changed: changed, last_updated: changed });
  const el = card("diagram", { uptime: true, nodes: [
    { name: "Router", entity: "binary_sensor.router", uptime: "sensor.router_boot", children: [{ name: "Server", entity: "binary_sensor.server", info: [] }, { name: "Gone", entity: "binary_sensor.gone" }, { name: "Ping", entity: "sensor.ping" }, { name: "Plain", icon: "mdi:server" }] },
    { name: "Devices", items: ["binary_sensor.server", { name: "Seconds", entity: "binary_sensor.server", uptime: { entity: "sensor.secs" } }], items_from: { entity: "sensor.map", attribute: "devices" } }] });
  put(el, { "binary_sensor.router": st("binary_sensor.router", "on"), "sensor.router_boot": st("sensor.router_boot", ago(3 * 1440 + 4 * 60), { device_class: "timestamp" }),
    "binary_sensor.server": st("binary_sensor.server", "on", {}, ago(125)), "binary_sensor.gone": st("binary_sensor.gone", "unavailable", {}, ago(500)), "sensor.ping": st("sensor.ping", "12", {}, ago(500)),
    "sensor.secs": st("sensor.secs", "7200", { unit_of_measurement: "s" }),
    "sensor.map": st("sensor.map", "2", { devices: [{ name: "Laptop", ip: "10.0.0.5", online: true, uptime: 90 * 60 }, { name: "Phone", online: true }, { name: "Old", online: false, uptime: 5000 }] }) });
  const text = el.shadowRoot.textContent;
  for (const w of ["Up 3 d 4 h", "Up 2 h 5 min", "Up 2 h", "Up 1 h 30 min"]) if (!text.includes(w)) fail(`no "${w}" in: ${text.slice(0, 600)}`);
  if ((text.match(/Up \d/g) || []).length !== 5) fail(`expected 5 uptimes, got ${(text.match(/Up \d/g) || []).length}: ${text.slice(0, 600)}`);
  if (card("diagram", { nodes: [{ name: "A", entity: "light.desk" }] }).shadowRoot.textContent.includes("Up ")) fail("uptime shows without being asked for");
  const away = card("diagram", { uptime: true, nodes: [{ name: "D", items_from: { entity: "sensor.map", attribute: "devices", state_key: "on" } }] });
  put(away, { "sensor.map": st("sensor.map", "2", { devices: [{ name: "Gone", on: false, seen: Math.floor((Date.now() - 3 * 3600e3) / 1000) }, { name: "Here", on: true }] }) });
  if (!away.shadowRoot.textContent.includes("Seen 3 h ago")) fail(`no "Seen 3 h ago" in: ${away.shadowRoot.textContent.slice(0, 300)}`);
});
test("Diagram card: a tap on a device from a list opens what is known about it, with its own page to open and more about its entity", () => {
  dgFresh();
  const el = card("diagram", { details: true, nodes: [{ name: "Devices", items_from: { entity: "sensor.temperature", attribute: "devices", state_key: "on", url: "http://{ip}" } }, { name: "Pi-hole", entity: "light.desk", url: "http://pi.hole/admin" }] });
  el.hass = { ...el._h, states: { ...el._h.states, "sensor.temperature": { ...el._h.states["sensor.temperature"], last_updated: new Date().toISOString(), attributes: { devices: [{ name: "Alex-s-iPhone", ip: "10.0.0.2", mac: "aa:bb", vendor: "Apple", on: true }] } } } };
  const opened = []; const w = window.open; window.open = (u) => { opened.push(u); };
  try {
    tap(el, ".list .it"); const d = find(el, "dialog.sheet"); const t = d.textContent;
    for (const w2 of ["Alex's iPhone", "10.0.0.2", "aa:bb", "Apple", "On"]) if (!t.includes(w2)) fail(`the sheet has no "${w2}": ${t}`);
    tap(el, '[data-act="do"]'); if (opened[0] !== "http://10.0.0.2") fail(`the address opened is ${opened[0]}`);
    tap(el, '[data-act="dx"]'); if (el.shadowRoot.querySelector("dialog.sheet")) fail("the sheet stays after close");
    tap(el, '.bh[data-k="n1"]'); find(el, "dialog.sheet"); find(el, '[data-act="dm"]'); find(el, '[data-act="do"]'); tap(el, '[data-act="dx"]');
  } finally { window.open = w; }
});
// where a piece of a Canvas card is, in pixels from the card's own corner
const spot = (el, i) => { const r = find(el, `.p${i}`).getBoundingClientRect(), c = find(el, ".cv").getBoundingClientRect(); return { x: r.x - c.x, y: r.y - c.y, w: r.width, h: r.height, all: c.width }; };
const near = (what, is, want, by = 1.5) => { if (Math.abs(is - want) > by) fail(`${what} is ${is.toFixed(1)}, expected about ${want.toFixed(1)}`); };
test("Canvas card, layout: free: pieces lie where they are put, over each other, and grow with the card", () => {
  const pieces = [{ type: "button", entity: "light.desk", at: [0, 0, 6, 2] }, { type: "button", entity: "light.hall", at: [1.5, 0.25, 6, 2] }], el = canvas(pieces, { layout: "free" }), box = el.parentElement;
  const a = spot(el, 0), b = spot(el, 1), u = a.all / 560; // on a card 560 wide a cell is as big as on the grid
  near("the first piece's left", a.x, 22 * u); near("the second piece's left", b.x, (22 + 1.5 * 43.67) * u); near("its top", b.y, (22 + 0.25 * 48) * u); near("its height", b.h, 88 * u);
  const r = find(el, ".p1").getBoundingClientRect(), top = el.shadowRoot.elementFromPoint(r.x + 8 * u, r.y + r.height / 2); if (!top?.closest(".p1")) fail("the piece later in the list isn't on top");
  tap(el, ".p1"); called(["light.toggle", on("light.hall")]);
  if (spot(canvas(pieces), 1).x === b.x) fail("without layout: free it has the same place, so parts of a cell count on the grid");
});
test("Canvas card, layout: free: text, corners and bars with their own size grow and shrink with the card", async () => {
  card("canvas", { pieces: [{ type: "progress", entity: "light.hall", value: 60 }] }); await wait(600); // the basic elements are read when a card needs them
  const at = (width, more = { layout: "free" }) => {
    const el = canvas([{ type: "text", text: "72%", text_size: 56, letter_spacing: -4, corners: 28, at: [0, 0, 8, 3] }, { type: "text", text: "Small", text_size: 12, at: [0, 3, 8, 1] }, { type: "progress", entity: "light.hall", value: 60, look: "steps", thickness: 14, at: [0, 4, 12, 1] }], more), box = el.parentNode;
    box.style.width = `${width}px`; const cs = (q) => getComputedStyle(find(el, q)), n = (v) => Math.round(parseFloat(v) * 10) / 10;
    return [n(cs(".p0 .tx").fontSize), n(cs(".p0").letterSpacing), n(cs(".p0").borderTopLeftRadius), n(cs(".p1 .tx").fontSize), n(cs(".pgs").height)].join(" ");
  };
  for (const [width, want] of [[560, "56 -4 28 12 14"], [280, "28 -2 14 10 7"], [1120, "112 -8 56 24 28"]]) { const got = at(width); if (got !== want) fail(`${width} wide: ${got}, not ${want}`); }
  for (const width of [280, 1120]) { const got = at(width, {}); if (got !== "56 -4 28 12 14") fail(`on the grid, ${width} wide: ${got}`); }
});
test("Canvas card, layout: free: a phone keeps the arrangement, or takes its own", () => {
  const P = [{ type: "name", text: "A", at: [0.5, 0, 6, 1] }, { type: "name", text: "B", at: [6.5, 0.5, 5, 1], phone: [0.5, 2.5, 8, 1] }];
  const same = card("canvas", { layout: "free", pieces: [P[0], { ...P[1], phone: undefined }] }), own = card("canvas", { layout: "free", pieces: P });
  for (const el of [same, own]) el.setAttribute("force-phone", ""), el.setConfig({ ...el._c, type: "custom:halcyon-canvas-card" });
  const s = spot(same, 1), o = spot(own, 1); if (s.x < s.all / 2) fail("without a phone place it moved"); if (o.x > o.all / 4 || o.y < s.y) fail("its phone place isn't used");
});
// the full screen editor with a card in it. No animations, so what is measured is where things end up
const studio = (cfg) => { const st = document.createElement("halcyon-canvas-studio"); st.hass = document.querySelector("home-assistant").hass; st.open({ type: "custom:halcyon-canvas-card", ...cfg }, null, () => {}); return st; };
const drags = async (el, dx, dy, more = {}) => {
  const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, go = (t, on, k) => on.dispatchEvent(new PointerEvent(t, { bubbles: true, composed: true, cancelable: true, pointerId: 7, isPrimary: true, button: 0, buttons: t === "pointerup" ? 0 : 1, clientX: x + dx * k, clientY: y + dy * k, ...more }));
  go("pointerdown", el, 0); for (const k of [0.3, 0.7, 1]) { go("pointermove", el, k); await wait(20); } go("pointerup", el, 1); await wait(60);
};
test("Canvas editor: a drag on the grid takes whole cells and the others make room, Undo puts them back", async () => {
  const st = studio({ pieces: [{ type: "name", text: "A", at: [0, 0, 12, 1] }, { type: "button", entity: "light.desk", at: [0, 1, 12, 2] }] }); await wait(80);
  try {
    const drawn = st._card.shadowRoot.querySelector(".p1"); await drags(st._els[1], 0, -60);
    const [a, b] = st._c.pieces.map((p) => p.at); if (String(b) !== "0,0,12,2" || a[1] < 2) fail(`after the drag they are at ${a} and ${b}`);
    if (!drawn) fail("the card isn't drawn in the editor");
    st._do("undo"); await wait(60); if (String(st._c.pieces.map((p) => p.at)) !== "0,0,12,1,0,1,12,2") fail(`Undo left ${st._c.pieces.map((p) => p.at)}`);
  } finally { st.remove(); }
});
test("Canvas editor: placed freely, a piece goes over another and stays there, and back on the grid they make room", async () => {
  const st = studio({ pieces: [{ type: "button", entity: "light.desk", at: [0, 0, 6, 2] }, { type: "button", entity: "light.hall", at: [6, 0, 6, 2] }] }); await wait(80);
  try {
    st._setFree(true); await wait(60); if (st._c.layout !== "free") fail("layout: free isn't set");
    await drags(st._els[1], -71, 13, { ctrlKey: true }); const [a, b] = st._c.pieces.map((p) => p.at); // Ctrl: no snapping
    if (String(a) !== "0,0,6,2") fail(`the piece under it moved to ${a}`);
    if (b[0] >= 6 || b[0] <= 0 || Number.isInteger(b[0]) || b[2] !== 6) fail(`the dragged piece is at ${b}`);
    st._setFree(false); await wait(60); const [c, d] = st._c.pieces.map((p) => p.at);
    if (st._c.layout) fail("layout is still set"); if (![...c, ...d].every(Number.isInteger)) fail(`not whole cells: ${c} and ${d}`);
    if (c[0] < d[0] + d[2] && d[0] < c[0] + c[2] && c[1] < d[1] + d[3] && d[1] < c[1] + c[3]) fail(`they still cover each other: ${c} and ${d}`);
  } finally { st.remove(); }
});
const lamps = (...at) => at.map((a, i) => ({ type: "button", entity: i % 2 ? "light.hall" : "light.desk", name: `Lamp ${i + 1}`, at: a })), places = (st) => st._c.pieces.map((p) => p.at);
test("Canvas editor: several picked pieces move together and keep their distance, on the grid and freely", async () => {
  for (const layout of [undefined, "free"]) {
    const st = studio({ ...(layout ? { layout } : {}), pieces: lamps([0, 0, 4, 2], [4, 1, 4, 2], [8, 6, 4, 2]) }); await wait(80);
    try {
      st._pickMany([0, 1]); await drags(st._els[0], 0, 96, { ctrlKey: true }); const [a, b, c] = places(st), by = a[1];
      if (by < 1 || Math.abs(b[1] - by - 1) > 0.02 || b[0] !== 4 || String(c) !== "8,6,4,2") fail(`${layout || "grid"}: they are at ${places(st).join(" | ")}`);
      if (String(st._many) !== "0,1") fail(`after the drag ${st._many} are picked`);
      st._do("undo"); await wait(60); if (String(places(st)) !== "0,0,4,2,4,1,4,2,8,6,4,2") fail(`Undo left ${places(st)}`);
    } finally { st.remove(); }
  }
});
test("Canvas editor: a row keeps itself in line when a piece in it is dragged, resized, removed or added", async () => {
  const st = studio({ layout: "free", pieces: lamps([0, 0, 3, 2], [3.7, 0.4, 3, 2], [7.5, 0.2, 3, 2], [1, 6, 3, 2]) }); await wait(80);
  const row = (want, what) => { const p = st._c.pieces.filter((x) => x.group === "a").sort((x, y) => x.at[0] - y.at[0]), got = p.map((x) => x.name.slice(-1)).join(""); if (got !== want) fail(`${what}: the row is ${got}, expected ${want}`);
    p.forEach((x, i) => { if (x.at[1] !== p[0].at[1]) fail(`${what}: ${x.name} isn't level`); if (i) near(`${what}: where ${x.name} starts`, x.at[0], p[i - 1].at[0] + p[i - 1].at[2], 0.03); }); };
  try {
    st._pickMany([0, 1, 2]); st._layout("row"); await wait(60); row("123", "made"); if (st._c.groups?.a?.layout !== "row") fail("the layout isn't kept with the card");
    const w = st._els[1].getBoundingClientRect().width; st._pick(null); st._inside = "a"; await drags(st._els[0], w * 1.2, 4); row("213", "dragged");
    st._edit((c) => st._setAt(c, 1, [c.pieces[1].at[0], c.pieces[1].at[1], 2, 2])); await wait(60); row("213", "resized");
    const to = st._els[2].getBoundingClientRect(), from = st._els[3].getBoundingClientRect(); st._pick(null); await drags(st._els[3], to.x - from.x, to.y - from.y); if (st._c.pieces[3].group !== "a") fail("a piece dropped on the row didn't join it"); if (st._c.pieces.filter((p) => p.group === "a").length !== 4) fail("the row lost a piece");
    st._pick(0); st._do("remove"); await wait(60); if (st._c.pieces.length !== 3) fail("it wasn't removed"); const left = st._c.pieces.map((p) => p.name.slice(-1)).sort((x, y) => st._c.pieces.find((p) => p.name.endsWith(x)).at[0] - st._c.pieces.find((p) => p.name.endsWith(y)).at[0]).join(""); row(left, "removed");
    const drawn = canvas(st._c.pieces, { layout: "free", groups: st._c.groups }); if (drawn.shadowRoot.querySelectorAll(".k-button").length !== 3) fail("the card doesn't draw a card with groups");
  } finally { st.remove(); }
});
test("Canvas editor: lining up, a group of one is no group, and a copy of a group is a group of its own", async () => {
  const st = studio({ layout: "free", pieces: lamps([0, 0, 3, 2], [3.7, 1.4, 3, 2], [8, 0.6, 3, 2]) }); await wait(80);
  try {
    st._pickMany([0, 1, 2]); st._align("top"); st._align("across"); await wait(40); const at = places(st); if (at.some((a) => a[1] !== 0)) fail(`not level: ${at.join(" | ")}`); near("the space left and right of the middle one", at[1][0] - 3, at[2][0] - at[1][0] - 3, 0.03);
    st._doMany("group"); st._doMany("copy"); await wait(40); const ids = st._c.pieces.map((p) => p.group); if (ids.length !== 6 || ids[0] === ids[3] || new Set(ids).size !== 2) fail(`the groups are ${ids}`);
    st._pickMany([0, 1]); st._doMany("remove"); await wait(40); if (st._c.pieces[0].group) fail("one piece alone is still a group");
  } finally { st.remove(); }
});
test("Canvas editor: closer up, a dragged piece still stays under the pointer", async () => {
  const st = studio({ layout: "free", pieces: lamps([1, 1, 4, 2]) }); await wait(80);
  try {
    const one = st._g.sx; st._zoomTo(2); await wait(40); if (st._small) return; await drags(st._els[0], 100, 0, { ctrlKey: true }); near("how far it moved, in cells", st._c.pieces[0].at[0] - 1, 50 / one, 0.05);
  } finally { st.remove(); }
});
test("Canvas editor: moving a piece keeps the card's pieces instead of drawing them again, and they end up in the same place", async () => {
  for (const layout of [undefined, "free"]) {
    const st = studio({ ...(layout ? { layout } : {}), pieces: lamps([0, 0, 4, 2], [4, 1, 4, 2], [8, 6, 4, 2]) }); await wait(80);
    try {
      const pcs = () => [...st._card.shadowRoot.querySelectorAll(".cv > .pc")], spots = () => pcs().map((x) => { const r = x.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }).join(" | "), was = pcs();
      await drags(st._els[0], 60, 96, { ctrlKey: true }); await wait(400); if (pcs().some((x, i) => x !== was[i])) fail(`${layout || "grid"}: the card was drawn again`);
      const now = spots(); st._drawn = ""; st._sync(); await wait(80); if (pcs()[0] === was[0]) fail("this should have drawn it again"); if (spots() !== now) fail(`${layout || "grid"}: moved to ${now}, but drawn at ${spots()}`);
      st._edit((c) => { c.pieces[0].name = "Other"; }); await wait(60); if (!pcs()[0].textContent.includes("Other")) fail("a new name isn't drawn");
    } finally { st.remove(); }
  }
});
test("Canvas editor: going from Grid to Free keeps the card's height, also in a theme with other spacing", async () => {
  for (const gap of ["1", "0.35", "1.4"]) {
    const st = studio({ pieces: lamps([0, 0, 4, 2], [4, 2, 4, 2], [8, 6, 4, 2]) }); st._card.style.setProperty("--halcyon-gap", gap); st._card.style.setProperty("width", "560px"); await wait(80);
    try {
      const tall = () => find(st._card, ".cv").getBoundingClientRect().height, was = tall(); st._wantFree(true); await wait(80); if (st._c.layout !== "free") fail("it isn't free"); near(`the height with spacing ${gap}`, tall(), was);
      st._boxes(); await wait(350); st._els.forEach((el, i) => { const a = el.getBoundingClientRect(), b = st._pc(i).getBoundingClientRect(); near(`the outline of piece ${i}`, a.top, b.top); near(`the width of outline ${i}`, a.width, b.width); });
    } finally { st.remove(); }
  }
});
test("Canvas editor: going back to the grid asks first when a free arrangement would be lost", async () => {
  const st = studio({ layout: "free", pieces: lamps([0, 0, 4, 2], [2.4, 1.3, 4, 2]) }); await wait(80);
  const ask = () => st.shadowRoot.querySelector(".ask"), press = (n) => ask().querySelectorAll("button")[n].click(), grid = () => st.shadowRoot.querySelector('.top [data-lay="grid"]').click();
  try {
    grid(); if (!ask()) fail("it doesn't ask"); if (st._c.layout !== "free") fail("it switched before the answer");
    press(0); if (ask() || st._c.layout !== "free" || String(places(st)) !== "0,0,4,2,2.4,1.3,4,2") fail("staying in Free changed something");
    grid(); press(1); await wait(60); if (st._c.layout) fail("it didn't switch");
    st._setFree(true); await wait(60); grid(); if (ask()) fail("it asks although nothing would be lost"); if (st._c.layout) fail("it didn't switch when nothing would be lost");
  } finally { st.remove(); }
});
test("Canvas editor: on the grid, rooms of a home map make room for each other", async () => {
  const room = (at, more) => ({ type: "room", name: "Study", at, ...more }), MAP = () => [room([0, 0, 8, 4]), room([8, 0, 8, 4]), room([0, 4, 8, 4]), { type: "spot", entity: "light.desk", at: [13, 1, 2, 2] }];
  const go = (pieces, i, at, more = {}) => { const st = studio({ columns: 24, pieces, ...more }); try { st._edit((c) => st._place(c, i, at)); return st._c.pieces.map((p) => String(p.at)).join(" | "); } finally { st.remove(); } };
  const is = (what, got, want) => { if (got !== want) fail(`${what}: ${got}, not ${want}`); };
  is("made wider, the next room gets narrower", go(MAP(), 0, [0, 0, 10, 4]), "0,0,10,4 | 10,0,6,4 | 0,4,8,4 | 13,1,2,2");
  is("made taller, the room below gets lower", go(MAP(), 0, [0, 0, 8, 6]), "0,0,8,6 | 8,0,8,4 | 0,6,8,2 | 13,1,2,2");
  is("with too little left, the next room goes below, with what lies on it", go(MAP(), 0, [0, 0, 14, 4]), "0,0,14,4 | 8,4,8,4 | 0,4,8,4 | 13,5,2,2");
  is("moved onto a room, the two trade places", go(MAP(), 0, [8, 0, 8, 4]), "8,0,8,4 | 0,0,8,4 | 0,4,8,4 | 5,1,2,2");
  is("moved over part of a room, that one goes below", go(MAP(), 0, [5, 0, 8, 4]), "5,0,8,4 | 8,4,8,4 | 0,4,8,4 | 13,5,2,2");
  is("a room in a room stays", go([room([0, 0, 12, 8]), room([0, 0, 4, 4])], 1, [2, 2, 4, 4]), "0,0,12,8 | 2,2,4,4");
  is("a room with its own shape may reach into another", go([room([0, 0, 8, 8], { shape: [[0, 0], [100, 0], [100, 50], [50, 50], [50, 100], [0, 100]] }), room([8, 0, 8, 4])], 1, [4, 4, 8, 4]), "0,0,8,8 | 4,4,8,4");
  is("placed freely, rooms may overlap", go(MAP(), 0, [5, 0, 8, 4], { layout: "free" }), "5,0,8,4 | 8,0,8,4 | 0,4,8,4 | 13,1,2,2");
  const st = studio({ columns: 24, layout: "free", pieces: [room([0, 0, 8, 4]), room([4, 2, 8, 4])] });
  try { st._setFree(false); is("back on the grid, overlapping rooms move apart", st._c.pieces.map((p) => String(p.at)).join(" | "), "0,0,8,4 | 4,4,8,4"); } finally { st.remove(); }
});
test("Canvas editor: a piece's outline has the piece's corners, and an open device list stays inside the settings", async () => {
  const st = studio({ pieces: [{ type: "room", name: "Study", corners: 0, at: [0, 0, 6, 3] }, { type: "room", name: "Hall", shape: "round", at: [6, 0, 6, 3] }, { type: "button", entity: "light.desk", corners: 20, at: [0, 3, 6, 2] }] }); await wait(80);
  try {
    const got = st._els.map((e) => getComputedStyle(e).borderTopLeftRadius).join(" "); if (got !== "0px 50% 20px") fail(`corners ${got}`);
    st._edit((c) => { c.pieces[0].corners = 9; }); await wait(80); const now = getComputedStyle(st._els[0]).borderTopLeftRadius; if (now !== "9px") fail(`after a change: ${now}`);
    st._pick(0); await wait(60); const panel = st.shadowRoot.querySelector(".props"); for (const b of panel.querySelectorAll(".multi .cur")) b.click(); await wait(60);
    if (!panel.querySelector(".multi .list")) fail("no list opened"); if (panel.scrollWidth > panel.clientWidth) fail(`the settings are ${panel.scrollWidth - panel.clientWidth}px too wide`);
  } finally { st.remove(); }
});
test("Canvas editor: a reading that changes during a drag is drawn after it", async () => {
  const st = studio({ pieces: lamps([0, 0, 4, 2], [4, 1, 4, 2]) }); await wait(80); const h = st._h, id = st._c.pieces[1].entity, s = h.states[id];
  try {
    const name = () => st._card.shadowRoot.querySelector('.cv > .pc[data-i="1"] .bt').classList.contains("on"), was = name(); st._quiet(true);
    st.hass = { ...h, states: { ...h.states, [id]: { ...s, state: s.state === "on" ? "off" : "on" } } }; await wait(30); if (name() !== was) fail("the card was drawn during the drag");
    st._quiet(false); st._edit((c) => st._setAt(c, 0, [0, 4, 4, 2])); await wait(550); if (name() === was) fail("the new state is never drawn");
  } finally { st.remove(); }
});
test("Canvas card: tap_action none makes a piece no button", () => { if (canvas([{ type: "button", entity: "light.desk", tap_action: { action: "none" } }]).shadowRoot.querySelector("[data-act]")) fail("it can still be tapped"); });
test("Canvas card: a piece with visibility shows only while its conditions hold, and the others keep their taps", () => {
  const pieces = [{ type: "text", text: "Hidden", visibility: [{ condition: "state", entity: "light.hall", state: "on" }] }, { type: "button", entity: "light.desk" }], el = canvas(pieces);
  if (el.shadowRoot.querySelector(".k-text")) fail("it shows"); tap(el, ".k-button"); called(["light.toggle", on("light.desk")]);
  find(card("canvas", { pieces }, { "light.hall": "on" }), ".k-text");
});
test("Canvas card: a time condition works on a piece", () => {
  const pieces = [{ type: "text", text: "Evening", visibility: [{ condition: "time", after: "18:00" }] }];
  at("20:00", () => find(canvas(pieces), ".k-text")); at("10:00", () => { if (canvas(pieces).shadowRoot.querySelector(".k-text")) fail("it shows in the morning"); });
});
test("Canvas card: a background picture takes no room", () => {
  const el = canvas([{ type: "picture", image: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", card_background: true }, { type: "name", text: "Garden" }]);
  find(el, ".cbg img"); if (el.shadowRoot.querySelectorAll(".pc").length !== 1) fail("the picture is also a piece"); reads(el, ".k-name", "Garden");
});
test("Canvas card: a ring fills toward its goal", () => {
  const el = canvas([{ type: "ring", entity: "sensor.temperature", goal: 30, min: 10 }]);
  reads(el, ".rv", "21"); reads(el, ".rs", "of 30"); const off = +find(el, ".ar").getAttribute("stroke-dashoffset");
  if (Math.abs(off - (100 - 57)) > 0.5) fail(`it is ${100 - off}% full, not 57%`);
});
test("Canvas card: a ring counts the time since something turned on, and stops when it is off", () => {
  reads(canvas([{ type: "ring", since: "input_boolean.guests", goal: 1, seconds: false }]), ".rc", "0:20", "40 min to go");
  reads(canvas([{ type: "ring", since: "input_boolean.guests", goal: 0.25, count: "down" }]), ".rg.done .rs", "Time is up");
  reads(canvas([{ type: "ring", since: "switch.kettle", running: "switch.kettle", goal: 2 }]), ".rg.idle .rs", "Not running");
});
test("Canvas card: stages show the one it is in, and a tap shows another without calling anything", () => {
  const stages = [{ from: 0, name: "Cold", text: "Put a jumper on." }, { from: 20, name: "Nice", text: "Just right." }, { from: 25, name: "Hot", text: "Open a window." }];
  const el = canvas([{ type: "stages", entity: "sensor.temperature", stages }]);
  reads(el, ".stx", "Now, at 21.4", "Nice", "Just right.");
  tap(el, '[data-s="2"]'); reads(el, ".stx", "From 25", "Hot"); reads(el, ".sbk", "Back to now");
  tap(el, ".sbk"); reads(el, ".stx", "Nice"); called();
  const fill = find(el, '[data-s="1"] u').style.width; if (fill !== "28%") fail(`the stage it is in is ${fill} full, not 28%`);
});
test("Canvas card: stages can show only the one it is in and what comes next", () => {
  const stages = [{ from: 0, name: "Cold" }, { from: 20, name: "Nice" }, { from: 25, name: "Hot" }];
  reads(canvas([{ type: "stages", view: "now", entity: "sensor.temperature", stages }]), ".sv1", "Nice", "Next, from about 25 °C: hot.");
});
test("Canvas card: a reading shows a time from a template as Tomorrow", async () => {
  const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(13, 0, 0, 0);
  const el = canvas([{ type: "reading", name: "Goal at", value: String(t.getTime() / 1000), format: "time", label_on_top: true }]);
  reads(el, ".rd", "Goal at", "Tomorrow");
});
test("Canvas card: confirm twice asks first, and only the second tap does it", () => {
  const el = canvas([{ type: "button", entity: "input_boolean.guests", name: "End", confirm: "twice", confirm_text: "Tap again to end" }]);
  tap(el, "[data-act]"); called(); reads(el, ".arm", "Tap again to end");
  tap(el, "[data-act]"); called(["input_boolean.toggle", { entity_id: "input_boolean.guests" }]);
});
test("Canvas card: days show a bar a day from history, with a goal, streak, average and longest", async () => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), d0 = new Date(); d0.setHours(0, 0, 0, 0); const day = (n, h) => d0.getTime() - n * 864e5 + h * 36e5, hist = [];
  // fasts of 15, 17 and 16 hours that end yesterday morning, the day before and the day before that
  for (const [n, len] of [[3, 15], [2, 17], [1, 16]]) hist.push({ s: "on", lu: day(n + 1, 20) / 1000 }, { s: "off", lu: (day(n + 1, 20) + len * 36e5) / 1000 });
  hass.callWS = async (q) => (q.type === "history/history_during_period" ? { "input_boolean.guests": hist } : {});
  hass.states["input_boolean.guests"] = { ...hass.states["input_boolean.guests"], state: "off" };
  const el = document.createElement("halcyon-canvas-card");
  el.setConfig({ type: "custom:halcyon-canvas-card", pieces: [{ type: "days", entity: "input_boolean.guests", goal: 16 }] }); el.hass = hass; document.body.append(el);
  await wait(40);
  if (el.shadowRoot.querySelectorAll(".dd").length !== 7) fail("not 7 days");
  if (el.shadowRoot.querySelectorAll(".db i.hit").length !== 2) fail("not 2 days at the goal");
  reads(el, ".dst", "2 days", "Streak", "16 h", "Average", "17 h", "Longest");
});
const typeIn = (el, value, key) => { const f = find(el, "input.fi"); f.focus(); f.value = value; f.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  if (key) f.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, composed: true })); else f.dispatchEvent(new Event("change", { bubbles: true, composed: true })); return f; };
test("Canvas card: a field sets a number on Enter, kept inside the helper's range", () => {
  const el = canvas([{ type: "field", entity: "input_number.amount" }]);
  if (find(el, "input.fi").value !== "300") fail(`the box shows ${find(el, "input.fi").value}, not 300`); reads(el, ".fb", "kcal");
  typeIn(el, "450", "Enter"); called(["input_number.set_value", on("input_number.amount", { value: 450 })]);
  ha.hass.calls.length = 0; typeIn(el, "5000", "Enter"); called(["input_number.set_value", on("input_number.amount", { value: 1000 })]);
});
test("Canvas card: a field sets words when you leave it, then runs its enter_action, and can empty itself", async () => {
  const el = canvas([{ type: "field", entity: "input_text.note", clear: true, enter_action: { action: "perform-action", perform_action: "script.turn_on", target: { entity_id: "script.good_night" } } }]);
  if (find(el, "input.fi").value !== "") fail("a field that empties itself shows the state");
  const f = typeIn(el, "Soup"); await wait(0); called(["input_text.set_value", on("input_text.note", { value: "Soup" })], ["script.turn_on", on("script.good_night")]);
  if (f.value !== "") fail("the box wasn't emptied");
});
test("Canvas card: what is typed in a field stays while the card draws again", () => {
  const el = canvas([{ type: "field", entity: "input_text.note" }, { type: "button", entity: "light.desk" }]); typeIn(el, "Half", null);
  ha.hass.calls.length = 0; find(el, "input.fi").focus();
  const f = find(el, "input.fi"); f.value = "Half typ"; f.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  el.hass = { ...ha.hass, states: { ...ha.hass.states, "light.desk": { ...ha.hass.states["light.desk"], state: "off", last_updated: new Date().toISOString() } } };
  const now = find(el, "input.fi"); if (now.value !== "Half typ") fail(`it shows "${now.value}" after a new draw`); if (el.shadowRoot.activeElement !== now) fail("it lost the focus"); called();
});
test("Canvas card: a field's send button sets it", () => {
  const el = canvas([{ type: "field", entity: "input_number.amount", send: true }]); const f = find(el, "input.fi"); f.value = "120"; f.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
  tap(el, ".fs"); called(["input_number.set_value", on("input_number.amount", { value: 120 })]);
});
test("Canvas card: a list shows rows with their values, newest first, and only as many as asked", () => {
  const el = canvas([{ type: "list", items: ["Oats | 350", "Soup | 420", { text: "Apple", value: 95, icon: "mdi:food-apple" }], reverse: true, max: 2 }]);
  const rows = [...el.shadowRoot.querySelectorAll(".ls li")].map((x) => x.textContent.replace(/\s+/g, " ").trim());
  if (!same(rows, ["Apple95", "Soup420"])) fail(`rows ${show(rows)}`);
  reads(canvas([{ type: "list", items: [], empty: "Nothing eaten yet" }]), ".ls", "Nothing eaten yet");
  const r = canvas([{ type: "list", entity: "sensor.recent", attribute: "items" }]); reads(r, ".ls li", "A film");
});
test("Canvas card: a button's background fills the button, and a text size stays the same", () => {
  const el = canvas([{ type: "button", entity: "light.hall", background: "#e5484d", background_strength: 100 }, { type: "text", text: "Hi", text_size: 18, at: [0, 2, 12, 6] }]);
  const bt = getComputedStyle(find(el, ".k-button .bt")).backgroundColor; if (/rgba\(0, 0, 0, 0\)/.test(bt) || bt === getComputedStyle(find(canvas([{ type: "button", entity: "light.hall" }]), ".k-button .bt")).backgroundColor) fail(`the button is ${bt}`);
  const fs = getComputedStyle(find(canvas([{ type: "text", text: "Hi", text_size: 18, at: [0, 0, 12, 6] }]), ".k-text .tx")).fontSize; if (fs !== "18px") fail(`the text is ${fs}`);
});
test("Canvas card: a choice shows a thermostat's modes with the one now lit, and a tap sets another", () => {
  const el = canvas([{ type: "choice", entity: "climate.living_room", hide: ["heat_cool"], names: { off: "Stop" } }]);
  const pills = [...el.shadowRoot.querySelectorAll(".co")].map((x) => x.textContent.trim());
  if (!same(pills, ["Stop", "Heat", "Cool"])) fail(`pills ${show(pills)}`);
  if (find(el, ".co.on").textContent.trim() !== "Heat") fail("the mode it is in isn't lit");
  tap(el, '.co[data-c="2"]'); called(["climate.set_hvac_mode", on("climate.living_room", { hvac_mode: "cool" })]);
});
test("Canvas card: a choice picks an option of a mode helper, a fan's preset, and from a drop-down", () => {
  tap(canvas([{ type: "choice", entity: "input_select.mode" }]), '.co[data-c="1"]'); called(["input_select.select_option", on("input_select.mode", { option: "Night" })]);
  ha.hass.calls.length = 0; tap(canvas([{ type: "choice", entity: "fan.bedroom" }]), '.co[data-c="1"]'); called(["fan.set_preset_mode", on("fan.bedroom", { preset_mode: "sleep" })]);
  ha.hass.calls.length = 0; const s = find(canvas([{ type: "choice", entity: "climate.living_room", layout: "dropdown" }]), "select[data-choice]");
  if (s.value !== "1") fail(`the drop-down shows ${s.value}`); s.value = "0"; s.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  called(["climate.set_hvac_mode", on("climate.living_room", { hvac_mode: "off" })]);
});
test("Canvas card: a choice of your own runs each option's action and lights the one whose condition holds", () => {
  const el = canvas([{ type: "choice", options: [{ name: "Movie", icon: "mdi:movie", tap_action: { action: "perform-action", perform_action: "scene.turn_on", target: { entity_id: "scene.movie" } } },
    { name: "Guests", active: { condition: "state", entity: "light.hall", state: "on" } }] }]);
  if (el.shadowRoot.querySelector(".co.on")) fail("an option is lit while its condition fails");
  tap(el, '.co[data-c="0"]'); called(["scene.turn_on", on("scene.movie")]);
  find(card("canvas", { pieces: [{ type: "choice", options: [{ name: "A" }, { name: "Guests", active: { condition: "state", entity: "light.hall", state: "on" } }] }] }, { "light.hall": "on" }), '.co.on[data-c="1"]');
});
test("Canvas card: weather shows the sky now with today's high and low, and a strip of the next days or hours", async () => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), d0 = new Date(), asked = []; d0.setHours(12, 0, 0, 0);
  const days = [["rainy", 14, 8], ["sunny", 18, 9], ["cloudy", 16, 10], ["pouring", 12, 7]].map(([condition, temperature, templow], n) => ({ datetime: new Date(d0.getTime() + n * 864e5).toISOString(), condition, temperature, templow }));
  const hours = [0, 1, 2].map((n) => ({ datetime: new Date(Date.now() + n * 36e5).toISOString(), condition: "cloudy", temperature: 11 + n, precipitation_probability: n * 40 }));
  hass.connection = { ...hass.connection, subscribeMessage: (cb, q) => { if (q.type !== "weather/subscribe_forecast") return Promise.resolve(() => {}); /* a card from an earlier test may still ask for something else */ asked.push(`${q.entity_id}|${q.forecast_type}`); setTimeout(() => cb({ forecast: q.forecast_type === "daily" ? days : hours }), 5); return Promise.resolve(() => {}); } };
  const el = document.createElement("halcyon-canvas-card");
  el.setConfig({ type: "custom:halcyon-canvas-card", pieces: [{ type: "weather", entity: "weather.home", at: [0, 0, 6, 2] }, { type: "weather", entity: "weather.home", show: "days", count: 3, at: [0, 2, 12, 3] },
    { type: "weather", entity: "weather.home", show: "hours", count: 3, at: [0, 5, 12, 3] }] }); el.hass = hass; document.body.append(el); el.hass = { ...hass };
  await wait(40);
  if (!same([...new Set(asked)].sort(), ["weather.home|daily", "weather.home|hourly"])) fail(`it asked for ${show(asked)}`);
  reads(el, ".wx", "12°", "H 14° · L 8°");
  const strip = [...el.shadowRoot.querySelectorAll(".p1 .wxd b")].map((x) => x.textContent); if (!same(strip, ["14°", "18°", "16°"])) fail(`days ${show(strip)}`);
  const rain = [...el.shadowRoot.querySelectorAll(".p2 .wxr:not([aria-hidden])")].map((x) => x.textContent); if (!same(rain, ["40%", "80%"])) fail(`rain ${show(rain)}`);
  tap(el, ".p0"); await wait(20); if (!opened()) fail("a tap shows nothing more"); called();
});
test("Canvas card: a graph with several lines draws one for each, with their names and values", async () => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), t = Date.now() / 1000;
  hass.states["sensor.humidity"] = { entity_id: "sensor.humidity", state: "64", attributes: { unit_of_measurement: "%", friendly_name: "Humidity" }, last_changed: "", last_updated: "" };
  hass.callWS = async (q) => (q.type === "history/history_during_period" ? { [q.entity_ids[0]]: [{ s: "18", lu: t - 7200 }, { s: "21", lu: t - 3600 }] } : {});
  const el = document.createElement("halcyon-canvas-card");
  el.setConfig({ type: "custom:halcyon-canvas-card", pieces: [{ type: "graph", entities: ["sensor.temperature", { entity: "sensor.humidity", name: "Damp", color: "blue" }], at: [0, 0, 12, 3] }] }); el.hass = hass; document.body.append(el);
  await wait(40);
  if (el.shadowRoot.querySelectorAll(".gr path.ln").length !== 2) fail("not two lines");
  reads(el, ".gk", "Damp");
});
test("Canvas card: bars from statistics show the change of a total per day, and the bars piece sorts readings", async () => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), d0 = new Date(); d0.setHours(0, 0, 0, 0); let asked = null;
  hass.states["sensor.humidity"] = { entity_id: "sensor.humidity", state: "64", attributes: { unit_of_measurement: "%", friendly_name: "Humidity" }, last_changed: "", last_updated: "" };
  hass.states["sensor.energy_today"] = { entity_id: "sensor.energy_today", state: "1200", attributes: { unit_of_measurement: "kWh", state_class: "total_increasing", friendly_name: "Energy" }, last_changed: "", last_updated: "" };
  hass.callWS = async (q) => { if (q.type !== "recorder/statistics_during_period") return {}; asked = q;
    return { "sensor.energy_today": [2, 1, 0].map((n) => ({ start: d0.getTime() - n * 864e5, end: d0.getTime() - (n - 1) * 864e5, change: 10 + n, mean: 500 })) }; };
  const el = document.createElement("halcyon-canvas-card");
  el.setConfig({ type: "custom:halcyon-canvas-card", pieces: [{ type: "graph", entity: "sensor.energy_today", style: "bars", period: "day", count: 3, at: [0, 0, 12, 4] },
    { type: "bars", entities: ["sensor.temperature", "sensor.humidity"], sort: "desc", at: [0, 4, 12, 3] }] }); el.hass = hass; document.body.append(el);
  await wait(40);
  if (asked?.period !== "day" || asked.statistic_ids[0] !== "sensor.energy_today") fail(`it asked for ${show(asked)}`);
  const bars = [...el.shadowRoot.querySelectorAll(".gbb i")].map((x) => x.getAttribute("aria-label")); if (bars.length !== 3 || !/12 kWh/.test(bars[0]) || !/10 kWh/.test(bars[2])) fail(`bars ${show(bars)}`);
  const rows = [...el.shadowRoot.querySelectorAll(".bz li")].map((x) => x.dataset.e), vals = [hass.states["sensor.temperature"].state, hass.states["sensor.humidity"].state].map(Number);
  if (rows[0] !== (vals[0] >= vals[1] ? "sensor.temperature" : "sensor.humidity")) fail(`order ${show(rows)}`);
  const one = canvas([{ type: "bars", entity: "sensor.temperature" }]); if (!find(one, ".bz.one .bzb i").style.width) fail("a single reading has no meter");
});
// ---------- Charts by the hour. The recorder's hours start on the hour in UTC, which is half past on the clock in India or
// central Australia. CI runs the tests with "by the hour" in their name once more in such a time zone (TZ=Asia/Kolkata).
// a home whose recorder has a row for each hour: rows(start, period) gives them, oldest first
const hourly = (row, more = {}) => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), H = 36e5, top = Math.floor(Date.now() / H) * H;
  Object.assign(hass.states, more);
  hass.callWS = async (q) => { if (q.type !== "recorder/statistics_during_period") return {};
    const from = new Date(q.start_time).getTime(), out = [];
    if (q.period === "hour") for (let t = top - 40 * H; t <= top; t += H) { const r = t >= from && row(t, top); if (r) out.push({ start: t, end: t + H, ...r }); }
    return Object.fromEntries(q.statistic_ids.map((id) => [id, out])); };
  return { hass, top, H };
};
const panelOf = async (hass, entity) => {
  const el = document.createElement("halcyon-adaptive-card"); el.setConfig({ type: "custom:halcyon-adaptive-card", entity }); el.hass = hass; document.body.append(el);
  await wait(60); el.hass = { ...hass }; await wait(30);
  return el;
};
test("Adaptive card: a temperature's last 24 hours has a bar for each hour, by the hour", async () => {
  const { hass } = hourly((t) => ({ mean: 20 + ((t / 36e5) % 5), min: 19, max: 26 }));
  const el = await panelOf(hass, "sensor.temperature"), bars = [...el.shadowRoot.querySelectorAll(".inc-b .b i")], filled = bars.filter((b) => parseFloat(b.style.height) > 0).length;
  if (bars.length !== 24 || filled !== 24) fail(`${filled} of ${bars.length} hours have a bar`);
});
test("Adaptive card: the hours under the bars say half past where the clock is half an hour off, by the hour", async () => {
  const { hass, top } = hourly((t) => ({ mean: 20, min: 19, max: 26 })), half = new Date(top).getMinutes() !== 0;
  const el = await panelOf(hass, "sensor.temperature"), labels = [...el.shadowRoot.querySelectorAll(".inc-x span")].map((x) => x.textContent).filter(Boolean);
  if (!labels.length || labels.some((l) => /:30/.test(l) !== half)) fail(`with the clock ${half ? "half an hour off" : "on the hour"} the labels are ${show(labels)}`);
});
test("Adaptive card: a temperature with no reading for a day says so, by the hour", async () => {
  // the sensor went away a day ago: the recorder still has the hour before that, and the chart has nothing to draw
  const { hass } = hourly((t, top) => (t <= top - 24 * 36e5 ? { mean: 21, min: 20, max: 22 } : null));
  hass.states["sensor.temperature"] = { ...hass.states["sensor.temperature"], state: "unavailable" };
  const el = await panelOf(hass, "sensor.temperature"), all = el.shadowRoot.textContent;
  if (/Infinity|NaN/.test(all)) fail(`it says: ${(el.shadowRoot.querySelector(".inc")?.textContent || all).replace(/\s+/g, " ").trim().slice(0, 120)}`);
  reads(el, ".inc-w", "No readings");
});
test("Adaptive card: a device's energy adds up its last 24 hours, by the hour", async () => {
  const meter = { entity_id: "sensor.kettle_energy", state: "12.5", attributes: { friendly_name: "Kettle energy", unit_of_measurement: "kWh", device_class: "energy", state_class: "total_increasing" }, last_changed: "", last_updated: "" };
  const { hass } = hourly(() => ({ change: 0.25 }), { "sensor.kettle_energy": meter });
  hass.entities["sensor.kettle_energy"] = { entity_id: "sensor.kettle_energy", platform: "demo" };
  // 23 whole hours of a quarter of a kWh each; the hour now is counted from five-minute rows, and there are none
  const el = await panelOf(hass, "sensor.kettle_energy"), total = find(el, ".edc-s b").textContent;
  if (!/^5[.,]75/.test(total)) fail(`24 hours add up to ${total}`);
});
test("Adaptive card: the grid's carbon has a point for each of its last 24 hours, by the hour", async () => {
  const grid = { entity_id: "sensor.grid_carbon", state: "210", attributes: { friendly_name: "Grid carbon", unit_of_measurement: "gCO2eq/kWh", state_class: "measurement" }, last_changed: "", last_updated: "" };
  const { hass } = hourly(() => ({ mean: 200 }), { "sensor.grid_carbon": grid });
  hass.entities["sensor.grid_carbon"] = { entity_id: "sensor.grid_carbon", platform: "demo" };
  const el = document.createElement("halcyon-adaptive-card"); el.setConfig({ type: "custom:halcyon-adaptive-card", entity: "sensor.grid_carbon", carbon: {} }); el.hass = hass; document.body.append(el);
  await wait(60); el.hass = { ...hass }; await wait(30);
  const points = el.shadowRoot.querySelectorAll(".edc-c .b i").length; if (points !== 24) fail(`${points} of 24 hours have a point`);
});
test("Canvas card: bars by the hour each show their own hour", async () => {
  const { hass, top, H } = hourly((t) => ({ mean: 100 + new Date(t).getUTCHours() }));
  hass.states["sensor.temperature"] = { ...hass.states["sensor.temperature"], attributes: { ...hass.states["sensor.temperature"].attributes, state_class: "measurement" } };
  const el = document.createElement("halcyon-canvas-card");
  el.setConfig({ type: "custom:halcyon-canvas-card", pieces: [{ type: "graph", entity: "sensor.temperature", style: "bars", period: "hour", count: 6, stat: "mean", at: [0, 0, 12, 4] }] }); el.hass = hass; document.body.append(el);
  await wait(60);
  const got = [...el.shadowRoot.querySelectorAll(".gbb i")].map((x) => parseInt(x.getAttribute("aria-label").split(": ").pop(), 10)), want = Array.from({ length: 6 }, (_, j) => 100 + new Date(top - (5 - j) * H).getUTCHours());
  if (!same(got, want)) fail(`the bars show ${show(got)}, the hours had ${show(want)}`);
});
test("Canvas card: your own words for a state, and a chip", () => {
  reads(canvas([{ type: "button", entity: "light.desk", states: { on: "Lamp on", off: "Lamp off" } }]), ".bt small", "Lamp");
  const el = canvas([{ type: "reading", entity: "input_boolean.guests", states: { on: "Guests here", off: "No guests" }, background: "chip" }]);
  find(el, ".pc.chip"); reads(el, ".rd .v", "Guests here");
});
test("Canvas card: days of a number show each day's last value, with a goal to stay under", async () => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), d0 = new Date(); d0.setHours(0, 0, 0, 0); const day = (n, h) => (d0.getTime() - n * 864e5 + h * 36e5) / 1000;
  // 1800 three days ago, 2600 two days ago, 1900 yesterday, each back to 0 at midnight; 300 so far today
  const hist = [{ s: "0", lu: day(4, 0) }, ...[[3, 1800], [2, 2600], [1, 1900]].flatMap(([n, v]) => [{ s: String(v / 2), lu: day(n, 9) }, { s: String(v), lu: day(n, 20) }, { s: "0", lu: day(n - 1, 0) + 1 }])];
  hass.callWS = async (q) => (q.type === "history/history_during_period" ? { "input_number.amount": hist } : {});
  const el = document.createElement("halcyon-canvas-card");
  el.setConfig({ type: "custom:halcyon-canvas-card", pieces: [{ type: "days", entity: "input_number.amount", goal: 2000, under_goal: true }] }); el.hass = hass; document.body.append(el);
  await wait(40);
  const labels = [...el.shadowRoot.querySelectorAll(".dd")].map((x) => x.title);
  if (!same(labels.slice(-4), ["1,800 kcal", "2,600 kcal", "1,900 kcal", "300 kcal"])) fail(`days ${show(labels)}`);
  if (el.shadowRoot.querySelectorAll(".db i.hit").length !== 3) fail("not 3 days under the goal");
  reads(el, ".dst", "2 days", "Streak", "Average", "2,600 kcal", "Highest");
});
test("Canvas card: each stage can have its own colour on the bar and for the stage shown", () => {
  const stages = [{ from: 0, name: "Cold", color: "blue" }, { from: 20, name: "Nice", color: "green" }, { from: 25, name: "Hot", color: "red" }];
  const el = canvas([{ type: "stages", entity: "sensor.temperature", stages }]);
  const col = (sel) => (find(el, sel).getAttribute("style") || "");
  if (!col('[data-s="0"]').includes("--halcyon-blue") || !col('[data-s="2"]').includes("--halcyon-red")) fail("the bar's stages don't have their colours");
  if (!col(".sm").includes("--halcyon-green")) fail("the stage shown isn't green");
  tap(el, '[data-s="2"]'); if (!col(".sm").includes("--halcyon-red")) fail("a tapped stage doesn't show its colour");
});
test("Canvas card: a ring takes the colour of the stage it is in", () => {
  const stages = [{ from: 0, name: "Cold", color: "blue" }, { from: 20, name: "Nice", color: "green" }, { from: 25, name: "Hot", color: "red" }];
  const el = canvas([{ type: "ring", entity: "sensor.temperature", goal: 30, min: 10, stage_colors: true }, { type: "stages", entity: "sensor.temperature", stages }]);
  if (!(find(el, ".rg").getAttribute("style") || "").includes("--on:var(--halcyon-green)")) fail("the ring isn't green");
  const own = canvas([{ type: "ring", entity: "sensor.temperature", goal: 30, min: 10, stage_colors: [{ from: 0, color: "teal" }, { from: 25, color: "red" }] }]);
  if (!(find(own, ".rg").getAttribute("style") || "").includes("--on:var(--halcyon-teal)")) fail("the ring isn't teal");
  if ((find(canvas([{ type: "ring", entity: "sensor.temperature", goal: 30, min: 10 }]), ".rg").getAttribute("style") || "").includes("--on:")) fail("a ring without it takes a colour");
});
test("Canvas card: days take the colour of the stage each fast reached", async () => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), d0 = new Date(); d0.setHours(0, 0, 0, 0); const day = (n, h) => d0.getTime() - n * 864e5 + h * 36e5, hist = [];
  for (const [n, len] of [[2, 6], [1, 15]]) hist.push({ s: "on", lu: day(n + 1, 20) / 1000 }, { s: "off", lu: (day(n + 1, 20) + len * 36e5) / 1000 });
  hass.callWS = async (q) => (q.type === "history/history_during_period" ? { "input_boolean.guests": hist } : {});
  hass.states["input_boolean.guests"] = { ...hass.states["input_boolean.guests"], state: "off" };
  const el = document.createElement("halcyon-canvas-card");
  el.setConfig({ type: "custom:halcyon-canvas-card", pieces: [{ type: "days", entity: "input_boolean.guests", stage_colors: [{ from: 0, color: "blue" }, { from: 12, color: "green" }] }] }); el.hass = hass; document.body.append(el);
  await wait(40);
  const bars = [...el.shadowRoot.querySelectorAll(".db i.bc")].map((x) => x.getAttribute("style") || "");
  if (bars.length !== 2 || !bars[0].includes("--halcyon-blue") || !bars[1].includes("--halcyon-green")) fail(`the bars are ${show(bars)}`);
});
test("Canvas card: a piece with a colour behind it keeps its padding", () => {
  const el = canvas([{ type: "reading", entity: "sensor.temperature", background: "blue" }, { type: "reading", entity: "sensor.temperature", background: "blue", padding: 3 }]);
  const css = [...el.shadowRoot.querySelectorAll(".pc")].map((x) => getComputedStyle(x).paddingLeft);
  if (css[0] === "0px") fail("it has no padding"); if (css[1] !== "3px") fail(`its own padding is ${css[1]}, not 3px`);
});
test("Canvas card: a ring's colour steps can be a percent of its goal", () => {
  const steps = [{ percent: 0, color: "green" }, { percent: 70, color: "yellow" }, { percent: 90, color: "red" }];
  const at = (goal) => (find(canvas([{ type: "ring", entity: "sensor.temperature", goal, min: 0, stage_colors: steps }]), ".rg").getAttribute("style") || "");
  if (!at(100).includes("--on:var(--halcyon-green)")) fail("21 of 100 isn't green");
  if (!at(30).includes("--on:var(--halcyon-yellow)")) fail("21 of 30 (70%) isn't yellow");
  if (!at(23).includes("--on:var(--halcyon-red)")) fail("21 of 23 (91%) isn't red");
});
test("Canvas card: days of a number take colour steps as a percent of the goal", async () => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), d0 = new Date(); d0.setHours(0, 0, 0, 0); const at = (n, h) => d0.getTime() - n * 864e5 + h * 36e5;
  hass.callWS = async (q) => (q.type === "history/history_during_period" ? { "sensor.temperature": [{ s: "10", lu: at(3, 8) / 1000 }, { s: "18", lu: at(2, 8) / 1000 }, { s: "25", lu: at(1, 8) / 1000 }] } : {});
  const el = document.createElement("halcyon-canvas-card");
  el.setConfig({ type: "custom:halcyon-canvas-card", pieces: [{ type: "days", entity: "sensor.temperature", goal: 20, stage_colors: [{ percent: 0, color: "green" }, { percent: 80, color: "yellow" }, { percent: 100, color: "red" }] }] }); el.hass = hass; document.body.append(el);
  await wait(40);
  const bars = [...el.shadowRoot.querySelectorAll(".db i.bc")].map((x) => x.getAttribute("style") || "");
  if (!bars.some((b) => b.includes("--halcyon-green")) || !bars.some((b) => b.includes("--halcyon-yellow")) || !bars.some((b) => b.includes("--halcyon-red"))) fail(`the bars are ${show(bars)}`);
});
test("Canvas card: a Choice can make its pills from a template, each with its own data", () => {
  const el = canvas([{ type: "choice", options_template: '[{"name":"Oats","data":{"food":"Oats","amount":350}},{"name":"Soup","icon":"mdi:pot","data":{"food":"Soup","amount":200}}]', tap_action: { action: "perform-action", perform_action: "light.turn_on", target: { entity_id: "light.desk" }, data: { brightness: 10 } } }]);
  const pills = [...el.shadowRoot.querySelectorAll(".co")].map((x) => x.textContent.trim()); if (show(pills) !== show(["Oats", "Soup"])) fail(`the pills are ${show(pills)}`);
  tap(el, '[data-c="1"]'); called(["light.turn_on", { entity_id: "light.desk", brightness: 10, food: "Soup", amount: 200 }]);
});
test("Canvas card: a timeline carries a fast over midnight into the next row", async () => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(), d0 = new Date(); d0.setHours(0, 0, 0, 0); const sec = (n, h) => (d0.getTime() - n * 864e5 + h * 36e5) / 1000;
  const list = JSON.stringify([{ start: sec(3, 18), end: sec(2, 12) }, { start: sec(1, 20), end: null }]);
  const el = document.createElement("halcyon-canvas-card");
  el.setConfig({ type: "custom:halcyon-canvas-card", pieces: [{ type: "timeline", template: list, goal: 16, stage_colors: [{ from: 0, color: "green" }, { from: 12, color: "red" }] }] }); el.hass = hass; document.body.append(el);
  await wait(40);
  const rows = [...el.shadowRoot.querySelectorAll(".tlr")]; if (rows.length !== 7) fail(`there are ${rows.length} rows, not 7`);
  const segs = rows.map((r) => [...r.querySelectorAll(".tlt .sg")]);
  const w = (i) => parseFloat(i.style.width), l = (i) => parseFloat(i.style.left);
  // the fast from 18:00 three days ago to 12:00 two days ago: the end of one row and the start of the next
  if (segs[3].length !== 1 || Math.abs(l(segs[3][0]) - 75) > 0.1 || Math.abs(l(segs[3][0]) + w(segs[3][0]) - 100) > 0.1) fail("the first part is not the last quarter of its day");
  if (segs[4].length !== 1 || l(segs[4][0]) !== 0 || Math.abs(w(segs[4][0]) - 50) > 0.1) fail("the second part is not the first half of the next day");
  if (!(segs[4][0].getAttribute("style") || "").includes("--halcyon-red")) fail("an 18 h fast did not take the red of the last stage");
  if (!segs[5][0]?.classList.contains("live") || !rows[6].querySelector("u") && !rows[5].querySelector("u") && !el.shadowRoot.querySelector(".tlt u")) fail("the fast that is running is not striped with a mark for now");
  if (!el.shadowRoot.querySelector(".dst")) fail("the average and the longest are missing");
});
test("Canvas card: with no pieces it says what to do", () => reads(canvas([]), ".none", "Open the editor to add pieces"));

// ---------- Ready-made dashboards: the Security card shows six devices, and garage doors and gates are always among them
const LOCKS = Array.from({ length: 8 }, (_, i) => `lock.door_${i + 1}`), GARAGE = { "cover.garage": "garage", "cover.gate": "gate" };
async function watched(strategy, locks, covers) {
  const hass = home(), add = (id, device_class) => { hass.states[id] = { ...hass.states["lock.front_door"], entity_id: id, attributes: { friendly_name: id, device_class } }; };
  for (const id of ["lock.front_door", "lock.back_door", "binary_sensor.window"]) delete hass.states[id];
  locks.forEach((id) => add(id)); Object.entries(covers).forEach(([id, kind]) => add(id, kind));
  const all = [], look = (x) => { if (x?.type === "custom:halcyon-security-card") all.push(x); if (x && typeof x === "object") Object.values(x).forEach(look); };
  look(await customElements.get(`ll-strategy-dashboard-${strategy}`).generate({}, hass));
  return all.length === 1 ? all[0].entities : fail(`${all.length} Security cards`);
}
for (const strategy of ["halcyon", "halcyon-home"]) for (const [what, locks, covers, want] of [
  ["eight locks leave room for the garage door and the gate", LOCKS, GARAGE, [...LOCKS.slice(0, 4), "cover.garage", "cover.gate"]],
  ["a garage door sensor counts too", LOCKS, { "binary_sensor.garage": "garage_door" }, [...LOCKS.slice(0, 5), "binary_sensor.garage"]],
  ["many garage doors leave room for three locks", LOCKS, { "cover.a": "garage", "cover.b": "garage", "cover.c": "gate", "cover.d": "garage" }, [...LOCKS.slice(0, 3), "cover.a", "cover.b", "cover.c"]],
  ["without one, six locks", LOCKS, { "cover.terrace": "door" }, LOCKS.slice(0, 6)],
  ["with two locks, everything fits", LOCKS.slice(0, 2), { "cover.terrace": "door", ...GARAGE }, [...LOCKS.slice(0, 2), "cover.garage", "cover.gate", "cover.terrace"]],
]) test(`Ready-made dashboard ${strategy}: ${what}`, async () => { const got = await watched(strategy, locks, covers); if (!same(got, want)) fail(`shows ${show(got)}, expected ${show(want)}`); });

// ---------- The theme editor: a click lands on what is on top at that spot, so nothing may lie over a control
test("Theme editor: every control takes a click on itself, and a switch changes once", async () => {
  await import("/halcyon_static/halcyon-theme-editor.js");
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove()); localStorage.removeItem("halcyon-theme-draft");
  const colours = { "halcyon-bg": "#ffffff", "halcyon-surface": "#ffffff", "halcyon-text": "#111111", "halcyon-accent": "#3344cc", "halcyon-gradients": "on" }, name = "Halcyon Modern";
  const hass = { ...home(), themes: { default_theme: name, darkMode: false, themes: { [name]: { modes: { light: colours, dark: colours } } } }, callWS: async ({ type }) => (type === "halcyon/themes/list" ? { themes: {}, builtin: [name], files: [] } : {}) };
  const el = document.createElement("halcyon-theme-editor"), all = (s) => [...el.shadowRoot.querySelectorAll(s)]; el.hass = hass; document.body.append(el);
  try {
    await wait(50); tap(el, "[data-a=new]"); await wait(50); all("details").forEach((d) => { d.open = true; }); await wait(50);
    const top = (x) => { x.scrollIntoView({ block: "center" }); const r = x.getBoundingClientRect(); return el.shadowRoot.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); };
    const covered = all(".ctl :is(input, select, button)").filter((x) => x.checkVisibility({ visibilityProperty: true }) && !x.contains(top(x))).map((x) => x.id || x.className);
    if (covered.length) fail(`something lies over ${show(covered)}`);
    const switches = all("[role=switch]"); if (!switches.length) fail("no switches");
    for (const x of switches) for (const [where, press] of [["switch", () => top(x).click()], ["text", () => find(el, `label[for="${x.id}"]`).click()]]) {
      const was = x.checked, steps = el.d.past.length; press();
      if (x.checked === was || el.d.past.length !== steps + 1) fail(`a click on the ${where} of ${x.id} made ${el.d.past.length - steps} changes`);
    }
  } finally { el.remove(); clearTimeout(el._later); localStorage.removeItem("halcyon-theme-draft"); }
});

// A setting that changes nothing is worse than none. Each one is changed, and something in the part of the preview it opens has to look different.
test("Theme editor: every setting changes something in the preview", async () => {
  const M = await import("/halcyon_static/halcyon-theme-model.js"); await import("/halcyon_static/halcyon-theme-editor.js");
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove()); localStorage.removeItem("halcyon-theme-draft");
  const { readThemes } = await import("/tests/themes.mjs"), name = "Halcyon Modern", builtin = readThemes(await (await fetch("/themes.yaml")).text()), called = [];
  const hass = { ...home(), callService: async (...a) => { called.push(a); }, themes: { default_theme: name, darkMode: false, themes: { [name]: builtin[name] } }, callWS: async ({ type }) => (type === "halcyon/themes/list" ? { themes: {}, builtin: [name], files: [] } : {}) };
  // Home Assistant's own card and icons, as far as a theme reaches them, and the styles Halcyon hands to every card
  const part = (tag, css, html) => customElements.get(tag) || customElements.define(tag, class extends HTMLElement { connectedCallback() { if (!this.shadowRoot) this.attachShadow({ mode: "open" }).innerHTML = `<style>${css}</style>${html}`; } });
  part("ha-card", ":host { display:block; border:var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color)); border-radius:var(--ha-card-border-radius, 12px); background:var(--ha-card-background, var(--card-background-color)); }", "<slot></slot>");
  for (const tag of ["ha-icon", "ha-state-icon"]) part(tag, ":host { display:inline-flex; width:var(--mdc-icon-size, 24px); height:var(--mdc-icon-size, 24px); fill:currentColor; }", "");
  const sheets = (await (await fetch("/halcyon_static/halcyon-ui.css")).text()).split("/*@").slice(1).map((b) => [b.slice(0, b.indexOf("*/")), b.slice(b.indexOf("*/") + 2)]).filter(([to]) => to.split(",").some((x) => x.trim() === "*-card")).map(([, css]) => { const c = new CSSStyleSheet(); c.replaceSync(css); return c; });
  const dress = () => { for (const x of el._cards) if (x.shadowRoot && !x.dressed) { x.dressed = true; x.shadowRoot.adoptedStyleSheets = [...x.shadowRoot.adoptedStyleSheets, ...sheets]; } };
  const el = document.createElement("halcyon-theme-editor"); el.hass = hass; el.style.width = "1300px"; document.body.append(el);
  const LOOK = ["color", "backgroundColor", "backgroundImage", "borderTopColor", "borderTopWidth", "borderTopLeftRadius", "boxShadow", "fontFamily", "fontWeight", "fontSize", "textTransform", "backdropFilter", "filter", "fill", "stroke", "opacity", "zoom", "textShadow", "display"];
  const look = () => { dress(); const out = [], walk = (root) => { (root.host ? root : el.shadowRoot).getAnimations().forEach((a) => { try { a.finish(); } catch { a.cancel(); } }); // colours fade in
    for (const x of [root, ...root.querySelectorAll("*")]) { if (!x.getBoundingClientRect) continue; const r = x.getBoundingClientRect(); if (r.width && r.height && x.checkVisibility({ visibilityProperty: true })) { out.push(r.x | 0, r.y | 0, r.width | 0, r.height | 0); for (const part of [null, "::before", "::after"]) { const c = getComputedStyle(x, part); if (!part || c.content !== "none") for (const k of LOOK) out.push(c[k]); } } if (x.shadowRoot) walk(x.shadowRoot); } }; walk(find(el, ".stage")); return out.join("|"); };
  const still = async () => { let was = ""; for (let i = 0, same = 0; i < 40 && same < 3; i++) { await wait(40); const now = look(); same = now === was ? same + 1 : 0; was = now; } return was; };
  const row = (key) => [...el.shadowRoot.querySelectorAll(".ctl .set")].find((r) => r.dataset.k === key);
  const change = (key, to) => { const x = row(key).querySelector("input, select"); if (x.type === "checkbox") { x.click(); return; } x.value = to ?? (x.tagName === "SELECT" ? [...x.options].map((o) => o.value).filter((v) => v && v !== "?" && v !== x.value).pop() : x.type === "color" ? "#ff00aa" : +x.value === +x.max ? x.min : x.max); for (const e of ["input", "change"]) x.dispatchEvent(new Event(e, { bubbles: true })); };
  try {
    await wait(50); tap(el, "[data-a=new]"); await wait(50); const nothing = [], start = el.d.theme;
    for (const g of M.GROUPS) for (const item of g.items) {
      const [key, , o] = item, view = M.viewOf(g, item) || "home"; if (el.view !== view) { el._show(view); await still(); }
      if (o.only) { change("halcyon-style", o.only); el._show(view); await still(); if (row(key).querySelector("input").disabled) fail(`${key} can't be used in ${o.only}`); }
      const was = look(); change(key); await wait(0); if (el.view !== view) fail(`${key} opens ${el.view}, not ${view}`); if (look() === was) nothing.push(key);
      el.d.theme = start; el._paint(); el._sync(); await wait(0);
    }
    if (nothing.length) fail(`these change nothing: ${nothing.join(", ")}`);
    if (called.length) fail(`the preview called ${show(called)}`);
  } finally { el.remove(); clearTimeout(el._later); localStorage.removeItem("halcyon-theme-draft"); }
});

// ---------- Home Assistant's own energy distribution card: its flow lines lie in a layer of their own, placed for its own padding, and the ring
// around Home is a drawing as wide as a circle that has no border. The parts below have the names and sizes Home Assistant gives them
test("Page styles: the energy distribution card keeps its ring whole and its flow lines on the circles", async () => {
  const el = document.createElement("hui-energy-distribution-card"), root = el.attachShadow({ mode: "open" }), sheet = (css) => { const c = new CSSStyleSheet(); c.replaceSync(css); return c; };
  root.innerHTML = '<ha-card><div class="card-content"><div class="row"><div class="circle-container grid"><div class="circle"></div><span class="label">Grid</span></div><div class="circle-container home"><div class="circle"><svg></svg></div><span class="label">Home</span></div></div><div class="lines"><div class="flow"></div></div></div></ha-card>';
  const stock = sheet(`.card-content { position:relative; padding:0 16px 16px; } .row { display:flex; justify-content:space-between; max-width:500px; margin:0 auto; } .circle-container { display:flex; flex-direction:column; align-items:center; } .label { height:20px; }
    .circle { box-sizing:border-box; position:relative; width:80px; height:80px; border:2px solid; } .circle svg { position:absolute; top:0; left:0; width:100%; height:100%; } .home .circle { border-width:0; } .home .circle.border { border-width:2px; }
    .lines { box-sizing:border-box; position:absolute; bottom:0; left:0; width:100%; height:116px; padding:0 16px 36px; display:flex; justify-content:center; } .flow { width:calc(100% - 160px); }`);
  const ours = (await (await fetch("/halcyon_static/halcyon-ui.css")).text()).split("/*@").slice(1).map((b) => b.slice(b.indexOf("*/") + 2)).filter((b) => /hui-energy-distribution-card|\.circle-container/.test(b)).map(sheet);
  if (!ours.length) fail("no styles for the card");
  root.adoptedStyleSheets = [stock, ...ours]; el.style.cssText = "display:block; width:480px"; document.body.append(el);
  try {
    const box = (s) => root.querySelector(s).getBoundingClientRect(), same = (what, a, b) => { if (Math.abs(a - b) > .5) fail(`${what}: ${a}, not ${b}`); };
    for (const style of ["modern", "condensed"]) { // Condensed makes the gaps in every .grid smaller, and the grid's circle has that name too
      el.style.setProperty("--halcyon-style", style); const ring = box("svg"), at = box(".home .circle"), grid = box(".grid .circle"), flow = box(".flow");
      for (const k of ["left", "top", "right", "bottom"]) same(`${style}: the ring's ${k}`, ring[k], at[k]);
      same(`${style}: the lines' left end`, flow.left, grid.right); same(`${style}: the lines' right end`, flow.right, at.left); same(`${style}: the lines' bottom`, flow.bottom, at.bottom);
    }
    root.querySelector(".home .circle").classList.add("border"); if (getComputedStyle(root.querySelector(".home .circle")).borderTopWidth !== "2px") fail("Home without a ring has no border");
  } finally { el.remove(); }
});

// ---------- Safari lays a section out empty while a card in it is drawn again, and cuts the page's scroll position to the shorter page
test("Any card: its section keeps its height during a redraw, and lets go after it", async () => {
  const el = card("devices", { entities: ["light.desk", "switch.kettle"] }), box = document.createElement("hui-grid-section");
  box.style.display = el.style.display = "block"; document.body.append(box); (box.shadowRoot || box.attachShadow({ mode: "open" })).append(el);
  const redraw = (state) => { el.hass = { ...ha.hass, states: { ...ha.hass.states, "light.desk": { ...ha.hass.states["light.desk"], state } } }; };
  redraw("changed"); await wait(150); // the first drawing in the section, and its height noted
  const was = box.offsetHeight; if (was < 50) fail(`the section is ${was}px high before the redraw`);
  redraw("off"); redraw("on"); // twice before the next frame: the second may not let go early
  const drawn = [...el.shadowRoot.childNodes]; el.shadowRoot.replaceChildren(); // what Safari's first layout sees
  const during = box.offsetHeight; el.shadowRoot.append(...drawn);
  if (during < was) fail(`the section went from ${was}px to ${during}px during the redraw`);
  await wait(150); if (box.style.minHeight) fail(`the section still has min-height ${box.style.minHeight}`);
});

// ---------- The theme menu in the header: a short first page, and the rest under More settings
test("Theme menu: styles and light or dark first, the rest under More settings", async () => {
  ha.hass = { ...home(), connection: { sendMessagePromise: async () => ({ value: {} }) } }; // what the account keeps
  await import("/halcyon_static/halcyon-theme-menu.js");
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const look = { "halcyon-surface": "#fff", "halcyon-accent": "#55f", modes: { light: {}, dark: {} } }, kept = { ...localStorage };
  const box = document.createElement("div"), menu = document.createElement("halcyon-theme-menu"), sent = [];
  menu.hass = { themes: { themes: { "Halcyon Modern": look, "Halcyon Dot": look }, default_theme: "Halcyon Modern" }, selectedTheme: { theme: "Halcyon Modern" }, panels: { "halcyon-setup": {}, "halcyon-themes": {} } };
  box.className = "action-items"; box.append(menu); document.body.append(box); box.addEventListener("settheme", (e) => sent.push(e.detail));
  const has = (s) => !!menu.shadowRoot.querySelector(s), set = async (name, v) => { const el = find(menu, `[data-set=${name}]`); el.value = v; el.dispatchEvent(new Event("change", { bubbles: true })); await wait(5); };
  try {
    tap(menu, ".open"); await wait(5);
    if (has("select") || !has("[data-go='/halcyon-themes']")) fail("the first page should hold the styles and the plus only");
    tap(menu, "[data-style='Halcyon Dot']"); tap(menu, "[data-mode=dark]");
    if (!same(sent, [{ theme: "Halcyon Dot" }, { dark: true }])) fail(`sent ${show(sent)}`);
    await wait(5); tap(menu, "[data-page=more]");
    if (has("[data-style]") || !has("[data-go='/halcyon-setup']")) fail("More settings should hold the setup and no styles");
    await set("glance", "5"); await set("grad", "on"); await set("simple", "device");
    const now = ["halcyon-glance", "halcyon-gradients", "halcyon-simple"].map((k) => localStorage.getItem(k));
    if (!same(now, ["5", "on", "1"])) fail(`kept ${show(now)}`);
    if (has("[data-go]")) fail("simple mode still shows the setup");
    await set("simple", "off"); tap(menu, ".hide");
    if (!menu.hasAttribute("folded")) fail("the header buttons did not fold");
    tap(menu, ".back"); tap(menu, ".open"); await wait(5);
    if (!has("[data-style]")) fail("it should open on the first page again");
    tap(menu, "[data-page=more]"); await set("grad", "auto");
  } finally { localStorage.clear(); for (const [k, v] of Object.entries(kept)) localStorage.setItem(k, v); box.remove(); }
});

// ---------- Arrange my home: a person's own order, hidden blocks and pinned devices, laid over a dashboard that still makes itself
const HOMES = ["halcyon", "halcyon-home"], account = {}; // what each person's account keeps
const person = (id, path = "my-home", change) => { const h = home(); h.user = { ...h.user, id }; h.panelUrl = path; h.states["light.hall"].attributes.friendly_name = "Hall"; h.areas = { kitchen: { area_id: "kitchen", name: "Kitchen", labels: [] }, den: { area_id: "den", name: "Den", labels: [] }, loft: { area_id: "loft", name: "Loft", labels: [] } };
  Object.assign(h.entities["light.hall"], { area_id: "kitchen" }); Object.assign(h.entities["light.desk"], { area_id: "den" }); Object.assign(h.entities["switch.kettle"], { area_id: "loft" });
  h.callWS = async (m) => { const mine = (account[id] ||= {}); if (m.type === "frontend/get_user_data") return { value: mine[m.key] ?? null }; if (m.type === "frontend/set_user_data") { mine[m.key] = structuredClone(m.value); return null; } return []; };
  change?.(h); return h; };
const madeBy = async (strategy, h, conf = {}) => (await customElements.get(`ll-strategy-dashboard-${strategy}`).generate(conf, h)).views[0].sections;
const kinds = (sections) => sections.flatMap((s) => s.cards.map((c) => c.type.replace(/^custom:halcyon-|-card$/g, "") + (c.type.includes("room") ? `:${c.name}` : "")));
const keeps = (id, value, path = "my-home") => { (account[id] ||= {})[`halcyon_arrange_${path}`] = value; };
const forget = () => { for (const k of Object.keys(account)) delete account[k]; };
const inRow = (sections, cols) => { let left = cols; const rows = [[]]; for (const s of sections) { const n = s.column_span || 1; if (n > left) { rows.push([]); left = cols; } rows.at(-1).push(s); left -= n; } return rows; };
for (const strategy of HOMES) {
  test(`Arrange my home (${strategy}): nothing arranged, or nothing usable saved, is the usual page`, async () => {
    forget(); const usual = await madeBy(strategy, { ...person("ana"), user: undefined });
    if (!same(await madeBy(strategy, person("ana")), usual)) fail("nothing saved changed the page");
    for (const junk of [null, 5, "x", [], {}, { order: "weather", hidden: { a: 1 }, pins: [null, 4] }, { order: ["gone"], hidden: ["also gone"], pins: ["light.gone"] }]) { keeps("ana", junk); if (!same(await madeBy(strategy, person("ana")), usual)) fail(`${show(junk)} changed the page`); }
  });
  test(`Arrange my home (${strategy}): two people have their own, on each dashboard`, async () => {
    forget(); keeps("ana", { order: ["weather"], hidden: ["security"], pins: ["light.hall"] }); keeps("ben", { hidden: ["weather"] });
    const ana = await madeBy(strategy, person("ana")), ben = await madeBy(strategy, person("ben")), cy = await madeBy(strategy, person("cy")), other = await madeBy(strategy, person("ana", "cabin"));
    if (kinds(ana)[0] !== "devices" || !same(ana[0].cards[0].entities, ["light.hall"]) || kinds(ana).includes("security") || !kinds(ana).includes("weather")) fail(`Ana has ${kinds(ana)}`);
    if (kinds(ben).includes("weather") || !kinds(ben).includes("security") || ben[0].cards[0].title === "Pinned") fail(`Ben has ${kinds(ben)}`);
    if (!same(cy, other) || !kinds(cy).includes("weather")) fail("someone else, or another dashboard, changed too");
  });
  test(`Arrange my home (${strategy}): a read that fails or takes long gives the usual page`, async () => {
    forget(); const dee = `dee ${strategy}`; keeps(dee, { hidden: ["weather"] }); const usual = await madeBy(strategy, person("nobody"));
    if (!same(await madeBy(strategy, person(dee, "my-home", (h) => { h.callWS = () => Promise.reject(new Error("no")); })), usual)) fail("a failed read");
    const t = performance.now(), slow = await madeBy(strategy, person(dee, "my-home", (h) => { h.callWS = () => new Promise(() => {}); })); if (!same(slow, usual) || performance.now() - t > 3500) fail("a slow read");
    if (kinds(await madeBy(strategy, person(dee))).includes("weather")) fail("a good read"); // and from here on a failed one keeps what is known
    if (kinds(await madeBy(strategy, person(dee, "my-home", (h) => { h.callWS = () => Promise.reject(new Error("no")); }))).includes("weather")) fail("a failed read after a good one brought it back");
  });
}
test("Arrange my home: what is new appears after what it follows, and what is gone is skipped", async () => {
  forget(); keeps("ana", { order: ["energy", "room:kitchen", "welcome", "modes", "room:den", "room:loft", "room:sold", "weather", "climate", "media", "people", "security", "vacuum", "sensors"], hidden: ["room:loft"], pins: ["light.sold", "light.desk"] });
  const rooms = async (change) => kinds(await madeBy("halcyon", person("ana", "my-home", change))).filter((k) => /^room|welcome/.test(k));
  if (!same(await rooms(), ["room:Kitchen", "welcome", "room:Den"])) fail(show(await rooms()));
  const more = await rooms((h) => { h.areas = { ...h.areas, attic: { area_id: "attic", name: "Attic", labels: [] } }; h.states["light.new"] = { ...h.states["light.hall"], entity_id: "light.new" }; h.entities["light.new"] = { entity_id: "light.new", area_id: "attic" }; });
  if (!same(more, ["room:Kitchen", "welcome", "room:Den", "room:Attic"])) fail(`with a new room: ${show(more)}`);
  const lamp = await madeBy("halcyon", person("ana", "my-home", (h) => { h.states["light.second"] = { ...h.states["light.hall"], entity_id: "light.second" }; h.entities["light.second"] = { entity_id: "light.second", area_id: "kitchen" }; }));
  if (!JSON.stringify(lamp.flatMap((s) => s.cards).find((c) => c.name === "Kitchen")).includes("light.second")) fail("a new device in a moved room is missing");
  const less = await rooms((h) => { h.areas = { den: h.areas.den }; delete h.states["light.desk"]; h.states["light.hall"].state = "off"; Object.assign(h.entities["light.hall"], { area_id: "den" }); }); if (!same(less, ["welcome", "room:Den"])) fail(`with rooms gone: ${show(less)}`);
});
test("Arrange my home: the page ends level on a wide screen, and a phone has the person's order", async () => {
  const st = customElements.get("ll-strategy-dashboard-halcyon-home"), usual = window.__halcyonArrange.blocks({ type: "custom:halcyon-home" }, person("ana")).map((b) => b.id); let looked = 0;
  for (const columns of [2, 3, 4]) for (const id of usual) for (let to = 0; to < usual.length; to++) {
    forget(); const order = usual.filter((x) => x !== id); order.splice(to, 0, id); keeps("ana", { order }); const sections = (await st.generate({ columns }, person("ana"))).views[0].sections, had = sections.flatMap((s) => s.cards);
    if (!same(kinds(sections), order.map((x) => x))) fail(`${id} to ${to}: ${kinds(sections)}`); if (same(order, usual)) continue;
    const rows = inRow(sections, columns); for (const [i, row] of rows.entries()) { if (i < rows.length - 1 && row.reduce((n, s) => n + (s.column_span || 1), 0) !== columns) fail(`${id} to ${to}, ${columns} columns: a row isn't full`); }
    if (had.some((c) => !c.grid_options)) fail("a card lost its size"); looked++;
  }
  if (looked < 60) fail(`only ${looked}`);
});
test("Arrange my home: headings, cards of your own and hiding everything", async () => {
  const conf = { sections: [{ heading: "Rooms", blocks: ["rooms"] }, { blocks: [{ type: "tile", entity: "light.hall" }, { type: "tile", entity: "light.hall" }, "weather"] }], extra: [{ type: "markdown", content: "Hi" }] };
  const ids = window.__halcyonArrange.blocks({ type: "custom:halcyon", ...conf }, person("ana")).map((b) => b.id); if (new Set(ids).size !== ids.length) fail(`the same id twice: ${ids}`);
  const page = async (v) => { forget(); keeps("ana", v); return kinds(await madeBy("halcyon", person("ana"), conf)); };
  const no = await page({ hidden: ids.filter((x) => x.startsWith("room:")) }); if (!same(no, ["tile", "tile", "weather", "markdown"])) fail(`a heading without its rooms: ${no}`);
  if (!same(await page({ hidden: ids }), await page(null))) fail("hiding everything should show the usual page");
  const head = window.__halcyonArrange.blocks({ type: "custom:halcyon", cards: { welcome: { phone_head: true } } }, person("ana")); if (!head[0].keep) fail("the block with the phone's theme menu can be hidden");
});
test("Arrange my home: the Right now card at the top is a block like the others", async () => {
  const st = { type: "custom:halcyon-home", right_now: true }, list = window.__halcyonArrange.blocks(st, person("ana")); if (list[0].id !== "right_now" || list[0].name !== "Right now") fail(show(list[0]));
  forget(); keeps("ana", { order: ["welcome", "right_now", ...list.slice(2).map((b) => b.id)] }); let page = kinds(await madeBy("halcyon-home", person("ana"), { right_now: true })); if (!same(page.slice(0, 2), ["welcome", "right-now"])) fail(`moved: ${page}`);
  keeps("ana", { hidden: ["right_now"] }); page = kinds(await madeBy("halcyon-home", person("ana"), { right_now: true })); if (page.includes("right-now") || page[0] !== "welcome") fail(`hidden: ${page}`);
});
test("Arrange my home: hiding everything with a device pinned leaves only the pinned devices", async () => {
  const ids = window.__halcyonArrange.blocks({ type: "custom:halcyon-home" }, person("ana")).map((b) => b.id); forget(); keeps("ana", { hidden: ids, pins: ["light.hall"] });
  const page = await madeBy("halcyon-home", person("ana")); if (!same(kinds(page), ["devices"]) || page[0].cards[0].title !== "Pinned") fail(show(kinds(page)));
});
test("Arrange my home: quick with many rooms and many columns, and columns written as text", async () => {
  const many = (h) => { for (let i = 0; i < 30; i++) { h.areas[`r${i}`] = { area_id: `r${i}`, name: `R${i}`, labels: [] }; h.states[`light.r${i}`] = { ...h.states["light.hall"], entity_id: `light.r${i}` }; h.entities[`light.r${i}`] = { entity_id: `light.r${i}`, area_id: `r${i}` }; } };
  forget(); keeps("ana", { hidden: ["people"] });
  for (const columns of [8, 12, "4"]) { const t = performance.now(), page = await madeBy("halcyon", person("ana", "my-home", many), { columns }), took = performance.now() - t; if (took > 1500) fail(`${columns} columns took ${Math.round(took)} ms`);
    if (kinds(page).filter((k) => k.startsWith("room:R")).length !== 30) fail("a room is missing"); for (const [i, row] of inRow(page, +columns).slice(0, -1).entries()) if (row.reduce((n, x) => n + (x.column_span || 1), 0) !== +columns) fail(`${columns} columns: row ${i + 1} isn't full`); }
});
test("Arrange my home: while the dashboard's settings are open the page is the usual one, so Take control writes that out", async () => {
  forget(); const h = person("ana"), usual = await madeBy("halcyon-home", person("nobody")); keeps("ana", { hidden: ["weather"] }); if (kinds(await madeBy("halcyon-home", h)).includes("weather")) fail("not arranged to begin with");
  const made = (tag) => document.createElement(tag), top = made("home-assistant"), main = made("home-assistant-main"), panel = made("ha-panel-lovelace"), root = made("hui-root"), dialog = made("dialog-dashboard-strategy-editor"), form = made("div"), was = location.pathname; let asked = 0; ha.before(top); // a page of its own, gone after the test
  for (const [a, b] of [[top, main], [main, panel], [panel, root]]) a.attachShadow({ mode: "open" }).append(b); dialog.attachShadow({ mode: "open" }).append(form); document.body.append(dialog); root.lovelace = { rawConfig: { strategy: { type: "custom:halcyon-home" } } }; root.addEventListener("config-refresh", () => asked++); top.hass = h;
  history.replaceState(null, "", `/my-home/home${location.search}`);
  try {
    window.__halcyonArrange.usual(form); if (asked !== 1 || !same(await madeBy("halcyon-home", h), usual)) fail("the settings are open, and the page is still the person's own");
    window.dispatchEvent(new CustomEvent("dialog-closed", { detail: { dialog: "ha-more-info-dialog" } })); if (asked !== 1) fail("another dialog closing ended it");
    window.dispatchEvent(new CustomEvent("dialog-closed", { detail: { dialog: dialog.localName } })); if (asked !== 2 || kinds(await madeBy("halcyon-home", h)).includes("weather")) fail("the person's own page isn't back");
    forget(); await madeBy("halcyon-home", h); window.__halcyonArrange.usual(form); if (asked !== 2) fail("it drew the page again for someone who arranged nothing");
  } finally { history.replaceState(null, "", was + location.search); top.remove(); dialog.remove(); }
});

// the panel, on a dashboard root as the header has it
const panel = async (h, strategy = { type: "custom:halcyon-home" }) => {
  for (let i = 0; i < 200 && document.querySelector("halcyon-arrange")?.shadowRoot?.querySelector("dialog:not([open])"); i++) await wait(5); // one that is closing: its event comes a moment later
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove()); ha.hass = h; const root = document.createElement("div"); root.hass = h; root.lovelace = { rawConfig: { strategy } };
  const { open } = await import("/halcyon_static/halcyon-arrange.js"), was = location.pathname; history.replaceState(null, "", `/${h.panelUrl}/home${location.search}`); const el = open(root); await el.done; history.replaceState(null, "", was + location.search); return el; };
const listed = (el, list = "order") => [...el.shadowRoot.querySelectorAll(`[data-list=${list}] li`)].map((x) => x.dataset.id), hit = (el, id, act) => tap(el, `li[data-id="${id}"] [data-a=${act}]`);
const kept = (id = "ana") => account[id]?.["halcyon_arrange_my-home"];
test("Arrange my home, the panel: move, hide, pin, Done, and Usual layout", async () => {
  forget(); (account.ana = {}).halcyon = { gradients: "on" }; let el = await panel(person("ana")); const usual = listed(el), focus = () => el.shadowRoot.activeElement?.getAttribute("aria-label"), said = () => el.shadowRoot.querySelector(".sr").textContent;
  hit(el, "weather", "up"); if (listed(el).indexOf("weather") !== usual.indexOf("weather") - 1 || focus() !== "Move Weather up" || said() !== `Weather: 2 of ${usual.length}`) fail(`${listed(el)}; focus on ${focus()}; said ${said()}`);
  hit(el, usual[0], "up"); if (listed(el)[0] !== usual[0]) fail("the first one moved up"); hit(el, "security", "eye"); if (focus() !== "Show Security" || said() !== "Security is hidden") fail(`${focus()}, ${said()}`);
  tap(el, "[data-a=find]"); const box = find(el, "input"); box.value = "hall kitch"; box.dispatchEvent(new Event("input", { bubbles: true })); tap(el, ".found [data-a=add]"); if (!same(listed(el, "pins"), ["light.hall"])) fail(`pinned ${listed(el, "pins")}`);
  if (kept() !== undefined) fail("saved before Done"); tap(el, "[data-a=done]"); await wait(20); if (el.isConnected) fail("Done left the panel open");
  const v = kept(); if (v.order.indexOf("weather") !== 1 || !same(v.hidden, ["security"]) || !same(v.pins, ["light.hall"])) fail(show(v)); if (!same(account.ana.halcyon, { gradients: "on" })) fail("other settings changed");
  el = await panel(person("ana")); if (listed(el)[1] !== "weather" || !find(el, '[data-id="security"]').classList.contains("off")) fail("it opened without what was saved");
  tap(el, "[data-a=reset]"); if (!same(listed(el), usual) || !same(kept(), v)) fail("Usual layout should change the list, and nothing saved yet"); tap(el, "[data-a=done]"); await wait(20); if (kept() !== null) fail(`after Usual layout: ${show(kept())}`);
  el = await panel(person("ana")); hit(el, "weather", "eye"); tap(el, "[data-a=close]"); await wait(20); if (kept() !== null) fail("closing saved it"); called();
});
test("Arrange my home, the panel: what is away for now stays saved, and a failed save or read says so", async () => {
  forget(); keeps("ana", { order: ["energy", "room:sold", "welcome"], hidden: ["garden", "weather"], pins: ["light.sold", "light.hall"] }); let el = await panel(person("ana"));
  hit(el, "weather", "eye"); tap(el, "[data-a=done]"); await wait(20); const v = kept(); if (!same(v.hidden, ["garden"]) || !same(v.pins, ["light.sold", "light.hall"])) fail(show(v));
  let ok = false; const h = person("ana"), ws = h.callWS; h.callWS = (m) => (m.type.includes("set_") && !ok ? Promise.reject(new Error("no")) : ws(m)); el = await panel(h); hit(el, "weather", "eye"); tap(el, "[data-a=done]"); await wait(20);
  reads(el, ".msg", "Couldn't save. Check the connection and try again."); ok = true; tap(el, "[data-a=done]"); await wait(20); if (el.isConnected || !kept().hidden.includes("weather")) fail("the second try didn't save");
  el = await panel(person("ana", "my-home", (x) => { x.callWS = () => Promise.reject(new Error("no")); })); reads(el, ".msg", "Couldn't read your arrangement. Close this and try again."); if (!find(el, "[data-a=done]").disabled) fail("Done could save over it"); tap(el, "[data-a=close]");
});
test("Arrange my home, the panel: changes not kept yet are back after the page loads again, and gone after closing", async () => {
  forget(); let el = await panel(person("ana")); const usual = listed(el); hit(el, "weather", "eye"); hit(el, usual[1], "up"); const order = listed(el); el.remove(); // as when the page goes: no close
  const other = await panel(person("ben")); if (!same(listed(other), usual) || other.shadowRoot.querySelector("li.off")) fail("someone else got them"); other.remove();
  hit((el = await panel(person("ana"))), "weather", "eye"); hit(el, "weather", "eye"); el.remove(); el = await panel(person("ana"));
  if (!find(el, '[data-id="weather"]').classList.contains("off")) fail("they aren't back"); reads(el, ".msg", "Your last changes are back. Press Done to keep them."); tap(el, "[data-a=close]"); await wait(20);
  el = await panel(person("ana")); if (!same(listed(el), usual) || find(el, ".msg").textContent) fail("they are back after closing"); if (same(order, usual)) fail("nothing was moved"); tap(el, "[data-a=close]"); await wait(20); if (kept() !== undefined) fail("saved without Done");
});
test("Arrange my home, the panel: a new block isn't a change of yours, and a failed read doesn't say Loading", async () => {
  forget(); let el = await panel(person("ana")); const ids = listed(el); tap(el, "[data-a=close]"); await wait(20); keeps("ana", { order: ["weather", ...ids.filter((x) => !["weather", "energy"].includes(x))] });
  el = await panel(person("ana")); if (el._changed()) fail("opening it counts as a change"); el.shadowRoot.querySelector("dialog").dispatchEvent(new MouseEvent("click", { clientX: 1, clientY: 1, bubbles: true })); await wait(20); if (el.isConnected) fail("a click beside it didn't close it");
  el = await panel(person("ana", "my-home", (x) => { x.callWS = () => Promise.reject(new Error("no")); })); if (find(el, ".body").textContent.trim()) fail(find(el, ".body").textContent); tap(el, "[data-a=close]"); await wait(20);
});
test("Arrange my home, the panel: dragging a row by its handle", async () => {
  forget(); const el = await panel(person("ana")), usual = listed(el), grip = find(el, `li[data-id="${usual[0]}"] .grip`), at = (id) => { const r = find(el, `li[data-id="${id}"]`).getBoundingClientRect(); return r.top + r.height / 2; };
  const ev = (type, y, on = window) => on.dispatchEvent(new PointerEvent(type, { pointerId: 7, isPrimary: true, clientX: 40, clientY: y, bubbles: true, composed: true, cancelable: true, pointerType: "touch" }));
  ev("pointerdown", at(usual[0]), grip); ev("pointermove", at(usual[2]) + 4); await wait(120); const during = grip.isConnected; ev("pointerup", at(usual[2]) + 200); await wait(30);
  if (!during || listed(el).indexOf(usual[0]) < 2 || !same([...listed(el)].sort(), [...usual].sort())) fail(show(listed(el))); tap(el, "[data-a=close]"); await wait(20);
});

// a page with cards of its own, in a stand-in for Home Assistant's page element, which makes its configuration and then draws it
if (!customElements.get("hui-view")) customElements.define("hui-view", class extends HTMLElement {
  async _generateConfig(raw) { await wait(1); return { ...raw, type: raw.type || "masonry" }; }
  async _initializeConfig() { this.drawn = await this._generateConfig(this.lovelace.config.views[this.index]); this.times = (this.times || 0) + 1; }
  willUpdate(ch) { const was = ch.get("lovelace"); if (!was || was.config.views[this.index] !== this.lovelace.config.views[this.index]) this._initializeConfig(); }
  give(lovelace) { const ch = new Map([["lovelace", this.lovelace]]); this.lovelace = lovelace; this.willUpdate(ch); return wait(30); }
});
const OWN_TILE = (entity, more) => ({ type: "tile", entity, ...more }), OWN_HEAD = (heading) => ({ type: "heading", heading });
const OWN = () => ({ views: [
  { title: "Main", path: "main", type: "sections", max_columns: 3, sections: [
    { type: "grid", cards: [OWN_HEAD("Lights"), OWN_TILE("light.hall"), OWN_TILE("light.desk"), OWN_TILE("light.hall", { color: "red" })] },
    { type: "grid", column_span: 2, cards: [OWN_HEAD("Kitchen"), OWN_TILE("switch.kettle"), OWN_HEAD("More"), { type: "markdown", content: "Hello" }] },
    { type: "grid", cards: [OWN_TILE("light.desk", { name: "Lamp" })], visibility: [{ condition: "user", users: ["ben"] }] }] },
  { title: "Cards", cards: [OWN_TILE("light.hall"), { type: "vertical-stack", cards: [OWN_TILE("light.desk")] }, { type: "markdown", content: "Hello" }] },
  { title: "One", type: "panel", cards: [OWN_TILE("light.hall")] }] });
const ownPage = async (h, index = 0, config = OWN(), more) => {
  document.querySelectorAll("body > ha-panel-lovelace").forEach((x) => x.remove()); const top = document.createElement("ha-panel-lovelace"), root = document.createElement("hui-root"), view = document.createElement("hui-view");
  document.body.append(top); top.attachShadow({ mode: "open" }).append(root); (root.shadowRoot || root.attachShadow({ mode: "open" })).append(view); await wait(0);
  root.hass = view.hass = ha.hass = h; view.index = index; root.lovelace = { config, rawConfig: config, editMode: false, urlPath: "my-home", ...more }; await view.give(root.lovelace); return { root, view, config }; };
const ids1 = (v) => (v.sections || [v]).map((s) => s.cards.map((c) => c.heading || c.title || c.name || c.entity || c.type));
const openOwn = async (root) => { const { open } = await import("/halcyon_static/halcyon-arrange.js"), el = open(root); if (!el) fail("no panel"); await el.done; return el; };
const keepsPage = (id, page, value) => { (account[id] ||= {})[`halcyon_arrange_my-home/${page}`] = value; };
test("Arrange my home on a page of your own: sections and their cards move and hide, for one person, and nothing is written into the dashboard", async () => {
  forget(); const before = JSON.stringify(OWN()); let { root, view, config } = await ownPage(person("page-a")); if (!same(ids1(view.drawn), ids1(OWN().views[0]))) fail("not the usual page to begin with");
  const el = await openOwn(root); if (!same(listed(el), ["section:Lights", "section:Kitchen"])) fail(`it lists ${listed(el)}, with a section only for someone else`); reads(el, "header p", "Only for you, on this page. Cards added later still appear by themselves.");
  hit(el, "section:Kitchen", "up"); hit(el, "section:Lights", "open"); const inner = [...el.shadowRoot.querySelectorAll("li li")].map((x) => x.dataset.id); if (!same(inner, ["card:tile:light.hall", "card:tile:light.desk", "card:tile:light.hall#2"])) fail(show(inner));
  hit(el, inner[2], "up"); hit(el, inner[0], "eye"); tap(el, "[data-a=find]"); tap(el, ".found [data-a=add]"); tap(el, "[data-a=done]"); await wait(60);
  if (!same(ids1(view.drawn), [["Pinned"], ["Kitchen", "switch.kettle", "More", "markdown"], ["Lamp"], ["Lights", "light.hall", "light.desk"]])) fail(show(ids1(view.drawn))); if (view.drawn.sections[3].cards[1].color !== "red") fail("the other card about the same light was hidden");
  if (view.drawn.sections[0].column_span !== 3) fail(`the pinned devices are ${view.drawn.sections[0].column_span} columns wide`); if (JSON.stringify(config) !== before || root.lovelace.config !== config) fail("the dashboard's configuration changed");
  ({ view } = await ownPage(person("page-b"))); if (!same(ids1(view.drawn), ids1(OWN().views[0]))) fail("someone else's page changed too"); ({ view } = await ownPage(person("page-a"), 1)); if (!same(view.drawn.cards, OWN().views[1].cards)) fail("another page of the dashboard changed too");
});
test("Arrange my home on a page of your own: edit mode has everyone's page, also when the answer comes late", async () => {
  forget(); keepsPage("page-c", "main", { order: ["section:Kitchen", "section:Lights"], hidden: ["card:tile:light.desk"], pins: [] }); const usual = ids1(OWN().views[0]); let { view, root } = await ownPage(person("page-c")); if (ids1(view.drawn)[0][0] !== "Kitchen") fail("not arranged to begin with");
  await view.give({ ...root.lovelace, editMode: true }); if (!same(ids1(view.drawn), usual)) fail("the page is one person's while it is edited"); await view.give({ ...root.lovelace, editMode: false }); if (ids1(view.drawn)[0][0] !== "Kitchen") fail("it didn't come back after editing");
  keepsPage("page-d", "main", { hidden: ["section:Lights"] }); const h = person("page-d"), ws = h.callWS; h.callWS = async (m) => { await wait(120); return ws(m); };
  ({ view, root } = await ownPage(h)); await view.give({ ...root.lovelace, editMode: true }); await wait(200); if (!same(ids1(view.drawn), usual)) fail("a late answer changed the page while it is edited");
});
test("Arrange my home on a page of your own: what is new, gone, renamed or hidden altogether", async () => {
  forget(); keepsPage("page-e", "main", { order: ["section:Kitchen", "section:Sold", "section:Lights"], hidden: ["card:markdown:Hello", "card:tile:gone"], pins: ["light.gone"] }); const conf = OWN(); conf.views[0].sections.splice(1, 0, { type: "grid", cards: [OWN_HEAD("New"), OWN_TILE("light.hall")] });
  let { view } = await ownPage(person("page-e"), 0, conf); if (!same(ids1(view.drawn).map((s) => s[0]), ["New", "Kitchen", "Lamp", "Lights"])) fail(show(ids1(view.drawn))); if (ids1(view.drawn)[0].includes("More")) fail("a heading over nothing is still there");
  keepsPage("page-f", "main", { hidden: ["section:Lights", "section:Kitchen", "section:card:tile:light.desk#2"] }); ({ view } = await ownPage(person("page-f"))); if (!same(ids1(view.drawn), ids1(OWN().views[0]))) fail("with everything hidden the usual page should show");
  keepsPage("page-g", "main", { hidden: ["card:tile:switch.kettle", "card:heading:More", "card:markdown:Hello"] }); ({ view } = await ownPage(person("page-g"))); if (ids1(view.drawn).some((s) => s[0] === "Kitchen")) fail("a section with all its cards hidden is still there");
  keepsPage("page-h", "main", { hidden: ["section:Lights"] }); const keep = OWN(); keep.views[0].sections[0].cards.push({ type: "custom:halcyon-welcome-card", phone_head: true }); const got = await ownPage(person("page-h"), 0, keep); if (ids1(got.view.drawn)[0][0] !== "Lights") fail("the section with the phone's theme menu was hidden");
  const el = await openOwn(got.root); if (find(el, '[data-id="section:Lights"]').querySelector(":scope > [data-a=eye]")) fail("it can be hidden in the panel"); tap(el, "[data-a=close]"); await wait(20);
});
test("Arrange my home on a page of your own: a page without sections, and where it isn't there", async () => {
  forget(); keepsPage("page-i", "Cards", { order: ["card:markdown:Hello", "card:tile:light.hall", "card:vertical-stack:tile:light.desk"], hidden: ["card:tile:light.hall"], pins: ["light.desk"] }); let { view, root } = await ownPage(person("page-i"), 1);
  if (!same(ids1(view.drawn)[0], ["Pinned", "markdown", "vertical-stack"])) fail(show(ids1(view.drawn))); const el = await openOwn(root), name = person("page-i").states["light.desk"].attributes.friendly_name; if (!find(el, '[data-id="card:vertical-stack:tile:light.desk"]').textContent.includes(name)) fail("a stack isn't named after what is in it"); tap(el, "[data-a=close]"); await wait(20);
  const A = window.__halcyonArrange, own = window.__halcyonOwn; ({ root } = await ownPage(person("page-i"), 2)); if (A.page(root)) fail("it is there on a page that is one card"); ({ root, view } = await ownPage(person("page-i"), 1, OWN(), { rawConfig: { strategy: { type: "custom:halcyon" } } })); if (!same(view.drawn.cards, OWN().views[1].cards)) fail("a ready-made dashboard was arranged twice");
  try { window.__halcyonOwn = () => false; ({ root, view } = await ownPage(person("page-i"), 1)); if (A.page(root) || !same(view.drawn.cards, OWN().views[1].cards)) fail("it is there on a dashboard that isn't Halcyon's"); } finally { window.__halcyonOwn = own; document.querySelectorAll("body > ha-panel-lovelace").forEach((x) => x.remove()); }
});
test("Theme menu: Arrange my home only where there is something to arrange, and not in simple mode", async () => {
  await import("/halcyon_static/halcyon-theme-menu.js"); const was = { ...localStorage }, h = person("ana"); if (!customElements.get("hui-root")) customElements.define("hui-root", class extends HTMLElement {});
  const root = document.createElement("hui-root"), box = document.createElement("div"), menu = document.createElement("halcyon-theme-menu"); root.attachShadow({ mode: "open" }).append(box); box.className = "action-items"; box.append(menu); document.body.append(root); root.hass = h; menu.hass = h;
  const there = (lovelace) => { root.lovelace = lovelace; menu._more = true; menu._fill(); return !!menu.shadowRoot.querySelector(".arrange"); };
  try {
    for (const type of ["custom:halcyon", "custom:halcyon-home"]) if (!there({ rawConfig: { strategy: { type } } })) fail(`not on ${type}`);
    for (const x of [{ rawConfig: { views: [] } }, { rawConfig: { halcyon: { setup: true }, views: [] } }, { rawConfig: { strategy: { type: "map" } } }, { editMode: true, rawConfig: { strategy: { type: "custom:halcyon" } } }, undefined]) if (there(x)) fail(`it is there on ${show(x)}`);
    const pick = find(menu, "[data-set=simple]"); pick.value = "device"; pick.dispatchEvent(new Event("change", { bubbles: true })); await wait(5); if (there({ rawConfig: { strategy: { type: "custom:halcyon" } } })) fail("it is there in simple mode");
    find(menu, "[data-set=simple]").value = "off"; find(menu, "[data-set=simple]").dispatchEvent(new Event("change", { bubbles: true }));
  } finally { localStorage.clear(); for (const [k, v] of Object.entries(was)) localStorage.setItem(k, v); root.remove(); }
});
test("Arrange my home, the panel: it reads well in all eleven themes, light and dark", async () => {
  const { readThemes } = await import("/tests/themes.mjs"), T = readThemes(await (await fetch("/themes.yaml")).text()), page = document.documentElement, was = page.getAttribute("style"), bad = []; let seen = 0;
  forget(); keeps("ana", { hidden: ["weather"], pins: ["light.hall"] }); const el = await panel(person("ana")), pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const bright = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const over = (node, ink) => { const up = []; for (let n = node; n; n = n.parentElement) up.unshift(getComputedStyle(n).backgroundColor); pen.fillStyle = "#808080"; pen.fillRect(0, 0, 1, 1); for (const c of [getComputedStyle(page).getPropertyValue("--halcyon-bg"), ...up, ...(ink ? [getComputedStyle(node).color] : [])]) { pen.fillStyle = "transparent"; pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); } return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  try {
    for (const [name, t] of Object.entries(T).filter(([n]) => n.startsWith("Halcyon "))) for (const mode of Object.keys(t.modes)) {
      page.removeAttribute("style"); for (const [k, v] of Object.entries({ ...t, ...t.modes[mode] })) if (typeof v === "string") page.style.setProperty(`--${k}`, v);
      for (const [sel, min] of [["h2", 4.5], ["header p", 4.5], ["h3", 4.5], [".nm b", 4.5], [".nm small", 4.5], ["li.off .nm b", 4.5], ["li [data-a=eye]", 3], [".grip", 3], ["[data-a=reset]", 4.5], ["[data-a=done]", 4.5], ["[data-a=find]", 4.5]]) {
        const x = find(el, sel), [a, b] = [bright(over(x, true)), bright(over(x))].sort((m, n) => n - m), c = (a + 0.05) / (b + 0.05); seen++; if (c < min) bad.push(`${name} ${mode}, ${sel}: ${c.toFixed(2)}`); }
    }
  } finally { if (was == null) page.removeAttribute("style"); else page.setAttribute("style", was); tap(el, "[data-a=close]"); await wait(20); }
  if (seen < 180) fail(`only ${seen} looked at`); if (bad.length) fail(bad.slice(0, 20).join("\n"));
});

// ---------- lamp_colors: tiles and the room's glow in the lamps' own colours
const PEN = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
const rgbOf = (c) => { PEN.clearRect(0, 0, 1, 1); PEN.fillStyle = c; PEN.fillRect(0, 0, 1, 1); return [...PEN.getImageData(0, 0, 1, 1).data]; };
const lumOf = (c) => rgbOf(c).slice(0, 3).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lumOf(a), lumOf(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const paintOf = (el, s) => { const c = getComputedStyle(find(el, s)); return { bg: c.backgroundColor, ink: c.color }; };
let turn = 0; // each a new report from the lamp
const lamp = (attributes, state = "on") => ({ "light.desk": { ...home().states["light.desk"], state, last_updated: `t${++turn}`, attributes: { friendly_name: "Desk", ...attributes } } });
// a card whose lamp gives this light (without the fade, so its colours can be read at once)
function lit(name, config, attributes) {
  const el = card(name, { css: ".tog, .tog * { transition:none !important; }", ...config }); el.hass = ha.hass = { ...ha.hass, states: { ...ha.hass.states, ...lamp(attributes) } }; return el;
}
const ORANGE = { rgb_color: [255, 120, 0], brightness: 255 }, TILE = ".tog.k-light", LARGE = { style: "large", tabs: false, search: false };
const LAMP_CARDS = [["room", {}], ["devices", { tabs: false, search: false }], ["devices", LARGE]];

test("Lamp colours: off unless the card or the theme turns them on", () => {
  const root = document.documentElement.style, has = (el) => same(rgbOf(paintOf(el, TILE).bg).slice(0, 3), [255, 120, 0]);
  try {
    for (const [name, more] of LAMP_CARDS) {
      const c = { entities: ["light.desk"], ...more }; root.removeProperty("--halcyon-lamp-colors");
      if (has(lit(name, c, ORANGE))) fail(`${name}: on by itself`);
      if (!has(lit(name, { ...c, lamp_colors: true }, ORANGE))) fail(`${name}: the option does nothing`);
      root.setProperty("--halcyon-lamp-colors", "on");
      if (!has(lit(name, c, ORANGE))) fail(`${name}: the theme's setting does nothing`);
      if (has(lit(name, { ...c, lamp_colors: false }, ORANGE))) fail(`${name}: false does not go before the theme`);
      root.setProperty("--halcyon-style", "monochrome");
      if (has(lit(name, { ...c, lamp_colors: true }, ORANGE))) fail(`${name}: a colour in Monochrome`);
      root.removeProperty("--halcyon-style");
    }
  } finally { root.removeProperty("--halcyon-lamp-colors"); root.removeProperty("--halcyon-style"); }
});
test("Lamp colours: a colour of your own, colors: false and a lamp without a colour go first", () => {
  for (const [name, more] of LAMP_CARDS) {
    const c = { entities: ["light.desk"], lamp_colors: true, ...more };
    for (const [what, el] of [["the tile's colour", lit(name, { ...c, entities: [{ entity: "light.desk", color: "#123456" }] }, ORANGE)], ["the card's colour", lit(name, { ...c, color: "#123456" }, ORANGE)],
      ["colors: false", lit(name, { ...c, colors: false }, ORANGE)], ["a lamp without a colour", lit(name, c, { brightness: 255 })], ["a lamp with rgb_color: null", lit(name, c, { rgb_color: null })]])
      if (find(el, TILE).getAttribute("style")?.includes("--lamp") || find(el, ".wrap").getAttribute("style")?.includes("--lamp")) fail(`${name}: ${what} lost`);
  }
});
test("Lamp colours: brighter is stronger, and text, icon and switch read on every lamp in all eleven themes", async () => {
  const { readThemes } = await import("/tests/themes.mjs"), T = readThemes(await (await fetch("/themes.yaml")).text()), root = document.documentElement, bad = [];
  const lamps = { orange: [255, 120, 0], red: [255, 0, 0], green: [0, 255, 0], "dark blue": [0, 0, 255], "very dark blue": [0, 0, 60], "pale yellow": [255, 250, 205], white: [255, 255, 255], grey: [118, 118, 118], pink: [255, 110, 160], black: [0, 0, 0] };
  const was = root.getAttribute("style"); let seen = 0;
  try {
    for (const [name, t] of Object.entries(T).filter(([n]) => n.startsWith("Halcyon "))) for (const mode of Object.keys(t.modes)) {
      root.removeAttribute("style"); for (const [k, v] of Object.entries({ ...t, ...t.modes[mode] })) if (typeof v === "string") root.style.setProperty(`--${k}`, v);
      if (t["halcyon-style"] === "monochrome") continue;
      for (const [what, rgb_color] of Object.entries(lamps)) for (const brightness of [1, 60, 128, 255]) {
        const el = lit("devices", { ...LARGE, entities: ["light.desk"], lamp_colors: true }, { rgb_color, brightness }), at = `${name} ${mode}, ${what} at ${brightness}`;
        const { bg, ink } = paintOf(el, TILE), sw = paintOf(el, ".sw").bg, knob = paintOf(el, ".sw i").bg; seen++;
        for (const [part, a, b, min] of [["text", ink, bg, 4.5], ["small text", paintOf(el, ".ds").ink, bg, 4.5], ["the switch", sw, bg, 3], ["its knob", knob, sw, 3]]) { const c = contrast(a, b); if (!(c >= min)) bad.push(`${at}: ${part} ${c.toFixed(2)}`); }
        // the icon sits on a bubble that is the text's colour, faint
        const [i, b] = [rgbOf(ink), rgbOf(bg)], bubble = `rgb(${[0, 1, 2].map((k) => Math.round(i[k] * 0.12 + b[k] * 0.88))})`, c = contrast(ink, bubble); if (c < 3) bad.push(`${at}: icon ${c.toFixed(2)}`);
      }
      // the room's name and readings, where its glow is strongest
      for (const [what, rgb_color] of Object.entries(lamps)) {
        const el = lit("room", { name: "Den", temperature: "sensor.temperature", entities: ["light.desk"], lamp_colors: true }, { rgb_color, brightness: 255 }), g = getComputedStyle(find(el, ".wrap")).getPropertyValue("--g1");
        PEN.clearRect(0, 0, 1, 1); for (const c of ["--halcyon-bg", "--halcyon-surface"]) { PEN.fillStyle = getComputedStyle(root).getPropertyValue(c); PEN.fillRect(0, 0, 1, 1); } PEN.fillStyle = g; PEN.fillRect(0, 0, 1, 1);
        const under = `rgb(${[...PEN.getImageData(0, 0, 1, 1).data].slice(0, 3)})`;
        for (const s of [".head small", ".count"]) { const c = contrast(paintOf(el, s).ink, under); if (c < 4.5) bad.push(`${name} ${mode}, the room's ${s} in ${what} light: ${c.toFixed(2)}`); }
      }
      const far = (brightness) => { const b = rgbOf(paintOf(lit("room", { entities: ["light.desk"], lamp_colors: true }, { ...ORANGE, brightness }), TILE).bg); return [255, 120, 0].reduce((n, v, i) => n + Math.abs(v - b[i]), 0); };
      const steps = [1, 128, 255].map(far); if (!(steps[0] > steps[1] && steps[1] > steps[2])) bad.push(`${name} ${mode}: brightness makes no difference, ${show(steps)}`);
    }
  } finally { if (was == null) root.removeAttribute("style"); else root.setAttribute("style", was); }
  if (seen < 600) fail(`only ${seen} looked at`); if (bad.length) fail(`${bad.length}: ${bad.slice(0, 12).join("\n")}`);
});
test("Lamp colours: the room glows in up to three colours, and not when its lamps are off", () => {
  const el = card("room", { entities: ["light.desk", "light.hall", "switch.kettle"], lamp_colors: true });
  const put = (a, b) => { el.hass = { ...ha.hass, states: { ...ha.hass.states, ...lamp(ORANGE, a), "light.hall": { ...ha.hass.states["light.hall"], state: b, attributes: { friendly_name: "Hall", rgb_color: [0, 80, 255], brightness: 90 } } } }; return find(el, ".wrap").getAttribute("style") || ""; };
  const both = put("on", "on"); if (!/--g1:rgb\(255,120,0,/.test(both) || !/--g2:rgb\(0,80,255,/.test(both)) fail(`both on: ${both}`);
  if (!getComputedStyle(find(el, ".wrap")).backgroundImage.includes("255, 120, 0")) fail("the glow is not drawn");
  if (put("off", "off")) fail("still glows with the lamps off");
});
test("Lamp colours: dragging a colour or the brightness changes the tile and draws nothing again", () => {
  for (const [name, more] of LAMP_CARDS.slice(0, 2)) {
    const el = lit(name, { entities: ["light.desk", "switch.kettle"], lamp_colors: true, ...more }, ORANGE), tile = find(el, TILE), was = tile.getAttribute("style");
    for (let i = 1; i <= 20; i++) el.hass = { ...ha.hass, states: { ...ha.hass.states, "light.desk": lamp({ rgb_color: [255, 120 + i, i * 5], brightness: 255 - i * 5 })["light.desk"] } };
    if (find(el, TILE) !== tile) fail(`${name}: drawn again`);
    if (tile.getAttribute("style") === was || !tile.getAttribute("style").includes("rgb(255,140,100)")) fail(`${name}: the tile kept ${tile.getAttribute("style")}`);
    el.hass = { ...ha.hass, states: { ...ha.hass.states, "switch.kettle": { ...ha.hass.states["switch.kettle"], state: "on" } } };
    if (!find(el, ".tog.k-switch").classList.contains("on")) fail(`${name}: another device's change was missed`);
    el.hass = { ...ha.hass, states: { ...ha.hass.states, ...lamp(ORANGE, "off") } };
    if (find(el, TILE).matches(".on, [style]")) fail(`${name}: still looks on when off`);
  }
});
test("Lamp colours: the editor's choice is saved as true, false or nothing", async () => {
  for (const name of ["room", "devices"]) {
    const ed = document.createElement("halcyon-card-editor"), C = customElements.get(`halcyon-${name}-card`); ed.card = C;
    const f = JSON.stringify(C.getConfigForm().schema).includes('"lamp_colors"'); if (!f) fail(`${name}: not in the form`);
    const field = C.getConfigForm().schema.find((x) => x.name === "lamp_colors"); if (!same([field.values.on, field.values.off, field.values.theme ?? null], [true, false, null])) fail(`${name}: saves ${show(field.values)}`);
  }
});

// ---------- Right now card: what it finds, in what order, and that it draws only when that changes
const MIN = 60000, ago = (m) => new Date(Date.now() - m * MIN).toISOString(), ahead = (m) => new Date(Date.now() + m * MIN + 5000).toISOString();
// a home with only these: id -> [state, attributes, { minutes since it changed, area, device, ... of the registry }]
function nowCard(config, things = {}, more = {}) {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const hass = ha.hass = home(); hass.states = {}; hass.entities = {}; Object.assign(hass, more);
  const put = (id, [state, attributes = {}, { since = 30, ...reg } = {}]) => { hass.states[id] = { entity_id: id, state, attributes: { friendly_name: id.split(".")[1], ...attributes }, last_changed: ago(since), last_updated: ago(since), context: {} }; hass.entities[id] ??= { entity_id: id, platform: "demo", ...reg }; };
  for (const [id, x] of Object.entries(things)) put(id, x);
  const el = document.createElement("halcyon-right-now-card"); el.setConfig({ type: "custom:halcyon-right-now-card", ...config }); el.hass = hass; document.body.append(el);
  // a device changes, as Home Assistant tells the cards: a new states object, with the other devices as they were
  el.change = (id, x) => { ha.hass = Object.assign(hass, { states: { ...hass.states } }); put(id, x); el.hass = { ...hass }; };
  return el;
}
const nowRows = (el) => [...el.shadowRoot.querySelectorAll(".it")].map((b) => [b.querySelector("b").textContent, b.querySelector("small")?.textContent ?? ""].join(": ").replace(/\u00a0/g, " "));
const nowIs = (el, ...want) => { const got = nowRows(el); if (!same(got, want)) fail(`shows ${show(got)}, expected ${show(want)}`); };
const nowList = async (el, list) => { tap(el, `[data-list=${list}]`); await wait(20); return document.querySelector("halcyon-popup")?.shadowRoot.querySelector("halcyon-right-now-list") || fail("no list opened"); };
// made when a test asks for it: made once as the page loaded, its 42 minutes read 41 in a run that took over half a minute to get here
const washer = () => ({ "binary_sensor.washer_runs": ["on", { device_class: "running" }, { device_id: "w" }], "sensor.washer_end": [ahead(42), { device_class: "timestamp" }, { device_id: "w" }] });
const calm = (el) => { nowIs(el); if (find(el, ".calm").textContent !== "Nothing going on right now") fail("no calm line"); };

test("Right now card: one calm line with nothing going on", () => {
  calm(nowCard({}));
  calm(nowCard({}, { "light.a": ["off"], "lock.a": ["locked"], "binary_sensor.d": ["off", { device_class: "door" }], "media_player.a": ["paused"], "vacuum.a": ["docked"], "timer.a": ["idle"], "binary_sensor.m": ["on", { device_class: "motion" }], "light.gone": ["unavailable"] }));
});
test("Right now card: what needs a look, then what finishes, then what is on", () => {
  nowIs(nowCard({ max: 20, timers: true }, {
    "vacuum.robot": ["cleaning"], "media_player.tv": ["playing", { media_title: "A film" }], "light.a": ["on"], "light.b": ["on"], "timer.eggs": ["active", { finishes_at: ahead(5) }], ...washer(), "timer.off": ["paused", { remaining: "0:05:00" }],
    "lock.front": ["unlocked"], "cover.garage": ["open", { device_class: "garage" }, { since: 180 }], "binary_sensor.leak": ["on", { device_class: "moisture" }, { since: 0 }], "alarm_control_panel.home": ["triggered", {}, { since: 0 }], "lock.back": ["jammed", {}, { since: 0 }],
  }, { devices: { w: { id: "w", name: "Washing machine" } } }),
  "leak: Water leak", "home: Triggered", "back: jammed", "front: Unlocked for 30 min", "garage: Open for 3 h", "eggs: 5 min left", "Washing machine: 42 min left", "2 lights on: a, b", "tv: A film", "robot: cleaning");
});
test("Right now card: a door counts after open_after minutes, 10 unless you say", () => {
  const D = (since) => ({ "binary_sensor.door": ["on", { device_class: "door" }, { since }] });
  calm(nowCard({}, D(9))); nowIs(nowCard({}, D(11)), "door: Open for 11 min"); calm(nowCard({ open_after: 30 }, D(29))); nowIs(nowCard({ open_after: 0 }, D(0)), "door: Open");
});
test("Right now card: what was open when Home Assistant started has been open for at least that long", () => {
  const rest = Object.fromEntries([...Array(12)].map((x, i) => [`sensor.s${i}`, ["1", {}, { since: 40 }]]));
  nowIs(nowCard({}, { ...rest, "binary_sensor.old": ["on", { device_class: "door" }, { since: 39 }], "lock.front": ["unlocked", {}, { since: 40 }], "binary_sensor.new": ["on", { device_class: "door" }, { since: 20 }] }), "front: Unlocked for at least 40 min", "old: Open for at least 39 min", "new: Open for 20 min");
});
test("Right now card: the same garage door isn't there twice, and four open doors are one item with a list", async () => {
  nowIs(nowCard({}, { "cover.garage": ["open", { device_class: "garage" }, { device_id: "g" }], "binary_sensor.garage": ["on", { device_class: "garage_door" }, { device_id: "g" }], "cover.blind": ["open", { device_class: "blind" }] }), "garage: Open for 30 min");
  const el = nowCard({}, Object.fromEntries([1, 2, 3, 4].map((n) => [`binary_sensor.w${n}`, ["on", { device_class: "window" }, { since: n * 20 }]])));
  nowIs(el, "4 doors and windows open: Longest for 80 min");
  nowIs(await nowList(el, "doors"), "w4: Open for 80 min", "w3: Open for 60 min", "w2: Open for 40 min", "w1: Open for 20 min"); called();
});
test("Right now card: speakers in step are one item, and four players are one with a list", async () => {
  const G = { group_members: ["media_player.a", "media_player.b"], media_title: "Song" }, P = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`media_player.p${i}`, ["playing", { media_title: `S${i}` }]]));
  nowIs(nowCard({}, { "media_player.a": ["playing", G], "media_player.b": ["playing", G] }), "a: Song"); if (nowRows(nowCard({}, P(3))).length !== 3) fail("three players should each show");
  const el = nowCard({}, P(4)); nowIs(el, "Playing on 4 players: p0, p1, p2, p3"); nowIs(await nowList(el, "media"), "p0: S0", "p1: S1", "p2: S2", "p3: S3"); called();
});
test("Right now card: a window open while its room heats or cools counts at once, and once", () => {
  const W = (state, a, area = "x") => ({ "binary_sensor.window": ["on", { device_class: "window" }, { since: 1, area_id: "x" }], "climate.a": [state, a, { area_id: area }] });
  nowIs(nowCard({}, W("heat", { hvac_action: "heating" })), "window: Open while heating"); nowIs(nowCard({}, W("cool", {})), "window: Open while cooling");
  calm(nowCard({}, W("heat", { hvac_action: "idle" }))); calm(nowCard({}, W("off", {}))); calm(nowCard({}, W("heat", { hvac_action: "heating" }, "y")));
  nowIs(nowCard({ open_after: 0 }, W("heat", { hvac_action: "heating" })), "window: Open while heating");
});
test("Right now card: an appliance only when it runs and has exactly one time ahead", () => {
  const T = { device_class: "timestamp" }, R = { device_id: "w" }, st = (s) => ({ "sensor.w_status": [s, { device_class: "enum", options: ["ready", "run"] }, R] });
  nowIs(nowCard({}, { ...st("run"), "sensor.w_end": [ahead(90), T, R] }), "w_end: 1 h 30 min left");
  calm(nowCard({}, { ...st("ready"), "sensor.w_end": [ahead(90), T, R] }));                                                  // not running
  calm(nowCard({}, { ...st("run"), "sensor.w_end": [ahead(90), T, R], "sensor.w_other": [ahead(20), T, R] }));               // two times ahead
  nowIs(nowCard({}, { ...st("run"), "sensor.w_end": [ahead(90), T, R], "sensor.w_start": [ago(20), T, R] }), "w_end: 1 h 30 min left"); // when it started doesn't count
  calm(nowCard({}, { ...st("run"), "sensor.w_end": [ahead(3000), T, R] })); calm(nowCard({}, { "sensor.phone_alarm": [ahead(90), T, { device_id: "p" }] }));
});
test("Right now card: your own items", () => {
  const H = { "sensor.left": ["25", { device_class: "duration", unit_of_measurement: "min" }], "sensor.done": ["0", { device_class: "duration", unit_of_measurement: "min" }], "switch.pump": ["on"], "switch.idle": ["off"], "sensor.bin": ["Paper"], "sensor.water": ["12", { unit_of_measurement: "%" }] };
  nowIs(nowCard({ entities: [{ entity: "sensor.left", name: "Dryer" }, "sensor.done", "switch.pump", "switch.idle", { entity: "sensor.bin", state: "Paper" }, { entity: "sensor.water", below: 20, attention: true }, { entity: "sensor.water", above: 20 }, "sensor.missing"] }, H),
    "water: 12%", "Dryer: 25 min left", "pump: on", "bin: Paper");
  nowIs(nowCard({ entities: [{ entity: "light.a", name: "Porch" }] }, { "light.a": ["on"], "light.b": ["on"] }), "1 light on: b", "Porch: on"); // yours isn't found a second time
});
test("Right now card: areas, show, hide, the halcyon-hide label and hidden entities", () => {
  const areas = { k: { area_id: "k", name: "Kitchen", labels: [] }, h: { area_id: "h", name: "Hall", labels: ["halcyon-hide"] } }, devices = { d: { id: "d", labels: ["halcyon_hide"] } };
  const H = { "light.k": ["on", {}, { area_id: "k" }], "light.free": ["on"], "light.h": ["on", {}, { area_id: "h" }], "light.dev": ["on", {}, { device_id: "d" }], "light.label": ["on", {}, { labels: ["halcyon_hide"] }], "light.hidden": ["on", {}, { hidden: true }], "light.led": ["on", {}, { entity_category: "config" }], "vacuum.v": ["cleaning"] };
  nowIs(nowCard({}, H, { areas, devices }), "2 lights on: k, free", "v: cleaning"); nowIs(nowCard({ areas: ["k"] }, H, { areas, devices }), "1 light on: k"); nowIs(nowCard({ areas: ["Kitchen"] }, H, { areas, devices }), "1 light on: k");
  nowIs(nowCard({ hide: ["light.k"] }, H, { areas, devices }), "1 light on: free", "v: cleaning"); nowIs(nowCard({ show: ["vacuum"] }, H, { areas, devices }), "v: cleaning");
});
test("Right now card: timers show only when asked for; your own always do, and an appliance's time too", async () => {
  const H = { "timer.motion": ["active", { finishes_at: ahead(5) }], "timer.eggs": ["active", { finishes_at: ahead(9) }], "light.a": ["on"], ...washer() }, more = () => ({ devices: { w: { id: "w", name: "Washer" } } });
  const m = "motion: 5 min left", e = "eggs: 9 min left", w = "Washer: 42 min left", l = "1 light on: a", is = (c, ...want) => nowIs(nowCard(c, H, more()), ...want);
  is({}, w, l); is({ timers: false }, w, l); is({ timers: true }, m, e, w, l); is({ show: ["timers"] }, m, e); is({ show: ["lights"], timers: true }, m, e, l); is({ show: ["lights"] }, l);
  is({ entities: ["timer.eggs"] }, e, w, l); is({ show: ["lights"], entities: ["timer.eggs"] }, e, l);
  // the ready-made dashboards: the same, and cards: { right_now: { timers: true } } turns them on
  const S = customElements.get("ll-strategy-dashboard-halcyon"), made = async (x) => (await S.generate({ type: "custom:halcyon", right_now: true, ...x }, ha.hass)).views.flatMap((v) => v.sections || []).flatMap((x) => x.cards).find((c) => c.type === "custom:halcyon-right-now-card") || fail("no Right now card");
  if ((await made({})).timers) fail("the dashboard turned timers on"); if ((await made({ cards: { right_now: { timers: true } } })).timers !== true) fail("the dashboard can't turn timers on");
  // the editor: a switch, or for a card that lists them under show, their tick there
  const names = (c) => { const f = customElements.get("halcyon-right-now-card").getConfigForm(c).schema; return [f.some((x) => x.name === "timers"), f.find((x) => x.name === "show").selector.select.options.some((o) => o.value === "timers")]; };
  if (!same([names({}), names({ show: ["lights"] }), names({ show: ["timers"] })], [[true, false], [true, false], [false, true]])) fail("the editor doesn't offer timers in one place");
});
test("Right now card: most items at once, and the rest behind 'And 3 more'", async () => {
  const H = Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`timer.t${n}`, ["active", { finishes_at: ahead(n) }]]));
  const el = nowCard({ max: 2, timers: true }, H); nowIs(el, "t1: 1 min left", "t2: 2 min left", "And 3 more: "); if (nowRows(await nowList(el, "all")).length !== 5) fail("the list is not whole");
  for (const max of [5, 4]) if (nowRows(nowCard({ max, timers: true }, H)).length !== 5 || nowRows(nowCard({ max, timers: true }, H)).some((x) => /more/.test(x))) fail(`five with a most of ${max} should all show`); // "And 1 more" would take the same place
});
test("Right now card: a tap switches nothing; 'Turn all off' is in the list, for the lights that are on", async () => {
  const el = nowCard({ entities: ["switch.pump"], open_after: 0 }, { "light.a": ["on", { brightness: 128 }], "light.b": ["on"], "light.c": ["off"], "light.all": ["on", { entity_id: ["light.a", "light.b"] }], "switch.pump": ["on"], "lock.a": ["unlocked"], "cover.g": ["open", { device_class: "gate" }], "media_player.m": ["playing"], "vacuum.v": ["cleaning"] });
  for (const b of el.shadowRoot.querySelectorAll("button")) b.click(); called(); await wait(20);
  document.querySelectorAll("halcyon-popup").forEach((x) => x.remove());
  const list = await nowList(el, "lights"); nowIs(list, "a: 50%", "b: on"); for (const b of list.shadowRoot.querySelectorAll(".it")) b.click(); called();
  tap(list, "[data-act=alloff]"); called(["light.turn_off", { entity_id: ["light.a", "light.b"] }]);
});
test("Right now card: the list doesn't say that all lights are off when it only knows some rooms", async () => {
  const el = nowCard({ areas: ["den"] }, { "light.den": ["on", {}, { area_id: "den" }], "light.hall": ["on", {}, { area_id: "hall" }] }, { areas: { den: { area_id: "den", name: "Den" }, hall: { area_id: "hall", name: "Hall" } } }), list = await nowList(el, "lights");
  const h = { ...ha.hass, states: { ...ha.hass.states, "light.den": { ...ha.hass.states["light.den"], state: "off" } } }; ha.hass = h; list.hass = h; reads(list, ".calm", "These lights are off.");
});
test("Right now card: draws only when what it shows changes, and never sorts the home again for it", () => {
  const H = { "light.a": ["on", { brightness: 10 }], "sensor.power": ["5"], "media_player.m": ["playing", { media_title: "Song" }] }, el = nowCard({}, H), box = find(el, ".now"), ix = el._ix, kept = (what) => { if (find(el, ".now") !== box) fail(`drawn again for ${what}`); };
  let looked = 0; const work = el._work; el._work = function (...a) { looked++; return work.apply(this, a); };
  el.change("sensor.power", ["6"]); kept("a sensor it doesn't show"); if (looked) fail("worked it out again for a sensor it doesn't show");
  el.change("light.a", ["on", { brightness: 200 }]); kept("brightness"); el.change("media_player.m", ["playing", { media_title: "Song", media_position: 9 }]); kept("the place in a song");
  if (el._ix !== ix) fail("sorted the whole home again");
  el.change("light.a", ["off"]); nowIs(el, "m: Song"); if (el._ix !== ix) fail("sorted the whole home again when a light went off");
  el.change("light.new", ["on"]); nowIs(el, "1 light on: new", "m: Song");
});
test("Right now card: quiet for screen readers, with a name for the card and for each button", () => {
  const el = nowCard({}, { "light.a": ["on"] }), r = el.shadowRoot;
  if (r.querySelector("[aria-live], [role=alert], [role=status]")) fail("it would read out every change"); if (find(el, ".now").getAttribute("aria-label") !== "Right now") fail("the card has no name");
  for (const b of r.querySelectorAll("button")) if (!b.textContent.trim()) fail("a button without a name"); if ([...r.querySelectorAll("ha-icon")].some((i) => i.textContent)) fail("an icon with words");
});
test("Right now, Health and Today cards: readable in all eleven themes, light and dark", async () => {
  const { readThemes } = await import("/tests/themes.mjs"), T = readThemes(await (await fetch("/themes.yaml")).text()), root = document.documentElement, bad = []; let checked = 0;
  const cv = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  const lum = (d) => [0, 1, 2].reduce((n, i) => { const v = d[i] / 255; return n + (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]; }, 0);
  const paint = (layers) => { cv.clearRect(0, 0, 1, 1); for (const c of layers) { cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); } return cv.getImageData(0, 0, 1, 1).data; };
  // every colour behind an element, the page's first
  const behind = (el) => { const out = []; for (let n = el; n; n = n.parentElement || n.getRootNode().host) if (n !== root && n !== document.body) out.unshift(getComputedStyle(n).backgroundColor); return [getComputedStyle(root).getPropertyValue("--halcyon-bg") || "#fff", ...out]; };
  for (const [name, th] of Object.entries(T)) for (const mode of Object.keys(th.modes || {})) {
    const { modes, ...top } = th, set = Object.entries({ ...top, ...modes[mode] }).filter(([, v]) => v != null); for (const [k, v] of set) root.style.setProperty(`--${k}`, v);
    const el = nowCard({ open_after: 0 }, { "light.a": ["on"], "lock.a": ["unlocked"], "binary_sensor.l": ["on", { device_class: "smoke" }] }); el.shadowRoot.querySelector("ha-card").style.background = "var(--ha-card-background, var(--card-background-color))";
    const K = knowing({ "offline:k": { at: ago(0) } }), hc = healthCard({}, { ...leaky("a"), ...plug("k"), low: { area_id: "r", is: { "sensor.x": ["5", { device_class: "battery" }] } } }, { ...K.more, areas: { r: { area_id: "r", name: "Room", labels: [] } } }); await wait(0); const hl = document.createElement("halcyon-health-list"); hl.setConfig({ type: "custom:halcyon-health-list" }); hl.hass = ha.hass; hc.after(hl, el);
    hl.style.setProperty("background-color", "var(--halcyon-dialog, var(--ha-card-background, var(--card-background-color)))"); hc.shadowRoot.querySelector("ha-card").style.background = "var(--ha-card-background, var(--card-background-color))";
    if (hl.shadowRoot.querySelectorAll(".pr").length !== 3) fail("the list isn't whole");
    const td = document.createElement("halcyon-today-card"); td._items = () => ({ none: true, rows: [{ id: "light.a", icon: "mdi:x", t: Date.now(), n: 2, label: "A", text: "Opened", tone: "" }, { icon: "mdi:x", t: Date.now(), n: 1, label: "B", text: "Went offline", tone: "warn" }, { id: "lock.a", icon: "mdi:x", t: Date.now(), n: 1, label: "C", text: "Smoke", tone: "alert" }] });
    td.setConfig({ type: "custom:halcyon-today-card" }); td.hass = { ...ha.hass, panels: { logbook: {} } }; hl.after(td); td.shadowRoot.querySelector("ha-card").style.background = "var(--ha-card-background, var(--card-background-color))";
    for (const x of [el, hc, hl, td].flatMap((c) => [...c.shadowRoot.querySelectorAll("time, .note, .log, h2, .tx b, .tx small, .bubble, .pr p, .room, h3, .do button")])) { const bg = behind(x), a = lum(paint(bg)), b = lum(paint([...bg, getComputedStyle(x).color])), r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), need = x.matches(".bubble, .log") ? 3 : 4.5; checked++;
      if (r < need) bad.push(`${name} ${mode} ${x.closest(".it, .pr, .do, .now").className} ${x.localName}: ${r.toFixed(2)}`); }
    for (const [k] of set) root.style.removeProperty(`--${k}`);
    // off the page again: each look has a connection of its own, and cards left with different ones ask each other to draw without end
    for (const c of [el, hc, hl, td]) c.remove();
  }
  if (checked < 150) fail(`only ${checked} checked`); if (bad.length) fail(bad.join("\n"));
});
for (const strategy of ["halcyon", "halcyon-home"]) test(`Ready-made dashboard ${strategy}: Right now only when you ask for it`, async () => {
  const make = async (c) => (await customElements.get(`ll-strategy-dashboard-${strategy}`).generate(c, home())).views[0].sections, has = (s) => show(s).includes("halcyon-right-now-card");
  if (has(await make({}))) fail("it is there by itself"); const s = await make({ right_now: true, hide: ["light.desk"] });
  if (s[0].cards[0]?.type !== "custom:halcyon-right-now-card" || !same(s[0].cards[0].hide, ["light.desk"]) || s.length !== (await make({})).length + 1) fail(`first section ${show(s[0])}`);
  if (!has(await make({ sections: [["right_now"]] }))) fail("the block does nothing");
});

// ---------- Today card: what it tells from Home Assistant's history and from what changes live, and what it doesn't claim
// Runs fn at a time of today that can be moved: clock.to("18:30"), or clock.to("00:05", 1) for tomorrow
const clocked = async (time, fn) => {
  const Real = Date, stamp = (x, days = 0) => { const t = new Real(); t.setDate(t.getDate() + days); t.setHours(...[...x.split(":").map(Number), 0, 0].slice(0, 3), 0); return t.getTime(); }; let now = stamp(time);
  window.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
  try { return await fn({ to: (x, days) => { now = stamp(x, days); }, stamp }); } finally { window.Date = Real; }
};
// log: id -> [[time, state], ...] with "-08:00" for yesterday, its attributes and its registry entry. The last state is the one now
async function todayCard(clock, config, log, more = {}) {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const T = (x) => (x[0] === "-" ? clock.stamp(x.slice(1), -1) : clock.stamp(x)), hass = ha.hass = home(), asked = []; hass.states = {}; hass.entities = {};
  const hist = {}, put = (id, state, t, attributes, reg) => { const iso = new Date(t).toISOString(); hass.states = { ...hass.states, [id]: { entity_id: id, state, attributes: { friendly_name: id.split(".")[1], ...(hass.states[id]?.attributes || attributes) }, last_changed: iso, last_updated: iso, context: {} } }; hass.entities[id] ??= { entity_id: id, platform: "demo", ...reg }; };
  for (const [id, [rows, attributes = {}, reg = {}]] of Object.entries(log)) { hist[id] = rows.map(([t, s]) => ({ s, lu: T(t) / 1000 })); const [t, s] = rows[rows.length - 1]; put(id, s, T(t), attributes, reg); }
  Object.assign(hass, { connection: {}, connected: true, config: { ...hass.config, state: "RUNNING" }, callWS: async (q) => { if (q.type !== "history/history_during_period" || !q.entity_ids.some((id) => id in hist)) return {}; asked.push(q); // (graphs of cards in earlier tests may ask too)
    await wait(1);
    if (more.fails?.(asked.length)) throw more.fails(asked.length);
    const from = Date.parse(q.start_time) / 1000, out = {}; for (const id of q.entity_ids) { const l = hist[id]; if (!l || more.excluded?.includes(id)) continue; const before = l.filter((r) => r.lu < from).pop(); out[id] = [...(before ? [{ ...before, lu: from }] : []), ...l.filter((r) => r.lu >= from)]; } return out; } }, more.hass);
  const el = document.createElement("halcyon-today-card"); el.setConfig({ type: "custom:halcyon-today-card", ...config }); el.hass = hass; document.body.append(el); await wait(15);
  el.asked = asked; el.hist = hist; el.put = put; el.give = async (x = {}) => { ha.hass = Object.assign(hass, x); el.hass = { ...hass }; await wait(8); };
  // a device changes now; quiet: only Home Assistant's history knows
  el.change = async (id, state) => { (hist[id] ||= []).push({ s: state, lu: Date.now() / 1000 }); put(id, state, Date.now()); await el.give(); };
  return el;
}
const told = (el) => [...el.shadowRoot.querySelectorAll("li .it")].map((b) => `${b.querySelector("time")?.textContent ?? ""} ${b.querySelector("b").textContent}: ${b.querySelector("small")?.textContent ?? ""}`.replace(/\u00a0/g, " ").trim());
const tells = (el, ...want) => { if (!same(told(el), want)) fail(`tells ${show(told(el))}, expected ${show(want)}`); };
const D24 = { locale: { language: "en", time_format: "24" } }, DOOR = { device_class: "door" };
const todayIs = (name, time, fn) => test(`Today card: ${name}`, () => clocked(time, fn));

todayIs("nothing to tell yet", "09:00", async (c) => {
  const el = await todayCard(c, {}, { "binary_sensor.front": [[["-20:00", "off"]], DOOR], "light.a": [[["08:00", "on"]]], "sensor.t": [[["08:00", "20"]]] }, { hass: D24 }); tells(el);
  if (find(el, ".calm").textContent !== "Nothing to tell yet today" || find(el, "h2").textContent !== "Today at home") fail("not calm");
});
todayIs("what a person would mention, newest first", "18:00", async (c) => {
  const el = await todayCard(c, { max: 20 }, {
    "person.ana": [[["-23:00", "home"], ["08:10", "not_home"], ["09:00", "Work"], ["17:40", "home"]]], "binary_sensor.front": [[["-20:00", "off"], ["12:00", "on"], ["12:01", "off"]], DOOR],
    "cover.garage": [[["-20:00", "closed"], ["13:00", "opening"], ["13:01", "open"], ["13:30", "closing"], ["13:31", "closed"]], { device_class: "garage" }], "cover.blind": [[["-20:00", "closed"], ["07:00", "open"]], { device_class: "blind" }],
    "lock.side": [[["-20:00", "locked"], ["14:00", "unlocking"], ["14:01", "unlocked"], ["14:02", "locking"], ["14:03", "locked"]]], "alarm_control_panel.home": [[["-20:00", "disarmed"], ["08:12", "arming"], ["08:13", "armed_away"], ["17:41", "disarmed"]]],
    "binary_sensor.leak": [[["-20:00", "off"], ["15:00", "on"], ["15:20", "off"]], { device_class: "moisture" }], "vacuum.robo": [[["-20:00", "docked"], ["10:00", "cleaning"], ["10:40", "returning"], ["10:45", "docked"]]],
    "light.hall": [[["-20:00", "off"], ["16:00", "on"]]], "binary_sensor.motion": [[["-20:00", "off"], ["16:00", "on"]], { device_class: "motion" }], "media_player.tv": [[["-20:00", "off"], ["16:00", "playing"]]], "binary_sensor.window": [[["-20:00", "off"], ["16:00", "on"]], { device_class: "window" }] }, { hass: D24 });
  tells(el, "17:41 home: Disarmed", "17:40 ana: Came home", "15:00 leak: Water leak, for 20 min", "14:01 side: Unlocked", "13:00 garage: Open for 31 min", "12:00 front: Opened", "10:45 robo: Back from cleaning", "08:13 home: Armed away", "08:10 ana: Left");
  if (ha.hass.calls.length) fail("it called a service"); if (el.asked.length !== 1) fail(`asked for the history ${el.asked.length} times`);
  if (el.asked[0].entity_ids.some((id) => /light|motion|media|window|blind/.test(id))) fail(`asked for ${el.asked[0].entity_ids}`); if (!el.asked[0].no_attributes) fail("asked for more than states");
  el.setConfig({ ...el._c, show: ["windows"] }); await wait(15); tells(el, "16:00 window: Opened, still open");
});
todayIs("the same thing more than once is one row", "18:00", async (c) => {
  const rows = [["-20:00", "off"]]; for (const h of ["08", "09", "10", "11", "12"]) rows.push([`${h}:00`, "on"], [`${h}:01`, "off"]); rows.push(["17:15", "on"], ["17:40", "off"]);
  const el = await todayCard(c, {}, { "binary_sensor.front": [rows, DOOR], "person.bo": [[["-20:00", "home"], ["08:00", "not_home"], ["09:00", "home"], ["10:00", "not_home"], ["11:00", "home"]]] }, { hass: D24 });
  tells(el, "last 17:15 front: Opened 6 times, longest 25 min", "last 11:00 bo: Came home 2 times", "last 10:00 bo: Left 2 times");
  await el.change("binary_sensor.front", "on"); tells(el, "last 18:00 front: Opened 7 times, still open", "last 11:00 bo: Came home 2 times", "last 10:00 bo: Left 2 times"); if (el.asked.length !== 1) fail("asked again for a change it saw itself");
});
todayIs("several people, and left out when asked", "18:00", async (c) => {
  const log = { "person.ana": [[["-20:00", "home"], ["08:00", "not_home"]]], "person.bo": [[["-20:00", "not_home"], ["09:00", "home"]]], "person.guest": [[["-20:00", "not_home"], ["09:30", "home"]], {}, { labels: ["halcyon_hide"] }], "binary_sensor.front": [[["-20:00", "off"], ["12:00", "on"], ["12:01", "off"]], DOOR, { area_id: "hall" }], "binary_sensor.shed": [[["-20:00", "off"], ["12:30", "on"], ["12:31", "off"]], DOOR, { area_id: "shed" }] };
  const areas = { hall: { area_id: "hall", name: "Hall" }, shed: { area_id: "shed", name: "Shed" } }, make = (x) => todayCard(c, x, log, { hass: { ...D24, areas } });
  tells(await make({}), "12:30 shed: Opened", "12:00 front: Opened", "09:00 bo: Came home", "08:00 ana: Left");
  for (const x of [{ people: false }, { show: ["doors"] }]) { const el = await make(x); tells(el, "12:30 shed: Opened", "12:00 front: Opened"); if (el.asked[0].entity_ids.some((id) => id.startsWith("person"))) fail("asked for the people it leaves out"); }
  tells(await make({ areas: ["hall"] }), "12:00 front: Opened"); tells(await make({ areas: ["hall"], people: true }), "12:00 front: Opened", "09:00 bo: Came home", "08:00 ana: Left");
  tells(await make({ hide: ["person.ana", "binary_sensor.shed"] }), "12:00 front: Opened", "09:00 bo: Came home");
});
todayIs("unavailable in between is no event, and no time is made up", "18:00", async (c) => {
  const el = await todayCard(c, { max: 20 }, { "binary_sensor.a": [[["-20:00", "off"], ["10:00", "unavailable"], ["10:05", "on"], ["11:00", "off"]], DOOR], "binary_sensor.b": [[["-20:00", "off"], ["09:00", "on"], ["10:00", "unavailable"], ["10:05", "off"]], DOOR],
    "binary_sensor.c": [[["-20:00", "off"], ["09:00", "on"], ["10:00", "unavailable"], ["10:05", "on"], ["11:00", "off"]], DOOR], "binary_sensor.d": [[["-20:00", "off"], ["17:00", "on"], ["17:30", "unavailable"]], DOOR], "person.ana": [[["-20:00", "home"], ["10:00", "unknown"], ["10:05", "not_home"], ["12:00", "home"]]], "lock.x": [[["-20:00", "unlocked"], ["10:00", "unavailable"], ["10:05", "unlocked"]]] }, { hass: D24 });
  tells(el, "17:00 d: Opened", "12:00 ana: Came home", "09:00 b: Opened", "09:00 c: Open for 2 h");
});
todayIs("a restart in the middle of the day tells nothing", "18:00", async (c) => {
  // most come back through "unavailable"; one comes straight back, open now, and the lock too. Then a real change
  const log = { "binary_sensor.straight": [[["-20:00", "off"], ["12:00", "on"], ["15:00", "off"], ["15:30", "on"], ["15:31", "off"]], DOOR], "lock.straight": [[["-20:00", "locked"], ["12:01", "unlocked"]]] };
  for (let i = 0; i < 8; i++) log[`binary_sensor.d${i}`] = [[["-20:00", "off"], ["11:59", "unavailable"], ["12:00", i % 2 ? "on" : "off"]], DOOR];
  tells(await todayCard(c, {}, log, { hass: D24 }), "15:30 straight: Opened");
  // Home Assistant writes every state again when it restarts: a lock that comes back otherwise 2 seconds later, and a phone that
  // reports after 15, did nothing. The same two an hour later did, and so did a door 2 minutes after it said that it is shut
  const again = (s) => [["-20:00", s], ["10:00", s], ["14:00", s]];
  tells(await todayCard(c, {}, { "binary_sensor.a": [[...again("off"), ["14:02", "on"], ["14:03", "off"]], DOOR], "cover.g": [again("closed"), { device_class: "garage" }], "alarm_control_panel.h": [again("disarmed")], "lock.x": [[...again("locked"), ["14:00:02", "unlocked"], ["15:00", "locked"], ["15:05", "unlocked"]]],
    "person.ana": [[["-20:00", "home"], ["10:00", "home"], ["10:00:01", "not_home"], ["10:02", "home"], ["14:00", "home"], ["14:00:01", "not_home"], ["14:00:15", "home"], ["15:10", "not_home"]]] }, { hass: D24 }), "15:10 ana: Left", "15:05 x: Unlocked, still unlocked", "14:02 a: Opened");
  // one device that writes its state again and again is no restart
  tells(await todayCard(c, {}, { "binary_sensor.a": [[["-20:00", "off"], ["12:00", "off"], ["12:00:10", "on"], ["12:01", "off"]], DOOR], "lock.x": [[["-20:00", "locked"]]], "lock.y": [[["-20:00", "locked"]]] }, { hass: D24 }), "12:00 a: Opened");
  // as it happens: Home Assistant says it isn't running yet, everything comes back, and then it runs
  const el = await todayCard(c, {}, { "binary_sensor.a": [[["-20:00", "off"]], DOOR], "binary_sensor.b": [[["-20:00", "off"]], DOOR] }, { hass: D24 });
  await el.give({ config: { ...ha.hass.config, state: "STARTING" } }); el.put("binary_sensor.a", "on", Date.now()); await el.give(); await el.give({ config: { ...ha.hass.config, state: "RUNNING" } }); tells(el);
  c.to("18:05"); await el.change("binary_sensor.b", "on"); tells(el, "18:05 b: Opened, still open");
});
todayIs("midnight passes while the page is open", "23:50", async (c) => {
  const el = await todayCard(c, {}, { "binary_sensor.front": [[["-20:00", "off"], ["12:00", "on"], ["12:01", "off"]], DOOR] }, { hass: D24 }); tells(el, "12:00 front: Opened");
  for (let m = 51; m < 60; m++) { c.to(`23:${m}`); await el.give({ states: { ...ha.hass.states } }); }
  await el.change("binary_sensor.front", "on"); tells(el, "last 23:59 front: Opened 2 times, still open"); c.to("00:00", 1); await el.give(); tells(el); await el.change("binary_sensor.front", "off"); c.to("00:01", 1); await el.change("binary_sensor.front", "on"); tells(el, "00:01 front: Opened, still open");
  if (el.asked.length !== 1) fail(`asked ${el.asked.length} times`);
});
todayIs("hours looks back past midnight and says the day", "09:00", async (c) => {
  const el = await todayCard(c, { hours: 24 }, { "binary_sensor.front": [[["-08:00", "off"], ["-22:00", "on"], ["-22:01", "off"]], DOOR], "binary_sensor.back": [[["-05:00", "off"], ["-08:00", "on"], ["-08:01", "off"]], DOOR] }, { hass: D24 });
  const day = new Date(c.stamp("22:00", -1)).toLocaleDateString("en", { weekday: "short" }); tells(el, `${day} 22:00 front: Opened`); if (find(el, "h2").textContent !== "The last 24 hours") fail("wrong title");
});
todayIs("no history: it says so and tells what it sees itself", "18:00", async (c) => {
  const log = { "binary_sensor.front": [[["-20:00", "off"], ["12:00", "on"], ["12:01", "off"]], DOOR] }, el = await todayCard(c, {}, log, { hass: D24, fails: () => ({ code: "unknown_command" }) }); tells(el);
  if (!/keeps no history/.test(find(el, ".note").textContent)) fail("it doesn't say so"); await el.change("binary_sensor.front", "on"); tells(el, "18:00 front: Opened, still open"); c.to("18:10"); await el.give(); if (el.asked.length !== 1) fail("asked again");
  // no answer once: asked again a minute later, not at once
  const b = await todayCard(c, {}, log, { hass: D24, fails: (n) => (n === 1 ? { code: "timeout" } : null) }); await b.give(); if (b.asked.length !== 1) fail("asked again at once"); if (b.shadowRoot.querySelector(".note")) fail("says there is no history");
  c.to("18:11"); await b.give(); await wait(10); tells(b, "12:00 front: Opened"); if (b.asked.length !== 2) fail(`asked ${b.asked.length} times`);
  const x = await todayCard(c, {}, log, { hass: D24, excluded: ["binary_sensor.front"] }); tells(x); await x.change("binary_sensor.front", "on"); tells(x, "18:11 front: Opened, still open");
});
todayIs("another page for a while, or no connection: asks only for what it missed", "18:00", async (c) => {
  const log = { "binary_sensor.front": [[["-20:00", "off"], ["12:00", "on"], ["12:01", "off"]], DOOR] }, el = await todayCard(c, {}, log, { hass: D24 }); c.to("18:01"); await el.give(); el.remove();
  el.hist["binary_sensor.front"].push({ s: "on", lu: c.stamp("18:20") / 1000 }, { s: "off", lu: c.stamp("18:21") / 1000 }); c.to("18:30"); document.body.append(el); await el.give(); await wait(10);
  tells(el, "last 18:20 front: Opened 2 times"); if (el.asked.length !== 2 || Date.parse(el.asked[1].start_time) < c.stamp("18:00")) fail(`asked ${show(el.asked.map((q) => q.start_time))}`);
  await el.give({ connected: false }); el.hist["binary_sensor.front"].push({ s: "on", lu: c.stamp("18:31") / 1000 }, { s: "off", lu: c.stamp("18:32") / 1000 }); c.to("18:33"); await el.give(); await el.give({ connected: true }); await wait(10); tells(el, "last 18:31 front: Opened 3 times");
  // a second card on the page asks for nothing
  const b = document.createElement("halcyon-today-card"); b.setConfig({ type: "custom:halcyon-today-card" }); b.hass = ha.hass; document.body.append(b); await wait(10); tells(b, "last 18:31 front: Opened 3 times"); if (el.asked.length !== 3) fail("asked twice for the same");
});
todayIs("appliances that finish, and not those that pause", "18:00", async (c) => {
  const st = { device_class: "enum", options: ["ready", "run", "pause", "finished", "aborting"] }, end = [[["08:00", "x"]], { device_class: "timestamp" }], devices = { w: { id: "w", name: "Washer" }, d: { id: "d", name: "Dryer" }, p: { id: "p", name: "Pump" } };
  const el = await todayCard(c, {}, { "sensor.w": [[["-20:00", "ready"], ["10:00", "run"], ["10:30", "pause"], ["10:35", "run"], ["11:30", "finished"], ["11:40", "ready"], ["12:00", "run"], ["13:00", "aborting"], ["13:01", "ready"]], st, { device_id: "w" }], "sensor.w_end": [end[0], end[1], { device_id: "w" }],
    "binary_sensor.d": [[["-20:00", "off"], ["14:00", "on"], ["15:20", "off"], ["16:00", "on"], ["16:01", "off"]], { device_class: "running" }, { device_id: "d" }], "sensor.d_end": [end[0], end[1], { device_id: "d" }], "binary_sensor.p": [[["-20:00", "off"], ["14:00", "on"], ["15:00", "off"]], { device_class: "running" }, { device_id: "p" }] }, { hass: { ...D24, devices } });
  tells(el, "15:20 Dryer: Ran for 1 h 20 min", "11:30 Washer: Finished");
});
todayIs("the alarm: armed, triggered, and not armed again by itself", "18:00", async (c) => {
  const id = "alarm_control_panel.home", el = await todayCard(c, {}, { [id]: [[["-20:00", "armed_night"], ["07:00", "disarmed"], ["08:00", "armed_away"], ["09:00", "pending"], ["09:01", "triggered"], ["09:05", "armed_away"], ["10:00", "disarmed"], ["11:00", "armed_custom_bypass"]]] }, { hass: D24 });
  tells(el, "11:00 home: Armed", "last 10:00 home: Disarmed, 2 times", "09:01 home: Triggered", "08:00 home: Armed away"); c.to("18:01"); await el.change(id, "triggered"); if (find(el, ".it").className !== "it alert") fail("a triggered alarm doesn't stand out");
});
todayIs("devices that go offline and come back, by the Health card's rules", "18:00", async (c) => {
  const dev = (...names) => Object.fromEntries(names.map((n) => [n, { id: n, name: n, via_device_id: /^h/.test(n) && n !== "hub" ? "hub" : null }])), sw = (n, rows, more = {}) => ({ [`switch.${n}`]: [rows, {}, { device_id: n, ...more }] }), W = ["-20:00", "on"], G = "unavailable";
  const log = { ...sw("plug", [W, ["10:00", G], ["10:40", "on"]]), ...sw("short", [W, ["10:00", G], ["10:10", "on"]]), ...sw("still", [W, ["17:00", G]]), ...sw("fresh", [W, ["17:50", G]]), ...sw("part", [W, ["10:00", G], ["11:00", "on"]]), "sensor.part_b": [[["-20:00", "5"]], {}, { device_id: "part" }], ...sw("fine", [W]),
    "binary_sensor.leak": [[["-20:00", "off"], ["17:53", G]], { device_class: "moisture" }, { device_id: "leak" }], "light.lamp": [[W, ["10:00", G], ["12:00", "on"]], {}, { device_id: "lamp" }], ...sw("h1", [W, ["13:00", G], ["14:00", "on"]]), ...sw("h2", [W, ["13:01", G], ["14:01", "on"]]), ...sw("old", [["-10:00", G], ["09:00", "on"]]) };
  const el = await todayCard(c, { max: 20 }, log, { hass: { ...D24, devices: dev("plug", "short", "still", "fresh", "part", "fine", "leak", "lamp", "h1", "h2", "old", "hub") } }); await wait(15);
  tells(el, "17:53 leak: Went offline", "17:00 still: Went offline", "14:01 hub: All 2 devices are back", "10:40 plug: Offline for 40 min, then back", "09:00 old: Back online");
  if (el.asked.length > 2) fail(`asked ${el.asked.length} times`); if (el.asked[0].entity_ids.includes("sensor.part_b")) fail("asked for a reading when a switch tells the same"); if (!el.shadowRoot.querySelector("div.it")) fail("a hub has no pop-up, so it is no button");
});
todayIs("the rest behind a button, and the list with a way to Activity", "18:00", async (c) => {
  const log = {}; for (let i = 1; i < 9; i++) log[`binary_sensor.d${i}`] = [[["-20:00", "off"], [`0${i}:00`, "on"], [`0${i}:01`, "off"]], DOOR];
  const el = await todayCard(c, {}, log, { hass: { ...D24, panels: { logbook: {} } } }), n = told(el); if (n.length !== 6 || n[5] !== "And 3 more: ".trim()) fail(show(n));
  tap(el, "[data-act=list]"); await wait(30); const list = document.querySelector("halcyon-popup")?.shadowRoot.querySelector("halcyon-today-list") || fail("no list"); if (told(list).length !== 8) fail(`the list has ${told(list).length}`); if (el.asked.length !== 1) fail("the list asked again");
  let went = ""; const nav = history.pushState; history.pushState = (a, b, p) => { went = p; }; try { tap(list, "[data-act=log]"); if (went !== "/logbook") fail(`went to ${went}`); went = ""; tap(el, ".log"); if (went !== "/logbook") fail("the card's button goes nowhere"); } finally { history.pushState = nav; }
  if (ha.hass.calls.length) fail("a tap switched something"); await el.give({ panels: {} }); el._redraw(); if (el.shadowRoot.querySelector(".log")) fail("a way to a page this person doesn't have");
  document.documentElement.style.setProperty("--halcyon-simple", "none"); await el.give({ panels: { logbook: {} } }); el._redraw(); const seen = getComputedStyle(find(el, ".log")).display; document.documentElement.style.removeProperty("--halcyon-simple"); if (seen !== "none") fail("Activity in simple mode");
});
todayIs("for someone who isn't an administrator, and only what Home Assistant lets them read", "18:00", async (c) => {
  const el = await todayCard(c, {}, { "binary_sensor.front": [[["-20:00", "off"], ["12:00", "on"], ["12:01", "off"]], DOOR], "lock.x": [[["-20:00", "locked"], ["13:00", "unlocked"], ["13:01", "locked"]]] }, { hass: { ...D24, user: { is_admin: false } }, excluded: ["lock.x"] }); tells(el, "12:00 front: Opened");
});
todayIs("cheap in a home with thousands of entities", "18:00", async (c) => {
  const log = { "binary_sensor.front": [[["-20:00", "off"], ["12:00", "on"], ["12:01", "off"]], DOOR] }, devices = {}; for (let i = 0; i < 5000; i++) log[`sensor.s${i}`] = [[["08:00", "1"]], { state_class: "measurement" }, i < 3000 ? { device_id: `d${i % 300}` } : {}]; for (let i = 0; i < 300; i++) devices[`d${i}`] = { id: `d${i}`, name: `d${i}` };
  const el = await todayCard(c, {}, log, { hass: { ...D24, devices } }); if (el.asked[0].entity_ids.length > 310) fail(`asks for ${el.asked[0].entity_ids.length} entities`); const box = find(el, ".now"), ix = el._ix;
  let worked = 0; const rows = el._rows; el._rows = function (...a) { worked++; return rows.apply(this, a); }; const t = performance.now(); for (let i = 0; i < 200; i++) { el.put(`sensor.s${i}`, String(i + 2), Date.now()); el.hass = { ...ha.hass }; } const each = (performance.now() - t) / 200;
  if (worked || find(el, ".now") !== box || el._ix !== ix) fail(`worked it out ${worked} times for readings`); if (each > 16) fail(`${each.toFixed(1)} ms for each change`); tells(el, "12:00 front: Opened");
});
todayIs("quiet for screen readers, with a name for each button", "18:00", async (c) => {
  const el = await todayCard(c, {}, { "binary_sensor.front": [[["-20:00", "off"], ["12:00", "on"], ["12:01", "off"]], DOOR] }, { hass: { ...D24, panels: { logbook: {} } } }), r = el.shadowRoot; if (r.querySelector("[aria-live], [role=alert], [role=status]")) fail("it would read out every change");
  if (find(el, ".now").getAttribute("aria-label") !== "Today at home") fail("no name"); for (const b of r.querySelectorAll("button")) if (!(b.getAttribute("aria-label") || b.textContent).trim()) fail("a button without a name"); if (!r.querySelector("time[datetime]")) fail("a time without a date");
});
for (const strategy of ["halcyon", "halcyon-home"]) test(`Ready-made dashboard ${strategy}: Today at home only when you ask for it`, async () => {
  const make = async (c) => (await customElements.get(`ll-strategy-dashboard-${strategy}`).generate(c, home())).views[0].sections, has = (s) => show(s).includes("halcyon-today-card"); if (has(await make({}))) fail("it is there by itself");
  const s = await make({ today: true, right_now: true, hide: ["light.desk"] }); if (!same(s[0].cards.map((x) => x.type), ["custom:halcyon-right-now-card", "custom:halcyon-today-card"]) || !same(s[0].cards[1].hide, ["light.desk"])) fail(show(s[0])); if (!has(await make({ sections: [["today"]] }))) fail("the block does nothing");
});

// ---------- Health card: what counts as offline or low, in what order, and what someone already knows about
// devices: name -> { its registry entry, with is: [state, attributes, more] by entity }
const GONE = "unavailable";
function healthHome(devices, more = {}) {
  const things = {}, devs = {};
  for (const [name, { is, since = 30, ...reg }] of Object.entries(devices)) { devs[name] = { id: name, name, ...reg }; for (const [id, [state, attributes, x]] of Object.entries(is)) things[id] = [state, attributes, { since, device_id: name, ...x }]; }
  return [things, { devices: devs, ...more }];
}
function healthCard(config, devices, more) {
  const [things, extra] = healthHome(devices, more), first = nowCard({}, things, extra); first.remove();
  const el = document.createElement("halcyon-health-card"); el.setConfig({ type: "custom:halcyon-health-card", ...config }); el.hass = ha.hass; document.body.append(el);
  el.change = (id, state, since = 0) => { const h = ha.hass; ha.hass = Object.assign(h, { states: { ...h.states, [id]: { ...h.states[id], state, last_changed: ago(since) } } }); el.hass = { ...h }; };
  return el;
}
const lines = (el) => { const n = el._items(); return [...n.rows, ...n.known.map((r) => ({ ...r, what: `known, ${r.what}` }))].map((r) => `${r.label}: ${r.what}`.replace(/\u00a0/g, " ")); };
const healthIs = (el, ...want) => { if (!same(lines(el), want)) fail(`found ${show(lines(el))}, expected ${show(want)}`); };
const says = (el, text) => { const got = find(el, ".calm span, .it b").textContent; if (got !== text) fail(`says ${got}, expected ${text}`); };
const healthList = async (el) => { tap(el, "[data-act=list]"); await wait(30); return document.querySelector("halcyon-popup")?.shadowRoot.querySelector("halcyon-health-list") || fail("no list opened"); };
const SMOKE = { device_class: "smoke" }, LEAK = { device_class: "moisture" }, CELL = { device_class: "battery" }, DIAG = { entity_category: "diagnostic" };
const plug = (name, state = GONE, more = {}) => ({ [name]: { is: { [`switch.${name}`]: [state] }, ...more } }), leaky = (name, state = GONE, more = {}) => ({ [name]: { is: { [`binary_sensor.${name}`]: [state, LEAK] }, ...more } });

test("Health card: one calm line when everything works, and no button", () => {
  for (const d of [{}, plug("a", "on")]) { const el = healthCard({}, d); healthIs(el); says(el, "Everything is working"); if (el.shadowRoot.querySelector("button")) fail("a button with nothing behind it"); }
});
test("Health card: a device is offline when all it is for is unavailable, and unknown isn't offline", () => {
  const D = (...s) => ({ a: { is: Object.fromEntries(s.map((x, i) => [`sensor.a${i}`, x])) } });
  healthIs(healthCard({}, D([GONE], [GONE])), "a: Offline for 30 min"); healthIs(healthCard({}, D([GONE], ["5"]))); healthIs(healthCard({}, D([GONE], ["unknown"]))); healthIs(healthCard({}, D(["unknown"])));
  healthIs(healthCard({}, D([GONE], ["5", {}, DIAG]))  , "a: Offline for 30 min"); healthIs(healthCard({}, D([GONE, {}, DIAG]))); // a setting or a diagnostic says nothing either way
  healthIs(healthCard({}, D([GONE], ["5", {}, { platform: "utility_meter" }])), "a: Offline for 30 min"); // a helper keeps its last value
  const el = healthCard({}, { ...plug("a"), ...plug("b") }); says(el, "2 things need a look"); says(healthCard({}, plug("a")), "1 thing needs a look");
});
test("Health card: it waits 15 minutes, or offline_after, and never more than 5 for smoke and leaks", () => {
  const P = (since) => plug("a", GONE, { since }), L = (since) => leaky("a", GONE, { since });
  healthIs(healthCard({}, P(14))); healthIs(healthCard({}, P(16)), "a: Offline for 16 min"); healthIs(healthCard({ offline_after: 60 }, P(59))); healthIs(healthCard({ offline_after: 0 }, P(0)), "a: Offline");
  healthIs(healthCard({}, L(4))); healthIs(healthCard({ offline_after: 60 }, L(6)), "a: Offline for 6 min"); healthIs(healthCard({ offline_after: 2 }, L(3)), "a: Offline for 3 min");
  const el = healthCard({}, { a: { is: { "switch.a": [GONE, {}, { since: 300 }], "sensor.a": [GONE, {}, { since: 3 }] } } }); healthIs(el); // offline since the last of it went
});
test("Health card: what was offline when Home Assistant started has been for at least that long", () => {
  const rest = Object.fromEntries([...Array(12)].map((x, i) => [`r${i}`, { since: 40, is: { [`sensor.r${i}`]: ["1"] } }]));
  healthIs(healthCard({}, { ...rest, ...plug("old", GONE, { since: 39 }), ...plug("new", GONE, { since: 20 }) }), "new: Offline for 20 min", "old: Offline for at least 39 min");
  healthIs(healthCard({}, Object.fromEntries(Object.entries({ ...rest, ...plug("old", GONE) }).map(([k, d]) => [k, { ...d, since: 6 }])))); // just started: quiet
});
test("Health card: a whole hub is one line, by its integration or by the device the others go through", () => {
  const E = { config_entries: ["e1"], primary_config_entry: "e1" }, V = { ...E, via_device_id: "Bridge" }, many = (n, state, more) => Object.assign({}, ...Array.from({ length: n }, (x, i) => plug(`p${i}`, state, more)));
  healthIs(healthCard({}, many(8, GONE, E)), "Demo: All 8 devices offline for 30 min");
  healthIs(healthCard({}, { ...many(3, GONE, E), ...plug("ok", "on", E) }), "p0: Offline for 30 min", "p1: Offline for 30 min", "p2: Offline for 30 min");
  healthIs(healthCard({}, { ...many(3, GONE, V), ...plug("ok", "on", E), Bridge: { ...E, is: { "sensor.bridge": [GONE] } } }), "Bridge: All 3 devices offline for 30 min"); // and the bridge itself isn't a second line
  healthIs(healthCard({}, { ...many(3, GONE, { ...E, since: 5 }), ...plug("old", GONE, { ...E, since: 9000 }) }), "old: Offline for 6 days"); // the hub itself only just went
  healthIs(healthCard({}, { ...many(3, GONE, E), ...leaky("leak", GONE, E), ...plug("z", GONE) }), "Demo: All 4 devices offline for 30 min", "z: Offline for 30 min");
});
test("Health card: safety: false leaves a smoke or leak sensor to the Right now card beside it, and still doesn't say that all is well", async () => {
  const E = { config_entries: ["e1"], primary_config_entry: "e1" }, c = { safety: false }, now = (el) => { const x = document.createElement("halcyon-right-now-card"); x.setConfig({ type: "custom:halcyon-right-now-card", show: ["safety"] }); x.hass = ha.hass; el.after(x); return nowRows(x); };
  let el = healthCard(c, leaky("leak", GONE)); says(el, "Everything else is working"); if (/leak/.test(el.shadowRoot.querySelector(".now").textContent)) fail("the sensor is on the card"); if (now(el).length !== 1) fail("the Right now card doesn't have it");
  if (!/leak/.test((await healthList(el)).shadowRoot.textContent)) fail("the list doesn't have it");
  el = healthCard(c, { ...leaky("leak", GONE), ...plug("a") }); says(el, "1 thing needs a look"); if (/leak/.test(el.shadowRoot.querySelector(".now").textContent)) fail("it names the sensor");
  el = healthCard(c, { ...leaky("leak", GONE, E), ...plug("a", GONE, E), ...plug("b", GONE, E) }); says(el, "Everything else is working"); if (now(el).length !== 1) fail("the hub isn't on the Right now card");
  says(healthCard({}, leaky("leak", GONE)), "1 thing needs a look"); says(healthCard(c, plug("a", "on")), "Everything is working");
});
test("Health card: half a phone wide it still says all of it", () => {
  for (const d of [{ ...plug("a"), ...plug("b") }, leaky("leak", GONE)]) { const el = healthCard({ safety: false }, d); el.style.cssText = "display:block; width:170px"; const b = find(el, ".it b"); if (b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1) fail(`${b.textContent} is cut off`); el.style.width = "360px"; if (getComputedStyle(find(el, ".go")).display === "none") fail("no arrow where there is room"); }
});
test("Health card: smoke and leak sensors first, then locks and alarms, then the rest, and batteries last", () => {
  healthIs(healthCard({}, { ...plug("a"), low: { is: { "sensor.low": ["on"], "sensor.low_b": ["5", CELL, DIAG] } }, lock: { is: { "lock.x": [GONE] } }, ...leaky("z"), alarm: { is: { "alarm_control_panel.x": [GONE] } }, smokelow: { is: { "binary_sensor.s": ["off", SMOKE], "sensor.s_b": ["9", CELL, DIAG] } } }),
    "z: Offline for 30 min", "alarm: Offline for 30 min", "lock: Offline for 30 min", "a: Offline for 30 min", "smokelow: Battery at 9%", "low: Battery at 5%");
});
test("Health card: lamps and players that are offline stay quiet, unless you include them or a whole hub of lamps is gone", () => {
  const D = { lamp: { is: { "light.l": [GONE], "sensor.l_power": [GONE] } }, tv: { is: { "media_player.t": [GONE], "remote.t": [GONE] } } };
  healthIs(healthCard({}, D)); healthIs(healthCard({ include: ["lights"] }, D), "lamp: Offline for 30 min"); healthIs(healthCard({ include: ["lights", "media"] }, D), "lamp: Offline for 30 min", "tv: Offline for 30 min");
  healthIs(healthCard({}, { cam: { is: { "light.spot": [GONE], "camera.c": [GONE] } } }), "cam: Offline for 30 min");
  const lamps = (n) => Object.fromEntries(Array.from({ length: n }, (x, i) => [`l${i}`, { config_entries: ["hue"], is: { [`light.l${i}`]: [GONE] } }]));
  healthIs(healthCard({}, lamps(4))); healthIs(healthCard({}, lamps(5)), "Demo: All 5 devices offline for 30 min");
});
test("Health card: low batteries, but not of phones, vacuums, cars or what is charging", () => {
  const B = (level, more = {}, attributes = CELL) => ({ a: { is: { "sensor.a": ["1"], "sensor.a_b": [level, attributes, DIAG], ...more } } });
  healthIs(healthCard({}, B("15")), "a: Battery at 15%"); healthIs(healthCard({}, B("16"))); healthIs(healthCard({ battery_below: 30 }, B("29")), "a: Battery at 29%"); healthIs(healthCard({ battery_below: 0 }, B("0"))); healthIs(healthCard({}, B("unknown")));
  healthIs(healthCard({}, { a: { is: { "binary_sensor.a_b": ["on", CELL] } }, b: { is: { "binary_sensor.b_b": ["off", CELL] } } }), "a: Battery low");
  healthIs(healthCard({}, B("5", { "vacuum.v": ["docked"] }))); healthIs(healthCard({}, B("5", { "device_tracker.car": ["home", { source_type: "gps" }] }))); healthIs(healthCard({}, B("5", { "device_tracker.wifi": ["home", { source_type: "router" }] })), "a: Battery at 5%");
  healthIs(healthCard({}, { phone: { is: { "sensor.phone_b": ["5", CELL, { platform: "mobile_app" }] } } }));
  for (const [state, ...want] of [["on"], ["off", "a: Battery at 5%"]]) healthIs(healthCard({}, B("5", { "binary_sensor.a_c": [state, { device_class: "battery_charging" }, DIAG] })), ...want);
  healthIs(healthCard({}, { a: { is: { "sensor.a": [GONE], "sensor.a_b": ["3", CELL, DIAG] } } }), "a: Offline for 30 min"); // one device, one line
  healthIs(healthCard({}, { a: { is: { "sensor.x": ["12", CELL, DIAG], "sensor.y": ["4", CELL, DIAG] } } }), "a: Battery at 4%");
});
test("Health card: areas, hide, hide_devices, the halcyon-hide label, hidden entities and services", () => {
  const areas = { k: { area_id: "k", name: "Kitchen", labels: [] }, h: { area_id: "h", name: "Hall", labels: ["halcyon-hide"] } };
  const D = { ...plug("a", GONE, { area_id: "k" }), ...plug("b"), ...plug("c", GONE, { area_id: "h" }), ...plug("d", GONE, { labels: ["halcyon_hide"] }), ...plug("cloud", GONE, { entry_type: "service" }), hid: { is: { "switch.hid": [GONE, {}, { hidden: true }] } } };
  healthIs(healthCard({}, D, { areas }), "a: Offline for 30 min", "b: Offline for 30 min"); healthIs(healthCard({ areas: ["Kitchen"] }, D, { areas }), "a: Offline for 30 min");
  healthIs(healthCard({ hide: ["switch.a"] }, D, { areas }), "b: Offline for 30 min"); healthIs(healthCard({ hide_devices: ["b"] }, D, { areas }), "a: Offline for 30 min");
});
test("Health card: a smoke sensor without a device counts, a helper doesn't", () => {
  const el = nowCard({}, { "binary_sensor.s": [GONE, SMOKE], "binary_sensor.g": [GONE, SMOKE, { platform: "group" }], "sensor.x": [GONE] }); const c = document.createElement("halcyon-health-card"); c.setConfig({ type: "custom:halcyon-health-card" }); c.hass = ha.hass; el.after(c);
  healthIs(c, "s: Offline for 30 min");
});
// Home Assistant's side: what is known, told to the cards again on each change
const knowing = (known = {}) => { const got = [], sent = []; return { sent, tell: (k) => { known = k; got.forEach((f) => f({ known })); }, more: { connection: { subscribeMessage: (f, m) => { if (m.type === "halcyon/health/known") { got.push(f); queueMicrotask(() => f({ known })); } return Promise.resolve(() => {}); } }, callWS: (m) => { sent.push(m); return Promise.resolve(); } } }; };
test("Health card: closing the list goes back to the card, also when it changed meanwhile", async () => {
  const K = knowing(), el = healthCard({}, { ...plug("a"), ...plug("b") }, K.more); await wait(10);
  const list = await healthList(el); K.tell({ "offline:a": { at: new Date().toISOString() } }); await wait(20); says(el, "1 thing needs a look");
  list.getRootNode().querySelector("dialog").close(); await wait(60);
  if (el.shadowRoot.activeElement?.dataset.act !== "list") fail(`the focus is on ${document.activeElement?.localName}`);
});
test("Health card: 'I know about this' moves a line down and out of the count, and can be undone", async () => {
  const K = knowing(), el = healthCard({}, { ...plug("a"), ...plug("b") }, K.more); await wait(10); says(el, "2 things need a look");
  const list = await healthList(el); tap(list, '[data-act=know][data-key="offline:a"]');
  const sent = K.sent.filter((m) => m.type.startsWith("halcyon/health")); if (!same(sent, [{ type: "halcyon/health/know", key: "offline:a", entities: ["switch.a"], limit: 15 }])) fail(show(sent));
  K.tell({ "offline:a": { at: ago(0) } }); says(el, "1 thing needs a look"); healthIs(el, "b: Offline for 30 min", "a: known, Offline for 30 min");
  if (find(list, "h3").textContent !== "You know about these") fail("no heading of its own"); tap(list, '[data-act=forget][data-key="offline:a"]'); if (K.sent.at(-1).type !== "halcyon/health/forget") fail(show(K.sent.at(-1)));
  K.tell({ "offline:a": { at: ago(0) }, "offline:b": { at: ago(0) } }); says(el, "Everything else is working"); K.tell({}); says(el, "2 things need a look"); called();
});
test("Health card: known, then fixed, then broken again counts again", async () => {
  const K = knowing({ "offline:a": { at: ago(20) } }), el = healthCard({ offline_after: 0 }, plug("a"), K.more); await wait(10); healthIs(el, "a: known, Offline for 30 min");
  el.change("switch.a", "on"); healthIs(el); el.change("switch.a", GONE); healthIs(el, "a: Offline"); // also when Home Assistant hasn't forgotten it yet
});
test("Health card: known stays known through a restart of Home Assistant", async () => {
  const K = knowing({ "offline:a": { at: ago(500) } }), rest = Object.fromEntries([...Array(12)].map((x, i) => [`r${i}`, { since: 40, is: { [`sensor.r${i}`]: ["1"] } }]));
  const el = healthCard({}, { ...rest, ...plug("a", GONE, { since: 39 }) }, K.more); await wait(10); healthIs(el, "a: known, Offline for at least 39 min");
});
// The phone alerts have the same rules in health_rules.py: tests/test_health_rules.py tests those with the same homes
test("Health card: finds the same offline safety sensors and locks as the phone alerts", async () => {
  const { cases } = await (await fetch("/tests/health_cases.json")).json(), bad = [], safe = (h, id) => id.startsWith("lock.") || (id.startsWith("binary_sensor.") && ["smoke", "gas", "carbon_monoxide", "moisture"].includes(h.states[id].attributes.device_class));
  for (const { name, devices = {}, loose = {}, areas = {}, wait: after, known = {}, fill = 0, fill_since, expect } of cases) {
    const K = knowing(Object.fromEntries(Object.entries(known).map(([k, min]) => [k, { at: ago(min) }]))), rest = Object.fromEntries([...Array(fill)].map((x, i) => [`fill${i}`, { since: fill_since, is: { [`sensor.fill${i}`]: ["1"] } }]));
    const [things, more] = healthHome({ ...rest, ...devices }, { ...K.more, areas: Object.fromEntries(Object.entries(areas).map(([id, a]) => [id, { area_id: id, name: id, ...a }])) }); nowCard({}, { ...things, ...loose }, more).remove();
    const el = document.createElement("halcyon-health-card"); el.setConfig({ type: "custom:halcyon-health-card", battery_below: 0, ...(after ? { offline_after: after } : {}) }); el.hass = ha.hass; document.body.append(el); await wait(5);
    const n = el._items(), got = Object.fromEntries([...n.rows, ...n.known].filter((r) => n.entities.get(r.key).some((id) => safe(ha.hass, id))).map((r) => [r.key, n.known.includes(r)]).sort());
    if (!same(got, Object.fromEntries(Object.entries(expect).sort()))) bad.push(`${name}: ${show(got)}`);
  }
  if (cases.length < 25 || bad.length) fail(bad.join("\n") || "too few homes");
});
test("Health card: works without 'I know about this' when the integration is older, and when it can't be saved it says so", async () => {
  const old = { connection: { subscribeMessage: () => Promise.reject({ code: "unknown_command" }) } }, el = healthCard({}, plug("a"), old); await wait(10); let list = await healthList(el);
  healthIs(list, "a: Offline for 30 min"); if (list.shadowRoot.querySelector("[data-act=know]")) fail("offers what can't be saved");
  const K = knowing(); K.more.callWS = () => Promise.reject(new Error("no")); const el2 = healthCard({}, plug("a"), K.more); await wait(10); list = await healthList(el2); tap(list, "[data-act=know]"); await wait(10); reads(list, "[role=alert]", "Couldn't save that. Check the connection and try again.");
});
test("Health card: the device's page, Repairs and the battery page only for administrators, and only when they are there", async () => {
  const more = (is_admin, there = true) => ({ ...knowing().more, user: { id: "x", is_admin }, panels: there ? { maintenance: {} } : {}, config: { components: there ? ["repairs"] : [] } }), D = { ...plug("a"), ...plug("p1", GONE, { config_entries: ["e"] }), ...plug("p2", GONE, { config_entries: ["e"] }) };
  const paths = async (m) => { const el = healthCard({}, D, m); await wait(10); const l = await healthList(el); return [...l.shadowRoot.querySelectorAll("[data-path]")].map((b) => b.dataset.path); };
  const own = ["/config/integrations/integration/demo", "/config/devices/device/a"];
  if (!same(await paths(more(true)), [...own, "/config/repairs", "/maintenance"])) fail(show(await paths(more(true)))); if (!same(await paths(more(true, false)), own)) fail("links to a page that isn't there");
  const el = healthCard({}, D, more(false)); await wait(10); const l = await healthList(el); if (l.shadowRoot.querySelector(".do")) fail("someone who isn't an administrator can change or open settings");
});
test("Health card: simple mode has no way into settings and nothing to change", async () => {
  const K = knowing(), el = healthCard({}, plug("a"), K.more); await wait(10); const l = await healthList(el); if (getComputedStyle(find(l, ".do")).display !== "flex") fail("no buttons to begin with");
  document.documentElement.style.setProperty("--halcyon-simple", "none"); const now = getComputedStyle(find(l, ".do")).display; document.documentElement.style.removeProperty("--halcyon-simple"); if (now !== "none") fail(`the buttons are ${now}`);
});
test("Health card: no tap switches a device", async () => {
  const el = healthCard({ include: ["lights"] }, { ...plug("a"), ...leaky("b"), lock: { is: { "lock.x": [GONE] } }, l: { is: { "light.l": [GONE] } } }), n = (await healthList(el)).shadowRoot.querySelectorAll("[data-act=more]").length; if (n !== 4) fail(`${n} lines`);
  for (let i = 0; i < n; i++) { document.querySelectorAll("halcyon-popup").forEach((x) => x.remove()); const l = await healthList(el); l.shadowRoot.querySelectorAll("[data-act=more]")[i].click(); } called();
});
test("Health card: draws only when what it shows changes, and never sorts the home again for it", () => {
  const el = healthCard({}, { ...plug("a"), ...plug("b", "on") }), box = find(el, ".now"); let looked = 0; const line = el._line; el._line = function (...a) { looked++; return line.apply(this, a); };
  el.change("switch.b", "off"); if (find(el, ".now") !== box) fail("drawn again for a device that works"); if (looked > 1) fail("worked out more than what is wrong");
  el.change("switch.a", "on"); says(el, "Everything is working");
  // thousands of entities: a change anywhere costs next to nothing
  const big = Object.assign({}, ...Array.from({ length: 1000 }, (x, i) => ({ [`d${i}`]: { is: { [`sensor.d${i}`]: ["1"], [`switch.d${i}`]: ["on"], [`sensor.b${i}`]: ["80", CELL, DIAG] } } }))), c = healthCard({}, big);
  const t = performance.now(); for (let i = 0; i < 50; i++) c.change("switch.d1", i % 2 ? "on" : "off"); const each = (performance.now() - t) / 50; if (each > 20) fail(`${each.toFixed(1)} ms for each change`);
});
test("Health card: quiet for screen readers, with a name for each button", async () => {
  const K = knowing({ "offline:b": { at: ago(0) } }), el = healthCard({}, { ...plug("a"), ...plug("b") }, K.more); await wait(10); if (find(el, ".now").getAttribute("aria-label") !== "Health check") fail("the card has no name");
  const l = await healthList(el); for (const r of [el.shadowRoot, l.shadowRoot]) { if (r.querySelector("[aria-live], [role=alert], [role=status]")) fail("it would read out every change"); for (const b of r.querySelectorAll("button")) if (!(b.getAttribute("aria-label") || b.textContent).trim()) fail("a button without a name"); }
  const names = [...l.shadowRoot.querySelectorAll("[data-key]")].map((b) => b.getAttribute("aria-label")); if (!same(names, ["I know about this: a", "Count it again: b"])) fail(show(names));
});
// ---------- Health card: Home Assistant's automatic backup and its repairs
// the backup sensors as Home Assistant has them: on a service, told apart by their translation key and not by their name
const BK = (ok, tried, state = "idle") => ({ bk: { entry_type: "service", is: { "sensor.ok": [ok, {}, { platform: "backup", translation_key: "last_successful_automatic_backup" }],
  "sensor.tried": [tried, {}, { platform: "backup", translation_key: "last_attempted_automatic_backup" }], "sensor.state": [state, {}, { platform: "backup", translation_key: "backup_manager_state" }] } } });
const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
test("Health card: an automatic backup that failed or is old is one line, and one that was never tried is none", () => {
  healthIs(healthCard({}, BK("unknown", "unknown"))); healthIs(healthCard({}, BK(day(1), day(1.01)))); healthIs(healthCard({}, BK(day(3), day(0), "create_backup"))); // never set up, fine, running now
  healthIs(healthCard({}, BK(day(3), day(1))), "Automatic backup: It failed. The last good one was 3 days ago"); healthIs(healthCard({}, BK("unknown", day(1))), "Automatic backup: The last one failed");
  healthIs(healthCard({}, BK(day(9), day(9.01))), "Automatic backup: The last one was 9 days ago"); healthIs(healthCard({ backup_after: 14 }, BK(day(9), day(9.01)))); healthIs(healthCard({ backup_after: 2 }, BK(day(3), day(3.01))), "Automatic backup: The last one was 3 days ago");
  healthIs(healthCard({ backup_after: 0 }, BK(day(3), day(1)))); healthIs(healthCard({ hide: ["sensor.ok"] }, BK(day(3), day(1))));
  healthIs(healthCard({ areas: ["r"] }, BK(day(3), day(1)), { areas: { r: { area_id: "r", name: "Room", labels: [] } } })); // a card for some rooms
  healthIs(healthCard({}, { ...BK(day(3), day(1)), ...leaky("a"), ...plug("b") }), "a: Offline for 30 min", "Automatic backup: It failed. The last good one was 3 days ago", "b: Offline for 30 min");
});
test("Health card: the backup's line opens Backups, and 'I know about this' is kept like the others", async () => {
  const K = knowing(), el = healthCard({}, BK(day(3), day(1)), K.more); await wait(10); says(el, "1 thing needs a look");
  const list = await healthList(el), go = find(list, ".pr [data-act=go]"); if (go.dataset.path !== "/config/backup" || go.textContent.trim() !== "Backups") fail(`${go.dataset.path} ${go.textContent}`);
  if (list.shadowRoot.querySelector(".pr [data-act=more]")) fail("a line with no device opens a pop-up");
  tap(list, '[data-act=know][data-key="backup:auto"]'); const sent = K.sent.filter((m) => m.type.startsWith("halcyon/health"));
  if (!same(sent, [{ type: "halcyon/health/know", key: "backup:auto", entities: ["sensor.ok"], limit: 15 }])) fail(show(sent));
  K.tell({ "backup:auto": { at: ago(0) } }); says(el, "Everything else is working"); healthIs(el, "Automatic backup: known, It failed. The last good one was 3 days ago");
  el.change("sensor.tried", day(0)); healthIs(el, "Automatic backup: known, It failed. The last good one was 3 days ago"); // a second failed night is the same problem
  K.tell({}); el.change("sensor.ok", day(0)); healthIs(el);
});
// a home with repairs: what Home Assistant answers, and its word that the list changed
const fixes = (issues, more = {}) => { const sent = [], heard = []; return { sent, set: (l) => { issues = l; heard.forEach((f) => f()); }, more: { config: { ...home().config, components: ["repairs"] }, ...more,
  localize: (k) => ({ "component.zha.issues.wrong_firmware.title": "Wrong firmware", "component.my_thing.title": "My thing" })[k] || "",
  callWS: (m) => { sent.push(m); return m.type === "repairs/ignore_issue" && more.fails ? Promise.reject(new Error("no")) : Promise.resolve(m.type === "repairs/list_issues" ? { issues } : null); },
  connection: { subscribeMessage: () => Promise.resolve(() => {}), subscribeEvents: (f, type) => { if (type === "repairs_issue_registry_updated") heard.push(f); return Promise.resolve(() => {}); }, addEventListener() {}, removeEventListener() {} } } }; };
const ISSUE = (id, more) => ({ domain: "zha", issue_id: id, translation_key: id, severity: "error", ignored: false, ...more });
test("Health card: Home Assistant's repairs are lines of their own, with its own titles, and what was ignored there is left out", async () => {
  const F = fixes([ISSUE("wrong_firmware"), ISSUE("old", { ignored: true }), ISSUE("slow", { domain: "my_thing", severity: "warning" }), ISSUE("fire", { domain: "hub", severity: "critical" }), { nonsense: 1 }, null]);
  const el = healthCard({}, plug("a"), F.more); await wait(20);
  healthIs(el, "Hub: Home Assistant says this needs fixing now", "a: Offline for 30 min", "Wrong firmware: Home Assistant found this to fix", "My thing: Home Assistant found this to fix"); says(el, "4 things need a look");
  const h = ha.hass; ha.hass = { ...h, localize: (k) => (k === "component.hub.issues.fire.title" ? "Fire in the hub" : h.localize(k)) }; el.hass = ha.hass; // its title comes a moment later, with Home Assistant's words
  if (lines(el)[0] !== "Fire in the hub: Home Assistant says this needs fixing now") fail(`the title didn't follow: ${lines(el)[0]}`);
  F.set([ISSUE("wrong_firmware")]); await wait(520); healthIs(el, "a: Offline for 30 min", "Wrong firmware: Home Assistant found this to fix"); // told by Home Assistant, not asked again and again
  if (F.sent.filter((m) => m.type === "repairs/list_issues").length !== 2) fail(`asked ${F.sent.length} times`);
});
test("Health card: no repairs when turned off, for some rooms, or without Home Assistant's repairs", async () => {
  const room = { areas: { r: { area_id: "r", name: "Room", labels: [] } } };
  for (const [c, more] of [[{ repairs: false }, {}], [{ areas: ["r"] }, room], [{}, { config: { ...home().config, components: [] } }]]) { const F = fixes([ISSUE("wrong_firmware")], more), el = healthCard(c, {}, F.more); await wait(20); healthIs(el); if (F.sent.some((m) => m.type.startsWith("repairs/"))) fail(`asked with ${show(c)}`); }
  const F = fixes([ISSUE("wrong_firmware")], { callWS: () => Promise.reject(new Error("no")) }); F.more.callWS = () => Promise.reject(new Error("no")); const el = healthCard({}, plug("a"), F.more); await wait(20); healthIs(el, "a: Offline for 30 min"); // it can't be asked: the rest still works
});
test("Health card: 'I know about this' on a repair is Home Assistant's own Ignore, for administrators only", async () => {
  const F = fixes([ISSUE("wrong_firmware")]), el = healthCard({}, {}, F.more); await wait(20); says(el, "1 thing needs a look");
  const list = await healthList(el), go = find(list, ".pr [data-act=go]"); if (go.dataset.path !== "/config/repairs" || go.textContent.trim() !== "Repairs") fail(`${go.dataset.path} ${go.textContent}`);
  if (find(list, "[data-key]").getAttribute("aria-label") !== "I know about this: Wrong firmware") fail(find(list, "[data-key]").getAttribute("aria-label"));
  tap(list, '[data-act=know][data-key="repair:zha:wrong_firmware"]'); await wait(10);
  if (!same(F.sent.at(-2), { type: "repairs/ignore_issue", domain: "zha", issue_id: "wrong_firmware", ignore: true }) || F.sent.at(-1).type !== "repairs/list_issues") fail(show(F.sent.slice(-2)));
  if (F.sent.some((m) => m.type.startsWith("halcyon/health/know"))) fail("it went to Halcyon's own list");
  const B = fixes([ISSUE("wrong_firmware")], { fails: true }), bel = healthCard({}, {}, B.more); await wait(20); const bl = await healthList(bel); tap(bl, "[data-act=know]"); await wait(10); if (!find(bl, ".bad")) fail("no word that it failed");
  const G = fixes([ISSUE("wrong_firmware")], { user: { id: "kid", name: "Kid", is_admin: false } }), gel = healthCard({}, {}, G.more); await wait(20); says(gel, "1 thing needs a look");
  if ((await healthList(gel)).shadowRoot.querySelector(".do")) fail("buttons for someone who can't open the settings");
});
test("Right now card: an offline smoke or leak sensor needs a look, once, with the Health card's wait", async () => {
  const D = (more) => { const [things, extra] = healthHome(more); return nowCard({}, things, extra); }, bad = "Offline: it can't warn you";
  nowIs(D(leaky("a")), `a: ${bad}`); calm(D(leaky("a", GONE, { since: 4 }))); calm(D(plug("a"))); calm(D(leaky("a", "off")));
  nowIs(D({ both: { is: { "binary_sensor.s": [GONE, SMOKE], "binary_sensor.c": [GONE, { device_class: "carbon_monoxide" }] } } }), `both: ${bad}`);
  nowIs(D({ ...leaky("wet", "on"), ...leaky("gone") }), "wet: Water leak", `gone: ${bad}`);
  const E = { config_entries: ["e"] }, el = D({ ...leaky("l1", GONE, E), ...leaky("l2", GONE, E), ...plug("p", GONE, E) }); nowIs(el, "Demo: 2 of its sensors can't warn you"); nowIs(await nowList(el, "offline"), `l1: ${bad}`, `l2: ${bad}`);
  const [things, extra] = healthHome({ ...leaky("a", GONE, { area_id: "k" }) }, { areas: { k: { area_id: "k", name: "Kitchen", labels: [] }, h: { area_id: "h", name: "Hall", labels: [] } } });
  calm(nowCard({ areas: ["Hall"] }, things, extra)); nowIs(nowCard({ areas: ["Kitchen"] }, things, extra), `a: ${bad}`); calm(nowCard({ show: ["doors"] }, things, extra)); calm(nowCard({ hide: ["binary_sensor.a"] }, things, extra));
  const K = knowing({ "offline:a": { at: ago(0) } }), known = nowCard({}, things, { ...extra, ...K.more }); await wait(10); calm(known); K.tell({}); nowIs(known, `a: ${bad}`);
});
for (const strategy of ["halcyon", "halcyon-home"]) test(`Ready-made dashboard ${strategy}: Health only when you ask for it, under Right now`, async () => {
  const make = async (c) => (await customElements.get(`ll-strategy-dashboard-${strategy}`).generate(c, home())).views[0].sections, types = (s) => s[0].cards.map((c) => c.type);
  if (show(await make({})).includes("halcyon-health-card")) fail("it is there by itself"); const s = await make({ health: true, hide: ["light.desk"] });
  if (!same(types(s), ["custom:halcyon-health-card"]) || !same(s[0].cards[0].hide, ["light.desk"])) fail(show(s[0])); if (!same(types(await make({ health: true, right_now: true })), ["custom:halcyon-right-now-card", "custom:halcyon-health-card"])) fail("not one after the other");
  if (!show(await make({ sections: [["health"]] })).includes("halcyon-health-card")) fail("the block does nothing");
  if (window.__halcyonArrange.blocks({ type: `custom:${strategy}`, health: true }, home())[0].name !== "Health check") fail("Arrange my home has no name for it");
});

// ---------- Canvas card: rows of rooms, switches, solid sliders, pictures cut to a shape, callouts, a player and a switcher
const key = (el, k) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, composed: true, cancelable: true }));
for (const [id, service, state] of [["light.desk", "light.toggle", "true"], ["light.hall", "light.toggle", "false"], ["lock.front_door", "lock.unlock", "false"], ["climate.living_room", "climate.turn_off", "true"]])
  test(`Canvas card: a switch for ${id} calls ${service}`, () => {
    const p = find(canvas([{ type: "switch", entity: id }]), ".k-switch"); if (p.getAttribute("role") !== "switch" || p.getAttribute("aria-checked") !== state) fail(`says ${p.getAttribute("role")} ${p.getAttribute("aria-checked")}`);
    p.click(); called([service, on(id)]);
  });
test("Canvas card: a switch with another action is a button, not a switch", () => { const p = find(canvas([{ type: "switch", entity: "light.desk", tap_action: { action: "more-info" } }]), ".k-switch"); if (p.getAttribute("role") !== "button") fail("it says switch"); p.click(); called(); });
test("Canvas card: Enter and Space tap a piece, once", () => {
  for (const k of ["Enter", " "]) { key(find(canvas([{ type: "switch", entity: "light.desk" }]), ".k-switch"), k); called(["light.toggle", on("light.desk")]); }
  key(find(canvas([{ type: "button", entity: "light.desk" }]), ".k-button"), "a"); called();
});
test("Canvas card: a solid slider sets the light, and its fill and value follow the handle", () => {
  const el = canvas([{ type: "slider", entity: "light.desk", look: "solid" }]), s = find(el, "input[type=range]"), box = find(el, ".sl.solid");
  if (!s.getAttribute("aria-label")) fail("no name for a screen reader"); reads(el, ".so.in", "50%");
  s.value = 30; s.dispatchEvent(new Event("input", { bubbles: true, composed: true })); reads(el, ".so.in", "30%"); if (box.style.getPropertyValue("--p") !== "30%") fail(`the fill is at ${box.style.getPropertyValue("--p")}`);
  s.dispatchEvent(new Event("change", { bubbles: true, composed: true })); called(["light.turn_on", on("light.desk", { brightness_pct: 30 })]);
});
test("Canvas card: a room as a row says what is on, is lit then, and opens its room", async () => {
  const row = { type: "room", layout: "row", name: "Study", lights: ["light.desk", "light.hall"], icon: "mdi:desk" };
  let el = canvas([row]); reads(el, ".rr", "Study", "1 light on"); if (!find(el, ".rr").classList.contains("lit")) fail("not lit with a light on"); tap(el, ".k-room"); await wait(60); called(); if (!document.querySelector("halcyon-popup")) fail("no pop-up opened");
  el = card("canvas", { pieces: [row] }, { "light.desk": "off" }); reads(el, ".rr", "Lights off"); if (find(el, ".rr").classList.contains("lit")) fail("lit with its lights off");
  if (find(canvas([{ type: "room", name: "Study", lights: ["light.desk"] }]), ".rm") && el.shadowRoot.querySelector(".rm")) fail("a row is drawn as a place on a map");
});
test("Canvas card: a pill for a device is in the main colour only while it is on, others always", () => {
  for (const [entity, main] of [["light.desk", true], ["light.hall", false], ["scene.movie", true], [undefined, true]]) if (find(canvas([{ type: "button", look: "pill", name: "Go", entity }]), ".bt").classList.contains("main") !== main) fail(`${entity}: not ${main}`);
});
test("Canvas card: a pill with an action of its own is always in the main colour", () => { if (!find(canvas([{ type: "button", look: "pill", entity: "vacuum.robot", tap_action: { action: "perform-action", perform_action: "vacuum.start", target: { entity_id: "vacuum.robot" } } }]), ".bt.main")) fail("it is quiet"); });
test("Canvas card: a picture can be a circle, cut out or an outline of its own, and grey while its device is off", () => {
  const pic = (more) => canvas([{ type: "picture", image: "/local/a.png", ...more }]);
  if (!find(pic({ shape: "circle" }), ".k-picture").classList.contains("circle")) fail("no circle"); if (!find(pic({ shape: "cutout" }), ".k-picture").classList.contains("cutout")) fail("no cut-out");
  if (!find(pic({ shape: [[0, 0], [100, 0], [50, 100]] }), "img").style.clipPath.startsWith("polygon(0% 0%, 100% 0%")) fail("no outline");
  if (find(pic({ shape: [[0, 0], [100, 0], [50, 100]] }), "img").style.width !== "auto") fail("an outline of your own is stretched with the piece");
  const grey = (entity, more) => find(pic({ entity, ...more }), "img").style.filter; if (!grey("light.hall", { when_off: "dim" }).includes("grayscale") || grey("light.desk", { when_off: "dim" }) || grey("light.hall")) fail("grey at the wrong time");
});
test("Canvas card: a callout says its value, and its line runs to the point", () => {
  const el = canvas([{ type: "callout", entity: "sensor.temperature", name: "Air", place: "top right", point: [20, 80] }]); reads(el, ".clb", "21", "°C", "Air");
  const l = find(el, "line"); if (l.getAttribute("x2") !== "20" || l.getAttribute("y2") !== "80") fail("the line goes somewhere else"); if (find(el, ".cld").style.left !== "20%") fail("the dot is somewhere else");
  reads(canvas([{ type: "callout", text: "90%", name: "Filter" }]), ".clb", "90%", "Filter");
});
for (const [c, service] of [["prev", "media_previous_track"], ["play", "media_play_pause"], ["next", "media_next_track"]]) test(`Canvas card: a player's ${c} button`, () => { tap(canvas([{ type: "player", entity: "media_player.speaker", controls: true }]), `[data-c=${c}]`); called([`media_player.${service}`, on("media_player.speaker")]); });
test("Canvas card: a player says what plays and how far it is, and nothing about time when it is idle", () => {
  let el = canvas([{ type: "player", entity: "media_player.speaker" }]); reads(el, ".ply", "Song", "Band", "30:", "1:40:00"); const off = +find(el, ".ar").getAttribute("stroke-dashoffset"); if (Math.abs(off - 70) > 1.5) fail(`the ring is at ${100 - off}%, expected 30%`);
  if (!find(el, ".pa").getAttribute("aria-label").includes("of 1:40:00")) fail("a screen reader isn't told the time");
  el = canvas([{ type: "player", entity: "media_player.kitchen" }]); reads(el, ".ply", "Nothing playing"); if (el.shadowRoot.querySelector(".ar, .pat")) fail("a time while idle");
});
const LAMPS = [{ type: "switcher", entities: ["light.desk", { entity: "light.hall", name: "Hall lamp", image: "/local/hall.png" }] }, { type: "picture", entity: "light.desk", image: "/local/desk.png" }, { type: "switch", entity: "light.desk" }, { type: "text", text: "Fixed", tap_action: { action: "perform-action", perform_action: "light.turn_on", target: { entity_id: "light.desk" } } }];
test("Canvas card: a switcher's arrows and list pick the device the other pieces show", () => {
  const el = canvas(LAMPS), name = () => find(el, ".k-switch").textContent, src = () => find(el, "img").getAttribute("src"); if (!name().includes("Desk")) fail(`starts with ${name()}`);
  tap(el, ".dva[data-d='1']"); if (!name().includes("Hall") || src() !== "/local/hall.png") fail(`after the arrow: ${name()}, ${src()}`); called(); tap(el, ".k-switch"); called(["light.toggle", on("light.hall")]);
  const s = find(el, "[data-dev]"); if (s.value !== "1" || s.selectedOptions[0].textContent !== "Hall lamp") fail("the list says another device"); s.value = "0"; s.dispatchEvent(new Event("change", { bubbles: true, composed: true })); if (!name().includes("Desk") || src() !== "/local/desk.png") fail(`after the list: ${name()}`);
});
test("Canvas card: a switcher also moves actions, and never a device whose name only starts the same", () => {
  const el = canvas([{ type: "switcher", entities: ["cover.blinds", "valve.garden"] }, { type: "button", entity: "cover.blinds_2" }, { type: "text", text: "Go", tap_action: { action: "perform-action", perform_action: "homeassistant.toggle", target: { entity_id: "cover.blinds" } } }]);
  tap(el, ".dva[data-d='1']"); tap(el, ".k-text"); called(["homeassistant.toggle", on("valve.garden")]); if (el._c.pieces[1].entity !== "cover.blinds_2") fail(`the other one became ${el._c.pieces[1].entity}`);
});
test("Gradients: two or three colours and a direction, on the Canvas card and in look", () => {
  const cv = (gradient, more) => find(canvas([{ type: "text", text: "Hi" }], { gradient, ...more }), ".cv").style.background;
  if (!cv({ colors: ["#112233", "#445566"], direction: "right" }).startsWith("linear-gradient(90deg")) fail(cv({ colors: ["#112233", "#445566"], direction: "right" })); if (cv({ colors: ["#112233"] }) || cv("red")) fail("one colour made a gradient");
  if (find(canvas([{ type: "text", text: "Hi" }], { gradient: ["#112233", "#445566"] }), ".cv").style.color !== "rgb(255, 255, 255)") fail("dark text on dark colours");
  const el = card("room", { name: "Hall", entities: ["light.desk"], look: { gradient: { colors: ["teal", "card"] } } }); if (!getComputedStyle(find(el, "ha-card")).backgroundImage.startsWith("linear-gradient")) fail("look does nothing");
  if (getComputedStyle(find(card("room", { name: "Hall", entities: ["light.desk"] }), "ha-card")).backgroundImage !== "none") fail("a gradient by itself");
});
test("Style form: a gradient's colours save as one setting, and colours by name stay", () => {
  const edit = (look, change) => { const ed = document.createElement("halcyon-card-editor"); let out; ed.card = customElements.get("halcyon-room-card"); ed.setConfig({ type: "custom:halcyon-room-card", name: "Hall", entities: ["light.desk"], ...(look ? { look } : {}) }); ed.hass = home(); document.body.append(ed);
    ed.addEventListener("config-changed", (e) => { out = e.detail.config; }); const data = ed.querySelector("ha-form").data; ed._changed({ ...data, look: { ...data.look, ...change } }); ed.remove(); return out?.look; };
  if (!same(edit(null, { gradient_1: "#ff0000" }), { gradient: { colors: ["#ff0000", "card"] } })) fail(show(edit(null, { gradient_1: "#ff0000" })));
  const had = { gradient: { colors: ["teal", "card"], direction: "right" } }; if (!same(edit(had, { gradient_2: "#00ff00" }), { gradient: { colors: ["teal", "#00ff00"], direction: "right" } })) fail(show(edit(had, { gradient_2: "#00ff00" })));
  if (!same(edit(had, { corners: 9 })?.gradient, had.gradient)) fail("another setting changed the gradient");
});
test("Page card: cards in widths of their own", async () => {
  const was = window.loadCardHelpers; window.loadCardHelpers = async () => ({ createCardElement: (c) => { const e = document.createElement(c.type.slice(7)); e.setConfig(c); return e; } });
  try { const el = card("page", { widths: [2, 1, 1], cards: ["light.desk", "light.hall", "switch.kettle"].map((entity) => ({ type: "custom:halcyon-canvas-card", pieces: [{ type: "switch", entity }] })) }), w = () => [...find(el, ".row").children].map((x) => Math.round(x.getBoundingClientRect().width));
    for (const [px, want] of [[1228, [2, 1, 1]], [700, null], [380, [1, 1, 1]]]) { el.style.cssText = `display:block; width:${px}px`; find(el, "ha-card").style.display = "block"; await wait(60); const [a, b, c] = w(); if (b !== c) fail(`${px}: ${a}, ${b}, ${c}`); if (want ? Math.abs(a / b - want[0]) > 0.05 : Math.abs(a / b - 2) > 0.1) fail(`${px}: ${a}, ${b}, ${c}`); }
    tap(find(el, ".row").children[1], ".k-switch"); called(["light.toggle", on("light.hall")]);
  } finally { window.loadCardHelpers = was; }
});
for (const kind of ["photo", "rooms", "vacuum", "lamp", "speaker"]) test(`Canvas editor: the ready-made ${kind} card draws and can be saved`, async () => {
  canvas([]).remove(); const hass = ha.hass; hass.areas = { den: { area_id: "den", name: "Den" } }; hass.entities = { ...hass.entities, "light.desk": { entity_id: "light.desk", area_id: "den" }, "sensor.temperature": { entity_id: "sensor.temperature", area_id: "den" } };
  const st = document.createElement("halcyon-canvas-studio"); let out; st.hass = hass; st.open({ type: "custom:halcyon-canvas-card", pieces: [] }, null, (c) => { out = c; }); await wait(80);
  try { tap(st, `[data-ready=${kind}]`); await wait(80); const c = st._c; if (c.pieces.length < (kind === "rooms" ? 2 : 3)) fail(`only ${c.pieces.length} pieces`);
    const el = canvas(c.pieces, c); if (el.shadowRoot.querySelector(".oops, .bad1")) fail("it could not be drawn"); if (el.shadowRoot.querySelectorAll(".pc").length < c.pieces.filter((p) => !p.card_background).length) fail("a piece is missing");
  } finally { st.remove(); document.querySelector("halcyon-canvas-studio")?.remove(); }
});
test("Canvas card: the new pieces read well in all eleven themes, light and dark, on a gradient too", async () => {
  const { readThemes } = await import("/tests/themes.mjs"), T = readThemes(await (await fetch("/themes.yaml")).text()), root = document.documentElement, was = root.getAttribute("style"), bad = []; let seen = 0;
  const colours = (v) => v.match(/(?:rgba?|color|oklab|oklch|lab)\([^()]*\)/g) || [];
  // every colour a spot can have behind it: plain colours are laid on what is below, and each stop of a gradient is tried
  const under = (el) => { const chain = []; for (let n = el; n && n !== document.body; n = n.parentElement || n.getRootNode().host) chain.unshift(n); let grounds = [[getComputedStyle(root).getPropertyValue("--halcyon-bg") || "#fff"]];
    for (const n of chain) { const cs = getComputedStyle(n), g = colours(cs.backgroundImage); grounds = grounds.map((x) => [...x, cs.backgroundColor]); if (g.length) grounds = grounds.flatMap((x) => g.map((c) => [...x, c])); } return grounds; };
  const paint = (l) => { PEN.clearRect(0, 0, 1, 1); for (const c of l) { PEN.fillStyle = c; PEN.fillRect(0, 0, 1, 1); } return `rgb(${[...PEN.getImageData(0, 0, 1, 1).data].slice(0, 3)})`; };
  const PIECES = [{ type: "room", layout: "row", name: "Study", lights: ["light.desk"] }, { type: "room", layout: "row", name: "Hall", lights: ["light.hall"] }, { type: "button", look: "pill", name: "Go" }, { type: "button", look: "soft_pill", name: "Dock" }, { type: "switch", entity: "light.desk", state: true }, { type: "switch", entity: "light.hall", state: true },
    { type: "callout", entity: "sensor.temperature", name: "Air" }, { type: "player", entity: "media_player.speaker", controls: true }, { type: "switcher", entities: ["light.desk", "light.hall"] }, { type: "slider", entity: "light.desk", look: "solid" }, { type: "text", text: "Den", background: "chip_light" }];
  const LOOK = [[".rrn b", 4.5], [".rrn small", 4.5], [".rri", 3], [".rrc", 3], [".b-pill .bn b", 4.5], [".b-soft_pill .bn b", 4.5], [".twn b", 4.5], [".twn small", 4.5], [".clb b", 4.5], [".clb span", 4.5], [".pti span", 4.5], [".pw b", 4.5], [".pw span", 4.5], [".pbt.main", 3], [".dvs select", 4.5], [".dva", 3], [".lite .tx", 4.5]];
  try {
    for (const [name, th] of Object.entries(T).filter(([n]) => n.startsWith("Halcyon "))) for (const mode of Object.keys(th.modes)) {
      root.removeAttribute("style"); for (const [k, v] of Object.entries({ ...th, ...th.modes[mode] })) if (typeof v === "string") root.style.setProperty(`--${k}`, v);
      for (const gradient of [undefined, { colors: ["accent", "card", "blue"] }]) {
        const el = canvas(PIECES, { gradient, css: "* { transition:none !important; }" }); find(el, "ha-card").style.cssText = "background:var(--ha-card-background, var(--card-background-color)); color:var(--primary-text-color)";
        for (const [sel, min] of LOOK) for (const x of el.shadowRoot.querySelectorAll(sel)) for (const g of under(x)) { const b = paint(g), c = contrast(paint([...g, getComputedStyle(x).color]), b); seen++; if (c < min) bad.push(`${name} ${mode}${gradient ? ", gradient" : ""}, ${sel}: ${c.toFixed(2)}`); }
        const so = find(el, ".sl.solid"), fill = (v) => { so.style.color = `var(${v})`; const c = getComputedStyle(so).color; so.style.color = ""; return c; }, c = contrast(fill("--sk"), fill("--sf")); seen++; if (c < 4.5) bad.push(`${name} ${mode}, on the slider's fill: ${c.toFixed(2)}`);
        for (const [s, k] of [[".tk.on", ".tk.on i"], [".tk:not(.on)", ".tk:not(.on) i"]]) { const t = find(el, s), i = find(el, k), g = under(t); for (const y of g) { const c2 = contrast(paint([...y, getComputedStyle(i).backgroundColor]), paint(y)); const ring = colours(getComputedStyle(t).boxShadow)[0], c3 = ring ? Math.min(...under(t.parentElement).map((z) => contrast(paint([...z, ring]), paint(z)))) : 0; if (c3 < 3) bad.push(`${name} ${mode}, the edge of ${s}: ${c3.toFixed(2)}`); if (c2 < 3) bad.push(`${name} ${mode}, the knob of ${s}: ${c2.toFixed(2)}`); } }
      }
    }
  } finally { if (was == null) root.removeAttribute("style"); else root.setAttribute("style", was); }
  if (seen < 700) fail(`only ${seen} looked at`); if (bad.length) fail([...new Set(bad)].slice(0, 60).join("\n"));
});

// ---------- The Adaptive card's boxes: a colour per state for the dot, and a line per state
test("Adaptive card: a box takes its own colours and lines for open and closed", () => {
  const G = { name: "Bath", entity: "binary_sensor.window", text: "Window open", off_text: "Window closed", color_on: "orange", color_off: "#3ec46d" };
  const seen = (el) => [find(el, ".grp .dot").getAttribute("style"), find(el, ".grp .tx small").textContent];
  const open = seen(card("adaptive", { entity: "switch.kettle", sections: ["groups"], groups: [G] }));
  if (!same(open, ["--gc:orange", "Window open"])) fail(`open shows ${show(open)}`);
  const shut = seen(card("adaptive", { entity: "switch.kettle", sections: ["groups"], groups: [G] }, { "binary_sensor.window": "off" }));
  if (!same(shut, ["--gc:#3ec46d", "Window closed"])) fail(`closed shows ${show(shut)}`);
  const plain = find(card("adaptive", { entity: "switch.kettle", sections: ["groups"], groups: [{ ...G, color_on: undefined }] }), ".grp .dot");
  if (plain.getAttribute("style")) fail("a state without a colour got one");
});

// ---------- To-do card: a tap ticks an item, the field adds one, done items wait behind a tap, and typing is never interrupted
const SHOP = "todo.shopping", todoCard = (config = {}, change) => card("todo", { entity: SHOP, ...config }, change);
const items = (el, part = ".open") => [...el.shadowRoot.querySelectorAll(`${part} .it`)].map((x) => `${x.querySelector(".tx b").textContent}${x.classList.contains("done") ? " ✓" : ""}${x.classList.contains("soon") ? " …" : ""}`);
const shows = (el, part, ...want) => { const got = items(el, part); if (!same(got, want)) fail(`${part} shows ${show(got)}, expected ${show(want)}`); };
// types into the field as a person does: the focus first, then the letters, then a key if any
// a card in a home whose answers the test decides: late, never, refused, or counted
const todoIn = (subscribeMessage) => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  // (only the list's own subscription goes to the stand-in: other cards ask Home Assistant things too)
  const h = ha.hass = home(), own = h.connection.subscribeMessage;
  h.connection = { ...h.connection, subscribeMessage: (cb, q) => (q.type === "todo/item/subscribe" ? subscribeMessage(cb, q) : own.call(h.connection, cb, q)) };
  const el = document.createElement("halcyon-todo-card"); el.setConfig({ type: "custom:halcyon-todo-card", entity: SHOP }); el.hass = h; document.body.append(el);
  return el;
};
const jot = (el, text, k) => { const f = find(el, "input.entry"); f.focus(); f.value = text; f.dispatchEvent(new Event("input", { bubbles: true, composed: true })); if (k) key(f, k); return f; };
test("To-do card: a tap ticks an item at once, and it stays in its place for a moment", () => {
  const el = todoCard(); shows(el, ".open", "Milk", "Bread"); reads(el, ".h .n", "2 left");
  tap(el, '[data-act=tick][data-uid="milk"]'); called(["todo.update_item", on(SHOP, { item: "milk", status: "completed" })]);
  shows(el, ".open", "Milk ✓", "Bread"); reads(el, ".h .n", "1 left");
  if (find(el, '[data-uid="milk"]').getAttribute("aria-checked") !== "true") fail("a screen reader isn't told it is ticked");
});
test("To-do card: an item ticked by mistake is opened again by the same tap", () => {
  const el = todoCard(); tap(el, '[data-uid="milk"]'); tap(el, '[data-uid="milk"]');
  called(["todo.update_item", on(SHOP, { item: "milk", status: "completed" })], ["todo.update_item", on(SHOP, { item: "milk", status: "needs_action" })]);
  shows(el, ".open", "Milk", "Bread");
});
test("To-do card: a ticked item moves under the done ones after a moment", async () => {
  const el = todoCard(); tap(el, '[data-uid="milk"]'); await wait(2650);
  shows(el, ".open", "Bread"); reads(el, ".more", "2 done");
});
test("To-do card: a tick that Home Assistant refuses is taken back", async () => {
  const el = todoCard(); ha.hass.callService = () => Promise.reject(new Error("no")); el.hass = ha.hass;
  tap(el, '[data-uid="milk"]'); await wait(10);
  shows(el, ".open", "Milk", "Bread"); reads(el, ".h .n", "2 left");
});
test("To-do card: the done items wait behind a tap, and a tap on one opens it again", () => {
  const el = todoCard(); if (el.shadowRoot.querySelector(".rest .it")) fail("the done items show before the tap");
  reads(el, ".more", "1 done"); tap(el, "[data-act=done]"); shows(el, ".rest", "Eggs ✓");
  if (find(el, ".more").getAttribute("aria-expanded") !== "true") fail("a screen reader isn't told the list is open");
  tap(el, '.rest [data-uid="eggs"]'); called(["todo.update_item", on(SHOP, { item: "eggs", status: "needs_action" })]);
  shows(el, ".open", "Milk", "Bread", "Eggs");
});
test("To-do card: Remove done items asks first, and the second tap removes them", () => {
  const el = todoCard(); tap(el, "[data-act=done]"); reads(el, ".clear", "Remove done items");
  tap(el, "[data-act=clear]"); called(); reads(el, ".clear", "Tap again to confirm");
  tap(el, "[data-act=clear]"); called(["todo.remove_completed_items", on(SHOP)]);
  if (el.shadowRoot.querySelector(".rest .it")) fail("the done items are still open");
});
test("To-do card: Enter adds what was typed, and the field is ready for the next item", () => {
  const el = todoCard(), f = jot(el, "  Tea ", "Enter");
  called(["todo.add_item", on(SHOP, { item: "Tea" })]); shows(el, ".open", "Milk", "Bread", "Tea …"); reads(el, ".h .n", "3 left");
  if (find(el, "input.entry") !== f) fail("the field was made again, which closes a phone's keyboard");
  if (f.value || el.shadowRoot.activeElement !== f) fail(`the field holds "${f.value}"${el.shadowRoot.activeElement === f ? "" : " and lost the focus"}`);
  // Home Assistant lists it: the stand-in goes, and the item can be ticked
  ha.hass.todo.tell(SHOP, [...ha.hass.todo.lists[SHOP], { uid: "tea", summary: "Tea", status: "needs_action" }]);
  shows(el, ".open", "Milk", "Bread", "Tea"); tap(el, '[data-uid="tea"]');
  called(["todo.add_item", on(SHOP, { item: "Tea" })], ["todo.update_item", on(SHOP, { item: "tea", status: "completed" })]);
});
test("To-do card: an item the list writes its own way takes the place of what was typed", () => {
  const el = todoCard(); jot(el, "tea", "Enter"); shows(el, ".open", "Milk", "Bread", "tea …");
  ha.hass.todo.tell(SHOP, [...ha.hass.todo.lists[SHOP], { uid: "t", summary: "Tea", status: "needs_action" }]);
  shows(el, ".open", "Milk", "Bread", "Tea"); reads(el, ".h .n", "3 left");
});
test("To-do card: the plus adds what is in the field, and waits while the field is empty", () => {
  const el = todoCard(); if (!find(el, ".plus").disabled) fail("the plus can be tapped with nothing to add");
  jot(el, "Tea"); if (find(el, ".plus").disabled) fail("the plus still waits");
  tap(el, ".plus"); called(["todo.add_item", on(SHOP, { item: "Tea" })]);
  jot(el, "   ", "Enter"); called(["todo.add_item", on(SHOP, { item: "Tea" })]);
});
test("To-do card: an item that Home Assistant refuses goes back into the field", async () => {
  const el = todoCard(); ha.hass.callService = () => Promise.reject(new Error("no")); el.hass = ha.hass;
  const f = jot(el, "Tea", "Enter"); await wait(10);
  if (f.value !== "Tea") fail(`the field holds "${f.value}"`); shows(el, ".open", "Milk", "Bread");
});
test("To-do card: a list that changes while you type leaves the field, its words and the focus alone", () => {
  const el = todoCard(), f = jot(el, "Te");
  ha.hass.todo.tell(SHOP, [{ uid: "milk", summary: "Milk", status: "completed" }, { uid: "rice", summary: "Rice", status: "needs_action" }]);
  shows(el, ".open", "Rice"); reads(el, ".h .n", "1 left"); reads(el, ".more", "1 done");
  if (find(el, "input.entry") !== f || f.value !== "Te" || el.shadowRoot.activeElement !== f) fail("the field was made again");
});
test("To-do card: words typed before a redraw are still in the field after it", () => {
  const el = todoCard(), f = jot(el, "Te"); f.blur(); tap(el, "[data-act=done]");
  if (find(el, "input.entry").value !== "Te") fail(`the field holds "${find(el, "input.entry").value}"`);
});
test("To-do card: a long list keeps its place when an item is ticked, and when the whole card is drawn again", async () => {
  const el = todoCard({ grid_options: { rows: 4 } }); el.style.cssText = "display:block; height:260px; width:300px";
  ha.hass.todo.tell(SHOP, Array.from({ length: 40 }, (_, i) => ({ uid: `u${i}`, summary: `Item ${i}`, status: "needs_action" })));
  const list = () => find(el, ".list"); list().scrollTop = 600; await wait(30);
  if (list().scrollTop < 500) fail(`the list doesn't scroll: it is at ${list().scrollTop} of ${list().scrollHeight}, in a card ${el.offsetHeight} high`);
  const was = list(); tap(el, '[data-uid="u20"]');
  if (list() !== was || list().scrollTop !== 600) fail(`after a tick the list is at ${list().scrollTop}${list() === was ? "" : ", and is a new one"}`);
  // everything from scratch, as when its look changes
  el._redraw(); await wait(30);
  if (list() === was) fail("the card wasn't drawn again");
  if (list().scrollTop !== 600) fail(`after a redraw the list is at ${list().scrollTop}`);
});
test("To-do card: a redraw of the whole card gives the field its focus and its words back", async () => {
  const el = todoCard(), f = jot(el, "Tea and"); f.setSelectionRange(3, 3);
  el._redraw(); await wait(30);
  const g = find(el, "input.entry"); if (g === f) fail("the card wasn't drawn again");
  if (el.shadowRoot.activeElement !== g || g.value !== "Tea and" || g.selectionStart !== 3) fail(`the field holds "${g.value}", the caret is at ${g.selectionStart}${el.shadowRoot.activeElement === g ? "" : ", and it lost the focus"}`);
});
test("To-do card: with a keyboard, the focus stays on the item that was ticked, then goes to the one that takes its place", () => {
  const el = todoCard(), row = (uid) => find(el, `.open [data-uid="${uid}"]`);
  // (a key press first: only then does the browser show the focus, and only a shown focus is kept)
  row("milk").focus(); key(row("milk"), "Tab");
  if (!row("milk").matches(":focus-visible")) return; // a browser that shows no focus here has nothing to keep
  row("milk").click();
  if (el.shadowRoot.activeElement !== row("milk")) fail("the focus left the item that was ticked");
  // three seconds on: the item has gone to the done ones
  const real = Date.now; Date.now = () => real() + 3000; try { el._bump(); } finally { Date.now = real; }
  shows(el, ".open", "Bread");
  if (el.shadowRoot.activeElement !== row("bread")) fail(`the focus went to ${el.shadowRoot.activeElement?.className || "nothing"}`);
});
test("To-do card: a list that can't be changed shows its items without a tap, a field or a button", () => {
  const el = todoCard(); ha.hass.states[SHOP] = { ...ha.hass.states[SHOP], attributes: { ...ha.hass.states[SHOP].attributes, supported_features: 0 }, last_updated: new Date().toISOString() }; el.hass = ha.hass;
  shows(el, ".open", "Milk", "Bread"); tap(el, "[data-act=done]");
  for (const sel of ["[data-act=tick]", "input.entry", ".clear"]) if (el.shadowRoot.querySelector(sel)) fail(`it still has ${sel}`);
  if (find(el, ".rest .it").getAttribute("aria-disabled") !== "true") fail("a screen reader isn't told the items can't be changed");
});
test("To-do card: add: false and done: false leave out the field and the done items", () => {
  const el = todoCard({ add: false, done: false });
  for (const sel of ["input.entry", ".more"]) if (el.shadowRoot.querySelector(sel)) fail(`it still has ${sel}`);
  shows(el, ".open", "Milk", "Bread");
});
test("To-do card: due dates read as days, an overdue one is marked, and sort puts them in order", () => {
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const list = [{ uid: "c", summary: "pay rent", status: "needs_action", due: day(1), description: "By bank" }, { uid: "a", summary: "Water plants", status: "needs_action" },
    { uid: "b", summary: "bins out", status: "needs_action", due: day(-1) }, { uid: "d", summary: "Air filter", status: "needs_action", due: day(0) }];
  const of = (config, l = list) => { const el = todoCard(config); ha.hass.todo.tell(SHOP, l); return el; };
  let el = of({}); shows(el, ".open", "pay rent", "Water plants", "bins out", "Air filter");
  reads(el, '[data-uid="c"] small', "Tomorrow · By bank"); reads(el, '[data-uid="b"] small', "Overdue: Yesterday"); reads(el, '[data-uid="d"] small', "Today");
  if (!el.shadowRoot.querySelector('[data-uid="b"] .late ha-icon')) fail("overdue is told by its colour alone");
  if (!el.shadowRoot.querySelector('[data-uid="b"] .late') || el.shadowRoot.querySelector('[data-uid="c"] .late, [data-uid="d"] .late')) fail("only the item due yesterday is overdue: one due today has the whole day");
  shows(of({ sort: "due" }), ".open", "bins out", "Air filter", "pay rent", "Water plants");
  shows(of({ sort: "name" }), ".open", "Air filter", "bins out", "pay rent", "Water plants");
  // with a time, it is due until that time has passed
  el = of({}, [{ uid: "soon", summary: "Call Ana", status: "needs_action", due: new Date(Date.now() + 120e3).toISOString() }, { uid: "gone", summary: "Take the cake out", status: "needs_action", due: new Date(Date.now() - 120e3).toISOString() }]);
  if (!/\d{1,2}:\d{2}/.test(find(el, '[data-uid="gone"] small').textContent)) fail(`no time in "${find(el, '[data-uid="gone"] small').textContent}"`);
  if (!el.shadowRoot.querySelector('[data-uid="gone"] .late') || el.shadowRoot.querySelector('[data-uid="soon"] .late')) fail("a time is overdue once it has passed, and not before");
});
test("To-do card: an item's name is shown as written, whatever is in it", () => {
  const el = todoCard(); ha.hass.todo.tell(SHOP, [{ uid: 'x"><i>', summary: "<img src=x onerror=fail()> & <b>butter</b>", status: "needs_action", description: "<u>2</u>" }]);
  const row = find(el, ".open .it"); if (row.querySelector("img, b b, u, i")) fail("it was read as HTML");
  if (row.dataset.uid !== 'x"><i>') fail(`its id is ${row.dataset.uid}`);
  row.click(); called(["todo.update_item", on(SHOP, { item: 'x"><i>', status: "completed" })]);
});
test("To-do card: what it says while a list loads, is empty, all done, offline or can't be read", async () => {
  const says = (el) => find(el, ".none").textContent;
  let el = todoCard(); ha.hass.todo.tell(SHOP, []); if (says(el) !== "Nothing on the list") fail(says(el));
  ha.hass.todo.tell(SHOP, [{ uid: "a", summary: "Milk", status: "completed" }]); if (says(el) !== "All done") fail(says(el));
  if (find(el, ".h .n").textContent) fail("it still counts what is left");
  el = todoCard({}, { [SHOP]: "unavailable" }); if (says(el) !== "Offline" || el.shadowRoot.querySelector("input.entry")) fail(`offline: ${says(el)}`);
  // a home that hasn't answered yet, and one that refuses
  el = todoIn(() => new Promise(() => {})); if (says(el) !== "Loading") fail(says(el));
  el = todoIn(() => Promise.reject({ code: "unknown_command" })); await wait(10); if (says(el) !== "This list could not be read") fail(says(el));
});
test("To-do card: a list that sends itself again unchanged leaves the card as it is", () => {
  const el = todoCard(), rows = () => [...el.shadowRoot.querySelectorAll(".it")], was = rows();
  ha.hass.todo.tell(SHOP, ha.hass.todo.lists[SHOP].map((x) => ({ ...x })));
  if (rows().some((x, i) => x !== was[i])) fail("its items were made again");
  // and one item that changes leaves the others' parts alone
  const more = find(el, ".more"); ha.hass.todo.tell(SHOP, [...ha.hass.todo.lists[SHOP], { uid: "tea", summary: "Tea", status: "needs_action" }]);
  shows(el, ".open", "Milk", "Bread", "Tea"); if (find(el, ".more") !== more) fail("the done items were made again");
});
test("To-do card: in the editor's preview a click on an item opens the list's setting and ticks nothing", () => {
  const el = todoCard(); el.setAttribute("hx-pick", "");
  let asked; const hear = (e) => { asked = e.detail.key; e.detail.handled = true; };
  addEventListener("halcyon-edit-field", hear);
  try { tap(el, '[data-uid="milk"]'); } finally { removeEventListener("halcyon-edit-field", hear); }
  if (asked !== "entity") fail(`it opened ${asked}`);
  called(); shows(el, ".open", "Milk", "Bread");
});
test("To-do card: let go once it leaves the page, also after a tap", async () => {
  if (typeof gc !== "function") fail("this browser has no gc(): node tests/test_cards.mjs starts it with one");
  let el = todoCard(); tap(el, '[data-uid="milk"]'); jot(el, "Tea", "Enter");
  const ref = new WeakRef(el); el.remove(); el = null;
  card("light", { entity: "light.hall" }).remove();
  for (let i = 0; i < 30 && ref.deref(); i++) { await wait(40); gc(); await wait(10); }
  if (ref.deref()) fail("still in memory after it left");
});
test("To-do card: a count that changes without its items means the subscription was lost, and the card asks again", async () => {
  const asked = [], el = todoIn((cb, q) => { asked.push(q.type); cb({ items: [] }); return Promise.resolve(() => { asked.push("stop"); }); }), h = ha.hass;
  if (!same(asked, ["todo/item/subscribe"])) fail(`asked ${show(asked)}`);
  // Home Assistant restarted: the count is new, and nothing comes for the old subscription. (The waits of 5 s are cut short)
  const real = window.setTimeout; window.setTimeout = (f, ms) => real(f, ms >= 5000 ? 20 : ms);
  try { el._gotAt = 0; el.hass = { ...h, states: { ...h.states, [SHOP]: { ...h.states[SHOP], state: "5", last_updated: new Date().toISOString() } } }; await wait(80); } finally { window.setTimeout = real; }
  if (!same([...asked].sort(), ["stop", "todo/item/subscribe", "todo/item/subscribe"])) fail(`asked ${show(asked)}`);
  // a change soon after the items came is as it should be: nothing more is asked
  el.hass = { ...h, states: { ...h.states, [SHOP]: { ...h.states[SHOP], state: "6", last_updated: new Date(Date.now() + 1000).toISOString() } } }; await wait(80);
  if (asked.length !== 3) fail(`asked again: ${show(asked)}`);
});
test("To-do card: a person's own words show in the count, the field and the buttons", async () => {
  document.querySelectorAll("body > :not(home-assistant, script)").forEach((x) => x.remove());
  const own = { "todo.left.other": "nog {n}", "todo.add": "Wat nog meer?", "todo.done.one": "{n} klaar", "todo.clear": "Ruim op" }, h = home();
  const el = await drawn("todo", { entity: SHOP }, { ...h, language: "fy", locale: { ...h.locale, language: "fy" }, callWS: async (q) => (q.type === "halcyon/texts" ? { texts: own, problems: [] } : {}) });
  await wait(30);
  reads(el, ".h .n", "nog 2"); reads(el, ".more", "1 klaar");
  if (find(el, "input.entry").placeholder !== "Wat nog meer?") fail(`the field says "${find(el, "input.entry").placeholder}"`);
  tap(el, ".more"); reads(el, ".clear", "Ruim op");
  // back in English on the card as it stands: the field's words change with the rest
  el.hass = home(); await wait(30);
  reads(el, ".h .n", "2 left");
  if (find(el, "input.entry").placeholder !== "Add an item") fail(`in English the field says "${find(el, "input.entry").placeholder}"`);
});
test("To-do card: leaving the page ends the subscription, and coming back starts it again", async () => {
  const asked = [], el = todoIn((cb, q) => { asked.push(q.entity_id); cb({ items: [] }); return Promise.resolve(() => { asked.push("stop"); }); });
  el.remove(); await wait(10); document.body.append(el); await wait(10);
  if (!same(asked, [SHOP, "stop", SHOP])) fail(`asked ${show(asked)}`);
});
test("Pop-up: a to-do list opens as its card, under its name and what is left", async () => {
  const p = await popup(SHOP), c = p.shadowRoot.querySelector("halcyon-todo-card") || fail("no To-do card in the pop-up");
  reads(p, "header .st", "2 left"); shows(c, ".open", "Milk", "Bread");
  if (getComputedStyle(find(c, ".h")).display !== "none") fail("the card repeats the pop-up's header");
  tap(c, '[data-uid="bread"]'); called(["todo.update_item", on(SHOP, { item: "bread", status: "completed" })]);
});

// ---------- Basic elements, and cards that change their layout with their size (halcyon-shapes.js, read when a card needs it)
const comes = async (what, ok) => { for (let i = 0; i < 100; i++) { const v = ok(); if (v) return v; await wait(30); } fail(`${what} never came`); };
const sized = (c, w, h) => { c.style.display = "block"; c.style.width = `${w}px`; if (h) c.style.height = `${h}px`; return c; };
test("Canvas card: every shape is drawn, a rectangle with its corners and the others as a drawing", async () => {
  const kinds = ["box", "circle", "half_circle", "quarter_circle", "ring", "arc", "triangle", "diamond", "pentagon", "hexagon", "octagon", "star", "arrow", [[0, 0], [100, 0], [50, 100]]];
  const c = canvas(kinds.map((shape, i) => ({ type: "shape", shape, at: [(i % 6) * 2, Math.floor(i / 6) * 2, 2, 2], color: "red", outline: 2 })));
  await comes("the shapes", () => c.shadowRoot.querySelector(".shb"));
  kinds.forEach((k, i) => { const el = c.shadowRoot.querySelector(`.p${i} :is(.shb, .shp)`); if (!el) fail(`no ${k}`); if (/NaN|undefined/.test(el.outerHTML)) fail(`${k}: ${el.outerHTML}`); });
});
test("Canvas card: a shape follows its device, and its number picks the colour", async () => {
  const c = canvas([{ type: "shape", entity: "light.desk", color: "red", color_off: "blue" }, { type: "shape", entity: "light.hall", color: "red", color_off: "blue" }]);
  const got = await comes("the shapes", () => { const l = [...c.shadowRoot.querySelectorAll(".shb i")]; return l.length === 2 && l.map((x) => x.getAttribute("style")); });
  const on = (id) => document.querySelector("home-assistant").hass.states[id].state === "on";
  ["light.desk", "light.hall"].forEach((id, i) => { if (got[i].includes("blue") === on(id)) fail(`${id} is ${on(id) ? "on" : "off"} and drawn as ${got[i]}`); });
});
test("Canvas card: progress shows how far a number is, in every look, and says it to screen readers", async () => {
  const looks = ["bar", "steps", "ring", "half", "gauge"], c = canvas(looks.map((look, i) => ({ type: "progress", look, value: 30, min: 0, max: 60, show_value: true, at: [0, i * 2, 12, 2] })));
  await comes("the progress", () => c.shadowRoot.querySelectorAll("[role=progressbar]").length === 5);
  for (const el of c.shadowRoot.querySelectorAll("[role=progressbar]")) if (el.getAttribute("aria-valuenow") !== "30" || !el.textContent.includes("30") || !el.getAttribute("aria-label")) fail(el.outerHTML);
  const bar = c.shadowRoot.querySelector(".pgt i").getBoundingClientRect(), all = c.shadowRoot.querySelector(".pgt").getBoundingClientRect(); near("the bar", (bar.width / all.width) * 100, 50, 2);
  if ([...c.shadowRoot.querySelectorAll(".pgs i")].filter((x) => !x.style.background.includes("14%")).length !== 5) fail("half of ten steps are not five");
});
test("Canvas card: a loader stands still while its device is off, or goes away", async () => {
  const off = Object.values(document.querySelector("home-assistant").hass.states).find((s) => s.state === "off").entity_id;
  const c = canvas([{ type: "loader" }, { type: "loader", look: "dots", entity: off }, { type: "loader", look: "bars", entity: off, when_off: "hide" }]);
  await comes("the loaders", () => c.shadowRoot.querySelector(".ldr"));
  if (c.shadowRoot.querySelector(".p0 .still") || !c.shadowRoot.querySelector(".p1 .still") || c.shadowRoot.querySelector(".p2 .ldr")) fail("a loader does not follow its device");
});
test("Canvas card: a table shows words, readings and templates, and nothing in it is read as HTML", async () => {
  const c = canvas([{ type: "table", columns: ["Room", "Now"], rows: ["Desk | light.desk", "Sum | {{ 2 | int }}", ["<img src=x>", { entity: "climate.living_room", attribute: "temperature", unit: false }]] }]);
  const t = await comes("the table", () => c.shadowRoot.querySelector("table")), text = [...t.rows].map((r) => [...r.cells].map((x) => x.textContent));
  if (t.querySelector("img") || text[3][0] !== "<img src=x>") fail("a cell was read as HTML");
  if (text[0].join() !== "Room,Now" || text[1][1] === "light.desk" || !text[1][1] || text[2][1].includes("{") || !/^\d/.test(text[3][1])) fail(JSON.stringify(text));
  if (!c._deps().includes("light.desk")) fail("the table does not follow the devices in it");
});
test("Canvas card: Step up or down moves the device by its own step or yours, and quick taps add up", async () => {
  const st = document.querySelector("home-assistant").hass.states["climate.living_room"], t = st.attributes.temperature, by = st.attributes.target_temp_step || 0.5;
  const c = canvas([{ type: "icon", entity: "climate.living_room", icon: "mdi:plus", tap_action: { action: "step" }, at: [0, 0, 6, 2] }, { type: "icon", entity: "climate.living_room", icon: "mdi:minus", tap_action: { action: "step", by: -1 }, at: [6, 0, 6, 2] }]);
  await customElements.whenDefined("halcyon-canvas-card"); const set = (v) => ["climate.set_temperature", on("climate.living_room", { temperature: v })];
  tap(c, ".p0"); await wait(150); tap(c, ".p0"); await wait(50); tap(c, ".p1"); await wait(50); called(set(t + by), set(t + 2 * by), set(t + 2 * by - 1));
});
test("Canvas card: fluid pieces stand up in a tall space and lie down in a wide one; without it nothing changes", async () => {
  for (const fluid of [true, false]) {
    const c = sized(canvas([{ type: "button", entity: "light.desk", at: [0, 0, 3, 4] }, { type: "button", entity: "light.desk", at: [3, 0, 9, 1] }, { type: "slider", entity: "light.desk", at: [0, 4, 2, 4] }, { type: "button", entity: "light.desk", at: [2, 4, 3, 4], fluid: !fluid }], { fluid }), 560);
    await comes("the fluid layout", () => [...c.shadowRoot.adoptedStyleSheets].some((x) => [...x.cssRules].some((r) => r.cssText.includes(".fld"))));
    const way = (i) => getComputedStyle(c.shadowRoot.querySelector(`.p${i} .bt`)).flexDirection, want = fluid ? "column,row,row" : "row,row,column", got = [way(0), way(1), way(3)].join();
    if (got !== want) fail(`fluid ${fluid}: ${got}`);
    if (getComputedStyle(c.shadowRoot.querySelector(".p2 input")).writingMode.startsWith("vertical") !== fluid) fail(`fluid ${fluid}: the slider`);
  }
});
test("Fluid cards: the player stands up once it is narrow, and lies down again when there is room", async () => {
  // (Home Assistant's own ha-card is a block; here it is an unknown element)
  const c = sized(card("media", { entity: "media_player.speaker", fluid: true, css: "ha-card { display:block; }" }), 180), way = () => getComputedStyle(c.shadowRoot.querySelector(".wrap")).flexDirection;
  await comes("the narrow layout", () => way() === "column"); c.style.width = "420px"; await wait(60); if (way() !== "row") fail(`wide it is a ${way()}`);
});
test("Canvas card: a text shows the values of any device in it, follows them, and leaves everything else alone", async () => {
  const c = canvas([{ type: "text", text: "Desk {light.desk}, set to {climate.living_room.temperature:1}, {climate.living_room.name}.\n{no.such} {light.desk.nothing} <b>{light.desk.name}</b>" }]);
  const el = await comes("the values", () => { const x = c.shadowRoot.querySelector(".p0 .tx"); return x && !x.textContent.includes("{light") && x; }), st = home().states;
  if (!el.textContent.includes(`set to ${st["climate.living_room"].attributes.temperature.toFixed(1)}, Living room.`)) fail(el.textContent);
  if (!el.textContent.includes("{no.such} – <b>Desk</b>") || el.querySelector("b")) fail(el.textContent);
  if (!["light.desk", "climate.living_room"].every((id) => c._deps().includes(id))) fail("it does not follow the devices in it");
  c.hass = { ...c._h, states: { ...c._h.states, "climate.living_room": { ...c._h.states["climate.living_room"], attributes: { ...c._h.states["climate.living_room"].attributes, temperature: 25 }, last_updated: new Date().toISOString() } } }; await wait(60);
  if (!c.shadowRoot.querySelector(".p0 .tx").textContent.includes("set to 25")) fail(`it stayed at ${c.shadowRoot.querySelector(".p0 .tx").textContent}`);
});
test("Canvas editor: a device picked for a text puts its value in, and what it shows of it can be changed", async () => {
  const st = studio({ pieces: [{ type: "text", text: "Your text", at: [0, 0, 12, 2] }] }); await wait(60);
  try {
    const r = st.shadowRoot, pick = async (id) => { r.querySelector(".props .pick .cur").click(); await wait(20); [...r.querySelectorAll(".props .pick .o")].find((b) => b.textContent.includes(id)).click(); await wait(40); };
    st._pick(0); await wait(40); await pick("climate.living_room"); if (st._c.pieces[0].text !== "{climate.living_room}") fail(st._c.pieces[0].text);
    const sel = r.querySelector(".props select"); sel.value = "temperature"; sel.onchange(); await wait(40); if (st._c.pieces[0].text !== "{climate.living_room.temperature}") fail(st._c.pieces[0].text);
    [...r.querySelectorAll(".props .seg button")].find((b) => b.textContent === "1").click(); await wait(40); if (st._c.pieces[0].text !== "{climate.living_room.temperature:1}") fail(st._c.pieces[0].text);
    await pick("light.desk"); if (st._c.pieces[0].text !== "{climate.living_room.temperature:1} {light.desk}") fail(st._c.pieces[0].text);
  } finally { st.remove(); }
});
test("Canvas card: moving weather follows the weather, or shows what it is told, and only while its sensor is on", async () => {
  const at = async (piece, ok) => { const c = canvas([piece, { type: "shape" }]); return comes(JSON.stringify(piece), () => { const x = c.shadowRoot.querySelector(".p0"); return c.shadowRoot.querySelector(".p1 .shb") && ok(x) && x; }); };
  const has = (x) => [...x.querySelectorAll(".fx > span")].map((q) => q.className).join();
  await at({ type: "effect" }, (x) => has(x) === "fx-rain"); await at({ type: "effect", look: ["snow", "clouds"] }, (x) => has(x) === "fx-clouds,fx-snow");
  await at({ type: "effect", entity: "light.desk", look: "rain" }, (x) => has(x) === "fx-rain"); await at({ type: "effect", entity: "light.hall", look: "rain" }, (x) => !has(x));
  const c = canvas([{ type: "effect", entity: "weather.home" }, { type: "shape" }]), say = async (state) => { c.hass = { ...c._h, states: { ...c._h.states, "weather.home": { ...c._h.states["weather.home"], entity_id: "weather.home", state, attributes: {}, last_updated: state } } }; await wait(40); return has(c.shadowRoot.querySelector(".p0")); };
  await comes("the file", () => c.shadowRoot.querySelector(".p1 .shb"));
  for (const [state, want] of [["pouring", "fx-clouds,fx-rain"], ["snowy", "fx-clouds,fx-snow"], ["fog", "fx-fog"], ["unavailable", ""]]) { const got = await say(state); if (got !== want) fail(`${state}: ${got}`); }
});
test("Canvas card: an own drawing is a picture, so nothing in it runs, and a colour paints it", async () => {
  window.hxRan = 0; const svg = '<svg viewBox="0 0 10 10" onload="parent.hxRan=1"><script>parent.hxRan=1</script><circle cx="5" cy="5" r="5"/></svg>', c = canvas([{ type: "media", svg, name: "Dot" }, { type: "media", svg, color: "red" }, { type: "media", svg: "no drawing" }]);
  const img = await comes("the drawing", () => { const x = c.shadowRoot.querySelector(".p0 img"); return x?.naturalWidth && x; });
  if (img.alt !== "Dot" || !img.src.includes("xmlns")) fail(img.outerHTML); if (c.shadowRoot.querySelector(".p1 img") || !c.shadowRoot.querySelector(".p1 .drw")?.style.background) fail("the colour did not paint it");
  if (c.shadowRoot.querySelector(".p2").textContent.trim() || c.shadowRoot.querySelector("svg, script") || window.hxRan) fail("something of it got onto the page");
});
test("Canvas card: a file of your own can follow a device, a video goes on playing, and an upload gets its link", async () => {
  const c = canvas([{ type: "media", src: "/local/{weather.home}.png", name: "Sky" }, { type: "media", src: "/local/a.mp4?x=1", fit: "fill" }, { type: "media", src: "media-source://media_source/local/b.webp" }, { type: "media", src: "weather", entity: "weather.home" }]);
  let asked = 0; const states = { ...c._h.states, "weather.home": { entity_id: "weather.home", state: "rainy", attributes: {}, last_updated: "a" } }, callWS = async (m) => (m.type === "media_source/resolve_media" ? (asked++, { url: "/media/local/b.webp?authSig=1" }) : null); await comes("the file", () => c.shadowRoot.querySelector("[data-film]")); c._links = {}; c.hass = { ...c._h, states, callWS };
  const q = (s) => c.shadowRoot.querySelector(s), v = await comes("the video", () => q(".p1 video"));
  if (!q(".p0 img").src.endsWith("/local/rainy.png") || !v.muted || !v.loop) fail(q(".p0").innerHTML); await comes("the link", () => q(".p2 img")?.src.includes("authSig=1")); if (!q(".p3 video").src.endsWith("wx-rain.mp4")) fail(q(".p3").innerHTML);
  c.hass = { ...c._h, states: { ...states, "weather.home": { ...states["weather.home"], state: "snowy", last_updated: "b" } } }; await comes("the snow", () => q(".p0 img").src.endsWith("/local/snowy.png") && q(".p3 video").src.endsWith("wx-snow.mp4"));
  if (q(".p1 video") !== v || asked !== 1) fail(`it started over, or asked ${asked} times`);
  const m = canvas([{ type: "media", src: "{media_player.den.entity_picture}" }]); m.hass = { ...m._h, states: { ...m._h.states, "media_player.den": { entity_id: "media_player.den", state: "playing", attributes: { entity_picture: "/api/cover?id=1&t=2" }, last_updated: "a" } } }; await comes("the cover", () => m.shadowRoot.querySelector(".p0 img")?.src.endsWith("/api/cover?id=1&t=2"));
});
test("Canvas editor: files, links and drawings dropped or pasted on the card become pieces, or fill the empty one", async () => {
  const st = studio({ pieces: [{ type: "media", at: [0, 0, 6, 4] }, { type: "clock", at: [6, 0, 6, 4] }] }); await wait(80);
  try {
    const sent = [], svg = '<svg viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>'; st._h = { ...st._h, fetchWithAuth: async (url, o) => { sent.push([url, o.body.get("file").name]); return { ok: !url.includes("media_source") || !st._no, json: async () => ({ id: "abc", media_content_id: "media-source://media_source/local/./v.mp4" }) }; } };
    const data = (files, text) => { const d = new DataTransfer(); for (const f of files) d.items.add(f); if (text) d.setData("text/plain", text); return d; }, box = st._els?.[0] || st._pc(0), r = box.getBoundingClientRect(), stage = st.shadowRoot.querySelector(".stage");
    stage.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, dataTransfer: data([new File(["x"], "a.png", { type: "image/png" })]) }));
    await comes("the picture in the empty piece", () => st._c.pieces[0].src === "/api/image/serve/abc/original"); if (st._c.pieces.length !== 2) fail("it added one too");
    const paste = (d) => window.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: d })); paste(data([], svg)); await comes("the drawing", () => st._c.pieces.find((p) => p.svg === svg));
    paste(data([new File(["x"], "my film.mp4", { type: "video/mp4" })])); await comes("the video", () => st._c.pieces.find((p) => p.src === "media-source://media_source/local/v.mp4")); if (!/^halcyon-\d+\.mp4$/.test(sent.at(-1)[1])) fail(sent.at(-1)[1]);
    st._c.layout = "free"; st._boxes(); if (!st._g.free) fail("not free");  const m = st._c.pieces.length; stage.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, clientX: r.left + 40, clientY: r.top + 300, dataTransfer: data([new File([svg], "a.svg", { type: "image/svg+xml" })]) })); await comes("the drawing, placed freely", () => st._c.pieces.length === m + 1);
    const n = st._c.pieces.length; paste(data([], "just words")); paste(data([new File(["x"], "a.pdf", { type: "application/pdf" })])); st._no = true; paste(data([new File(["x"], "b.mp4", { type: "video/mp4" })])); await wait(80); if (st._c.pieces.length !== n) fail("something else got on");
  } finally { st.remove(); }
});
test("Canvas card: a piece reaches the card's edges, on a grid and placed freely, and what lies on it stays on it on a phone", async () => {
  for (const layout of [undefined, "free"]) {
    const c = canvas([{ type: "shape", edges: true, at: [0, 0, 12, 4] }, { type: "effect", look: "rain", edges: true, at: [0, 0, 12, 4] }, { type: "text", text: "Hi", at: [0, 5, 12, 1] }], layout ? { layout } : {}); await sized(c, 400);
    await comes("the edges", () => c.shadowRoot.querySelector("style")?.textContent.includes("--pd"));
    const card = c.shadowRoot.querySelector(".cv").getBoundingClientRect(); for (const k of [0, 1]) { const r = c.shadowRoot.querySelector(`.p${k}`).getBoundingClientRect(); for (const s of ["left", "right", "top"]) if (Math.abs(r[s] - card[s]) > 1.5) fail(`${layout} ${k}: ${s} is ${Math.round(r[s] - card[s])} px off`); if (r.bottom > card.bottom - 40) fail("it reached down too"); }
  }
});
test("Canvas card: the days of a forecast can lie under each other, with icons in colour", async () => {
  const c = canvas([{ type: "weather", entity: "weather.home", show: "days", layout: "rows", icons: "color", count: 3, at: [0, 0, 12, 4] }]); await sized(c, 400);
  c._fcs = { "weather.home|daily": [["sunny", 20], ["rainy", 18], ["cloudy", 16]].map(([condition, temperature], n) => ({ datetime: new Date(Date.UTC(2026, 0, 5 + n, 12)).toISOString(), condition, temperature, templow: 9 })) }; c._redraw();
  const l = await comes("the rows", () => { const x = [...c.shadowRoot.querySelectorAll(".wxd")]; return x.length === 3 && x[1].getBoundingClientRect().top >= x[0].getBoundingClientRect().bottom - 1 && x; });
  const [sun, rain] = l.map((x) => getComputedStyle(x.querySelector("ha-icon")).color); if (sun === rain) fail("the icons have one colour"); if (l[0].firstElementChild.textContent.length < 5) fail("the day's name is short");
});
test("Canvas editor: a piece can show only while a device says one of a few things, and fields stand apart", async () => {
  const st = studio({ pieces: [{ type: "picture", entity: "camera.door", at: [0, 0, 12, 3] }] }); await wait(60);
  try {
    const r = st.shadowRoot, showing = () => r.querySelector(".props select[aria-label='Show it']"); st._pick(0); st._tab = "show"; st._panel(); await wait(30);
    const put = async (v) => { const s = showing(); s.value = v; s.onchange(); await wait(40); }, vis = () => JSON.stringify(st._c.pieces[0].visibility);
    await put("above"); if (st._c.pieces[0].visibility[0].entity) fail("a camera is no reading");
    const f = showing().closest(".f"), kids = [...f.children].filter((x) => !x.matches(".lab, small")).map((x) => x.getBoundingClientRect()); for (let k = 1; k < kids.length; k++) if (kids[k].top - kids[k - 1].bottom < 6) fail(`${kids[k].top - kids[k - 1].bottom} px between two fields`);
    st._c.pieces[0].visibility = [{ condition: "state", entity: "light.desk", state: "docked" }]; st._panel(); await wait(30); if (showing().value !== "is") fail("it is not read as 'a device says'");
    const b = [...r.querySelectorAll(".props .sev button")]; b.find((x) => x.getAttribute("aria-pressed") === "false").click(); await wait(40); if (st._c.pieces[0].visibility[0].state.length !== 2) fail(vis());
  } finally { st.remove(); }
});
test("Canvas card: a piece changes its looks with a device, and moves while it is told to", async () => {
  const on = [{ condition: "state", entity: "light.hall", state: "on" }], c = canvas([{ type: "text", text: "Closed", entity: "light.hall", motion: "spin", motion_while: "on", changes: [{ when: on, text: "Open", color: "#ff0000", type: "clock", at: [5, 5, 1, 1] }, { when: [{ condition: "state", entity: "light.hall", state: "blue" }], text: "Blue" }] }, { type: "shape", motion: "nothing" }, { type: "icon", icon: "mdi:fan", motion: "spin", at: [0, 4, 12, 3] }]);
  const p = () => c.shadowRoot.querySelector(".p0"), say = async (state) => { c.hass = { ...c._h, states: { ...c._h.states, "light.hall": { ...c._h.states["light.hall"], state, last_updated: state } } }; await wait(40); };
  await comes("the file", () => c.shadowRoot.querySelector(".p1 .shb")); if (c.shadowRoot.querySelector(".p1").style.animation) fail("an unknown movement moves"); if (getComputedStyle(c.shadowRoot.querySelector(".p2 .ic")).animationName !== "hx-mv-spin" || c.shadowRoot.querySelector(".p2").style.animation) fail("an icon does not turn around its own middle");
  await say("off"); if (p().textContent.trim() !== "Closed" || p().style.animation || p().style.color) fail(`off: ${p().outerHTML}`);
  await say("on"); if (p().textContent.trim() !== "Open" || p().style.color !== "rgb(255, 0, 0)" || !p().style.animation.includes("hx-mv-spin") || !p().matches(".k-text")) fail(`on: ${p().outerHTML}`);
  await say("blue"); if (p().textContent.trim() !== "Blue" || p().style.color) fail(`blue: ${p().outerHTML}`);
  if (canvas([{ type: "text", text: "a", changes: [{ when: on }] }])._deps()[0] !== "light.hall") fail("it does not follow the device in its rule");
});
test("Canvas editor: a change is added, tried and removed, and trying it changes nothing on the card itself", async () => {
  const st = studio({ pieces: [{ type: "text", text: "Hi", entity: "light.hall", at: [0, 0, 12, 1] }, { type: "clock", at: [0, 1, 12, 1] }] }); await wait(60);
  try {
    const r = st.shadowRoot, press = async (t) => { const b = [...r.querySelectorAll(".props button")].find((x) => x.textContent.trim() === t); if (!b) fail(`no ${t}`); b.click(); await wait(40); }, says = () => st._card.shadowRoot.querySelector(".p0").textContent.trim();
    st._pick(0); st._tab = "look"; st._panel(); await wait(30); await press("Add a change"); if (st._c.pieces[0].changes?.[0].when[0].entity !== "light.hall") fail(JSON.stringify(st._c.pieces[0]));
    const w = r.querySelector(".props .stg textarea"); w.value = "Bye"; w.oninput(); await comes("the words", () => st._c.pieces[0].changes[0].text === "Bye"); await wait(300);
    st._pick(0); st._panel(); await press("Try it"); await comes("the change", () => says() === "Bye"); const kept = JSON.stringify(st._c); st._pick(1); await wait(40); if (says() !== "Hi" || JSON.stringify(st._c) !== kept) fail("trying it stayed");
    st._pick(0); await wait(30); await press("Remove"); if (st._c.pieces[0].changes) fail("the change stayed");
  } finally { st.remove(); }
});
test("Canvas editor: a progress bar offers the device's own details, other readings and ends", async () => {
  const st = studio({ pieces: [{ type: "progress", entity: "fan.purifier", at: [0, 0, 12, 1] }] }), h = st._h, put = (id, state, attributes = {}) => ({ [id]: { entity_id: id, state, attributes, last_updated: "a" } });
  st.hass = { ...h, devices: { ...h.devices, d1: { name: "Purifier" } }, entities: { ...h.entities, "fan.purifier": { device_id: "d1" }, "sensor.pm": { device_id: "d1" }, "sensor.max_pm": { device_id: "d1" }, "sensor.words": { device_id: "d1" } },
    states: { ...h.states, ...put("fan.purifier", "on", { friendly_name: "Purifier", percentage: 40, filter_left: 80, max_hours: 500, mode: "auto" }), ...put("sensor.pm", "12", { friendly_name: "Purifier PM2.5" }), ...put("sensor.max_pm", "60", { friendly_name: "Purifier Max PM" }), ...put("sensor.words", "good") } }; await wait(60);
  try {
    const r = st.shadowRoot, open = async () => { st._pick(0); st._tab = "what"; st._panel(); await wait(30); }, field = (n) => [...r.querySelectorAll(".props .f")].find((x) => x.querySelector(":scope > .lab")?.textContent === n), piece = () => st._c.pieces[0];
    const choose = async (n) => { await open(); field("What it follows").querySelector(".cur").click(); const o = [...field("What it follows").querySelectorAll(".o")], x = o.find((q) => q.querySelector("b").textContent === n); if (!x) fail(`no ${n} in ${o.map((q) => q.textContent)}`); x.click(); await wait(60); return o.map((q) => q.querySelector("b").textContent); };
    const all = await choose("Filter left"); if (all.includes("Mode") || all.some((x) => /words/i.test(x))) fail(`words to follow: ${all}`); if (piece().attribute !== "filter_left") fail(JSON.stringify(piece()));
    await open(); const chip = (n, t) => [...field(n).querySelectorAll(".sev .b")].find((x) => x.textContent === t); if (!chip("Full at", "Max hours: 500")) fail(field("Full at").textContent); chip("Full at", "Max hours: 500").click(); await wait(40); if (piece().max !== 500) fail("the number was not taken");
    await open(); chip("Full at", "Max PM: 60").click(); await wait(60); if (piece().max !== "sensor.max_pm") fail(JSON.stringify(piece())); await comes("its end", () => st._pc(0)?.querySelector("[aria-valuemax='60']")); if (!st._card._deps().includes("sensor.max_pm")) fail("it does not follow the end");
    await choose("PM2.5"); if (piece().entity !== "sensor.pm" || piece().attribute) fail(JSON.stringify(piece())); await choose("A number or template of my own"); if (piece().value !== "") fail(JSON.stringify(piece())); await open(); if (!field("What it follows").querySelector("textarea")) fail("nowhere to write it");
    await choose("Its state"); if ("value" in piece()) fail(JSON.stringify(piece()));
  } finally { st.remove(); }
});
// ----- the editor's shortcuts: a menu, words on the card, looks, the search, saved pieces, styles and trying the card
const comfy = async (pieces, more) => { const st = studio({ pieces, ...more }); await wait(80); return { st, r: st.shadowRoot, P: () => st._c.pieces, item: (n) => [...st.shadowRoot.querySelectorAll(".menu button")].find((b) => b.querySelector("span").textContent === n) || fail(`no ${n} in the menu: ${[...st.shadowRoot.querySelectorAll(".menu button")].map((b) => b.textContent)}`),
  right: (el) => { const q = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent("contextmenu", { bubbles: true, composed: true, cancelable: true, pointerType: "mouse", button: 2, clientX: q.x + 10, clientY: q.y + 10 })); }, key: (el, key, m = {}) => el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true, ...m })) }; };
const PAIR = () => [{ type: "button", entity: "light.desk", name: "Desk", color: "orange", look: "outline", corners: 4, tap_action: { action: "toggle" }, at: [0, 0, 6, 2] }, { type: "button", entity: "light.desk", at: [6, 0, 6, 2] }, { type: "text", text: "Hello", at: [0, 2, 12, 1] }];
test("Canvas editor: a right-click opens a menu that works with the keys, and a piece changes into another kind", async () => {
  const { st, r, P, item, right, key } = await comfy(PAIR());
  try {
    right(st._els[0]); if (st._sel !== 0) fail("the piece isn't picked"); const m = r.querySelector(".menu"); if (!m || r.activeElement !== m.querySelector("button")) fail("the menu has no focus");
    key(r.activeElement, "ArrowUp"); if (!/Remove/.test(r.activeElement.textContent)) fail(r.activeElement.textContent); key(r.activeElement, "Tab"); if (r.querySelector(".menu")) fail("still open"); if (P().length !== 3) fail("a key went to the card");
    right(st._els[0]); item("Change into").click(); item("Slider").click(); await wait(60); const p = P()[0]; if (p.type !== "slider" || p.entity !== "light.desk" || p.name !== "Desk" || p.color !== "orange" || p.corners !== 4 || p.look || p.tap_action || String(p.at) !== "0,0,6,2") fail(JSON.stringify(p));
    st._undoIt(); if (P()[0].type !== "button") fail("Undo"); right(st._els[2]); if ([...r.querySelectorAll(".menu span")].some((x) => x.textContent === "Change into")) fail("a text has nothing to change into"); window.dispatchEvent(new PointerEvent("pointerdown")); if (r.querySelector(".menu")) fail("a tap beside it leaves it open");
  } finally { st.remove(); }
});
test("Canvas editor: words are written right on the card, Enter keeps them and Esc doesn't", async () => {
  const { st, r, P, key } = await comfy(PAIR());
  try {
    const write = (i, text, k) => { st._pick(i); st._stage.focus(); key(st._stage, "Enter"); const b = r.querySelector(".inl"); if (!b) fail("nowhere to write"); b.value = text; key(b, k); if (r.querySelector(".inl")) fail("still there"); };
    write(2, "Good morning", "Enter"); if (P()[2].text !== "Good morning") fail(P()[2].text); write(2, "No", "Escape"); if (P()[2].text !== "Good morning") fail("Esc kept it");
    write(1, "Lamp", "Enter"); if (P()[1].name !== "Lamp") fail(JSON.stringify(P()[1])); write(1, "", "Enter"); if ("name" in P()[1]) fail("an empty name is the device's own"); st._undoIt(); if (P()[1].name !== "Lamp") fail("one step to undo");
    st._pick(2); st._ov.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })); if (!r.querySelector(".inl")) fail("a double-click"); key(r.querySelector(".inl"), "Escape");
  } finally { st.remove(); }
});
test("Canvas editor: a look goes from one piece to others, and several change at once", async () => {
  const { st, r, P, key } = await comfy(PAIR());
  try {
    st._pick(0); key(st._stage, "c", { code: "KeyC", ctrlKey: true, altKey: true }); st._pickMany([1, 2]); key(st._stage, "v", { code: "KeyV", ctrlKey: true, altKey: true });
    const [, b, t] = P(); if (b.color !== "orange" || b.look !== "outline" || b.name || t.color !== "orange" || t.look || t.text !== "Hello") fail(JSON.stringify([b, t]));
    st._pickMany([0, 1, 2]); st._tabM = "look"; st._panel(); const f = (n) => [...r.querySelectorAll(".pane:not([hidden]) .f")].find((x) => x.querySelector(".lab").textContent === n); [...f("Weight").querySelectorAll("button")].find((x) => x.textContent === "Bold").click(); if (!P().every((p) => p.bold === true)) fail(JSON.stringify(P()));
    st._undoIt(); if (P().some((p) => p.bold)) fail("one step to undo");
  } finally { st.remove(); }
});
test("Canvas editor: the search finds pieces and devices, and adds them", async () => {
  const { st, r, P, key } = await comfy([]);
  try {
    key(st._stage, "/"); const q = r.querySelector(".find input"); if (r.activeElement !== q) fail("/ goes to it"); const type = (v) => { q.value = v; q.dispatchEvent(new Event("input")); return [...r.querySelectorAll(".found .o b")].map((x) => x.textContent); };
    if (type("gaug")[0] !== "Gauge") fail(type("gaug").join()); if (r.querySelectorAll(".kinds:not([hidden])").length) fail("the kinds are still there"); key(q, "Enter"); await wait(60); if (P()[0]?.type !== "progress" || P()[0].look !== "gauge") fail(JSON.stringify(P()));
    type("climate.living"); key(q, "Enter"); await wait(60); if (P()[1]?.type !== "part" || P()[1].entity !== "climate.living_room") fail(JSON.stringify(P())); type("light.desk"); key(q, "Enter"); await wait(60); if (P()[2]?.type !== "button" || P()[2].entity !== "light.desk") fail(JSON.stringify(P()));
    if (type("zzqq").length || !/Nothing found/.test(r.querySelector(".found").textContent)) fail("nothing to find"); st._find(""); if (r.querySelectorAll(".kinds:not([hidden])").length !== 1) fail("the kinds are gone");
  } finally { st.remove(); }
});
test("Canvas editor: pieces are saved to use again, next to what another window saved", async () => {
  const S = customElements.get("halcyon-canvas-studio"), was = S._kept; let kept = null, down = false; const { st, r, P, right, item } = await comfy(PAIR());
  try {
    st._h = { ...st._h, callWS: async (m) => { if (down) throw new Error("no answer"); if (m.type === "frontend/get_user_data") return { value: kept }; if (m.type === "frontend/set_user_data") { if (m.key !== "halcyon_pieces") fail(m.key); kept = JSON.parse(JSON.stringify(m.value)); return null; } return {}; } }; S._kept = undefined; await st._mine();
    kept = [{ id: "a", name: "From elsewhere", clip: st._clipOf([2]) }]; st._pickMany([0, 1]); right(st._els[0]); item("Save to use again").click(); const f = r.querySelector(".ask form"); f.querySelector("input").value = "Two <b>lamps"; f.requestSubmit(); await wait(60);
    if (kept.length !== 2 || kept[1].name !== "Two <b>lamps") fail(JSON.stringify(kept)); const row = [...r.querySelectorAll(".mine:not([hidden]) .kept")][1]; if (!row || row.querySelector("b").textContent !== "Two <b>lamps") fail("not under Saved"); row.querySelector(".o").click(); await wait(60); if (P().length !== 5 || P()[3].name !== "Desk") fail(JSON.stringify(P()));
    [...r.querySelectorAll(".kept .ic")][0].click(); r.querySelector(".ask .red").click(); await wait(60); if (kept.length !== 1 || kept[0].name !== "Two <b>lamps") fail(JSON.stringify(kept)); down = true; await st._store1(() => []); if (kept.length !== 1 || !/couldn't be saved/.test(r.querySelector(".toast").textContent)) fail("a failure isn't told");
  } finally { S._kept = was; st.remove(); }
});
test("Canvas editor: a style is one tap, and its words stay readable", async () => {
  const { st, r } = await comfy(PAIR(), { see_through: 50, accent: "red" });
  try {
    const go = async (n) => { [...r.querySelectorAll(".stl button")].find((b) => b.textContent === n).click(); await wait(60); if (r.querySelector('.stl [aria-pressed="true"]')?.textContent !== n) fail(`${n} isn't marked`); return getComputedStyle(st._card.shadowRoot.querySelector(".cv")).color; };
    if ((await go("Night")) !== "rgb(255, 255, 255)" || st._c.see_through != null || st._c.accent !== "red") fail(JSON.stringify(st._c)); for (const b of st._card.shadowRoot.querySelectorAll(".bt:not(.on) .bubble")) if (getComputedStyle(b).color !== "rgb(255, 255, 255)") fail(`an icon in ${getComputedStyle(b).color}`); const c = (await go("Paper")).match(/\d+/g).map(Number); if (Math.max(...c) > 80) fail(`Paper with ${c}`); await go("Theme's"); if (st._c.gradient || st._c.background) fail(JSON.stringify(st._c));
  } finally { st.remove(); }
});
test("Canvas editor: Try it makes the card real, and editing goes on where it was", async () => {
  const { st, r, P, key } = await comfy([...PAIR(), { type: "button", entity: "light.desk", tap_action: { action: "navigate", navigation_path: "/elsewhere" }, at: [0, 3, 6, 2] }]);
  try {
    const b = (i) => st._card.shadowRoot.querySelector(`.p${i} button, button.p${i}, .p${i}`), at = location.href, had = JSON.stringify(P()); b(0).click(); called(); r.querySelector('[data-do="try"]').click(); await wait(60); if (getComputedStyle(st._ov).display !== "none") fail("the outlines are in the way");
    find(st._card, ".p0 .k-button, .k-button.p0, .k-button").click(); called(["light.toggle", on("light.desk")]); [...st._card.shadowRoot.querySelectorAll(".k-button")].at(-1).click(); await wait(30); if (location.href !== at || !/\/elsewhere/.test(r.querySelector(".toast")?.textContent)) fail("it left the page");
    key(st._stage, "Delete"); if (JSON.stringify(P()) !== had) fail("a key changed the card"); r.querySelector('[data-do="untry"]').click(); await wait(60); if (st._trying || !st._card._studio || Object.hasOwn(st._card, "_hassAction") || getComputedStyle(st._ov).display === "none") fail("editing isn't back");
  } finally { st.remove(); }
});
test("Canvas editor: a photo up to the card's edges stays there while a new piece is dragged in and dropped", async () => {
  const { st, r } = await comfy([{ type: "shape", edges: true, at: [0, 0, 12, 6] }, { type: "text", text: "Hi", at: [0, 0, 4, 1] }], { layout: "free" }), wide = () => Math.round(st._pc(0).getBoundingClientRect().width), was = wide(), t = r.querySelector('.t[data-kind="text"]'), o = st._ov.getBoundingClientRect(), to = (type, x, y) => t.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, button: 0, pointerId: 1, bubbles: true }));
  t.setPointerCapture = () => {}; const b = t.getBoundingClientRect(); to("pointerdown", b.x + 5, b.y + 5); to("pointermove", o.x + 60, o.y + 60); to("pointermove", o.x + o.width / 2, o.y + o.height / 2); if (!r.querySelector(".ghost")) fail("nothing is dragged"); if (wide() !== was) fail(`${wide()} wide while dragging, not ${was}`);
  to("pointerup", o.x + o.width / 2, o.y + o.height / 2); await wait(60); if (st._c.pieces.length !== 3) fail("it was not added"); if (wide() !== was) fail(`${wide()} wide after the drop, not ${was}`);
});
test("Canvas card: a forecast comes also when the card gets its first state before it is on the page, and again after it was away", async () => {
  const el = document.createElement("halcyon-canvas-card"), h = home(); let asked = 0;
  el.setConfig({ type: "custom:halcyon-canvas-card", pieces: [{ type: "weather", entity: "weather.home", show: "days" }] });
  el.hass = { ...h, states: { ...h.states, "weather.home": { entity_id: "weather.home", state: "sunny", attributes: { temperature: 20 } } }, connection: { ...h.connection, subscribeMessage: (cb, q) => { if (q.type === "weather/subscribe_forecast") { asked++; setTimeout(() => cb({ forecast: [{ datetime: new Date().toISOString(), condition: "sunny", temperature: 21 }] }), 0); } return Promise.resolve(() => {}); } } };
  document.body.append(el); await comes("the forecast", () => el.shadowRoot.querySelector(".wxd")); el.remove(); document.body.append(el); if (asked !== 2) fail(`asked ${asked} times`); el.remove();
});
test("Canvas card: a device panel's part takes text sizes, a scale and colours of its own", async () => {
  const c = canvas([{ type: "part", entity: "climate.living_room", part: "target", text_size: 90, small_size: 22, scale: 120, color: "#ff0000", at: [0, 0, 12, 5] }]);
  const inner = await comes("the panel", () => c.shadowRoot.querySelector("halcyon-adaptive-card")?.shadowRoot?.querySelector(".big b"));
  if (getComputedStyle(inner).fontSize !== "90px") fail(`the number is ${getComputedStyle(inner).fontSize}`);
  if (inner.getRootNode().host._c.look.scale !== 120) fail("no scale");
});
test("Canvas editor: a basic element is added as itself, and the target temperature comes apart into pieces", async () => {
  const st = studio({ pieces: [{ type: "part", entity: "climate.living_room", part: "target", at: [0, 0, 12, 4] }] }); await wait(80);
  try {
    st.shadowRoot.querySelector('[data-pal="1"]').click(); if (st.shadowRoot.querySelectorAll(".kinds")[0].hidden !== true) fail("the pieces are still there");
    st._pick(0); st._do("apart"); await wait(60); const l = st._c.pieces;
    if (l.map((p) => p.type).join() !== "shape,icon,reading,icon,text" || new Set(l.map((p) => p.group)).size !== 1 || l[1].tap_action.by !== "down") fail(JSON.stringify(l));
    for (const k of [...st.shadowRoot.querySelectorAll(".kinds")[1].children].map((b) => b.dataset.kind)) { st._add(k); await wait(20); for (const t of ["what", "look", "tap", "show"]) { st._tab = t; st._panel(); } }
    const made = st._c.pieces.map((p) => p.type + (p.shape || p.look || "")); for (const k of ["shapecircle", "shapearc", "progressring", "progressgauge", "loader", "table", "line", "text"]) if (!made.includes(k)) fail(`no ${k} in ${made}`);
    if (st._c.pieces.some((p) => p.type.includes(":"))) fail("a piece kept the name of its button");
  } finally { st.remove(); }
});

// ---------- Every card and every pop-up at once, in homes that try to break them: hostile text, broken homes, names for
// screen readers and memory. They are in sweeps.js; node tests/test_cards.mjs "every card" runs only these
for (const [name, run] of Object.entries(sweeps({ ha, wait, fail, errors, configs: SWEEP }))) test(name, run);

// ---------- Every test above runs here, in the order it was written. Nothing goes below this: a test added after it would never run
// A test gets LONGEST seconds. One that takes longer fails by name and the next one starts, where the whole run used to end without a result.
// After GIVE_UP of those the run stops: by then something every test needs is broken, and each of the others would wait as long.
const LONGEST = 30, GIVE_UP = 3, later = window.setTimeout.bind(window), unset = window.clearTimeout.bind(window);
// what tests change on the page for a while. A test that was given up on never puts it back, so the run does
const theirs = Object.fromEntries(["Date", "setTimeout", "clearTimeout", "setInterval", "clearInterval", "matchMedia", "loadCardHelpers"].map((k) => [k, window[k]])), pushState = history.pushState;
const results = [], only = new URLSearchParams(location.search).get("only")?.toLowerCase(), mine = Object.entries(tests).filter(([name]) => !only || name.toLowerCase().includes(only));
let late = 0;
for (const [name, run] of mine) {
  if (late >= GIVE_UP) break;
  errors.length = 0; let problem = "", timer, over = false;
  await fetch("/now", { method: "POST", body: name }).catch(() => {});
  const began = performance.now(), going = Promise.resolve().then(run);
  going.catch(() => {}); // a test that was given up on can still fail later, and that is no other test's error
  try {
    await Promise.race([going, new Promise((_, no) => { timer = later(() => { over = true; no(new Error(`did not end in ${LONGEST} seconds`)); }, LONGEST * 1000); })]);
    await wait(0); if (errors.length) problem = `error on the page: ${errors.join("; ")}`;
  } catch (e) { problem = e.message; if (over) { late++; Object.assign(window, theirs); history.pushState = pushState; } }
  unset(timer);
  results.push({ name, problem, seconds: (performance.now() - began) / 1000 });
}
await fetch("/results", { method: "POST", body: JSON.stringify({ results, buttons, longest: LONGEST, left: mine.length - results.length }) });

// Verve: routing, the floating dock, backup and restore, and the example planner.
import { ctx } from "./ctx.js";
import { load, save, persistent } from "./store.js";
import { today, newData, exportJson, parseImport, mergeData, usedImages } from "./core.js";
import { exportImages, importImages, tidyImages, clearImages, putImage, imagesPersistent } from "./images.js";
import { initBubbles, bubblesOn, setBubbles } from "./motion.js";
import { buildExample } from "./demo.js";
import { h, icon, put, plural, download, field, val, eyebrow, notice } from "./ui.js";
import { viewToday } from "./v-today.js";
import { viewPlan, viewPost } from "./v-plan.js";
import { viewIdeas } from "./v-ideas.js";
import { viewStyle, viewCloset, viewItem, viewLooks, viewPalette } from "./v-style.js";
import { viewDeals, viewDeal } from "./v-deals.js";
import { viewRecap } from "./v-recap.js";
import { hasPin, setPin, checkPin, clearPin, validPin, lockSupported } from "./lock.js";
import { viewRecipes, viewRecipe, viewRecipeForm, viewDiary, viewQuick, viewQuickRecipe } from "./v-kitchen.js";
import { viewAbout, viewCredits } from "./v-about.js";
import { viewStudio, viewCollection, viewCollectionForm, viewShoot, viewClient } from "./v-studio.js";
import { viewBoards, viewBoard } from "./v-board.js";
import { viewWeek, viewInsights, viewHooks } from "./v-plan2.js";
import { viewWardrobe, viewCapsule } from "./v-wardrobe.js";
import { viewKit, viewKitEdit, viewInvoice, viewLookbook } from "./v-kit.js";
import { openCapture } from "./capture.js";
import { THEMES, getTheme, setTheme, applyTheme } from "./theme.js";
import { SCHEMAS } from "./schema.js";

const $ = (id) => document.getElementById(id);
const NAV = [["#/", "Today", "today"], ["#/plan", "Plan", "plan"], ["#/ideas", "Ideas", "ideas"], ["#/style", "Style", "style"], ["#/kitchen", "Kitchen", "kitchen"], ["#/deals", "Deals", "deals"], ["#/studio", "Studio", "studio"]];

ctx.data = load();
ctx.commit = (d) => { ctx.data = d; save(d); };
ctx.say = (m) => { const l = $("live"); l.textContent = ""; setTimeout(() => (l.textContent = m), 30); };
ctx.go = (hash) => { if (location.hash === hash) render(true); else location.hash = hash; };
ctx.refresh = () => render(false);

const isEmpty = (d) => !["posts", "ideas", "inspo", "reminders", "meals", "recipes", "closet", "looks", "deals", ...Object.keys(SCHEMAS)].some((k) => d[k].length);

// ---- your data ---------------------------------------------------------------------------------------------------
async function loadExample() {
  const { data, images } = buildExample(today()); for (const [k, v] of Object.entries(images)) await putImage(k, v);
  ctx.commit({ ...data, meta: { ...data.meta, example: true } }); ctx.say("Example planner loaded."); ctx.go("#/");
}
async function startFresh() {
  await clearImages(); ctx.commit({ ...newData(), profile: ctx.data.profile }); ctx.say("Started fresh."); ctx.go("#/");
}
function viewYou() {
  const d = ctx.data; const box = h("div", { class: "view formview" }); let msg = null;
  const nameForm = h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); ctx.commit({ ...ctx.data, profile: { name: val(nameForm, "pf-name").trim().slice(0, 40) } }); ctx.say("Name saved."); } },
    field({ id: "pf-name", label: "What should Verve call you?", value: d.profile.name, hint: "Used in the greeting on Today. Optional." }, {}), h("button", { class: "btn", type: "submit" }, "Save name"));
  const status = h("p", { class: "muted", role: "status" });
  const note = (t) => { status.textContent = t; ctx.say(t); };
  const exportBtn = h("button", { class: "btn", type: "button", onclick: async () => { const imgs = await exportImages([...usedImages(ctx.data)]); download(`verve-backup-${today()}.json`, exportJson(ctx.data, imgs), "application/json"); note("Backup downloaded."); } }, icon("download"), "Download a backup");
  const importIn = h("input", { id: "restore", type: "file", accept: "application/json,.json", onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return; if (f.size > 40e6) { note("That file is too large to be a Verve backup."); return; }
    const r = parseImport(await f.text()); if (!r.ok) { note(r.error); return; }
    await importImages(r.images); const m = mergeData(ctx.data, r.data); ctx.commit(m.data); note(m.added ? `Restored. ${plural(m.added, "item")} added.` : "Restored. Everything in that backup was already here."); } });
  put(box, h("h1", { tabindex: "-1" }, "Your ", h("em", {}, "space")), h("p", { class: "lede" }, "Everything lives in this browser. A backup keeps a copy you can restore anywhere."),
    h("section", { class: "card", "aria-labelledby": "yh-1" }, h("h2", { id: "yh-1" }, "About you"), nameForm),
    h("section", { class: "card", "aria-labelledby": "yh-2" }, h("h2", { id: "yh-2" }, "Back up and restore"), h("p", { class: "muted" }, "A backup includes your photos. Restoring adds what is missing and never removes anything you already have."), h("div", { class: "actions" }, exportBtn),
      h("div", { class: "field" }, h("label", { for: "restore" }, "Restore from a backup file"), importIn), status,
      !persistent ? notice("soft", "This browser is blocking storage, so changes will be lost when you close the tab. Download a backup before you leave.") : !imagesPersistent() ? notice("soft", "Photos cannot be saved in this browser, so they will be lost when you close the tab.") : null),
    themeCard(), lockCard(), installCard(),
    h("section", { class: "card", "aria-labelledby": "yh-3" }, h("h2", { id: "yh-3" }, "A fresh start"), h("p", { class: "muted" }, "Explore a lived-in example, or clear everything and begin with your own."),
      h("div", { class: "actions" }, h("button", { class: "btn ghost", type: "button", onclick: () => { if (isEmpty(ctx.data) || confirm("Replace what is here with the example? Download a backup first if you want to keep it.")) loadExample(); } }, "Explore an example"),
        h("button", { class: "btn danger", type: "button", onclick: () => { if (confirm("Delete everything in Verve on this device? This cannot be undone.")) startFresh(); } }, icon("trash"), "Clear everything"))));
  return box;
}

function themeCard() {
  const box = h("section", { class: "card", "aria-labelledby": "th-h" });
  const cur = getTheme();
  put(box, h("h2", { id: "th-h" }, "Colours"), h("p", { class: "muted" }, "Choose how Verve looks. Kept on this device."), h("div", { class: "seg wrapseg", role: "group", "aria-label": "Theme" }, ...Object.entries(THEMES).map(([k, l]) => h("button", { class: "segbtn", type: "button", "aria-pressed": String(k === cur), onclick: (e) => { setTheme(k); for (const b of e.currentTarget.parentElement.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); ctx.say(`${l} theme on.`); } }, l))));
  return box;
}
function lockCard() {
  const box = h("section", { class: "card", "aria-labelledby": "lk-h" }); let msg = "", bad = false;
  function paint() {
    const on = hasPin();
    const form = h("form", { class: "qform", novalidate: true, onsubmit: async (e) => { e.preventDefault(); const p = val(form, "pin-new"), p2 = val(form, "pin-again");
      if (!validPin(p)) { msg = "Use 4 to 8 digits."; bad = true; } else if (p !== p2) { msg = "The two PINs do not match."; bad = true; } else { await setPin(p); msg = on ? "PIN changed." : "PIN set. Verve will ask for it when you open it, and after five idle minutes."; bad = false; ctx.say(msg); armIdle(); paintChrome(route().nav); }
      paint(); } },
      field({ id: "pin-new", label: on ? "New PIN" : "Choose a PIN", type: "password", inputmode: "numeric", hint: "4 to 8 digits.", autocomplete: "new-password" }, {}), field({ id: "pin-again", label: "Type it again", type: "password", inputmode: "numeric", autocomplete: "new-password" }, {}),
      h("div", { class: "actions" }, h("button", { class: "btn", type: "submit" }, on ? "Change PIN" : "Turn on PIN lock"), on ? h("button", { class: "btn ghost", type: "button", onclick: () => { clearPin(); msg = "PIN lock turned off."; bad = false; ctx.say(msg); paint(); paintChrome(route().nav); } }, "Turn off") : null));
    put(box, h("h2", { id: "lk-h" }, "Privacy lock"), h("p", { class: "muted" }, "A PIN keeps casual onlookers out if you share a device. It is a privacy screen, not encryption: it does not protect against someone with technical access to this browser. Forgotten PINs cannot be recovered, only cleared by clearing this site's data."),
      lockSupported() ? [form, msg ? h("p", { class: bad ? "err" : "muted", role: bad ? "alert" : "status" }, msg) : null] : h("p", { class: "muted" }, "This browser does not support the PIN lock here."));
  }
  paint(); return box;
}
let deferred = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e; });
function installCard() {
  const standalone = matchMedia("(display-mode: standalone)").matches;
  return h("section", { class: "card", "aria-labelledby": "in-h" }, h("h2", { id: "in-h" }, "Install Verve"),
    h("p", { class: "muted" }, standalone ? "Verve is installed on this device." : "Add Verve to your home screen or desktop to open it like an app. Once you have visited it, it also opens without a connection."),
    !standalone ? (deferred ? h("button", { class: "btn", type: "button", onclick: async () => { deferred.prompt(); await deferred.userChoice; deferred = null; render(false); } }, icon("download"), "Install the app") : h("p", { class: "small muted" }, "On an iPhone or iPad, open Share and choose Add to Home Screen. On Android or desktop Chrome and Edge, use the install option in the browser menu.")) : null);
}
// ---- the lock screen
let idleTimer = null; const IDLE = 5 * 60 * 1000;
function lockNow() {
  if (!hasPin() || $("lock")) return; let fails = 0, until = 0;
  const err = h("p", { class: "err", role: "alert" }); const input = h("input", { id: "lock-pin", type: "password", inputmode: "numeric", autocomplete: "off", "aria-describedby": "lock-hint" });
  const form = h("form", { novalidate: true, onsubmit: async (e) => { e.preventDefault(); if (Date.now() < until) { err.textContent = "Too many tries. Wait a few seconds and try again."; return; }
    if (await checkPin(input.value)) { unlock(); } else { fails++; input.value = ""; err.textContent = "That PIN is not right."; if (fails >= 5) { until = Date.now() + 30000; fails = 0; err.textContent = "Too many tries. Wait 30 seconds and try again."; } input.focus(); } } },
    h("label", { for: "lock-pin" }, "PIN"), h("p", { class: "hint", id: "lock-hint" }, "Enter your PIN to open Verve."), input, err, h("button", { class: "btn", type: "submit" }, "Unlock"));
  const box = h("div", { id: "lock", class: "lock", role: "dialog", "aria-modal": "true", "aria-labelledby": "lock-h" }, h("div", { class: "lock-card card" }, h("p", { class: "bname" }, "VERVE"), h("h1", { id: "lock-h" }, "Welcome back"), form));
  document.body.append(box); for (const el of ["header.top", "main", "footer.foot", "nav.dock", "#bubbles"]) document.querySelector(el)?.setAttribute("inert", ""); input.focus();
}
function unlock() { $("lock")?.remove(); for (const el of ["header.top", "main", "footer.foot", "nav.dock", "#bubbles"]) document.querySelector(el)?.removeAttribute("inert"); ctx.say("Unlocked."); armIdle(); render(false); }
function armIdle() { clearTimeout(idleTimer); if (!hasPin()) return; idleTimer = setTimeout(lockNow, IDLE); }
for (const ev of ["pointerdown", "keydown", "touchstart"]) addEventListener(ev, () => { if (idleTimer) armIdle(); }, { passive: true });
ctx.lock = lockNow;

// ---- routing ---------------------------------------------------------------------------------------------------------
function route() {
  const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent); const [a, b, c] = p;
  const R = (view, nav, title) => ({ view, nav, title });
  if (!a) return R(viewToday, "today", "Today");
  if (a === "plan") return b === "week" ? R(viewWeek, "plan", "Week board") : b === "insights" ? R(viewInsights, "plan", "Results") : b === "hooks" ? R(viewHooks, "plan", "Hooks calendar") : b ? R(() => viewPost(b, c), "plan", "Post") : R(viewPlan, "plan", "Plan");
  if (a === "ideas") return R(viewIdeas, "ideas", "Ideas");
  if (a === "deals") return b && c === "invoice" ? R(() => viewInvoice(b), "deals", "Invoice") : b ? R(() => viewDeal(b), "deals", "Deal") : R(viewDeals, "deals", "Deals");
  if (a === "studio") return studioRoute(b, c, p[3]);
  if (a === "recap") return R(viewRecap, "today", "Week in review");
  if (a === "style") return !b ? R(viewStyle, "style", "Style") : b === "palette" ? R(viewPalette, "style", "Palette") : b === "wardrobe" ? R(viewWardrobe, "style", "Wardrobe") : b === "capsule" ? R(viewCapsule, "style", "Capsule") : b === "closet" ? (c ? R(() => viewItem(c), "style", "Closet piece") : R(viewCloset, "style", "Closet")) : b === "looks" ? R(viewLooks, "style", "Looks") : R(viewStyle, "style", "Style");
  if (a === "kitchen") return !b ? R(viewRecipes, "kitchen", "Recipes") : b === "diary" ? R(viewDiary, "kitchen", "Food diary") : b === "quick" ? (c ? R(() => viewQuickRecipe(c), "kitchen", "Quick recipe") : R(viewQuick, "kitchen", "Quick meals")) : b === "new" ? R(() => viewRecipeForm(null), "kitchen", "New recipe") : c === "edit" ? R(() => viewRecipeForm(b), "kitchen", "Edit recipe") : R(() => viewRecipe(b), "kitchen", "Recipe");
  if (a === "about") return R(viewAbout, "about", "About");
  if (a === "credits") return R(viewCredits, "about", "Photo credits");
  if (a === "you") return R(viewYou, "you", "Your space");
  return R(viewToday, "today", "Today");
}

function studioRoute(b, c, e) {
  const R = (view, title) => ({ view, nav: "studio", title });
  if (!b) return R(viewStudio, "Studio");
  if (b === "kit") return c === "edit" ? R(viewKitEdit, "Your details") : R(viewKit, "Media kit");
  if (b === "lookbook") return R(() => viewLookbook(c), "Lookbook");
  if (b === "boards") return !c ? R(viewBoards, "Moodboards") : e === "edit" ? R(() => viewCollectionForm("boards", c), "Edit moodboard") : c === "new" ? R(viewBoards, "Moodboards") : R(() => viewBoard(c), "Moodboard");
  if (!(b in SCHEMAS) || b === "wears") return R(viewStudio, "Studio");
  const T = { captions: "Caption bank", shoots: "Shoot days", contacts: "Brand contacts", wishlist: "Wishlist", clients: "Clients and lookbooks", challenges: "Challenges" }[b];
  if (!c) return R(() => viewCollection(b), T);
  if (c === "new" || e === "edit") return R(() => viewCollectionForm(b, c === "new" ? "new" : c), "Edit " + SCHEMAS[b].noun);
  if (b === "shoots") return R(() => viewShoot(c), "Shoot");
  if (b === "clients") return R(() => viewClient(c), "Client");
  return R(() => viewCollectionForm(b, c), "Edit " + SCHEMAS[b].noun);
}

function paintChrome(active) {
  put($("nav"), ...NAV.map(([href, label, k]) => h("li", {}, h("a", { href, class: "dockitem", "aria-current": active === k ? "page" : false }, h("span", { class: "dock-i" }, icon(href)), h("span", { class: "dock-l" }, label)))));
  const on = bubblesOn();
  put($("tools"), h("button", { class: "iconbtn", type: "button", "aria-label": "Quick capture", title: "Quick capture", onclick: (e) => openCapture(e.currentTarget) }, icon("plus")), h("button", { class: "iconbtn", type: "button", "aria-pressed": String(on), "aria-label": "Drifting bubbles", title: "Drifting bubbles", onclick: (e) => { const next = !(document.documentElement.dataset.bubbles === "on"); setBubbles(next); e.currentTarget.setAttribute("aria-pressed", String(next)); ctx.say(next ? "Bubbles on." : "Bubbles off."); } }, icon("bubbles")),
    hasPin() ? h("button", { class: "iconbtn", type: "button", "aria-label": "Lock Verve", title: "Lock Verve", onclick: lockNow }, icon("lock")) : null,
    h("a", { class: "toplink", href: "#/you", "aria-current": active === "you" ? "page" : false }, "You"));
}

function banner() {
  const d = ctx.data;
  if (d.meta.example) return h("div", { class: "notice soft banner" }, h("p", {}, h("strong", {}, "You are exploring an example. "), "Everything here is invented."), h("button", { class: "btn small", type: "button", onclick: () => { if (confirm("Clear the example and begin with your own planner?")) startFresh(); } }, "Begin with my own"));
  if (isEmpty(d) && location.hash.replace(/^#\/?/, "") === "") return h("div", { class: "welcome card" }, h("p", { class: "eyebrow" }, "Welcome"), h("h2", {}, "Begin your studio"), h("p", {}, "Add a first post, or step into a lived-in example to see how everything fits together."),
    h("div", { class: "actions" }, h("a", { class: "btn", href: "#/plan/new" }, icon("plus"), "Plan a post"), h("button", { class: "btn ghost", type: "button", onclick: loadExample }, icon("spark"), "Explore an example")));
  return null;
}

function render(focus = true) {
  const r = route(); const main = $("main"); const y = window.scrollY;
  const flash = ctx.flash ? notice("soft", ctx.flash) : null; ctx.flash = "";
  put(main, flash, r.nav === "today" ? banner() : ctx.data.meta.example ? banner() : null, r.view());
  paintChrome(r.nav); document.title = `${r.title} · Verve`;
  if (focus) { (main.querySelector("h1") ?? main).focus({ preventScroll: true }); window.scrollTo(0, 0); } else window.scrollTo(0, y);
}

applyTheme();
initBubbles();
if ("serviceWorker" in navigator && (location.protocol === "https:" || ["127.0.0.1", "localhost"].includes(location.hostname))) navigator.serviceWorker.register("sw.js").catch(() => {});
addEventListener("hashchange", () => render(true));
render(true);
lockNow(); armIdle();
tidyImages(usedImages(ctx.data));

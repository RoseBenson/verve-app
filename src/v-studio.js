// Studio: the hub, plus the shoot planner, caption bank, contacts, wishlist, clients and challenges. Most of these are one
// generic list-and-form pair driven by schema.js; the shoot call sheet and client page are written by hand.
import { ctx } from "./ctx.js";
import { today, addDays, makeId } from "./core.js";
import { SCHEMAS } from "./schema.js";
import { CATEGORIES, COLOURS } from "./style-engine.js";
import * as S from "./studio-core.js";
import { h, icon, put, plural, fmtDate, field, errorSummary, eyebrow, val, polaroid, chip } from "./ui.js";
import { sparkle } from "./motion.js";
import { openShare } from "./share.js";

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = h("textarea", { "aria-hidden": "true", tabindex: "-1" }); ta.value = text; ta.className = "sr"; document.body.append(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch { /* nothing */ } ta.remove(); return ok;
  }
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const swatch = (c) => h("span", { class: "swatch", style: `background:${COLOURS[c] ?? "#ccc"}`, title: c }, h("span", { class: "sr" }, c));

// ---- the hub -----------------------------------------------------------------------------------------------------
export function viewStudio() {
  const d = ctx.data; const t = today();
  const groups = [
    ["Create", [["#/studio/shoots", "Shoot days", `${plural(S.nextShoots(d, t, 99).length, "shoot")} coming up`, "camera"], ["#/studio/boards", "Moodboards", plural(d.boards.length, "board"), "#/ideas"], ["#/studio/captions", "Caption bank", plural(d.captions.length, "saved piece"), "pencil"], ["#/plan/hooks", "Hooks calendar", "Dates worth planning around", "clock"]]],
    ["Style", [["#/style/wardrobe", "Wardrobe stats", `${plural(d.wears.length, "day")} logged`, "recap"], ["#/style/capsule", "Capsule builder", "Pack from your own closet", "#/style"], ["#/studio/wishlist", "Wishlist", plural(d.wishlist.filter((w) => !w.bought).length, "wish", "wishes"), "heart"], ["#/studio/clients", "Clients and lookbooks", plural(d.clients.length, "client"), "star"]]],
    ["Business", [["#/studio/kit", "Media kit", "A one-page kit, ready to send", "link"], ["#/studio/contacts", "Brand contacts", plural(d.contacts.length, "contact"), "bell"], ["#/plan/insights", "Results", `${plural(d.posts.filter((p) => p.stats).length, "post")} logged`, "recap"], ["#/deals", "Deals and invoices", plural(d.deals.length, "deal"), "#/deals"]]],
    ["Keep going", [["#/studio/challenges", "Challenges", plural(d.challenges.length, "challenge"), "spark"], ["#/style/wardrobe", "Outfit streak", `${S.wearStreak(d, t).streak} day streak`, "star"]]],
  ];
  return h("div", { class: "view studio" }, h("section", { class: "hero slim" }, eyebrow("Studio"), h("h1", { tabindex: "-1" }, "Your ", h("em", {}, "studio")), h("p", { class: "lede" }, "The working tools behind the content: shoot days, moodboards, a caption bank, your wardrobe in numbers, a media kit and invoices.")),
    ...groups.map(([name, tiles], gi) => h("section", { "aria-labelledby": "sg-" + gi }, h("h2", { class: "sect", id: "sg-" + gi }, name), h("ul", { class: "tiles" }, ...tiles.map(([href, title, sub, ic]) => h("li", {}, h("a", { class: "tile", href }, h("span", { class: "tile-i" }, icon(ic)), h("span", { class: "tile-t" }, title), h("span", { class: "tile-s" }, sub))))))));
}

// ---- a generic record form ---------------------------------------------------------------------------------------
function readField(form, f) {
  if (f.type === "ids") return [...form.querySelectorAll(`input[name="ids-${f.k}"]:checked`)].map((x) => x.value);
  return val(form, "rf-" + f.k);
}
export function recordForm(key, ex, preset = {}, after = null) {
  const sc = SCHEMAS[key]; const box = h("div", {}); let errors = {};
  const st = {}; for (const f of sc.fields) st[f.k] = ex ? ex[f.k] : preset[f.k] ?? (f.type === "ids" || f.type === "lines" ? [] : f.def ?? (f.type === "date" && f.req ? today() : ""));
  function paint() {
    const form = h("form", { class: "form", novalidate: true, onsubmit: (e) => {
      e.preventDefault(); const raw = { ...(ex ?? {}) }; for (const f of sc.fields) { raw[f.k] = readField(form, f); st[f.k] = raw[f.k]; }
      const r = S.saveRecord(ctx.data, key, raw, ex?.id); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; }
      ctx.commit(r.value); ctx.say(`${cap(sc.noun)} ${ex ? "saved" : "added"}.`); (after ?? (() => ctx.go("#/studio/" + key)))(r.id); } },
    errorSummary(errors, box), ...sc.fields.map((f) => {
      const o = { id: "rf-" + f.k, label: f.label, value: f.type === "lines" ? (Array.isArray(st[f.k]) ? st[f.k].join("\n") : st[f.k] ?? "") : st[f.k] ?? "", required: f.req, hint: f.hint, errKey: f.k };
      if (f.type === "long" || f.type === "lines") return field({ ...o, type: "textarea", rows: f.rows ?? 3 }, errors);
      if (f.type === "select") return field({ ...o, type: "select", options: Object.entries(f.opts) }, errors);
      if (f.type === "date" || f.type === "time") return field({ ...o, type: f.type }, errors);
      if (f.type === "num") return field({ ...o, inputmode: "decimal" }, errors);
      if (f.type === "ids") { const pool = ctx.data[f.of]; return h("fieldset", { class: "choice" }, h("legend", {}, f.label), f.hint && h("p", { class: "hint" }, f.hint), pool.length ? h("div", { class: "chips" }, ...pool.map((r) => chip((st[f.k] ?? []).includes(r.id), "ids-" + f.k, r.id, r.name))) : h("p", { class: "muted small" }, `Nothing in your ${f.of === "looks" ? "saved looks" : "closet"} yet.`)); }
      return field(o, errors);
    }),
    h("div", { class: "actions" }, h("button", { class: "btn", type: "submit" }, ex ? "Save" : "Add " + sc.noun), h("a", { class: "btn ghost", href: "#/studio/" + key }, "Cancel"),
      ex ? h("button", { class: "btn danger", type: "button", onclick: () => { if (confirm(`Delete "${ex[sc.title]}"? This cannot be undone.`)) { ctx.commit(S.removeRecord(ctx.data, key, ex.id)); ctx.say(cap(sc.noun) + " deleted."); ctx.go("#/studio/" + key); } } }, icon("trash"), "Delete") : null));
    put(box, form);
  }
  paint(); return box;
}
const crumb = (label, href = "#/studio") => h("p", { class: "crumb" }, h("a", { href }, label));
function missing(key, back) { return h("div", { class: "view" }, h("h1", { tabindex: "-1" }, "That is not here"), h("p", {}, h("a", { href: back }, "Back"))); }

const META = {
  boards: { title: "Mood", em: "boards" },
  captions: { title: "Caption", em: "bank", lede: "Captions, hashtag sets and bio lines you want to reuse. Copy one in a tap.", empty: "Save the captions you love writing once.", add: "Save a caption" },
  shoots: { title: "Shoot", em: "days", lede: "Plan the shot list, pack the bag and keep the call sheet to hand.", empty: "No shoots planned. Add one and Verve builds the pack list from your looks.", add: "Plan a shoot" },
  contacts: { title: "Brand", em: "contacts", lede: "The people behind the brands, and when you last spoke.", empty: "No contacts yet. Add the people you work with.", add: "Add a contact" },
  wishlist: { title: "Your", em: "wishlist", lede: "Pieces you are saving for, with a price you would pay and what they would go with.", empty: "Nothing on the wishlist yet.", add: "Add a wish" },
  clients: { title: "Clients and", em: "lookbooks", lede: "Sizes, briefs and fitting notes, with a lookbook you can print or save as a PDF.", empty: "No clients yet. If you style for others, add them here.", add: "Add a client" },
  challenges: { title: "Your", em: "challenges", lede: "A little structure for streaks: outfits, posting, or anything you want to keep going.", empty: "Start your first challenge.", add: "Start a challenge" },
};

function rowFor(key, r) {
  const d = ctx.data; const t = today(); const H = key === "shoots" ? "h3" : "h2";
  const edit = (k = key) => h("a", { class: "btn ghost small", href: `#/studio/${k}/${r.id}/edit`, "aria-label": `Edit ${r[SCHEMAS[key].title]}` }, icon("pencil"), "Edit");
  if (key === "captions") return h("li", { class: "card" }, h("div", { class: "card-head" }, h(H, {}, r.name), h("span", { class: "pill static" }, r.kind === "hashtags" ? "Hashtags" : r.kind === "bio" ? "Bio" : "Caption")), r.platform !== "any" && h("p", { class: "small muted" }, "Best for " + cap(r.platform)), h("p", { class: "clamp" }, r.text),
    h("div", { class: "actions" }, h("button", { class: "btn small", type: "button", onclick: async (e) => { const ok = await copyText(r.text); if (ok) sparkle(e.currentTarget); ctx.say(ok ? "Copied." : "Could not copy. Select the text and copy it by hand."); } }, icon("copy"), "Copy", h("span", { class: "sr" }, ": " + r.name)), edit()));
  if (key === "shoots") { const p = S.shootProgress(d, r); return h("li", { class: "card" }, h("div", { class: "card-head" }, h(H, {}, h("a", { href: "#/studio/shoots/" + r.id }, r.title))), h("p", { class: "muted" }, [fmtDate(r.date, true), r.callTime && "call " + r.callTime, r.location].filter(Boolean).join(" · ")), p.total ? h("p", { class: "small muted" }, `${p.done} of ${p.total} ticked off`) : null, h("div", { class: "actions" }, h("a", { class: "btn small", href: "#/studio/shoots/" + r.id }, "Open call sheet"), edit())); }
  if (key === "contacts") { const due = S.contactNudges(d, t).find((n) => n.contact.id === r.id); const deals = S.contactDeals(d, r); return h("li", { class: "card" }, h("div", { class: "card-head" }, h(H, {}, r.name), due ? h("span", { class: "pill warn" }, "Check in") : null), h("p", { class: "muted" }, [r.role, r.brand].filter(Boolean).join(" at ")), h("p", { class: "small" }, [r.email, r.phone].filter(Boolean).join(" · ")),
    h("p", { class: "small muted" }, r.lastContact ? `Last in touch ${fmtDate(r.lastContact)}${due ? `, ${due.days} days ago` : ""}` : "No contact logged yet"), deals.length ? h("p", { class: "small" }, "Deals: ", ...deals.flatMap((x, i) => [i ? ", " : "", h("a", { href: "#/deals/" + x.id }, x.what || x.brand)])) : null,
    h("div", { class: "actions" }, h("button", { class: "btn small", type: "button", onclick: () => { ctx.commit(S.touchContact(ctx.data, r.id)); ctx.say("Logged as in touch today."); ctx.refresh(); } }, icon("check"), "In touch today", h("span", { class: "sr" }, ": " + r.name)), r.email ? h("a", { class: "btn ghost small", href: "mailto:" + r.email }, "Email") : null, edit())); }
  if (key === "wishlist") { const st = S.wishState(r); const gw = S.goesWith(d, r); return h("li", { class: "card" + (r.bought ? " dim" : "") }, h("div", { class: "card-head" }, h(H, {}, swatch(r.colour), " ", r.url && !r.bought ? h("a", { href: r.url, target: "_blank", rel: "noopener noreferrer" }, r.name, h("span", { class: "sr" }, " (opens in a new tab)")) : r.name), st === "target" ? h("span", { class: "pill ok" }, "At your price") : r.bought ? h("span", { class: "pill static" }, "In your closet") : null),
    h("p", { class: "muted" }, [CATEGORIES[r.category], r.price !== "" && "now " + r.price, r.target !== "" && "would pay " + r.target].filter(Boolean).join(" · ")), r.note && h("p", {}, r.note),
    !r.bought ? (gw.length ? h("p", { class: "small" }, "Would go with: ", gw.map((c) => c.name).join(", "), ".") : h("p", { class: "small muted" }, d.closet.length ? "Nothing in your closet pairs with it yet, so it would add something new." : "Add pieces to your closet and Verve shows what it pairs with.")) : null,
    h("div", { class: "actions" }, !r.bought ? h("button", { class: "btn small", type: "button", onclick: (e) => { const b = S.buyWish(ctx.data, r.id); if (b.ok) { sparkle(e.currentTarget); ctx.commit(b.value); ctx.say("Moved to your closet."); ctx.refresh(); } } }, icon("check"), "I bought it", h("span", { class: "sr" }, ": " + r.name)) : null, edit())); }
  if (key === "clients") return h("li", { class: "card" }, h("div", { class: "card-head" }, h(H, {}, h("a", { href: "#/studio/clients/" + r.id }, r.name))), r.brief && h("p", { class: "clamp muted" }, r.brief), h("p", { class: "small muted" }, `${plural(r.looks.length, "look")} in the lookbook · ${plural(r.fittings.length, "fitting note")}`), h("div", { class: "actions" }, h("a", { class: "btn small", href: "#/studio/clients/" + r.id }, "Open"), edit()));
  if (key === "challenges") { const i = S.challengeInfo(d, r, t); return h("li", { class: "card" }, h("div", { class: "card-head" }, h(H, {}, r.name), h("span", { class: "pill static" }, i.state === "complete" ? "Complete" : i.state === "upcoming" ? "Starts " + fmtDate(r.start) : i.state === "ended" ? "Ended" : `Day ${i.day} of ${i.total}`)), ring(i.pct, `${i.done} of ${i.total} days`),
    h("div", { class: "actions" }, i.state === "running" && !i.auto ? h("button", { class: "btn small", type: "button", "aria-pressed": String(i.doneToday), onclick: (e) => { ctx.commit(S.tickChallenge(ctx.data, r.id, t)); if (!i.doneToday) sparkle(e.currentTarget); ctx.say(i.doneToday ? "Unticked for today." : "Ticked for today."); ctx.refresh(); } }, icon("check"), i.doneToday ? "Done today" : "Tick today", h("span", { class: "sr" }, ": " + r.name)) : null, i.auto ? h("span", { class: "small muted" }, r.kind === "outfit" ? "Counts the days you log an outfit." : "Counts the days you mark a post as posted.") : null, edit())); }
  return h("li", {}, r.name);
}
export function ring(pct, label) {
  const R = 26, C = 2 * Math.PI * R; const NS = "http://www.w3.org/2000/svg"; const sv = document.createElementNS(NS, "svg"); sv.setAttribute("viewBox", "0 0 64 64"); sv.setAttribute("class", "ring"); sv.setAttribute("aria-hidden", "true");
  for (const [cls, len] of [["ring-bg", C], ["ring-fg", (C * Math.min(100, pct)) / 100]]) { const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", "32"); c.setAttribute("cy", "32"); c.setAttribute("r", String(R)); c.setAttribute("class", cls); c.setAttribute("fill", "none"); c.setAttribute("stroke-width", "6"); c.setAttribute("stroke-dasharray", `${len} ${C}`); c.setAttribute("transform", "rotate(-90 32 32)"); sv.append(c); }
  return h("div", { class: "ringrow" }, sv, h("p", { class: "ring-t" }, h("b", {}, pct + "%"), h("span", { class: "muted" }, " " + label)));
}

export function viewCollection(key) {
  const d = ctx.data; const m = META[key]; const list = [...d[key]];
  if (key === "shoots") list.sort((a, b) => b.date.localeCompare(a.date)); else if (key === "contacts" || key === "clients") list.sort((a, b) => a.name.localeCompare(b.name)); else if (key === "wishlist") list.sort((a, b) => Number(a.bought) - Number(b.bought) || a.name.localeCompare(b.name)); else if (key === "captions") list.sort((a, b) => a.name.localeCompare(b.name));
  const t = today(); const upcoming = key === "shoots" ? list.filter((s) => s.date >= t).reverse() : null; const past = key === "shoots" ? list.filter((s) => s.date < t) : null;
  const presets = key === "challenges" ? h("details", { class: "addbox" }, h("summary", {}, "Start from an idea"), h("ul", { class: "pillrow" }, ...S.CHALLENGE_PRESETS.map((p) => h("li", {}, h("button", { class: "pill", type: "button", onclick: () => { const r = S.saveRecord(ctx.data, "challenges", { ...p, start: today() }); if (r.ok) { ctx.commit(r.value); ctx.say(`Started: ${p.name}.`); ctx.refresh(); } } }, p.name))))) : null;
  return h("div", { class: "view studio" }, crumb("Studio"), h("section", { class: "hero slim" }, h("h1", { tabindex: "-1" }, m.title, " ", h("em", {}, m.em)), h("p", { class: "lede" }, m.lede)),
    h("p", {}, h("a", { class: "btn", href: `#/studio/${key}/new` }, icon("plus"), m.add)), presets,
    key === "shoots" ? [upcoming.length ? [h("h2", { class: "sect" }, "Coming up"), h("ul", { class: "cards" }, ...upcoming.map((r) => rowFor(key, r)))] : null, past.length ? [h("h2", { class: "sect" }, "Past shoots"), h("ul", { class: "cards" }, ...past.map((r) => rowFor(key, r)))] : null, !list.length ? h("p", { class: "muted" }, m.empty) : null]
      : list.length ? h("ul", { class: "cards" }, ...list.map((r) => rowFor(key, r))) : h("p", { class: "muted" }, m.empty));
}
export function viewCollectionForm(key, id) {
  const sc = SCHEMAS[key]; const ex = id !== "new" ? ctx.data[key].find((x) => x.id === id) : null; if (id !== "new" && !ex) return missing(key, "#/studio/" + key);
  const preset = {}; if (key === "shoots" || key === "challenges") preset[key === "shoots" ? "date" : "start"] = today();
  return h("div", { class: "view formview" }, crumb(META[key].title + " " + META[key].em, "#/studio/" + key), h("h1", { tabindex: "-1" }, ex ? `Edit ${sc.noun}` : `New ${sc.noun}`), recordForm(key, ex, preset));
}

// ---- a shoot: the call sheet -------------------------------------------------------------------------------------
export function viewShoot(id) {
  const s = ctx.data.shoots.find((x) => x.id === id); if (!s) return missing("shoots", "#/studio/shoots"); const d = ctx.data; const pl = S.packList(d, s);
  const prog = h("p", { class: "small muted", role: "status" });
  const paintProg = () => { const p = S.shootProgress(ctx.data, ctx.data.shoots.find((x) => x.id === id)); prog.textContent = p.total ? `${p.done} of ${p.total} ticked off` : ""; };
  const tickList = (items, fieldName, keyOf, labelOf, noteOf) => h("ul", { class: "checks" }, ...items.map((it) => { const key = keyOf(it); const cur = () => ctx.data.shoots.find((x) => x.id === id)[fieldName].includes(key);
    return h("li", {}, h("label", { class: "check" }, h("input", { type: "checkbox", checked: cur(), onchange: () => { ctx.commit(S.tickShoot(ctx.data, id, fieldName, key)); paintProg(); } }), h("span", {}, labelOf(it), noteOf(it) ? h("span", { class: "muted small" }, " · " + noteOf(it)) : ""))); }));
  paintProg();
  return h("div", { class: "view studio sheet" }, crumb("Shoot days", "#/studio/shoots"), h("h1", { tabindex: "-1" }, s.title), h("p", { class: "lede" }, [fmtDate(s.date, true), s.callTime && "call time " + s.callTime, s.location].filter(Boolean).join(" · ")), prog,
    h("div", { class: "actions noprint" }, h("button", { class: "btn", type: "button", onclick: () => window.print() }, icon("download"), "Print or save as PDF"), h("a", { class: "btn ghost", href: `#/studio/shoots/${s.id}/edit` }, icon("pencil"), "Edit")),
    h("div", { class: "grid" },
      h("section", { class: "card", "aria-labelledby": "sh-1" }, h("h2", { id: "sh-1" }, "Shot list"), s.shots.length ? tickList(s.shots, "shotsDone", (x) => x, (x) => x, () => "") : h("p", { class: "muted" }, "No shots listed.")),
      h("section", { class: "card", "aria-labelledby": "sh-2" }, h("h2", { id: "sh-2" }, "Pack the bag"), pl.all.length ? tickList(pl.all, "packed", (x) => x.key, (x) => x.label, (x) => x.note) : h("p", { class: "muted" }, "Choose looks or props when you edit the shoot and they appear here.")),
      s.notes ? h("section", { class: "card", "aria-labelledby": "sh-3" }, h("h2", { id: "sh-3" }, "Notes"), h("p", {}, s.notes)) : null,
      s.looks.length ? h("section", { class: "card wide", "aria-labelledby": "sh-4" }, h("h2", { id: "sh-4" }, "Looks"), h("ul", { class: "collage" }, ...s.looks.map((lid) => d.looks.find((l) => l.id === lid)).filter(Boolean).flatMap((l) => l.items.map((iid) => d.closet.find((c) => c.id === iid)).filter(Boolean).map((c, i) => h("li", {}, polaroid({ img: c.img, caption: c.name, sub: l.name, alt: "", i, small: true })))))) : null));
}

// ---- a client ----------------------------------------------------------------------------------------------------
export function viewClient(id) {
  const c = ctx.data.clients.find((x) => x.id === id); if (!c) return missing("clients", "#/studio/clients"); const d = ctx.data;
  return h("div", { class: "view studio" }, crumb("Clients", "#/studio/clients"), h("h1", { tabindex: "-1" }, c.name), c.email && h("p", { class: "muted" }, c.email),
    h("div", { class: "actions noprint" }, h("a", { class: "btn", href: "#/studio/lookbook/" + c.id }, icon("download"), "Open the lookbook"), h("a", { class: "btn ghost", href: `#/studio/clients/${c.id}/edit` }, icon("pencil"), "Edit")),
    h("div", { class: "grid" }, c.brief ? h("section", { class: "card", "aria-labelledby": "cl-1" }, h("h2", { id: "cl-1" }, "The brief"), h("p", {}, c.brief)) : null, c.sizes ? h("section", { class: "card", "aria-labelledby": "cl-2" }, h("h2", { id: "cl-2" }, "Sizes"), h("p", {}, c.sizes)) : null,
      h("section", { class: "card", "aria-labelledby": "cl-3" }, h("h2", { id: "cl-3" }, "Fitting notes"), c.fittings.length ? h("ul", { class: "plain" }, ...c.fittings.map((f) => h("li", {}, f))) : h("p", { class: "muted" }, "No notes yet."),
        (() => { const f = h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); const txt = val(f, "fit-new").trim(); if (!txt) { ctx.say("Write a note first."); return; } const r = S.saveRecord(ctx.data, "clients", { ...c, fittings: [...c.fittings, `${today()}: ${txt}`] }, c.id); if (r.ok) { ctx.commit(r.value); ctx.say("Fitting note added."); ctx.refresh(); } } }, field({ id: "fit-new", label: "Add a fitting note", hint: "Today's date is added for you." }, {}), h("button", { class: "btn small", type: "submit" }, icon("plus"), "Add note")); return f; })()),
      h("section", { class: "card wide", "aria-labelledby": "cl-4" }, h("h2", { id: "cl-4" }, "Looks for them"), c.looks.length ? h("p", { class: "muted" }, plural(c.looks.length, "look") + " in their lookbook.") : h("p", { class: "muted" }, "Edit the client to choose looks for their lookbook."))));
}

// ---- the Today card ----------------------------------------------------------------------------------------------
export function studioToday() {
  const d = ctx.data; const t = today(); const out = [];
  const streak = S.wearStreak(d, t); const dc = S.dailyCard(t);
  out.push(h("section", { class: "card daily", "aria-labelledby": "dc-h" }, h("h2", { id: "dc-h" }, "Today's style card"), h("div", { class: "dcrow" }, h("span", { class: "dcswatch", style: `background:${dc.hex}`, "aria-hidden": "true" }), h("p", {}, h("b", {}, "Colour: ", cap(dc.colour)), h("br"), dc.formula)), h("p", { class: "small muted" }, "Format to try: " + dc.format),
    h("p", { class: "small" }, streak.streak ? `${plural(streak.streak, "day")} of outfits logged${streak.today ? "" : ". Log today's to keep it going"}.` : "Log what you wear to start a streak."), h("a", { class: "btn small", href: "#/style/wardrobe" }, icon("check"), streak.today ? "Log more" : "I wore this today")));
  const shoots = S.nextShoots(d, t, 2); const cn = S.contactNudges(d, t).slice(0, 2); const dn = S.disclosureNudges(d, t).slice(0, 3); const running = d.challenges.map((c) => [c, S.challengeInfo(d, c, t)]).filter(([, i]) => i.state === "running").slice(0, 2);
  if (shoots.length || cn.length || dn.length || running.length) out.push(h("section", { class: "card", "aria-labelledby": "st-h" }, h("h2", { id: "st-h" }, "In the studio"), h("ul", { class: "plain" },
    ...shoots.map((s) => h("li", {}, "Shoot: ", h("a", { href: "#/studio/shoots/" + s.id }, s.title), " " + (s.date === t ? "today" : fmtDate(s.date)))), ...dn.map((p) => h("li", {}, "Add the partnership label: ", h("a", { href: "#/plan/" + p.id }, p.title))),
    ...cn.map((n) => h("li", {}, "Check in with ", h("a", { href: `#/studio/contacts/${n.contact.id}/edit` }, n.contact.name), ` (${n.days} days)`)), ...running.map(([c, i]) => h("li", {}, h("a", { href: "#/studio/challenges" }, c.name), ` day ${i.day} of ${i.total}`)))));
  return out;
}
export { makeId, addDays };

// Wardrobe: log what you wore, keep a streak, see cost per wear, and build capsule wardrobes from your own closet.
import { ctx } from "./ctx.js";
import { today, daysBetween } from "./core.js";
import { CATEGORIES } from "./style-engine.js";
import { saveLook } from "./style-engine.js";
import * as S from "./studio-core.js";
import { h, icon, put, plural, fmtDate, field, eyebrow, val, polaroid, chip } from "./ui.js";
import { sparkle } from "./motion.js";

export function wardrobeTabs(active) {
  return h("nav", { class: "subnav", "aria-label": "Style sections" }, ...[["#/style", "Search", "search"], ["#/style/closet", "Closet", "closet"], ["#/style/looks", "Looks", "looks"], ["#/style/palette", "Palette", "palette"], ["#/style/wardrobe", "Wardrobe", "wardrobe"], ["#/style/capsule", "Capsule", "capsule"]].map(([href, label, k]) => h("a", { href, "aria-current": active === k ? "page" : false }, label)));
}
const head = (a, b, lede, active) => [h("section", { class: "hero slim" }, eyebrow("Style"), h("h1", { tabindex: "-1" }, a, " ", h("em", {}, b)), lede && h("p", { class: "lede" }, lede)), wardrobeTabs(active)];
const byId = (id) => ctx.data.closet.find((c) => c.id === id);
const gbp = (n) => "£" + n.toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
const bars = (rows) => h("ul", { class: "bars" }, ...rows.map((r) => { const max = Math.max(...rows.map((x) => x.value), 1); return h("li", {}, h("span", { class: "bar-l" }, r.label), h("span", { class: "bar-t", "aria-hidden": "true" }, h("span", { class: "bar-f", style: `width:${Math.max(4, Math.round((r.value / max) * 100))}%` })), h("span", { class: "bar-n" }, r.text)); }));

function wornCard(w) {
  const chipFor = (c) => h("li", {}, h("span", { class: "pill static" }, c.name, h("button", { class: "pillx", type: "button", "aria-label": `Remove ${c.name} from ${fmtDate(w.date, true)}`, onclick: () => { ctx.commit(S.unwear(ctx.data, w.date, c.id)); ctx.say("Removed."); ctx.refresh(); } }, icon("x"))));
  return h("li", { class: "card" }, h("h3", {}, fmtDate(w.date, true)), h("ul", { class: "pillrow" }, ...w.items.map(byId).filter(Boolean).map(chipFor)));
}
export function viewWardrobe() {
  const d = ctx.data; const t = today(); const st = S.closetStats(d, t); const sk = S.wearStreak(d, t);
  let sel = []; let msg = ""; let bad = false; const box = h("div", {});
  function paintLog() {
    const form = h("form", { class: "qform", novalidate: true, onsubmit: (e) => {
      e.preventDefault(); sel = [...form.querySelectorAll("input[name=worn]:checked")].map((x) => x.value); const date = val(form, "wr-date") || t; const lookId = val(form, "wr-look");
      if (date > t) { msg = "Choose today or an earlier day."; bad = true; paintLog(); return; }
      const r = S.logWear(ctx.data, { date, items: sel, lookId }); if (!r.ok) { msg = r.error; bad = true; paintLog(); return; }
      sparkle(form.querySelector("button[type=submit]")); ctx.commit(r.value); const s = S.wearStreak(ctx.data, t); ctx.say(s.streak > 1 ? `Logged. ${s.streak} days in a row.` : "Logged."); ctx.refresh(); } },
    h("div", { class: "row" }, field({ id: "wr-date", label: "Day", type: "date", value: t, max: t }, {}), d.looks.length ? field({ id: "wr-look", label: "A saved look (optional)", type: "select", value: "", options: [["", "None"], ...d.looks.map((l) => [l.id, l.name])] }, {}) : null),
    h("fieldset", { class: "choice" }, h("legend", {}, "Or pick the pieces"), d.closet.length ? h("div", { class: "chips" }, ...d.closet.map((c) => chip(sel.includes(c.id), "worn", c.id, c.name))) : h("p", { class: "muted small" }, "Add pieces to your closet first.")),
    msg ? h("p", { class: bad ? "err" : "muted", role: bad ? "alert" : "status" }, msg) : null, h("button", { class: "btn", type: "submit" }, icon("check"), "Log what I wore"));
    put(box, form);
  }
  paintLog();
  const recent = [...d.wears].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  return h("div", { class: "view style" }, head("Your", "wardrobe", "Log what you wear and Verve shows what earns its place.", "wardrobe"),
    h("ul", { class: "stats", "aria-label": "At a glance" }, ...[[String(sk.streak), "day streak", "s1"], [String(sk.total), "days logged", "s0"], [gbp(st.totalSpend), "in your closet", "s2"], [String(st.rows.filter((r) => r.cpw != null).length ? gbp(st.rows.filter((r) => r.cpw != null).reduce((n, r) => n + r.cpw, 0) / st.rows.filter((r) => r.cpw != null).length) : "—"), "average cost per wear", "s3"]].map(([n, l, cls]) => h("li", { class: "stat " + cls }, h("span", { class: "stat-n small-n" }, n), h("span", { class: "stat-l" }, l)))),
    h("section", { class: "card", "aria-labelledby": "wl-h" }, h("h2", { id: "wl-h" }, sk.today ? "Add to today" : "What did you wear?"), sk.today ? h("p", { class: "muted" }, "Today is logged. Add more if you changed.") : null, box),
    recent.length ? h("section", { "aria-labelledby": "rc-h" }, h("h2", { class: "sect", id: "rc-h" }, "Recently worn"), h("ul", { class: "cards" }, ...recent.map(wornCard))) : null,
    st.rows.length ? h("div", { class: "grid" },
      h("section", { class: "card", "aria-labelledby": "mw-h" }, h("h2", { id: "mw-h" }, "Most worn"), st.most.length ? h("ol", { class: "plain" }, ...st.most.map((r) => h("li", {}, h("a", { href: "#/style/closet/" + r.id }, r.name), h("span", { class: "muted" }, ` · ${plural(r.wears, "wear")}${r.cpw != null ? " · " + gbp(r.cpw) + " each" : ""}`)))) : h("p", { class: "muted" }, "Log a few outfits to see this.")),
      h("section", { class: "card", "aria-labelledby": "bv-h" }, h("h2", { id: "bv-h" }, "Best value"), st.best.length ? h("ol", { class: "plain" }, ...st.best.map((r) => h("li", {}, h("a", { href: "#/style/closet/" + r.id }, r.name), h("span", { class: "muted" }, ` · ${gbp(r.cpw)} a wear`)))) : h("p", { class: "muted" }, "Add what each piece cost, then log wears, and Verve works out the cost per wear.")),
      h("section", { class: "card", "aria-labelledby": "lw-h" }, h("h2", { id: "lw-h" }, "Time to let go?"), st.tracking ? (st.stale.length || st.unworn.length ? [h("p", { class: "muted" }, "Not worn in three months, or not at all since you began logging. Sell, swap or donate, or wear them this week."), h("ul", { class: "plain" }, ...[...st.stale, ...st.unworn.filter((u) => !st.stale.includes(u))].slice(0, 8).map((r) => h("li", {}, h("a", { href: "#/style/closet/" + r.id }, r.name), h("span", { class: "muted" }, r.last ? ` · last worn ${fmtDate(r.last)}` : " · not worn yet"))))] : h("p", { class: "muted" }, "Everything has had an outing. Lovely.")) : h("p", { class: "muted" }, "Log what you wear for a few days and Verve flags what you never reach for.")),
      Object.keys(st.spend).length ? h("section", { class: "card", "aria-labelledby": "sp-h2" }, h("h2", { id: "sp-h2" }, "Spend by kind"), bars(Object.entries(st.spend).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: CATEGORIES[k], value: v, text: gbp(v) })))) : null) : h("p", { class: "muted" }, "Your closet is empty. Add pieces, with what they cost, to unlock these."));
}

export function viewCapsule() {
  const d = ctx.data; let pick = 0; const out = h("div", { "aria-live": "polite" });
  function show() {
    const p = S.CAPSULES[pick]; const c = S.buildCapsule(d, p); const q = p.q;
    put(out, h("h2", { class: "sect" }, p.name), h("p", { class: "muted" }, `${plural(p.days, "day")}, planned for ${[q.occasion, ...q.vibes, q.weather].filter(Boolean).join(", ")}.`),
      !d.closet.length ? h("div", { class: "card" }, h("p", {}, "Add pieces to your closet and Verve will choose a capsule from them."), h("a", { class: "btn small", href: "#/style/closet/new" }, icon("plus"), "Add a piece")) : [
        c.items.length ? h("ul", { class: "collage" }, ...c.items.map((id, i) => { const x = byId(id); return h("li", {}, polaroid({ img: x.img, caption: x.name, sub: CATEGORIES[x.category], alt: "", i, small: true })); })) : h("p", { class: "muted" }, "Nothing in your closet fits yet."),
        h("p", { class: "bigline" }, c.items.length ? `${plural(c.pieces, "piece")}, about ${plural(c.outfits, "outfit")}.` : ""),
        c.gaps.length ? h("div", { class: "card" }, h("h3", {}, "Gaps to fill"), h("ul", { class: "plain" }, ...c.gaps.map((g) => h("li", {}, S.gapLabel(g)))), h("button", { class: "btn ghost small", type: "button", onclick: () => { let dd = ctx.data; for (const g of c.gaps) { const r = S.saveRecord(dd, "wishlist", { name: `Something for the capsule: ${CATEGORIES[g.category].toLowerCase()}`, category: g.category, colour: "black", note: p.name }); if (r.ok) dd = r.value; } ctx.commit(dd); ctx.say("Added to your wishlist."); } }, icon("heart"), "Add the gaps to my wishlist")) : c.items.length ? h("p", { class: "muted" }, "Nothing missing. You are packed.") : null,
        c.items.length ? h("div", { class: "actions" }, h("button", { class: "btn small", type: "button", onclick: () => { const r = saveLook(ctx.data, { name: p.name, items: c.items.slice(0, 12), notes: "Capsule: " + c.pieces + " pieces." }); if (r.ok) { ctx.commit(r.value); ctx.say("Saved to your looks."); } } }, icon("heart"), "Save as a look")) : null]);
  }
  const pickers = h("div", { class: "seg wrapseg", role: "group", "aria-label": "Capsule" }, ...S.CAPSULES.map((p, i) => h("button", { class: "segbtn", type: "button", "aria-pressed": String(i === pick), onclick: (e) => { pick = i; for (const b of pickers.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); show(); } }, p.name)));
  show(); return h("div", { class: "view style" }, head("Capsule", "builder", "Choose the trip or the week, and Verve picks pieces that work together from your own closet.", "capsule"), pickers, out);
}
export { daysBetween };

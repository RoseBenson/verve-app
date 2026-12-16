// Style: describe a look in plain words and get outfits from your own closet, ideas from a small library, and places to find pictures.
import { ctx } from "./ctx.js";
import { CATEGORIES, COLOURS, VIBES, OCCASIONS, WEIGHTS, validateItem, saveItem, removeItem, saveLook, removeLook, parseStyleQuery, describeQuery, suggestOutfits, searchLibrary, inspoLinks, LIBRARY } from "./style-engine.js";
import { h, icon, put, plural, field, errorSummary, eyebrow, val, polaroid, photoField, chip } from "./ui.js";
import { sparkle } from "./motion.js";
import { samplePalette } from "./palette.js";
import { piecesForPalette } from "./style-engine.js";
import { wardrobeTabs } from "./v-wardrobe.js";
import { logWear } from "./studio-core.js";
import { today } from "./core.js";
import { shareButton } from "./share.js";

let query = ""; let round = 0;
const EXAMPLES = ["Polished brunch, soft and minimal", "Androgynous night out, a little edgy", "Rainy travel day, comfortable", "Playful event outfit for warm weather"];

const tabs = wardrobeTabs;
const swatch = (c) => h("span", { class: "swatch", style: `background:${COLOURS[c] ?? "#ccc"}`, title: c }, h("span", { class: "sr" }, c));
function head(title, em, lede, active) { return [h("section", { class: "hero slim" }, eyebrow("Style"), h("h1", { tabindex: "-1" }, title, " ", h("em", {}, em)), lede && h("p", { class: "lede" }, lede)), tabs(active)]; }
const byId = (id) => ctx.data.closet.find((c) => c.id === id);

function collage(itemIds, small = true) {
  return h("ul", { class: "collage" }, ...itemIds.map((id, i) => { const c = byId(id); return c ? h("li", {}, polaroid({ img: c.img, caption: c.name, sub: CATEGORIES[c.category], alt: c.name, i: i + 1, small, tape: i % 2 === 0 })) : null; }));
}

// ---- search --------------------------------------------------------------------------------------------------------
export function viewStyle() {
  const d = ctx.data; const out = h("div", { class: "results", "aria-live": "polite" });
  const form = h("form", { class: "searchform", role: "search", onsubmit: (e) => { e.preventDefault(); query = val(form, "style-q"); round = 0; show(); } },
    h("label", { for: "style-q" }, "Describe the look you need"), h("p", { class: "hint", id: "style-hint" }, "Try an occasion, a mood and the weather. For example: a polished brunch, soft and minimal."),
    h("div", { class: "searchrow" }, h("input", { id: "style-q", type: "search", value: query, "aria-describedby": "style-hint", autocomplete: "off", maxlength: "160" }), h("button", { class: "btn", type: "submit" }, icon("search"), "Find looks")),
    h("ul", { class: "pillrow" }, ...EXAMPLES.map((x) => h("li", {}, h("button", { class: "pill", type: "button", onclick: () => { query = x; form.querySelector("#style-q").value = x; round = 0; show(); } }, x)))));
  function show() {
    if (!query.trim()) { put(out); return; }
    const q = parseStyleQuery(query); const tags = describeQuery(q); const outfits = suggestOutfits(d, q, 3); const lib = searchLibrary(query, 4); const links = inspoLinks(query);
    put(out, h("h2", { class: "sect" }, "For “", query.trim(), "”"), tags.length ? h("ul", { class: "pillrow", "aria-label": "What I understood" }, ...tags.map((t) => h("li", {}, h("span", { class: "pill static" }, t)))) : h("p", { class: "muted" }, "I could not pick out a mood or occasion, so these are general suggestions. Try adding words like brunch, minimal or rainy."),
      h("h3", { class: "sect2" }, "From your closet"),
      d.closet.length ? (outfits.length ? h("div", { class: "outfits" }, ...outfits.map((o, n) => h("article", { class: "outfit", "aria-labelledby": "of-" + n }, h("h4", { id: "of-" + n }, "Outfit " + (n + 1)), collage(o.items), h("ul", { class: "why" }, ...o.why.map((w) => h("li", {}, w))), o.missing.length ? h("p", { class: "muted small" }, "Missing from your closet: " + o.missing.join(", ") + ".") : null,
        h("button", { class: "btn ghost small", type: "button", onclick: (e) => { const r = saveLook(ctx.data, { name: `${tags[0] ?? "Saved"} look ${ctx.data.looks.length + 1}`, items: o.items, occasion: q.occasion ?? "", notes: o.why[0] }); if (r.ok) { sparkle(e.currentTarget); ctx.commit(r.value); ctx.say("Saved to your looks."); } } }, icon("heart"), "Save this look")))) : h("p", { class: "muted" }, "Your closet does not have enough to build an outfit yet.")) : h("div", { class: "card" }, h("p", {}, "Add a few pieces to your closet and Verve will style them for you."), h("a", { class: "btn small", href: "#/style/closet/new" }, icon("plus"), "Add a piece")),
      h("h3", { class: "sect2" }, "Looks to borrow from"),
      lib.length ? h("div", { class: "libgrid" }, ...lib.map((l) => h("article", { class: "libcard" }, h("div", { class: "palette", "aria-hidden": "true" }, ...l.palette.map(swatch)), h("h4", {}, l.name), h("ul", { class: "plain small" }, ...l.pieces.map((p) => h("li", {}, p))), h("p", { class: "tip" }, l.tip)))) : h("p", { class: "muted" }, "No close matches in the library."),
      h("h3", { class: "sect2" }, "Find pictures"), h("p", { class: "muted" }, "These open a search on another site in a new tab. Verve does not fetch pictures itself."), h("ul", { class: "pillrow" }, ...links.map((l) => h("li", {}, h("a", { class: "pill", href: l.url, target: "_blank", rel: "noopener noreferrer" }, l.label, h("span", { class: "sr" }, " (opens in a new tab)"), icon("link"))))));
  }
  show();
  return h("div", { class: "view style" }, head("Style", "studio", "Say what you need to wear. Verve builds it from the pieces you already own.", "search"), form, out);
}

// ---- closet ------------------------------------------------------------------------------------------------------
export function viewCloset() {
  const d = ctx.data; const groups = Object.entries(CATEGORIES).map(([k, l]) => [k, l, d.closet.filter((c) => c.category === k)]).filter(([, , l]) => l.length);
  return h("div", { class: "view style" }, head("Your", "closet", `${plural(d.closet.length, "piece")} and counting.`, "closet"), h("p", {}, h("a", { class: "btn", href: "#/style/closet/new" }, icon("plus"), "Add a piece")),
    groups.length ? groups.map(([k, l, list]) => h("section", { "aria-labelledby": "cl-" + k }, h("h2", { class: "sect", id: "cl-" + k }, l, h("span", { class: "count" }, " " + list.length)),
      h("ul", { class: "wall" }, ...list.map((c, i) => h("li", {}, polaroid({ img: c.img, caption: c.name, sub: [c.colour, ...c.vibes.slice(0, 1).map((v) => VIBES[v])].join(" · "), alt: c.name, href: "#/style/closet/" + c.id, label: "Edit " + c.name, i })))))) : h("p", { class: "muted" }, "Your closet is empty. Add what you own, with a photo if you like, and style searches will use it."));
}

export function viewItem(id) {
  const d = ctx.data; const ex = id !== "new" ? byId(id) : null;
  if (id !== "new" && !ex) return h("div", { class: "view" }, h("h1", { tabindex: "-1" }, "That piece is not here"), h("a", { href: "#/style/closet" }, "Back to the closet"));
  const st = ex ? { ...ex, price: ex.price === "" || ex.price == null ? "" : String(ex.price) } : { name: "", category: "top", colour: "black", weight: 2, vibes: [], occasions: [], price: "", bought: "", img: "" }; let errors = {}; const box = h("div", { class: "view formview" });
  function paint() {
    const form = h("form", { class: "form", novalidate: true, onsubmit: (e) => {
      e.preventDefault(); st.name = val(form, "it-name"); st.category = val(form, "it-category"); st.colour = val(form, "it-colour"); st.weight = Number(val(form, "it-weight")); st.price = val(form, "it-price"); st.bought = val(form, "it-bought");
      st.vibes = [...form.querySelectorAll("input[name=vibes]:checked")].map((x) => x.value); st.occasions = [...form.querySelectorAll("input[name=occasions]:checked")].map((x) => x.value);
      const r = validateItem(st); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; }
      const s = saveItem(ctx.data, r.value, ex?.id); if (!s.ok) { errors = { name: s.error }; paint(); return; }
      ctx.commit(s.value); ctx.say(ex ? "Piece saved." : "Piece added."); ctx.go("#/style/closet"); } },
    errorSummary(errors, box), field({ id: "it-name", label: "Name", value: st.name, required: true, errKey: "name", hint: "For example: Cream oversized knit." }, errors),
    h("div", { class: "row" }, field({ id: "it-category", label: "Kind", type: "select", value: st.category, options: Object.entries(CATEGORIES), errKey: "category" }, errors), field({ id: "it-colour", label: "Main colour", type: "select", value: st.colour, options: Object.keys(COLOURS).map((c) => [c, c[0].toUpperCase() + c.slice(1)]), errKey: "colour" }, errors)),
    field({ id: "it-weight", label: "Warmth", type: "select", value: String(st.weight), options: Object.entries(WEIGHTS) }, errors),
    h("div", { class: "row" }, field({ id: "it-price", label: "What it cost (optional)", value: st.price, inputmode: "decimal", errKey: "price", hint: "Used for cost per wear." }, errors), field({ id: "it-bought", label: "Bought on (optional)", type: "date", value: st.bought ?? "", errKey: "bought" }, errors)),
    h("fieldset", { class: "choice" }, h("legend", {}, "Mood (choose any)"), h("div", { class: "chips" }, ...Object.entries(VIBES).map(([k, l]) => chip(st.vibes.includes(k), "vibes", k, l)))),
    h("fieldset", { class: "choice" }, h("legend", {}, "Good for (choose any)"), h("div", { class: "chips" }, ...Object.entries(OCCASIONS).map(([k, l]) => chip(st.occasions.includes(k), "occasions", k, l)))),
    photoField(st, { id: "it-photo", label: "Photo (optional)", hint: "Kept on this device only." }),
    h("div", { class: "actions" }, h("button", { class: "btn", type: "submit" }, ex ? "Save piece" : "Add piece"), h("a", { class: "btn ghost", href: "#/style/closet" }, "Cancel"),
      ex ? h("button", { class: "btn danger", type: "button", onclick: () => { if (confirm(`Remove "${ex.name}" from your closet?`)) { ctx.commit(removeItem(ctx.data, ex.id)); ctx.say("Piece removed."); ctx.go("#/style/closet"); } } }, icon("trash"), "Remove") : null));
    put(box, h("p", { class: "crumb" }, h("a", { href: "#/style/closet" }, "Closet")), h("h1", { tabindex: "-1" }, ex ? "Edit piece" : "Add a piece"), form);
  }
  paint(); return box;
}

// ---- looks -------------------------------------------------------------------------------------------------------
export function viewLooks() {
  const d = ctx.data; const box = h("div", {}); let errors = {}; let sel = [];
  const addForm = d.closet.length ? h("details", { class: "addbox" }, h("summary", {}, "Put a look together"), (() => {
    const wrap = h("div", {});
    function paint() {
      const form = h("form", { class: "qform", novalidate: true, onsubmit: (e) => {
        e.preventDefault(); sel = [...form.querySelectorAll("input[name=pieces]:checked")].map((x) => x.value);
        const r = saveLook(ctx.data, { name: val(form, "lk-name"), items: sel, occasion: val(form, "lk-occ"), notes: val(form, "lk-notes") }); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; }
        ctx.commit(r.value); ctx.say("Look saved."); ctx.refresh(); } },
      errorSummary(errors, wrap), field({ id: "lk-name", label: "Name the look", required: true, errKey: "name" }, errors),
      field({ id: "lk-occ", label: "Occasion (optional)", type: "select", value: "", options: [["", "Any"], ...Object.entries(OCCASIONS)] }, errors),
      h("fieldset", { class: "choice", "aria-describedby": errors.items ? "lk-items-err" : false }, h("legend", {}, "Pieces", h("span", { class: "sr" }, " (required)")), h("div", { class: "chips" }, ...d.closet.map((c) => chip(sel.includes(c.id), "pieces", c.id, c.name))), errors.items && h("p", { class: "err", id: "lk-items-err" }, errors.items)),
      field({ id: "lk-notes", label: "Notes (optional)", type: "textarea", rows: 2 }, errors), h("button", { class: "btn", type: "submit" }, "Save look"));
      put(wrap, form);
    }
    paint(); return wrap;
  })()) : h("p", { class: "muted" }, "Add pieces to your closet first, then put looks together here.");
  return h("div", { class: "view style" }, head("Saved", "looks", null, "looks"), addForm,
    d.looks.length ? h("ul", { class: "lookgrid" }, ...d.looks.map((l) => h("li", { class: "card" }, h("h2", {}, l.name), l.occasion && h("p", { class: "muted" }, OCCASIONS[l.occasion]), collage(l.items), l.notes && h("p", {}, l.notes),
      h("div", { class: "actions" }, h("button", { class: "btn small", type: "button", onclick: (e) => { const r = logWear(ctx.data, { date: today(), lookId: l.id }); if (r.ok) { sparkle(e.currentTarget); ctx.commit(r.value); ctx.say(`Logged ${l.name} as worn today.`); } else ctx.say(r.error); } }, icon("check"), "Wore it today", h("span", { class: "sr" }, ": " + l.name)), shareButton({ title: l.name, sub: l.occasion ? OCCASIONS[l.occasion] : "", img: l.img || l.items.map((i) => byId(i)).find((c) => c?.img)?.img || "", colours: l.items.map((i) => byId(i)?.colour).filter(Boolean).slice(0, 5) }, "Share card")),
      h("button", { class: "btn ghost small", type: "button", "aria-label": "Delete look: " + l.name, onclick: () => { if (confirm(`Delete "${l.name}"?`)) { ctx.commit(removeLook(ctx.data, l.id)); ctx.say("Look deleted."); ctx.refresh(); } } }, icon("trash"), "Delete")))) : h("p", { class: "muted" }, "No saved looks yet. Search for one, or put one together."));
}

// ---- palette from the inspiration wall -------------------------------------------------------------------------
export function viewPalette() {
  const d = ctx.data; const out = h("div", { "aria-live": "polite" }, h("p", { class: "muted", role: "status" }, d.inspo.length ? "Reading your inspiration wall…" : ""));
  if (!d.inspo.length) put(out, h("div", { class: "card" }, h("p", {}, "Pin a few pictures to your inspiration wall and Verve will find the colours you are drawn to."), h("a", { class: "btn small", href: "#/ideas" }, "Go to the wall")));
  else samplePalette(d.inspo.map((x) => x.img)).then((pal) => {
    const names = pal.map((p) => p.name); const m = piecesForPalette(ctx.data, names); const missing = pal.filter((p) => !m.inPalette.some((c) => c.colour === p.name));
    put(out, h("p", { class: "muted" }, `From ${plural(d.inspo.length, "picture")} on your wall.`),
      h("ul", { class: "palbar", "aria-label": "Colours, most common first" }, ...pal.map((p) => h("li", { class: "palchip" }, swatch(p.name), h("span", { class: "palname" }, p.name[0].toUpperCase() + p.name.slice(1), h("span", { class: "muted" }, " " + Math.round(p.share * 100) + "%"))))),
      h("h2", { class: "sect2" }, "Already in your closet, in these colours"),
      m.inPalette.length ? h("ul", { class: "wall" }, ...m.inPalette.map((c, i) => h("li", {}, polaroid({ img: c.img, caption: c.name, sub: c.colour, alt: c.name, href: "#/style/closet/" + c.id, label: "Edit " + c.name, i })))) : h("p", { class: "muted" }, "Nothing in your closet matches these colours yet."),
      m.neutral.length ? [h("h2", { class: "sect2" }, "Quiet partners"), h("p", { class: "muted" }, "Neutral pieces that sit well alongside them."), h("ul", { class: "wall" }, ...m.neutral.slice(0, 8).map((c, i) => h("li", {}, polaroid({ img: c.img, caption: c.name, sub: c.colour, alt: c.name, href: "#/style/closet/" + c.id, label: "Edit " + c.name, i }))))] : null,
      missing.length ? h("p", { class: "muted" }, "Colours your closet is missing: " + missing.map((p) => p.name).join(", ") + ".") : null);
  });
  return h("div", { class: "view style" }, head("Your colour", "palette", "The colours your inspiration wall keeps returning to, matched against what you own.", "palette"), out);
}

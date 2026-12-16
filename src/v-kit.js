// Printable pages: the media kit, an invoice for a deal, and a client lookbook. "Print" saves as a PDF in any browser.
import { ctx } from "./ctx.js";
import { today, PLATFORMS, FORMATS, money } from "./core.js";
import { KIT_FIELDS } from "./schema.js";
import { CATEGORIES, COLOURS, OCCASIONS } from "./style-engine.js";
import * as S from "./studio-core.js";
import { h, icon, put, plural, fmtDate, field, errorSummary, eyebrow, val, polaroid } from "./ui.js";

const crumb = (label, href) => h("p", { class: "crumb noprint" }, h("a", { href }, label));
const printBtn = (label = "Print or save as PDF") => h("button", { class: "btn", type: "button", onclick: () => window.print() }, icon("download"), label);
const para = (text) => String(text).split(/\n/).filter(Boolean).map((l) => h("p", {}, l));

// ---- media kit ----------------------------------------------------------------------------------------------------------
export function viewKit() {
  const d = ctx.data; const k = d.kit; const f = S.kitFacts(d); const name = k.handle || d.profile.name; const empty = !(name || k.bio || k.audience.length || k.rates.length);
  const covers = f.topPosts.filter((p) => p.img).slice(0, 3);
  return h("div", { class: "view studio kitpage" }, h("div", { class: "noprint" }, crumb("Studio", "#/studio")),
    h("div", { class: "actions noprint" }, printBtn(), h("a", { class: "btn ghost", href: "#/studio/kit/edit" }, icon("pencil"), empty ? "Fill in your details" : "Edit details")),
    empty ? h("div", { class: "card noprint" }, h("h1", { tabindex: "-1" }, "Media ", h("em", {}, "kit")), h("p", {}, "Add your name, audience and rates, and Verve lays them out as a clean one-page kit you can send to brands. Past brands and your posting numbers fill in by themselves.")) :
    h("article", { class: "kit", "aria-labelledby": "kit-h" }, h("p", { class: "eyebrow" }, "Media kit"), h("h1", { tabindex: "-1", id: "kit-h" }, name || "Your name"), k.tagline && h("p", { class: "lede" }, k.tagline), [k.location, k.email, k.website].filter(Boolean).length ? h("p", { class: "muted" }, [k.location, k.email, k.website].filter(Boolean).join(" · ")) : null,
      k.bio ? h("section", { "aria-labelledby": "kit-a" }, h("h2", { id: "kit-a" }, "About"), ...para(k.bio)) : null,
      k.audience.length || f.posted ? h("section", { "aria-labelledby": "kit-b" }, h("h2", { id: "kit-b" }, "Audience and reach"), k.audience.length ? h("ul", { class: "plain" }, ...k.audience.map((x) => h("li", {}, x))) : null, f.posted ? h("p", { class: "muted" }, `${plural(f.posted, "post")} published${Object.keys(f.byPlatform).length ? ": " + Object.entries(f.byPlatform).map(([p, n]) => `${PLATFORMS[p]} ${n}`).join(", ") : ""}.${f.avgEngagement ? ` About ${Math.round(f.avgEngagement).toLocaleString("en-GB")} engagements per post.` : ""}`) : null) : null,
      k.offers.length ? h("section", { "aria-labelledby": "kit-c" }, h("h2", { id: "kit-c" }, "What I offer"), h("ul", { class: "plain" }, ...k.offers.map((x) => h("li", {}, x)))) : null,
      k.rates.length ? h("section", { "aria-labelledby": "kit-d" }, h("h2", { id: "kit-d" }, "Rates"), h("ul", { class: "plain" }, ...k.rates.map((x) => h("li", {}, x)))) : null,
      f.brands.length ? h("section", { "aria-labelledby": "kit-e" }, h("h2", { id: "kit-e" }, "Brands I have worked with"), h("p", {}, f.brands.join(" · "))) : null,
      covers.length ? h("section", { "aria-labelledby": "kit-f" }, h("h2", { id: "kit-f" }, "Recent favourites"), h("ul", { class: "collage" }, ...covers.map((p, i) => h("li", {}, polaroid({ img: p.img, caption: p.title, alt: "", i, small: true }))))) : null));
}
export function viewKitEdit() {
  const k = ctx.data.kit; let errors = {}; const box = h("div", { class: "view formview" }); let raw = { ...k };
  function paint() {
    const form = h("form", { class: "form", novalidate: true, onsubmit: (e) => { e.preventDefault(); raw = {}; for (const f of KIT_FIELDS) raw[f.k] = val(form, "kt-" + f.k); const r = S.saveKit(ctx.data, raw); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; } ctx.commit(r.value); ctx.say("Saved."); ctx.go("#/studio/kit"); } },
      errorSummary(Object.fromEntries(Object.entries(errors).map(([key, m]) => ["kt-" + key, m])), box),
      ...KIT_FIELDS.map((f) => { const o = { id: "kt-" + f.k, label: f.label, hint: f.hint, errKey: "kt-" + f.k, value: f.type === "lines" ? (Array.isArray(raw[f.k]) ? raw[f.k].join("\n") : raw[f.k] ?? "") : String(raw[f.k] ?? "") }; const errs = Object.fromEntries(Object.entries(errors).map(([key, m]) => ["kt-" + key, m])); return f.type === "long" || f.type === "lines" ? field({ ...o, type: "textarea", rows: f.rows ?? 3 }, errs) : field({ ...o, inputmode: f.type === "num" ? "decimal" : undefined }, errs); }),
      h("div", { class: "actions" }, h("button", { class: "btn", type: "submit" }, "Save"), h("a", { class: "btn ghost", href: "#/studio/kit" }, "Cancel")));
    put(box, crumb("Media kit", "#/studio/kit"), h("h1", { tabindex: "-1" }, "Your details"), h("p", { class: "muted" }, "These fill your media kit and your invoices. They stay on this device."), form);
  }
  paint(); return box;
}

// ---- an invoice ---------------------------------------------------------------------------------------------------------
export function viewInvoice(id) {
  const deal = ctx.data.deals.find((x) => x.id === id); if (!deal) return h("div", { class: "view" }, h("h1", { tabindex: "-1" }, "That deal is not here"), h("a", { href: "#/deals" }, "Back to deals"));
  const k = ctx.data.kit; const needsDetails = !(k.bizName || k.handle || ctx.data.profile.name);
  if (!deal.invNo) return h("div", { class: "view formview" }, crumb("Back to the deal", "#/deals/" + id), h("h1", { tabindex: "-1" }, "Invoice ", h("em", {}, deal.brand)), h("p", { class: "muted" }, "Verve gives the invoice the next number in your sequence and dates it today. Your details come from your media kit page."),
    needsDetails ? h("p", { class: "notice soft" }, "Add your name and payment details first: ", h("a", { href: "#/studio/kit/edit" }, "your details"), ".") : null, !deal.fee ? h("p", { class: "notice soft" }, "This deal has no fee yet. ", h("a", { href: "#/deals/" + id }, "Add one"), " so the invoice shows an amount.") : null,
    h("div", { class: "actions" }, h("button", { class: "btn", type: "button", onclick: () => { const r = S.raiseInvoice(ctx.data, id); if (r.ok) { ctx.commit(r.value); ctx.say("Invoice created."); ctx.refresh(); } } }, "Create invoice")));
  const inv = S.invoiceFor(ctx.data, deal); const cur = inv.currency;
  return h("div", { class: "view studio invoicepage" }, h("div", { class: "noprint" }, crumb("Back to the deal", "#/deals/" + id)), h("div", { class: "actions noprint" }, printBtn(), h("a", { class: "btn ghost", href: "#/studio/kit/edit" }, icon("pencil"), "Your details")),
    h("article", { class: "invoice", "aria-labelledby": "inv-h" }, h("div", { class: "inv-top" }, h("div", {}, h("p", { class: "eyebrow" }, "Invoice"), h("h1", { tabindex: "-1", id: "inv-h" }, inv.no)), h("div", { class: "inv-from" }, h("b", {}, inv.from.name || "Your name"), ...(inv.from.address ? para(inv.from.address) : []), inv.from.email && h("p", {}, inv.from.email))),
      h("dl", { class: "inv-meta" }, h("div", {}, h("dt", {}, "Bill to"), h("dd", {}, inv.to, inv.contact ? ` (${inv.contact})` : "")), h("div", {}, h("dt", {}, "Date"), h("dd", {}, fmtDate(inv.date, true))), inv.due ? h("div", {}, h("dt", {}, "Payment due"), h("dd", {}, fmtDate(inv.due, true))) : null, inv.po ? h("div", {}, h("dt", {}, "Reference"), h("dd", {}, inv.po)) : null),
      h("table", { class: "inv-table" }, h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Description"), h("th", { scope: "col", class: "num" }, "Amount"))), h("tbody", {}, ...inv.lines.map((l) => h("tr", {}, h("td", {}, l.desc), h("td", { class: "num" }, money(l.amount, cur))))),
        h("tfoot", {}, inv.vatPct ? [h("tr", {}, h("th", { scope: "row" }, "Subtotal"), h("td", { class: "num" }, money(inv.subtotal, cur))), h("tr", {}, h("th", { scope: "row" }, `Tax (${inv.vatPct}%)`), h("td", { class: "num" }, money(inv.tax, cur)))] : null, h("tr", { class: "total" }, h("th", { scope: "row" }, "Total due"), h("td", { class: "num" }, money(inv.total, cur))))),
      inv.payment ? h("section", { "aria-labelledby": "inv-p" }, h("h2", { id: "inv-p" }, "How to pay"), ...para(inv.payment)) : null, inv.terms ? h("p", { class: "muted" }, inv.terms) : null));
}

// ---- a lookbook -------------------------------------------------------------------------------------------------------
export function viewLookbook(id) {
  const c = ctx.data.clients.find((x) => x.id === id); if (!c) return h("div", { class: "view" }, h("h1", { tabindex: "-1" }, "That client is not here"), h("a", { href: "#/studio/clients" }, "Back"));
  const looks = c.looks.map((l) => ctx.data.looks.find((x) => x.id === l)).filter(Boolean); const piece = (i) => ctx.data.closet.find((x) => x.id === i);
  return h("div", { class: "view studio lookbook" }, h("div", { class: "noprint" }, crumb("Back to the client", "#/studio/clients/" + id)), h("div", { class: "actions noprint" }, printBtn("Print or save as PDF")),
    h("article", { "aria-labelledby": "lb-h" }, h("header", { class: "lb-cover" }, h("p", { class: "eyebrow" }, "Lookbook"), h("h1", { tabindex: "-1", id: "lb-h" }, c.name), h("p", { class: "muted" }, fmtDate(today(), true)), c.brief ? h("p", {}, c.brief) : null),
      looks.length ? looks.map((l, n) => h("section", { class: "lb-look", "aria-labelledby": "lbl-" + n }, h("h2", { id: "lbl-" + n }, `${n + 1}. ${l.name}`), l.occasion && h("p", { class: "muted" }, OCCASIONS[l.occasion]),
        h("ul", { class: "collage" }, ...l.items.map(piece).filter(Boolean).map((x, i) => h("li", {}, polaroid({ img: x.img, caption: x.name, sub: CATEGORIES[x.category], alt: "", i, small: true })))),
        h("ul", { class: "swatchrow", "aria-label": "Colours" }, ...[...new Set(l.items.map(piece).filter(Boolean).map((x) => x.colour))].map((col) => h("li", {}, h("span", { class: "swatch", style: `background:${COLOURS[col]}`, title: col }, h("span", { class: "sr" }, col))))), l.notes && h("p", {}, l.notes))) : h("p", { class: "muted noprint" }, "No looks chosen yet. Edit the client and choose the looks for their lookbook.")));
}
export { FORMATS };

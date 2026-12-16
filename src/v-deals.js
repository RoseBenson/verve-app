// Deals: follow each brand collaboration from pitch to paid, with the money kept clear.
import { ctx } from "./ctx.js";
import { today, validateDeal, saveDeal, setDealStage, nextDealStage, removeDeal, dealTotals, dealNudges, money, DEAL_STAGES, DEAL_LABEL, CURRENCIES } from "./core.js";
import { h, icon, put, plural, fmtDate, field, errorSummary, eyebrow, val } from "./ui.js";
import { sparkle } from "./motion.js";

const NUDGE = { late: "was due", soon: "due", overdue: "payment was due" };

function dealCard(d) {
  const next = nextDealStage(d.stage);
  return h("li", { class: "deal st-d-" + d.stage }, h("div", { class: "deal-top" }, h("h3", {}, h("a", { href: "#/deals/" + d.id }, d.brand)), h("span", { class: "deal-fee" }, d.fee ? money(d.fee, d.currency) : "Fee to agree")),
    d.what && h("p", { class: "muted" }, d.what),
    h("p", { class: "small muted" }, [d.deadline && d.stage !== "paid" && "Due " + fmtDate(d.deadline), d.invoiceDue && d.stage === "invoiced" && "Payment due " + fmtDate(d.invoiceDue), d.paidOn && "Paid " + fmtDate(d.paidOn), d.contact].filter(Boolean).join(" · ")),
    d.stage !== "paid" ? h("button", { class: "btn ghost small", type: "button", "aria-label": `Move ${d.brand} to ${DEAL_LABEL[next]}`, onclick: (e) => {
      const r = setDealStage(ctx.data, d.id, next); if (!r.ok) { ctx.flash = r.error; ctx.go("#/deals/" + d.id); return; }
      if (next === "paid") sparkle(e.currentTarget); ctx.commit(r.value); ctx.say(`${d.brand} moved to ${DEAL_LABEL[next]}.`); ctx.refresh(); } }, "Move on to " + DEAL_LABEL[next], icon("right")) : null);
}

export function viewDeals() {
  const data = ctx.data; const t = today(); const totals = dealTotals(data); const nudges = dealNudges(data, t); const cur = Object.keys(totals);
  const tiles = cur.length ? cur.map((c) => h("ul", { class: "stats", "aria-label": "Money in " + c }, ...[["hoped", "being discussed", "s2"], ["booked", "booked, not yet invoiced", "s0"], ["owed", "invoiced and owed", "s3"], ["paid", "paid", "s1"]].map(([k, l, cls]) => h("li", { class: "stat " + cls }, h("span", { class: "stat-n small-n" }, money(totals[c][k], c)), h("span", { class: "stat-l" }, l))))) : null;
  const open = DEAL_STAGES.filter((s) => s !== "paid").map((s) => [s, data.deals.filter((d) => d.stage === s)]).filter(([, l]) => l.length);
  const paid = data.deals.filter((d) => d.stage === "paid");
  return h("div", { class: "view deals" }, h("section", { class: "hero slim" }, eyebrow("Deals"), h("h1", { tabindex: "-1" }, "Brand ", h("em", {}, "collaborations")), h("p", { class: "lede" }, "Keep every pitch, deadline and invoice in one calm place, so nothing slips and everyone gets paid.")),
    h("p", {}, h("a", { class: "btn", href: "#/deals/new" }, icon("plus"), "Add a deal")), tiles,
    nudges.length ? h("section", { class: "card", "aria-labelledby": "nd-h" }, h("h2", { id: "nd-h" }, "Needs a nudge"), h("ul", { class: "plain" }, ...nudges.map((n) => h("li", {}, h("a", { href: "#/deals/" + n.deal.id }, n.deal.brand), ` ${NUDGE[n.kind]} ${fmtDate(n.date)}`, n.kind === "overdue" ? " and has not arrived yet." : n.kind === "late" ? "." : ".")))) : null,
    open.length ? open.map(([s, list]) => h("section", { "aria-labelledby": "ds-" + s }, h("h2", { class: "sect", id: "ds-" + s }, DEAL_LABEL[s], h("span", { class: "count" }, " " + list.length)), h("ul", { class: "deals-grid" }, ...list.map(dealCard)))) : h("p", { class: "muted" }, data.deals.length ? "Nothing open right now." : "No deals yet. Add the first one when a brand gets in touch."),
    paid.length ? h("section", { "aria-labelledby": "ds-paid" }, h("h2", { class: "sect", id: "ds-paid" }, "Paid", h("span", { class: "count" }, " " + paid.length)), h("ul", { class: "deals-grid" }, ...paid.map(dealCard))) : null);
}

export function viewDeal(id) {
  const ex = id !== "new" ? ctx.data.deals.find((x) => x.id === id) : null;
  if (id !== "new" && !ex) return h("div", { class: "view" }, h("h1", { tabindex: "-1" }, "That deal is not here"), h("a", { href: "#/deals" }, "Back to deals"));
  const st = ex ? { ...ex, fee: ex.fee ? String(ex.fee) : "" } : { brand: "", what: "", fee: "", currency: "GBP", stage: "pitch", deadline: "", invoiceDue: "", contact: "", notes: "" }; let errors = {}; const box = h("div", { class: "view formview" });
  function paint() {
    const form = h("form", { class: "form", novalidate: true, onsubmit: (e) => {
      e.preventDefault(); for (const k of ["brand", "what", "fee", "currency", "stage", "deadline", "invoiceDue", "contact", "notes"]) st[k] = val(form, "dl-" + k);
      const r = validateDeal(st); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; }
      const s = saveDeal(ctx.data, r.value, ex?.id); if (!s.ok) { errors = { brand: s.error }; paint(); return; }
      ctx.commit(s.value); ctx.say(ex ? "Deal saved." : "Deal added."); ctx.go("#/deals"); } },
    errorSummary(errors, box), field({ id: "dl-brand", label: "Brand", value: st.brand, required: true, errKey: "brand" }, errors), field({ id: "dl-what", label: "What you are delivering (optional)", value: st.what, errKey: "what", hint: "For example: two reels and a story set." }, errors),
    h("div", { class: "row" }, field({ id: "dl-fee", label: "Fee (optional)", value: st.fee, inputmode: "decimal", errKey: "fee" }, errors), field({ id: "dl-currency", label: "Currency", type: "select", value: st.currency, options: Object.entries(CURRENCIES).map(([k, v]) => [k, `${k} (${v})`]) }, errors)),
    field({ id: "dl-stage", label: "Where it is", type: "select", value: st.stage, options: DEAL_STAGES.map((s) => [s, DEAL_LABEL[s]]) }, errors),
    h("div", { class: "row" }, field({ id: "dl-deadline", label: "Deliver by (optional)", type: "date", value: st.deadline, errKey: "deadline" }, errors), field({ id: "dl-invoiceDue", label: "Payment due (optional)", type: "date", value: st.invoiceDue, errKey: "invoiceDue", hint: "Needed once it is invoiced. Verve adds a reminder to chase it." }, errors)),
    field({ id: "dl-contact", label: "Contact (optional)", value: st.contact, errKey: "contact" }, errors), field({ id: "dl-notes", label: "Notes (optional)", type: "textarea", rows: 3, value: st.notes, errKey: "notes" }, errors),
    h("div", { class: "actions" }, h("button", { class: "btn", type: "submit" }, ex ? "Save deal" : "Add deal"), ex ? h("a", { class: "btn ghost", href: `#/deals/${ex.id}/invoice` }, ex.invNo ? `Invoice ${ex.invNo}` : "Create an invoice") : null, h("a", { class: "btn ghost", href: "#/deals" }, "Cancel"),
      ex ? h("button", { class: "btn danger", type: "button", onclick: () => { if (confirm(`Delete the deal with ${ex.brand}?`)) { ctx.commit(removeDeal(ctx.data, ex.id)); ctx.say("Deal deleted."); ctx.go("#/deals"); } } }, icon("trash"), "Delete") : null));
    put(box, h("p", { class: "crumb" }, h("a", { href: "#/deals" }, "Deals")), h("h1", { tabindex: "-1" }, ex ? "Edit deal" : "New deal"), form);
  }
  paint(); return box;
}

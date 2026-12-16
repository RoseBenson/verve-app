// Recap: a week in review, shaped like a polaroid you can print or save as a PDF.
import { ctx } from "./ctx.js";
import { today, weekStart, addDays, recapFor, money, PLATFORMS, FEELINGS } from "./core.js";
import { h, icon, plural, fmtDate, eyebrow, polaroid } from "./ui.js";
import { countUp } from "./motion.js";

let from = "";

function lines(r) {
  const out = [];
  if (r.posted) out.push(`You posted ${plural(r.posted, "time")}${r.topPlatform ? `, most often on ${PLATFORMS[r.topPlatform]}` : ""}.`);
  else if (r.planned) out.push(`${plural(r.planned, "post")} planned, none marked as posted yet.`);
  else out.push("A quiet week for posting. Rest counts.");
  if (r.busiest && r.posted > 1) out.push(`${fmtDate(r.busiest, true)} was your busiest day.`);
  if (r.mealsLogged) out.push(`You logged ${plural(r.mealsLogged, "meal")} across ${plural(r.mealDays, "day")}${r.radiant ? `, and ${r.radiant} left you feeling ${FEELINGS.radiant.toLowerCase()}` : ""}.`);
  const earned = Object.entries(r.earned); if (earned.length) out.push(`Paid this week: ${earned.map(([c, v]) => money(v, c)).join(" and ")}.`);
  if (r.ahead) out.push(`${plural(r.ahead, "post")} lined up for next week.`);
  if (r.ideasWaiting) out.push(`${plural(r.ideasWaiting, "idea")} waiting on your board.`);
  return out;
}

export function viewRecap() {
  const t = today(); if (!from) from = weekStart(t); const r = recapFor(ctx.data, from); const thisWeek = from === weekStart(t);
  const go = (x) => { from = x; ctx.refresh(); };
  const num = h("span", { class: "recap-n", "data-count": r.posted }, String(r.posted)); queueMicrotask(() => countUp(num));
  return h("div", { class: "view recap" }, h("section", { class: "hero slim" }, eyebrow("Recap"), h("h1", { tabindex: "-1" }, "Your week in ", h("em", {}, "review"))),
    h("div", { class: "monthnav" }, h("button", { class: "iconbtn", type: "button", "aria-label": "Previous week", onclick: () => go(addDays(from, -7)) }, icon("left")), h("h2", { "aria-live": "polite" }, thisWeek ? "This week" : `${fmtDate(from)} to ${fmtDate(addDays(from, 6))}`),
      h("button", { class: "iconbtn", type: "button", "aria-label": "Next week", onclick: () => go(addDays(from, 7)) }, icon("right")), !thisWeek ? h("button", { class: "btn ghost small", type: "button", onclick: () => go(weekStart(t)) }, "This week") : null),
    h("article", { class: "recapcard card", "aria-label": "Week summary" }, h("div", { class: "recap-big" }, num, h("span", { class: "stat-l" }, r.posted === 1 ? "post shared" : "posts shared")),
      r.covers.length ? h("ul", { class: "collage" }, ...r.covers.map((c, i) => h("li", {}, polaroid({ img: c, caption: "", alt: "Cover photo of a post", small: true, i: i + 2 })))) : null,
      h("ul", { class: "recap-lines" }, ...lines(r).map((l) => h("li", {}, l)))),
    h("div", { class: "actions" }, h("button", { class: "btn ghost", type: "button", onclick: () => window.print() }, icon("download"), "Print or save as PDF")));
}

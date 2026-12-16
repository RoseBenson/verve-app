// Plan: a month calendar, a pipeline by stage, and a form for each post.
import { ctx } from "./ctx.js";
import { today, addMonths, monthGrid, postsByDate, unscheduled, gaps, pipeline, validatePost, savePost, setStatus, nextStatus, removePost, icsFor, PLATFORMS, FORMATS, STATUSES, STATUS_LABEL, LIMITS } from "./core.js";
import { h, icon, put, plural, fmtDate, field, errorSummary, eyebrow, download, val, polaroid, photoField, notice } from "./ui.js";
import { sparkle } from "./motion.js";
import { planNav, postExtras } from "./v-plan2.js";

let month = ""; let mode = "month";

const chipFor = (p) => h("a", { class: "chip pf-" + p.platform + " st-" + p.status, href: "#/plan/" + p.id }, h("span", { class: "sr" }, PLATFORMS[p.platform] + ": "), p.title, h("span", { class: "sr" }, ", " + STATUS_LABEL[p.status]));

function advance(p, btn) {
  const to = nextStatus(p.status); const r = setStatus(ctx.data, p.id, to);
  if (!r.ok) { ctx.flash = r.error; ctx.go("#/plan/" + p.id); return; }
  ctx.commit(r.value); if (to === "posted") { sparkle(btn); ctx.say("Marked as posted. Well done."); } else ctx.say(`Moved to ${STATUS_LABEL[to]}.`); ctx.refresh();
}

function monthView() {
  const t = today(); if (!month) month = t.slice(0, 7) + "-01"; const by = postsByDate(ctx.data); const weeks = monthGrid(month);
  const title = new Date(month + "T00:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const nav = h("div", { class: "monthnav" }, h("button", { class: "iconbtn", type: "button", "aria-label": "Previous month", onclick: () => { month = addMonths(month, -1); ctx.refresh(); } }, icon("left")),
    h("h2", { id: "month-h", "aria-live": "polite" }, title), h("button", { class: "iconbtn", type: "button", "aria-label": "Next month", onclick: () => { month = addMonths(month, 1); ctx.refresh(); } }, icon("right")),
    h("button", { class: "btn ghost small", type: "button", onclick: () => { month = t.slice(0, 7) + "-01"; ctx.refresh(); } }, "This month"));
  const head = h("tr", {}, ...["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => h("th", { scope: "col", abbr: d }, d)));
  const table = h("table", { class: "cal", "aria-labelledby": "month-h" }, h("thead", {}, head), h("tbody", {}, ...weeks.map((w) => h("tr", {}, ...w.map((day) => {
    const inMonth = day.slice(0, 7) === month.slice(0, 7); const list = by[day] ?? [];
    return h("td", { class: (inMonth ? "" : "out ") + (list.length ? "has " : "none ") + (day === t ? "is-today" : "") },
      h("div", { class: "cal-top" }, h("span", { class: "cal-n" }, h("span", { class: "sr" }, fmtDate(day, true) + (list.length ? `, ${plural(list.length, "post")}` : ", nothing planned")), h("span", { "aria-hidden": "true" }, String(Number(day.slice(8))))), inMonth ? h("a", { class: "addday small", href: "#/plan/new/" + day, "aria-label": "Plan something for " + fmtDate(day, true) }, icon("plus")) : null),
      ...list.map(chipFor));
  })))));
  return [nav, h("div", { class: "calwrap" }, table)];
}

function pipelineView() {
  const pl = pipeline(ctx.data);
  return h("div", { class: "pipe" }, ...STATUSES.map((s) => h("section", { class: "col st-" + s, "aria-labelledby": "col-" + s }, h("h2", { id: "col-" + s }, STATUS_LABEL[s], h("span", { class: "count" }, " " + pl[s].length)),
    pl[s].length ? h("ul", { class: "plain" }, ...pl[s].map((p) => h("li", { class: "pcard" }, h("a", { href: "#/plan/" + p.id }, p.title), h("span", { class: "muted" }, [PLATFORMS[p.platform], p.date && fmtDate(p.date)].filter(Boolean).join(" · ")),
      s !== "posted" ? h("button", { class: "btn ghost small", type: "button", "aria-label": `Move "${p.title}" to ${STATUS_LABEL[nextStatus(s)]}`, onclick: (e) => advance(p, e.currentTarget) }, "Move on", icon("right")) : null))) : h("p", { class: "muted small" }, "Nothing here."))));
}

export function viewPlan() {
  const d = ctx.data; const t = today(); const loose = unscheduled(d); const free = gaps(d, t, 7);
  const body = h("div", { class: "plan-body" });
  const tabs = h("div", { class: "seg", role: "group", "aria-label": "Planner view" }, ...[["month", "Calendar"], ["pipeline", "By stage"]].map(([k, l]) => h("button", { class: "segbtn", type: "button", "aria-pressed": mode === k ? "true" : "false", onclick: () => { mode = k; ctx.refresh(); } }, l)));
  put(body, mode === "month" ? monthView() : pipelineView());
  return h("div", { class: "view plan" }, h("section", { class: "hero slim" }, eyebrow("Planner"), h("h1", { tabindex: "-1" }, "Content ", h("em", {}, "plan")), h("p", { class: "lede" }, "See the month at a glance, then move each piece from idea to posted.")),
    planNav("cal"), h("div", { class: "toolbar" }, tabs, h("a", { class: "btn", href: "#/plan/new" }, icon("plus"), "New post"), h("button", { class: "btn ghost", type: "button", onclick: () => { download("verve-schedule.ics", icsFor(d), "text/calendar"); ctx.say("Calendar file downloaded."); } }, icon("download"), "Add to my calendar")),
    body,
    h("div", { class: "grid" },
      h("section", { class: "card", "aria-labelledby": "un-h" }, h("h2", { id: "un-h" }, "Not yet scheduled"), loose.length ? h("ul", { class: "plain" }, ...loose.map((p) => h("li", {}, h("a", { href: "#/plan/" + p.id }, p.title), h("span", { class: "muted" }, " · " + STATUS_LABEL[p.status])))) : h("p", { class: "muted" }, "Everything has a day. Lovely.")),
      h("section", { class: "card", "aria-labelledby": "gap-h" }, h("h2", { id: "gap-h" }, "Quiet days ahead"), free.length ? [h("p", { class: "muted" }, `${plural(free.length, "day")} in the next week with nothing planned:`), h("ul", { class: "pillrow" }, ...free.map((x) => h("li", {}, h("a", { class: "pill", href: "#/plan/new/" + x }, fmtDate(x)))))] : h("p", { class: "muted" }, "Something is planned every day this week."))));
}

// ---- one post ------------------------------------------------------------------------------------------------------
export function viewPost(id, presetDate) {
  const d = ctx.data; const existing = id && id !== "new" ? d.posts.find((p) => p.id === id) : null;
  if (id && id !== "new" && !existing) return h("div", { class: "view" }, h("h1", { tabindex: "-1" }, "That post is not here"), h("p", {}, h("a", { href: "#/plan" }, "Back to the planner")));
  const state = existing ? { ...existing, hashtags: existing.hashtags.join(" ") } : { title: "", platform: "instagram", format: "reel", status: "idea", date: presetDate ?? "", time: "", caption: "", hashtags: "", collab: "", notes: "", lookId: "", img: "", paid: false, disclosed: false };
  const box = h("div", { class: "view formview" }); let errors = {};
  function read(form) { for (const k of ["title", "platform", "format", "status", "date", "time", "caption", "hashtags", "collab", "notes", "lookId"]) { const el = form.querySelector("#post-" + k); if (el) state[k] = el.value; } for (const k of ["paid", "disclosed"]) { const el = form.querySelector("#post-" + k); if (el) state[k] = el.checked; } }
  function paint() {
    const form = h("form", { class: "form", novalidate: true, onsubmit: (e) => {
      e.preventDefault(); read(form); const r = validatePost(state, ctx.data); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; }
      const s = savePost(ctx.data, r.value, existing?.id); if (!s.ok) { errors = { title: s.error }; paint(); return; }
      ctx.commit(s.value); ctx.say(existing ? "Post saved." : "Post added."); ctx.go("#/plan"); } },
    errorSummary(errors, box),
    field({ id: "post-title", label: "Working title", value: state.title, required: true, errKey: "title", hint: "Something short to recognise it by." }, errors),
    h("div", { class: "row" }, field({ id: "post-platform", label: "Platform", type: "select", value: state.platform, options: Object.entries(PLATFORMS), errKey: "platform" }, errors), field({ id: "post-format", label: "Format", type: "select", value: state.format, options: Object.entries(FORMATS) }, errors)),
    h("div", { class: "row" }, field({ id: "post-status", label: "Stage", type: "select", value: state.status, options: STATUSES.map((s) => [s, STATUS_LABEL[s]]) }, errors), field({ id: "post-collab", label: "Brand or collaborator (optional)", value: state.collab, errKey: "collab" }, errors)),
    h("div", { class: "row" }, field({ id: "post-date", label: "Day", type: "date", value: state.date, errKey: "date", hint: "Leave blank if it has no day yet." }, errors), field({ id: "post-time", label: "Time (optional)", type: "time", value: state.time, errKey: "time" }, errors)),
    field({ id: "post-caption", label: "Caption", type: "textarea", rows: 4, value: state.caption, errKey: "caption" }, errors),
    field({ id: "post-hashtags", label: "Hashtags", value: state.hashtags, hint: "Separate with spaces or commas." }, errors),
    d.looks.length ? field({ id: "post-lookId", label: "Look worn (optional)", type: "select", value: state.lookId, options: [["", "None"], ...d.looks.map((l) => [l.id, l.name])] }, errors) : null,
    h("fieldset", { class: "choice" }, h("legend", {}, "Partnership"), h("label", { class: "check" }, h("input", { type: "checkbox", id: "post-paid", checked: !!state.paid }), h("span", {}, "This is a paid or gifted partnership")), h("label", { class: "check" }, h("input", { type: "checkbox", id: "post-disclosed", checked: !!state.disclosed }), h("span", {}, "I have added the partnership label or #ad")), h("p", { class: "hint" }, "Verve reminds you before a partnership post goes out without one.")),
    field({ id: "post-notes", label: "Notes", type: "textarea", rows: 3, value: state.notes, errKey: "notes" }, errors),
    photoField(state, { id: "post-photo", label: "Cover photo (optional)", hint: "Kept on this device only." }),
    h("div", { class: "actions" }, h("button", { class: "btn", type: "submit" }, existing ? "Save post" : "Add post"), h("a", { class: "btn ghost", href: "#/plan" }, "Cancel"),
      existing ? h("button", { class: "btn danger", type: "button", onclick: () => { if (confirm(`Delete "${existing.title}"? This cannot be undone.`)) { ctx.commit(removePost(ctx.data, existing.id)); ctx.say("Post deleted."); ctx.go("#/plan"); } } }, icon("trash"), "Delete") : null));
    put(box, h("p", { class: "crumb" }, h("a", { href: "#/plan" }, "Planner")), h("h1", { tabindex: "-1" }, existing ? "Edit post" : "New post"),
      existing?.img ? h("div", { class: "postpic" }, polaroid({ img: existing.img, caption: existing.title, alt: "", i: 2 })) : null, form, existing ? postExtras(existing) : null);
  }
  paint(); return box;
}

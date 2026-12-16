// Today: a calm overview of the day, the week, what is next, and what to remember.
import { ctx } from "./ctx.js";
import { today, addDays, weekSummary, weekDays, postsByDate, remindersFor, validateReminder, addReminder, completeReminder, reopenReminder, removeReminder, REPEATS, PLATFORMS, STATUS_LABEL, promptAt, daysBetween, mealsOn, MEAL_TYPES, dealNudges, money } from "./core.js";
import { h, icon, put, plural, fmtDate, field, errorSummary, eyebrow, heading, val } from "./ui.js";
import { sparkle, countUp } from "./motion.js";
import { studioToday } from "./v-studio.js";

let shift = 0;
const hello = () => { const hr = new Date().getHours(); return hr < 5 ? "Still up" : hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening"; };

function stat(n, label, cls) { const num = h("span", { class: "stat-n", "data-count": n }, String(n)); queueMicrotask(() => countUp(num)); return h("li", { class: "stat " + cls }, num, h("span", { class: "stat-l" }, label)); }

function reminderRow(r) {
  const t = today(); const late = !r.done && r.date < t;
  const tick = h("button", { class: "tick" + (r.done ? " is-done" : ""), type: "button", "aria-pressed": r.done ? "true" : "false", "aria-label": (r.done ? "Mark as not done: " : "Mark as done: ") + r.title,
    onclick: (e) => { if (r.done) { ctx.commit(reopenReminder(ctx.data, r.id)); ctx.say("Reminder reopened."); } else { sparkle(e.currentTarget); const res = completeReminder(ctx.data, r.id); ctx.commit(res.value); ctx.say(r.repeat !== "none" ? "Done. It will come round again." : "Done."); } ctx.refresh(); } }, icon("check"));
  const post = r.postId && ctx.data.posts.find((p) => p.id === r.postId);
  return h("li", { class: "rem" + (r.done ? " done" : "") + (late ? " late" : "") }, tick,
    h("div", { class: "rem-body" }, h("span", { class: "rem-t" }, r.title), h("span", { class: "rem-m" }, [fmtDate(r.date), r.time, r.repeat !== "none" && REPEATS[r.repeat].toLowerCase(), late && "overdue"].filter(Boolean).join(" · "), post ? [" · ", h("a", { href: "#/plan/" + post.id }, post.title)] : null)),
    h("button", { class: "iconbtn", type: "button", "aria-label": "Remove reminder: " + r.title, onclick: () => { ctx.commit(removeReminder(ctx.data, r.id)); ctx.say("Reminder removed."); ctx.refresh(); } }, icon("trash")));
}

function reminderForm() {
  const box = h("div", { class: "remform" }); let errors = {}; let state = { title: "", date: today(), time: "", repeat: "none" };
  function paint() {
    const form = h("form", { class: "qform", novalidate: true, onsubmit: (e) => {
      e.preventDefault(); state = { title: val(form, "rem-title"), date: val(form, "rem-date"), time: val(form, "rem-time"), repeat: val(form, "rem-repeat") };
      const r = validateReminder(state, ctx.data); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; }
      const a = addReminder(ctx.data, r.value); if (!a.ok) { errors = { title: a.error }; paint(); return; }
      ctx.commit(a.value); ctx.say("Reminder added."); ctx.refresh(); } },
    errorSummary(errors, box),
    h("div", { class: "row" }, field({ id: "rem-title", label: "Remind me to", value: state.title, required: true, errKey: "title" }, errors), field({ id: "rem-date", label: "On", type: "date", value: state.date, errKey: "date" }, errors)),
    h("div", { class: "row" }, field({ id: "rem-time", label: "At (optional)", type: "time", value: state.time, errKey: "time" }, errors), field({ id: "rem-repeat", label: "Repeats", type: "select", value: state.repeat, options: Object.entries(REPEATS) }, errors)),
    h("button", { class: "btn", type: "submit" }, icon("plus"), "Add reminder"));
    put(box, form);
  }
  paint(); return box;
}

export function viewToday() {
  const d = ctx.data; const t = today(); const name = d.profile.name.trim(); const sum = weekSummary(d, t); const by = postsByDate(d); const rem = remindersFor(d, t);
  const upcoming = d.posts.filter((p) => p.date >= t && p.status !== "posted").sort((a, b) => a.date.localeCompare(b.date) || (a.time || "99").localeCompare(b.time || "99"));
  const next = upcoming[0]; const openRem = rem.overdue.length + rem.today.length + rem.soon.length + rem.later.length;
  const base = Math.floor(Date.parse(t + "T00:00:00Z") / 864e5); const idx = base + shift;

  const hero = h("section", { class: "hero" }, eyebrow(fmtDate(t, true)), h("h1", { tabindex: "-1" }, hello(), name ? [", ", h("em", {}, name.replace(/\s*\(example\)$/, ""))] : "", "."),
    h("p", { class: "lede" }, d.posts.length || d.reminders.length ? (rem.today.length + rem.overdue.length ? `You have ${plural(rem.today.length + rem.overdue.length, "thing")} to remember today.` : "Nothing pressing today. A good day to create.") : "Your planner is a blank page. Begin with a post, an idea, or a reminder."));

  const stats = h("ul", { class: "stats", "aria-label": "At a glance" }, stat(sum.total, "planned this week", "s0"), stat(sum.posted, "posted this week", "s1"), stat(d.ideas.filter((i) => !i.promoted).length, "ideas waiting", "s2"), stat(openRem, "reminders open", "s3"));

  const strip = h("section", { class: "card wide", "aria-labelledby": "wk-h" }, h("div", { class: "card-head" }, h("h2", { id: "wk-h" }, "This week"), h("a", { class: "btn ghost small", href: "#/plan" }, "Open the planner")),
    h("ol", { class: "weekstrip" }, ...weekDays(t).map((day) => h("li", { class: "wday" + (day === t ? " is-today" : "") + (day < t ? " past" : "") },
      h("span", { class: "wd-n" }, new Date(day + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short" }), h("b", {}, " " + Number(day.slice(8)))),
      ...(by[day] ?? []).map((p) => h("a", { class: "chip pf-" + p.platform + " st-" + p.status, href: "#/plan/" + p.id }, h("span", { class: "sr" }, PLATFORMS[p.platform] + ": "), p.title, h("span", { class: "sr" }, ", " + STATUS_LABEL[p.status]))),
      !(by[day] ?? []).length ? h("a", { class: "addday", href: "#/plan/new/" + day, "aria-label": "Plan something for " + fmtDate(day, true) }, icon("plus")) : null))));

  const upnext = h("section", { class: "card", "aria-labelledby": "next-h" }, h("h2", { id: "next-h" }, "Up next"),
    next ? [h("p", { class: "next-t" }, h("a", { href: "#/plan/" + next.id }, next.title)), h("p", { class: "muted" }, [PLATFORMS[next.platform], STATUS_LABEL[next.status], daysBetween(t, next.date) === 0 ? "today" : daysBetween(t, next.date) === 1 ? "tomorrow" : "in " + plural(daysBetween(t, next.date), "day"), next.time].filter(Boolean).join(" · "))]
      : [h("p", { class: "muted" }, "Nothing scheduled ahead."), h("a", { class: "btn small", href: "#/plan/new" }, icon("plus"), "Plan a post")]);

  const spark = h("section", { class: "card spark", "aria-labelledby": "sp-h" }, h("div", { class: "card-head" }, h("h2", { id: "sp-h" }, "A spark for today"),
    h("button", { class: "iconbtn", type: "button", "aria-label": "Show another spark", onclick: () => { shift++; const el = document.getElementById("spark-text"); el.textContent = promptAt(base + shift); sparkle(el); } }, icon("shuffle"))),
    h("p", { class: "spark-t", id: "spark-text", "aria-live": "polite" }, promptAt(idx)), h("a", { class: "btn ghost small", href: "#/ideas" }, "Keep it as an idea"));

  const meals = mealsOn(d, t);
  const log = h("section", { class: "card", "aria-labelledby": "log-h" }, h("h2", { id: "log-h" }, "Today's table"),
    meals.length ? h("ul", { class: "plain" }, ...meals.map((m) => h("li", {}, h("b", {}, MEAL_TYPES[m.type]), " · ", m.what))) : h("p", { class: "muted" }, "Nothing logged yet today."),
    h("a", { class: "btn ghost small", href: "#/kitchen/diary" }, icon("plus"), "Log a meal"));

  const nudges = dealNudges(d, t);
  const deals = h("section", { class: "card", "aria-labelledby": "dn-h" }, h("h2", { id: "dn-h" }, "Deals"),
    nudges.length ? h("ul", { class: "plain" }, ...nudges.slice(0, 3).map((n) => h("li", {}, h("a", { href: "#/deals/" + n.deal.id }, n.deal.brand), n.kind === "overdue" ? " payment is overdue" : n.kind === "late" ? " is past its delivery date" : " is due " + fmtDate(n.date)))) : h("p", { class: "muted" }, d.deals.length ? "Nothing needs chasing." : "Track brand work from pitch to paid."),
    h("a", { class: "btn ghost small", href: "#/deals" }, "Open deals"));
  const recap = h("section", { class: "card", "aria-labelledby": "rc-h" }, h("h2", { id: "rc-h" }, "Your week in review"), h("p", { class: "muted" }, sum.posted ? `You have posted ${plural(sum.posted, "time")} so far this week.` : "See how the week is shaping up."), h("a", { class: "btn ghost small", href: "#/recap" }, "Open the recap"));
  const group = (label, list) => list.length ? [h("h3", { class: "grp" }, label), h("ul", { class: "rems" }, ...list.map(reminderRow))] : null;
  const reminders = h("section", { class: "card wide", "aria-labelledby": "rem-h" }, h("h2", { id: "rem-h" }, "Reminders"),
    group("Overdue", rem.overdue), group("Today", rem.today), group("This week", rem.soon), group("Later", rem.later),
    openRem === 0 ? h("p", { class: "muted" }, "All clear. Add a reminder below.") : null,
    rem.done.length ? h("details", { class: "donebox" }, h("summary", {}, `Done (${rem.done.length})`), h("ul", { class: "rems" }, ...rem.done.map(reminderRow))) : null,
    h("details", { class: "addbox", open: openRem === 0 }, h("summary", {}, "Add a reminder"), reminderForm()));

  return h("div", { class: "view today" }, hero, stats, h("div", { class: "grid" }, strip, upnext, spark, ...studioToday(), log, deals, recap, reminders));
}

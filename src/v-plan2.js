// More for Plan: a week board you can drag across, your results and best times, the hooks calendar, and the extra cards on a post.
import { ctx } from "./ctx.js";
import { today, addDays, weekDays, weekStart, postsByDate, PLATFORMS, FORMATS, STATUS_LABEL, STAT_KEYS, addIdea } from "./core.js";
import * as S from "./studio-core.js";
import { h, icon, put, plural, fmtDate, field, eyebrow, val } from "./ui.js";
import { sparkle } from "./motion.js";

export function planNav(active) {
  return h("nav", { class: "subnav", "aria-label": "Planner sections" }, ...[["#/plan", "Calendar", "cal"], ["#/plan/week", "Week board", "week"], ["#/plan/insights", "Results", "insights"], ["#/plan/hooks", "Hooks", "hooks"], ["#/studio/captions", "Captions", "cap"]].map(([href, label, k]) => h("a", { href, "aria-current": active === k ? "page" : false }, label)));
}
const dayLabel = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric" });

// ---- week board --------------------------------------------------------------------------------------------------
let wk = 0;
export function viewWeek() {
  const t = today(); const start = addDays(weekStart(t), wk * 7); const days = weekDays(start); const d = ctx.data;
  const posts = d.posts.filter((p) => days.includes(p.date)); const plats = [...new Set(["instagram", "tiktok", ...posts.map((p) => p.platform)])];
  function move(id, date) { const p = ctx.data.posts.find((x) => x.id === id); if (!p || p.date === date) return; if (p.status === "posted" && date > today()) { ctx.say("A post that is already up cannot move into the future."); return; } ctx.commit({ ...ctx.data, posts: ctx.data.posts.map((x) => (x.id === id ? { ...x, date } : x)) }); ctx.say(`${p.title} moved to ${fmtDate(date, true)}.`); ctx.refresh(); }
  const chip = (p) => h("div", { class: "wchip st-" + p.status, draggable: "true", ondragstart: (e) => { e.dataTransfer.setData("text/plain", p.id); e.dataTransfer.effectAllowed = "move"; } },
    h("a", { href: "#/plan/" + p.id }, p.title), h("span", { class: "small muted" }, " " + STATUS_LABEL[p.status]), h("label", { class: "sr", for: "mv-" + p.id }, "Move " + p.title + " to"), h("select", { class: "mv", id: "mv-" + p.id, onchange: (e) => move(p.id, e.target.value) }, ...days.map((x) => h("option", { value: x, selected: x === p.date }, dayLabel(x)))));
  const tbl = h("table", { class: "cal weekb" }, h("caption", { class: "sr" }, "Posts by platform and day. Drag a post to another day, or use its day menu."), h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Platform"), ...days.map((x) => h("th", { scope: "col", class: x === t ? "is-today" : "" }, dayLabel(x))))),
    h("tbody", {}, ...plats.map((pf) => h("tr", {}, h("th", { scope: "row" }, PLATFORMS[pf]), ...days.map((x) => { const here = posts.filter((p) => p.platform === pf && p.date === x);
      return h("td", { class: "wcell" + (x === t ? " is-today" : ""), ondragover: (e) => { e.preventDefault(); e.currentTarget.classList.add("over"); }, ondragleave: (e) => e.currentTarget.classList.remove("over"), ondrop: (e) => { e.preventDefault(); move(e.dataTransfer.getData("text/plain"), x); } }, h("span", { class: "wd-lab" }, dayLabel(x)), ...here.map(chip), h("a", { class: "addday small", href: `#/plan/new/${x}`, "aria-label": `Plan ${PLATFORMS[pf]} for ${fmtDate(x, true)}` }, icon("plus"))); })))));
  const nav = h("div", { class: "monthnav" }, h("button", { class: "iconbtn", type: "button", "aria-label": "Previous week", onclick: () => { wk--; ctx.refresh(); } }, icon("left")), h("h2", { "aria-live": "polite" }, `${fmtDate(days[0])} to ${fmtDate(days[6])}`), h("button", { class: "iconbtn", type: "button", "aria-label": "Next week", onclick: () => { wk++; ctx.refresh(); } }, icon("right")), h("button", { class: "btn ghost small", type: "button", onclick: () => { wk = 0; ctx.refresh(); } }, "This week"));
  return h("div", { class: "view plan" }, h("section", { class: "hero slim" }, eyebrow("Planner"), h("h1", { tabindex: "-1" }, "Week ", h("em", {}, "board")), h("p", { class: "lede" }, "The week at a glance by platform. Drag a post to a new day, or pick the day from its menu.")), planNav("week"), nav, h("div", { class: "calwrap" }, tbl),
    !posts.length ? h("p", { class: "muted" }, "Nothing planned this week yet.") : null);
}

// ---- results -------------------------------------------------------------------------------------------------------
const bars = (rows, unit) => rows.length ? h("ul", { class: "bars" }, ...rows.map((r) => { const max = Math.max(...rows.map((x) => x.avg), 1); return h("li", {}, h("span", { class: "bar-l" }, r.label), h("span", { class: "bar-t", "aria-hidden": "true" }, h("span", { class: "bar-f", style: `width:${Math.max(4, Math.round((r.avg / max) * 100))}%` })), h("span", { class: "bar-n" }, `${r.avg.toLocaleString("en-GB")} ${unit}`, h("span", { class: "muted small" }, ` · ${plural(r.count, "post")}`))); })) : h("p", { class: "muted" }, "Not enough yet.");
export function viewInsights() {
  const ins = S.insights(ctx.data); const k = ins.totals;
  return h("div", { class: "view plan" }, h("section", { class: "hero slim" }, eyebrow("Planner"), h("h1", { tabindex: "-1" }, "Your ", h("em", {}, "results")), h("p", { class: "lede" }, "Type in the numbers a few days after a post goes up. Verve shows what works and when to post. Nothing is connected to any platform.")), planNav("insights"),
    ins.logged ? [h("ul", { class: "stats", "aria-label": "Totals across logged posts" }, ...[["views", "views", "s0"], ["likes", "likes", "s1"], ["saves", "saves", "s2"], ["shares", "shares", "s3"]].map(([key, l, cls]) => h("li", { class: "stat " + cls }, h("span", { class: "stat-n small-n" }, (k[key] ?? 0).toLocaleString("en-GB")), h("span", { class: "stat-l" }, l)))),
      h("div", { class: "grid" },
        h("section", { class: "card", "aria-labelledby": "bt-h" }, h("h2", { id: "bt-h" }, "Best time to post"), ins.bestDay || ins.bestTime ? h("p", { class: "bigline" }, [ins.bestDay && h("b", {}, ins.bestDay.label + "s"), ins.bestDay && ins.bestTime && " in the ", ins.bestTime && h("b", {}, ins.bestTime.label.toLowerCase())]) : h("p", { class: "muted" }, "Log results for at least two posts with a day and time, and Verve suggests your best slot."),
          h("h3", { class: "sect2" }, "By day"), bars(ins.byDay, "engagements"), h("h3", { class: "sect2" }, "By time of day"), bars(ins.byTime, "engagements")),
        h("section", { class: "card", "aria-labelledby": "bp-h" }, h("h2", { id: "bp-h" }, "What works"), h("h3", { class: "sect2" }, "By platform"), bars(ins.byPlatform, "engagements"), h("h3", { class: "sect2" }, "By format"), bars(ins.byFormat, "engagements"), h("p", { class: "small muted" }, "Engagements are likes, comments, saves and shares, averaged per post.")),
        h("section", { class: "card wide", "aria-labelledby": "tp-h" }, h("h2", { id: "tp-h" }, "Your best posts"), h("ol", { class: "plain" }, ...ins.top.map((p) => h("li", {}, h("a", { href: "#/plan/" + p.id }, p.title), h("span", { class: "muted" }, ` · ${PLATFORMS[p.platform]} · ${S.engagement(p.stats).toLocaleString("en-GB")} engagements`))))))] : h("div", { class: "card" }, h("p", {}, "No results logged yet. Open a post and add its numbers under Results."), ins.toLog.length ? null : h("a", { class: "btn small", href: "#/plan" }, "Go to the planner")),
    ins.toLog.length ? h("section", { class: "card", "aria-labelledby": "tl-h" }, h("h2", { id: "tl-h" }, "Waiting for numbers"), h("ul", { class: "plain" }, ...ins.toLog.slice(0, 8).map((p) => h("li", {}, h("a", { href: "#/plan/" + p.id }, p.title), h("span", { class: "muted" }, " · posted " + fmtDate(p.date)))))) : null);
}

// ---- hooks ---------------------------------------------------------------------------------------------------------
export function viewHooks() {
  const t = today(); const list = S.hooksBetween(t, 120);
  return h("div", { class: "view plan" }, h("section", { class: "hero slim" }, eyebrow("Planner"), h("h1", { tabindex: "-1" }, "Hooks ", h("em", {}, "calendar")), h("p", { class: "lede" }, "Dates and moments worth planning content around, so you are never starting from nothing.")), planNav("hooks"),
    h("ul", { class: "cards" }, ...list.map((e) => h("li", { class: "card" }, h("p", { class: "small muted" }, e.loose ? "Around " + new Date(e.date + "T00:00:00").toLocaleDateString("en-GB", { month: "long" }) : fmtDate(e.date, true)), h("h2", {}, e.label), h("p", { class: "muted" }, e.note),
      h("button", { class: "btn small", type: "button", onclick: (ev) => { const a = addIdea(ctx.data, { title: e.label.slice(0, 120), note: e.note, tag: "hooks" }); if (a.ok) { sparkle(ev.currentTarget); ctx.commit(a.value); ctx.say("Saved as an idea."); } } }, icon("plus"), "Save as an idea", h("span", { class: "sr" }, ": " + e.label)))), !list.length ? h("li", {}, "Nothing in the next few months.") : null),
    h("p", { class: "small muted" }, "Fashion weeks and seasons are shown as the month they usually fall in. Check exact dates with the organisers before you plan around them."));
}

// ---- extra cards on a post --------------------------------------------------------------------------------------
export function postExtras(post) {
  const out = []; const id = post.id; const cur = () => ctx.data.posts.find((p) => p.id === id);
  // caption bank
  if (ctx.data.captions.length) { const sel = h("select", { id: "cb-pick" }, ...ctx.data.captions.map((c) => h("option", { value: c.id }, `${c.name} (${c.kind})`)));
    out.push(h("section", { class: "card", "aria-labelledby": "cb-h" }, h("h2", { id: "cb-h" }, "From your caption bank"), h("div", { class: "field" }, h("label", { for: "cb-pick" }, "Choose one"), sel),
      h("button", { class: "btn ghost small", type: "button", onclick: () => { const c = ctx.data.captions.find((x) => x.id === sel.value); const box = document.getElementById(c.kind === "hashtags" ? "post-hashtags" : "post-caption"); if (!c || !box) return; box.value = (box.value ? box.value.trimEnd() + (c.kind === "hashtags" ? " " : "\n\n") : "") + c.text; ctx.say("Added. Remember to save the post."); box.focus(); } }, icon("plus"), "Add to the post (save afterwards)"))); }
  // platform checklist
  const checks = S.checksFor(cur()); const prog = h("p", { class: "small muted", role: "status" }); const paintProg = () => { const l = S.checksFor(cur()); prog.textContent = `${l.filter((x) => x.done).length} of ${l.length} done`; }; paintProg();
  out.push(h("section", { class: "card", "aria-labelledby": "ck-h" }, h("h2", { id: "ck-h" }, "Before it goes out"), prog, h("ul", { class: "checks" }, ...checks.map((c) => h("li", {}, h("label", { class: "check" }, h("input", { type: "checkbox", checked: c.done, onchange: () => { ctx.commit(S.toggleCheck(ctx.data, id, c.id)); paintProg(); } }), h("span", {}, c.text)))))));
  // results
  const s = cur().stats; const form = h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); const raw = {}; for (const k of STAT_KEYS) raw[k] = val(form, "rs-" + k); const r = S.logStats(ctx.data, id, raw); if (!r.ok) { msg.textContent = r.error; return; } ctx.commit(r.value); ctx.say("Results saved."); ctx.refresh(); } },
    h("div", { class: "row" }, ...STAT_KEYS.slice(0, 3).map((k) => field({ id: "rs-" + k, label: k[0].toUpperCase() + k.slice(1), inputmode: "numeric", value: s ? String(s[k]) : "" }, {}))), h("div", { class: "row" }, ...STAT_KEYS.slice(3).map((k) => field({ id: "rs-" + k, label: k[0].toUpperCase() + k.slice(1), inputmode: "numeric", value: s ? String(s[k]) : "" }, {}))), h("button", { class: "btn small", type: "submit" }, s ? "Update results" : "Save results"));
  const msg = h("p", { class: "err", role: "alert" });
  out.push(h("section", { class: "card", "aria-labelledby": "rs-h" }, h("h2", { id: "rs-h" }, "Results"), h("p", { class: "muted" }, s ? `Logged ${s.on ? fmtDate(s.on) : ""}. ${S.engagement(s).toLocaleString("en-GB")} engagements.` : "A few days after posting, type in the numbers to see what works."), form, msg));
  // versions
  const vform = h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); const pf = [...vform.querySelectorAll("input[name=vp]:checked")].map((x) => x.value); const r = S.repurpose(ctx.data, id, pf); if (!r.ok) { vmsg.textContent = r.error; return; } ctx.commit(r.value); ctx.say(`${plural(r.made.length, "draft")} created.`); ctx.flash = `${plural(r.made.length, "draft")} created in the planner, ready to rework.`; ctx.go("#/plan"); } },
    h("fieldset", { class: "choice" }, h("legend", {}, "Make versions for"), h("div", { class: "chips" }, ...Object.entries(PLATFORMS).filter(([k]) => k !== cur().platform && k !== "other").map(([k, l]) => h("label", { class: "chipbtn" }, h("input", { type: "checkbox", class: "sr", name: "vp", value: k }), h("span", {}, l))))), h("button", { class: "btn ghost small", type: "submit" }, "Create drafts"));
  const vmsg = h("p", { class: "err", role: "alert" });
  out.push(h("section", { class: "card", "aria-labelledby": "vr-h" }, h("h2", { id: "vr-h" }, "Reuse this post"), h("p", { class: "muted" }, "Make a draft for each platform, with a tip on how to rework it."), vform, vmsg));
  return h("div", { class: "grid postextras" }, ...out);
}

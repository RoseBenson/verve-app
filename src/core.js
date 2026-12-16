// Verve: the rules for the planner, ideas, reminders, food diary, recipes and backups. No DOM and no storage in here,
// so everything can be tested on its own. Dates are "YYYY-MM-DD" in the person's own calendar. Nothing talks to a network.

import { SCHEMAS, looseRec, looseKit, newKit } from "./schema.js";
export const PLATFORMS = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", pinterest: "Pinterest", blog: "Blog or newsletter", x: "X", other: "Elsewhere" };
export const FORMATS = { reel: "Reel or short", story: "Story", carousel: "Carousel", photo: "Single photo", video: "Long video", live: "Live", article: "Article", other: "Other" };
export const STATUSES = ["idea", "drafting", "shot", "edited", "scheduled", "posted"];
export const STATUS_LABEL = { idea: "Idea", drafting: "Drafting", shot: "Shot", edited: "Edited", scheduled: "Scheduled", posted: "Posted" };
export const MEAL_TYPES = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack", drink: "Drink" };
export const FEELINGS = { radiant: "Radiant", steady: "Steady", sleepy: "Sleepy", off: "Not quite right" };
export const REPEATS = { none: "Does not repeat", daily: "Every day", weekly: "Every week", monthly: "Every month" };
export const LIMITS = { title: 120, caption: 2200, note: 600, short: 80, tag: 30, posts: 3000, ideas: 1500, reminders: 1500, meals: 6000, recipes: 600, inspo: 600, closet: 800, looks: 600, steps: 40, lines: 60, deals: 400 };

// ---- dates -----------------------------------------------------------------------------------
const pad = (n) => String(n).padStart(2, "0");
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const isIso = (s) => { if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; const t = Date.parse(s + "T00:00:00Z"); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s; };
export const isTime = (s) => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const daysBetween = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
export const weekday = (iso) => (new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7; // Monday = 0
export const addMonths = (iso, n) => { const [y, m, d] = iso.split("-").map(Number); const t = new Date(Date.UTC(y, m - 1 + n, 1)); const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(Math.min(d, last))}`; };
export const weekStart = (iso) => addDays(iso, -weekday(iso));
export const weekDays = (iso) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(iso), i));
// the weeks (Monday first) that cover a month, including the spill-over days at either end
export function monthGrid(iso) {
  const first = iso.slice(0, 8) + "01"; const start = weekStart(first); const lastDay = addDays(addMonths(first, 1), -1); const weeks = [];
  for (let s = start; s <= lastDay; s = addDays(s, 7)) weeks.push(weekDays(s));
  return weeks;
}
let counter = 0;
export const makeId = () => Date.now().toString(36) + (counter++).toString(36) + Math.random().toString(36).slice(2, 6);
const clean = (s, max) => (typeof s === "string" ? s.trim().slice(0, max) : "");
const longer = (s, max) => (typeof s === "string" ? s.trim() : "").length > max;

export const newData = () => ({ v: 1, profile: { name: "" }, posts: [], ideas: [], inspo: [], reminders: [], meals: [], recipes: [], closet: [], looks: [], deals: [], captions: [], shoots: [], contacts: [], wishlist: [], clients: [], challenges: [], boards: [], wears: [], kit: newKit(), meta: {} });

// ---- the planner -----------------------------------------------------------------------------
export function parseHashtags(text) {
  const tags = String(text ?? "").split(/[\s,]+/).map((t) => t.replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "")).filter(Boolean).map((t) => "#" + t.slice(0, LIMITS.tag));
  return [...new Set(tags)].slice(0, 30);
}
export function validatePost(p, data) {
  const errors = {};
  const title = clean(p.title, LIMITS.title + 1);
  if (!title) errors.title = "Give the post a working title.";
  else if (title.length > LIMITS.title) errors.title = `Keep the title to ${LIMITS.title} characters or fewer.`;
  const platform = p.platform in PLATFORMS ? p.platform : null; if (!platform) errors.platform = "Choose a platform.";
  const format = p.format in FORMATS ? p.format : "other";
  const status = STATUSES.includes(p.status) ? p.status : "idea";
  const date = p.date || "";
  if (date && !isIso(date)) errors.date = "Choose a date from the calendar.";
  else if (!date && (status === "scheduled" || status === "posted")) errors.date = status === "posted" ? "Say which day it went live." : "Choose the day it is going out.";
  if (p.time && !isTime(p.time)) errors.time = "Enter the time as hours and minutes, like 18:30.";
  const caption = clean(p.caption, LIMITS.caption + 1); if (caption.length > LIMITS.caption) errors.caption = `Keep the caption to ${LIMITS.caption} characters or fewer.`;
  const collab = clean(p.collab, LIMITS.short + 1); if (collab.length > LIMITS.short) errors.collab = `Keep the partner name to ${LIMITS.short} characters or fewer.`;
  const notes = clean(p.notes, LIMITS.note + 1); if (notes.length > LIMITS.note) errors.notes = `Keep the notes to ${LIMITS.note} characters or fewer.`;
  const lookId = data.looks.some((l) => l.id === p.lookId) ? p.lookId : "";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { title, platform, format, status, date, time: p.time || "", caption, hashtags: parseHashtags(p.hashtags), collab, notes, lookId, img: p.img || "", paid: !!p.paid, disclosed: !!p.disclosed } };
}
export function savePost(data, value, id) {
  if (!id && data.posts.length >= LIMITS.posts) return { ok: false, error: "That is the most posts this planner holds." };
  const posts = id ? data.posts.map((p) => (p.id === id ? { ...p, ...value } : p)) : [...data.posts, { id: makeId(), ...value }];
  return { ok: true, value: { ...data, posts }, id: id ?? posts.at(-1).id };
}
export function setStatus(data, id, status) {
  const p = data.posts.find((x) => x.id === id);
  if (!p || !STATUSES.includes(status)) return { ok: false, error: "That post is not here any more." };
  if ((status === "scheduled" || status === "posted") && !p.date) return { ok: false, error: "Choose a day first, then mark it." };
  return { ok: true, value: { ...data, posts: data.posts.map((x) => (x.id === id ? { ...x, status } : x)) } };
}
export const nextStatus = (s) => STATUSES[Math.min(STATUSES.indexOf(s) + 1, STATUSES.length - 1)];
export const removePost = (data, id) => ({ ...data, posts: data.posts.filter((p) => p.id !== id), reminders: data.reminders.map((r) => (r.postId === id ? { ...r, postId: "" } : r)) });
export function postsByDate(data) { const m = {}; for (const p of data.posts) if (p.date) (m[p.date] ??= []).push(p); for (const k in m) m[k].sort((a, b) => (a.time || "99").localeCompare(b.time || "99") || a.title.localeCompare(b.title)); return m; }
export const unscheduled = (data) => data.posts.filter((p) => !p.date && p.status !== "posted").sort((a, b) => STATUSES.indexOf(b.status) - STATUSES.indexOf(a.status));
// days in the next n days with nothing planned: a prompt to fill the gaps, never a rule
export function gaps(data, from, n = 7) {
  const by = postsByDate(data); return Array.from({ length: n }, (_, i) => addDays(from, i)).filter((d) => !by[d]?.length);
}
export function weekSummary(data, from) {
  const days = weekDays(from); const mine = data.posts.filter((p) => days.includes(p.date));
  const byPlatform = {}; for (const p of mine) byPlatform[p.platform] = (byPlatform[p.platform] ?? 0) + 1;
  return { days, total: mine.length, posted: mine.filter((p) => p.status === "posted").length, byPlatform };
}
export const pipeline = (data) => Object.fromEntries(STATUSES.map((s) => [s, data.posts.filter((p) => p.status === s).sort((a, b) => (a.date || "9").localeCompare(b.date || "9"))]));

// ---- ideas and the inspiration wall --------------------------------------------------------------------------
export const IDEA_COLOURS = 6;
export function validateIdea(i) {
  const errors = {}; const title = clean(i.title, LIMITS.title + 1);
  if (!title) errors.title = "Jot the idea down in a few words.";
  else if (title.length > LIMITS.title) errors.title = `Keep it to ${LIMITS.title} characters or fewer.`;
  const note = clean(i.note, LIMITS.note + 1); if (note.length > LIMITS.note) errors.note = `Keep the note to ${LIMITS.note} characters or fewer.`;
  const tag = clean(i.tag, LIMITS.short + 1).replace(/^#/, ""); if (tag.length > 30) errors.tag = "Keep the tag to 30 characters or fewer.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { title, note, tag } };
}
export function addIdea(data, value) {
  if (data.ideas.length >= LIMITS.ideas) return { ok: false, error: "That is the most ideas this planner holds." };
  return { ok: true, value: { ...data, ideas: [...data.ideas, { id: makeId(), ...value, colour: data.ideas.length % IDEA_COLOURS, promoted: "" }] } };
}
export function promoteIdea(data, id, platform = "instagram") {
  const idea = data.ideas.find((x) => x.id === id); if (!idea) return { ok: false, error: "That idea is not here any more." };
  const r = savePost(data, { title: idea.title, platform, format: "other", status: "idea", date: "", time: "", caption: "", hashtags: idea.tag ? ["#" + idea.tag.replace(/\W/g, "")] : [], collab: "", notes: idea.note, lookId: "", img: "" });
  if (!r.ok) return r;
  return { ok: true, value: { ...r.value, ideas: r.value.ideas.map((x) => (x.id === id ? { ...x, promoted: r.id } : x)) }, id: r.id };
}
export const removeIdea = (data, id) => ({ ...data, ideas: data.ideas.filter((i) => i.id !== id) });
export function validateInspo(i) {
  const errors = {}; const caption = clean(i.caption, LIMITS.short + 1);
  if (caption.length > LIMITS.short) errors.caption = `Keep the caption to ${LIMITS.short} characters or fewer.`;
  if (!i.img) errors.img = "Choose a photo for the wall.";
  const tag = clean(i.tag, 31).replace(/^#/, ""); if (tag.length > 30) errors.tag = "Keep the tag to 30 characters or fewer.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { caption, tag, img: i.img } };
}
export const PROMPTS = [
  "Film the first ten minutes of your morning, exactly as it is.", "Show three outfits from one single piece.", "Answer the question you get asked most.", "A day in your life, told only through food.", "Recreate a look from five years ago.",
  "Share one thing you changed your mind about this year.", "A small, honest ritual that makes your day better.", "Style an item you almost never wear.", "A tour of the corner of your home you love most.", "What is in your bag, and the story behind one thing.",
  "A recipe you can make with five things from the cupboard.", "Thank a collaborator, a follower, or a mentor, specifically.", "Create a before and after of a space, a look, or a plan.", "Your five-song soundtrack for this season.", "One lesson from your first year of doing this.",
  "Pack with me: a weekend away in one bag.", "A get-ready-with-me for a night you are looking forward to.", "Three small upgrades that cost almost nothing.", "Behind the scenes of one finished post.", "The perfect lazy Sunday, hour by hour.",
  "A colour you are wearing, eating and surrounded by today.", "Read out a kind comment and say what it meant.", "A mistake that turned into the best part.", "Talk about a book, film or album you cannot stop recommending.", "Tidy one drawer and tell us what you let go of.",
  "What you would tell yourself on day one.", "A slow, quiet post: no talking, just a beautiful thing happening.", "Rate your own wardrobe by outfit formula.", "A simple weekly reset routine.", "Ask your audience to settle a decision for you.",
];
export const promptAt = (i) => PROMPTS[((i % PROMPTS.length) + PROMPTS.length) % PROMPTS.length];

// ---- reminders -----------------------------------------------------------------------------------
export function validateReminder(r, data) {
  const errors = {}; const title = clean(r.title, LIMITS.title + 1);
  if (!title) errors.title = "Say what you need to remember.";
  else if (title.length > LIMITS.title) errors.title = `Keep it to ${LIMITS.title} characters or fewer.`;
  if (!isIso(r.date)) errors.date = "Choose a day.";
  if (r.time && !isTime(r.time)) errors.time = "Enter the time as hours and minutes, like 09:30.";
  const repeat = r.repeat in REPEATS ? r.repeat : "none";
  const postId = data.posts.some((p) => p.id === r.postId) ? r.postId : "";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { title, date: r.date, time: r.time || "", repeat, postId } };
}
export function addReminder(data, value) {
  if (data.reminders.length >= LIMITS.reminders) return { ok: false, error: "That is the most reminders this planner holds." };
  return { ok: true, value: { ...data, reminders: [...data.reminders, { id: makeId(), ...value, done: false }] } };
}
export function nextDue(date, repeat, from) {
  let d = date; const step = (x) => (repeat === "daily" ? addDays(x, 1) : repeat === "weekly" ? addDays(x, 7) : addMonths(x, 1));
  if (repeat === "none") return date;
  while (d <= from) d = step(d); return d;
}
// completing a repeating reminder moves it to its next date; a one-off is ticked off
export function completeReminder(data, id, t = today()) {
  const r = data.reminders.find((x) => x.id === id); if (!r) return { ok: false, error: "That reminder is not here any more." };
  const reminders = data.reminders.map((x) => (x.id !== id ? x : x.repeat === "none" ? { ...x, done: true } : { ...x, date: nextDue(x.date, x.repeat, t) }));
  return { ok: true, value: { ...data, reminders } };
}
export const reopenReminder = (data, id) => ({ ...data, reminders: data.reminders.map((x) => (x.id === id ? { ...x, done: false } : x)) });
export const removeReminder = (data, id) => ({ ...data, reminders: data.reminders.filter((x) => x.id !== id) });
const rsort = (a, b) => a.date.localeCompare(b.date) || (a.time || "99").localeCompare(b.time || "99") || a.title.localeCompare(b.title);
export function remindersFor(data, t = today()) {
  const open = data.reminders.filter((r) => !r.done).sort(rsort);
  return { overdue: open.filter((r) => r.date < t), today: open.filter((r) => r.date === t), soon: open.filter((r) => r.date > t && r.date <= addDays(t, 7)), later: open.filter((r) => r.date > addDays(t, 7)), done: data.reminders.filter((r) => r.done).sort(rsort).reverse().slice(0, 10) };
}

// ---- food diary -----------------------------------------------------------------------------------
export function validateMeal(m) {
  const errors = {}; const what = clean(m.what, LIMITS.title + 1);
  if (!what) errors.what = "Say what you had.";
  else if (what.length > LIMITS.title) errors.what = `Keep it to ${LIMITS.title} characters or fewer.`;
  if (!isIso(m.date)) errors.date = "Choose a day.";
  const type = m.type in MEAL_TYPES ? m.type : null; if (!type) errors.type = "Choose which meal it was.";
  if (m.time && !isTime(m.time)) errors.time = "Enter the time as hours and minutes, like 13:15.";
  const notes = clean(m.notes, LIMITS.note + 1); if (notes.length > LIMITS.note) errors.notes = `Keep the notes to ${LIMITS.note} characters or fewer.`;
  const feeling = m.feeling in FEELINGS ? m.feeling : "";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { what, date: m.date, type, time: m.time || "", notes, feeling, img: m.img || "" } };
}
export function addMeal(data, value) {
  if (data.meals.length >= LIMITS.meals) return { ok: false, error: "That is the most diary entries this planner holds." };
  return { ok: true, value: { ...data, meals: [...data.meals, { id: makeId(), ...value }] } };
}
export const removeMeal = (data, id) => ({ ...data, meals: data.meals.filter((m) => m.id !== id) });
const MORDER = Object.keys(MEAL_TYPES);
export const mealsOn = (data, date) => data.meals.filter((m) => m.date === date).sort((a, b) => (a.time || "99").localeCompare(b.time || "99") || MORDER.indexOf(a.type) - MORDER.indexOf(b.type));
export const diaryDays = (data) => [...new Set(data.meals.map((m) => m.date))].sort().reverse();

// ---- recipes -------------------------------------------------------------------------------------
const lines = (s, max) => String(s ?? "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, max);
export function validateRecipe(r) {
  const errors = {}; const title = clean(r.title, LIMITS.title + 1);
  if (!title) errors.title = "Give the recipe a name.";
  else if (title.length > LIMITS.title) errors.title = `Keep the name to ${LIMITS.title} characters or fewer.`;
  const serves = Number(r.serves); if (!Number.isInteger(serves) || serves < 1 || serves > 100) errors.serves = "Servings should be a whole number from 1 to 100.";
  let time = null; if (String(r.time ?? "").trim() !== "") { const t = Number(r.time); if (!Number.isInteger(t) || t < 1 || t > 2880) errors.time = "Time should be a whole number of minutes, or leave it blank."; else time = t; }
  const ingredients = lines(r.ingredients, LIMITS.lines); if (!ingredients.length) errors.ingredients = "List at least one ingredient, one per line.";
  const steps = lines(r.steps, LIMITS.steps); if (!steps.length) errors.steps = "Add at least one step, one per line.";
  const tags = [...new Set(String(r.tags ?? "").split(/[,\n]/).map((t) => t.trim().toLowerCase().replace(/^#/, "").slice(0, 24)).filter(Boolean))].slice(0, 12);
  const notes = clean(r.notes, LIMITS.note + 1); if (notes.length > LIMITS.note) errors.notes = `Keep the notes to ${LIMITS.note} characters or fewer.`;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { title, serves, time, ingredients, steps, tags, notes, img: r.img || "" } };
}
export function saveRecipe(data, value, id) {
  if (!id && data.recipes.length >= LIMITS.recipes) return { ok: false, error: "That is the most recipes this planner holds." };
  const recipes = id ? data.recipes.map((r) => (r.id === id ? { ...r, ...value } : r)) : [...data.recipes, { id: makeId(), fav: false, ...value }];
  return { ok: true, value: { ...data, recipes }, id: id ?? recipes.at(-1).id };
}
export const toggleFav = (data, id) => ({ ...data, recipes: data.recipes.map((r) => (r.id === id ? { ...r, fav: !r.fav } : r)) });
export const removeRecipe = (data, id) => ({ ...data, recipes: data.recipes.filter((r) => r.id !== id) });
export function searchRecipes(data, q = "", tag = "", favOnly = false) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return data.recipes.filter((r) => (!tag || r.tags.includes(tag)) && (!favOnly || r.fav) && words.every((w) => `${r.title} ${r.tags.join(" ")} ${r.ingredients.join(" ")}`.toLowerCase().includes(w))).sort((a, b) => Number(b.fav) - Number(a.fav) || a.title.localeCompare(b.title));
}
export const allTags = (data) => [...new Set(data.recipes.flatMap((r) => r.tags))].sort();
const FR = [[0, ""], [0.25, "1/4"], [1 / 3, "1/3"], [0.5, "1/2"], [2 / 3, "2/3"], [0.75, "3/4"], [1, ""]];
function fmtQty(v) {
  const whole = Math.floor(v + 1e-9); const frac = v - whole;
  const best = FR.reduce((a, b) => (Math.abs(b[0] - frac) < Math.abs(a[0] - frac) ? b : a));
  if (Math.abs(best[0] - frac) < 0.04) { const w = best[0] === 1 ? whole + 1 : whole; return best[1] && best[0] !== 1 ? (w ? `${w} ${best[1]}` : best[1]) : String(w); }
  return String(Math.round(v * 10) / 10);
}
// "2 tbsp olive oil" x 1.5 -> "3 tbsp olive oil"; lines without a leading amount are left alone
export function scaleIngredient(line, factor) {
  const m = String(line).match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(.*)$/);
  if (!m) return line;
  const raw = m[1]; let v;
  if (raw.includes(" ")) { const [w, f] = raw.split(/\s+/); const [n, d] = f.split("/").map(Number); v = Number(w) + n / d; }
  else if (raw.includes("/")) { const [n, d] = raw.split("/").map(Number); v = n / d; } else v = Number(raw);
  return fmtQty(v * factor) + m[2];
}


// ---- brand deals ---------------------------------------------------------------------------------------------------
export const DEAL_STAGES = ["pitch", "negotiating", "agreed", "creating", "delivered", "invoiced", "paid"];
export const DEAL_LABEL = { pitch: "Pitched", negotiating: "Negotiating", agreed: "Agreed", creating: "Creating", delivered: "Delivered", invoiced: "Invoiced", paid: "Paid" };
export const CURRENCIES = { GBP: "£", USD: "$", EUR: "€" };
export function validateDeal(d) {
  const errors = {}; const brand = clean(d.brand, LIMITS.short + 1);
  if (!brand) errors.brand = "Which brand is it with?"; else if (brand.length > LIMITS.short) errors.brand = `Keep the brand name to ${LIMITS.short} characters or fewer.`;
  const what = clean(d.what, LIMITS.title + 1); if (what.length > LIMITS.title) errors.what = `Keep it to ${LIMITS.title} characters or fewer.`;
  let fee = 0; if (String(d.fee ?? "").trim() !== "") { fee = Number(String(d.fee).replace(/[,£$€\s]/g, "")); if (!Number.isFinite(fee) || fee < 0 || fee > 10_000_000) errors.fee = "Enter the fee as a number, like 1500, or leave it blank."; else fee = Math.round(fee * 100) / 100; }
  const currency = d.currency in CURRENCIES ? d.currency : "GBP"; const stage = DEAL_STAGES.includes(d.stage) ? d.stage : "pitch";
  for (const k of ["deadline", "invoiceDue"]) if (d[k] && !isIso(d[k])) errors[k] = "Choose a date from the calendar.";
  if (stage === "invoiced" && !d.invoiceDue) errors.invoiceDue = "Say when payment is due, so Verve can remind you.";
  const contact = clean(d.contact, LIMITS.short + 1); if (contact.length > LIMITS.short) errors.contact = `Keep the contact to ${LIMITS.short} characters or fewer.`;
  const notes = clean(d.notes, LIMITS.note + 1); if (notes.length > LIMITS.note) errors.notes = `Keep the notes to ${LIMITS.note} characters or fewer.`;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { brand, what, fee, currency, stage, deadline: d.deadline || "", invoiceDue: d.invoiceDue || "", contact, notes } };
}
// moving a deal to Paid stamps the day; moving it to Invoiced sets a reminder to chase payment (once)
function syncDeal(data, deal, t) {
  let out = data; const paidOn = deal.stage === "paid" ? deal.paidOn || t : "";
  if (paidOn !== (deal.paidOn || "")) out = { ...out, deals: out.deals.map((x) => (x.id === deal.id ? { ...x, paidOn } : x)) };
  if (deal.stage === "invoiced" && deal.invoiceDue && !out.reminders.some((r) => r.dealId === deal.id)) out = { ...out, reminders: [...out.reminders, { id: makeId(), title: `Chase payment: ${deal.brand}`, date: deal.invoiceDue, time: "", repeat: "none", postId: "", dealId: deal.id, done: false }] };
  if (deal.stage === "paid") out = { ...out, reminders: out.reminders.map((r) => (r.dealId === deal.id ? { ...r, done: true } : r)) };
  return out;
}
export function saveDeal(data, value, id, t = today()) {
  if (!id && data.deals.length >= LIMITS.deals) return { ok: false, error: "That is the most deals this planner holds." };
  const deals = id ? data.deals.map((x) => (x.id === id ? { ...x, ...value } : x)) : [...data.deals, { id: makeId(), paidOn: "", ...value }];
  const newId = id ?? deals.at(-1).id; const next = { ...data, deals };
  return { ok: true, value: syncDeal(next, deals.find((x) => x.id === newId), t), id: newId };
}
export function nextDealStage(s) { return DEAL_STAGES[Math.min(DEAL_STAGES.indexOf(s) + 1, DEAL_STAGES.length - 1)]; }
export function setDealStage(data, id, stage, t = today()) {
  const d = data.deals.find((x) => x.id === id); if (!d || !DEAL_STAGES.includes(stage)) return { ok: false, error: "That deal is not here any more." };
  if (stage === "invoiced" && !d.invoiceDue) return { ok: false, error: "Add a payment due date first, then mark it invoiced." };
  return { ok: true, value: syncDeal({ ...data, deals: data.deals.map((x) => (x.id === id ? { ...x, stage } : x)) }, { ...d, stage }, t) };
}
export const removeDeal = (data, id) => ({ ...data, deals: data.deals.filter((d) => d.id !== id), reminders: data.reminders.filter((r) => r.dealId !== id) });
// money by currency: what might come (pitched, negotiating), what is booked, what is owed, what has landed
export function dealTotals(data) {
  const out = {};
  for (const d of data.deals) { const t = (out[d.currency] ??= { hoped: 0, booked: 0, owed: 0, paid: 0 }); const k = d.stage === "pitch" || d.stage === "negotiating" ? "hoped" : d.stage === "invoiced" ? "owed" : d.stage === "paid" ? "paid" : "booked"; t[k] += d.fee; }
  return out;
}
export const money = (n, cur = "GBP") => (CURRENCIES[cur] ?? "") + Number(n).toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
// deals that need a nudge: deadline within two weeks (and not yet delivered), or payment overdue
export function dealNudges(data, t = today()) {
  const out = [];
  for (const d of data.deals) {
    if (d.deadline && ["agreed", "creating"].includes(d.stage) && d.deadline <= addDays(t, 14)) out.push({ deal: d, kind: d.deadline < t ? "late" : "soon", date: d.deadline });
    if (d.stage === "invoiced" && d.invoiceDue && d.invoiceDue < t) out.push({ deal: d, kind: "overdue", date: d.invoiceDue });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

// ---- the week in review --------------------------------------------------------------------------------------
export function recapFor(data, from) {
  const days = weekDays(from); const posts = data.posts.filter((p) => days.includes(p.date)); const posted = posts.filter((p) => p.status === "posted");
  const byPlatform = {}; for (const p of posted) byPlatform[p.platform] = (byPlatform[p.platform] ?? 0) + 1;
  const topPlatform = Object.entries(byPlatform).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  const meals = data.meals.filter((m) => days.includes(m.date)); const feelings = {}; for (const m of meals) if (m.feeling) feelings[m.feeling] = (feelings[m.feeling] ?? 0) + 1;
  const nextWeek = addDays(from, 7); const ahead = data.posts.filter((p) => weekDays(nextWeek).includes(p.date) && p.status !== "posted").length;
  const paid = data.deals.filter((d) => d.paidOn && days.includes(d.paidOn)); const earned = {}; for (const d of paid) earned[d.currency] = (earned[d.currency] ?? 0) + d.fee;
  const perDay = days.map((d) => posted.filter((p) => p.date === d).length); const busiest = Math.max(...perDay) > 0 ? days[perDay.indexOf(Math.max(...perDay))] : "";
  return { days, planned: posts.length, posted: posted.length, covers: posted.filter((p) => p.img).map((p) => p.img).slice(0, 4), byPlatform, topPlatform, mealsLogged: meals.length, mealDays: new Set(meals.map((m) => m.date)).size, radiant: feelings.radiant ?? 0, feelings, ahead, ideasWaiting: data.ideas.filter((i) => !i.promoted).length, paid: paid.length, earned, busiest };
}

// post results, kept as plain whole numbers
export const STAT_KEYS = ["views", "likes", "comments", "saves", "shares"];
export function cleanStats(x) {
  if (!x || typeof x !== "object") return null; const out = {}; let any = false;
  for (const k of STAT_KEYS) { const n = Math.round(Number(x[k])); out[k] = Number.isFinite(n) && n >= 0 && n <= 1e10 ? n : 0; if (x[k] !== "" && x[k] != null && Number.isFinite(Number(x[k]))) any = true; }
  return any ? { ...out, on: isIso(x.on) ? x.on : "" } : null;
}

// ---- backup and restore -----------------------------------------------------------------------------
export const exportJson = (data, images = {}) => JSON.stringify({ app: "verve", exportedAt: new Date().toISOString(), data, images });
const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
const okImage = (s) => typeof s === "string" && s.length < 2_500_000 && /^data:(image\/(jpeg|png|webp|svg\+xml)|audio\/(webm|ogg|mp4|mpeg|aac|x-m4a))[;,]/.test(s);
export function cleanImages(map) { return isObj(map) ? Object.fromEntries(Object.entries(map).filter(([k, v]) => /^[\w-]{1,40}$/.test(k) && okImage(v))) : {}; }
export function parseImport(text) {
  let raw; try { raw = JSON.parse(text); } catch { return { ok: false, error: "That file is not a Verve backup." }; }
  const d = raw?.app === "verve" ? raw.data : null;
  if (!isObj(d) || d.v !== 1) return { ok: false, error: "That file is not a Verve backup." };
  const arr = (a, max, fn) => (Array.isArray(a) ? a.filter((x) => isObj(x) && typeof x.id === "string").slice(0, max).map((x) => ({ ...fn(x), id: x.id.slice(0, 40) })).filter((x) => x.__ok !== false) : []);
  const s = (v, n) => clean(typeof v === "string" ? v : "", n);
  const iso = (v) => (isIso(v) ? v : ""); const tm = (v) => (isTime(v) ? v : ""); const img = (v) => (typeof v === "string" && /^[\w-]{1,40}$/.test(v) ? v : "");
  const strs = (a, n, m) => (Array.isArray(a) ? a.filter((x) => typeof x === "string").map((x) => x.trim().slice(0, n)).filter(Boolean).slice(0, m) : []);
  const posts = arr(d.posts, LIMITS.posts, (p) => ({ title: s(p.title, LIMITS.title) || "Untitled", platform: p.platform in PLATFORMS ? p.platform : "other", format: p.format in FORMATS ? p.format : "other", status: STATUSES.includes(p.status) ? p.status : "idea", date: iso(p.date), time: tm(p.time), caption: s(p.caption, LIMITS.caption), hashtags: strs(p.hashtags, 31, 30), collab: s(p.collab, LIMITS.short), notes: s(p.notes, LIMITS.note), lookId: s(p.lookId, 40), img: img(p.img), paid: !!p.paid, disclosed: !!p.disclosed, checks: strs(p.checks, 40, 20), stats: cleanStats(p.stats) }));
  const ideas = arr(d.ideas, LIMITS.ideas, (i) => ({ title: s(i.title, LIMITS.title) || "Untitled", note: s(i.note, LIMITS.note), tag: s(i.tag, 30), colour: Number.isInteger(i.colour) ? Math.abs(i.colour) % IDEA_COLOURS : 0, promoted: s(i.promoted, 40), audio: img(i.audio) }));
  const inspo = arr(d.inspo, LIMITS.inspo, (i) => ({ caption: s(i.caption, LIMITS.short), tag: s(i.tag, 30), img: img(i.img) }));
  const reminders = arr(d.reminders, LIMITS.reminders, (r) => ({ title: s(r.title, LIMITS.title) || "Reminder", date: iso(r.date) || today(), time: tm(r.time), repeat: r.repeat in REPEATS ? r.repeat : "none", postId: s(r.postId, 40), dealId: s(r.dealId, 40), done: !!r.done }));
  const meals = arr(d.meals, LIMITS.meals, (m) => ({ what: s(m.what, LIMITS.title) || "Meal", date: iso(m.date) || today(), type: m.type in MEAL_TYPES ? m.type : "snack", time: tm(m.time), notes: s(m.notes, LIMITS.note), feeling: m.feeling in FEELINGS ? m.feeling : "", img: img(m.img) }));
  const recipes = arr(d.recipes, LIMITS.recipes, (r) => ({ title: s(r.title, LIMITS.title) || "Recipe", serves: Number.isInteger(r.serves) && r.serves > 0 && r.serves <= 100 ? r.serves : 2, time: Number.isInteger(r.time) && r.time > 0 ? r.time : null, ingredients: strs(r.ingredients, 200, LIMITS.lines), steps: strs(r.steps, 600, LIMITS.steps), tags: strs(r.tags, 24, 12), notes: s(r.notes, LIMITS.note), fav: !!r.fav, img: img(r.img) }));
  const deals = arr(d.deals, LIMITS.deals, (x) => ({ brand: s(x.brand, LIMITS.short) || "Brand", what: s(x.what, LIMITS.title), fee: Number.isFinite(x.fee) && x.fee >= 0 && x.fee <= 1e7 ? Math.round(x.fee * 100) / 100 : 0, currency: x.currency in CURRENCIES ? x.currency : "GBP", stage: DEAL_STAGES.includes(x.stage) ? x.stage : "pitch", deadline: iso(x.deadline), invoiceDue: iso(x.invoiceDue), paidOn: iso(x.paidOn), invNo: s(x.invNo, 24), invDate: iso(x.invDate), po: s(x.po, 40), contact: s(x.contact, LIMITS.short), notes: s(x.notes, LIMITS.note) }));
  const closet = arr(d.closet, LIMITS.closet, (c) => ({ name: s(c.name, LIMITS.title) || "Piece", category: s(c.category, 20), colour: s(c.colour, 20), vibes: strs(c.vibes, 20, 8), occasions: strs(c.occasions, 20, 8), weight: [1, 2, 3].includes(c.weight) ? c.weight : 2, price: Number.isFinite(c.price) && c.price >= 0 && c.price <= 1e6 ? Math.round(c.price * 100) / 100 : "", bought: iso(c.bought), img: img(c.img) }));
  const looks = arr(d.looks, LIMITS.looks, (l) => ({ name: s(l.name, LIMITS.title) || "Look", items: strs(l.items, 40, 12), occasion: s(l.occasion, 20), notes: s(l.notes, LIMITS.note), img: img(l.img) }));
  const studio = Object.fromEntries(Object.keys(SCHEMAS).map((k) => [k, arr(d[k], SCHEMAS[k].max, (x) => looseRec(k, x))]));
  return { ok: true, images: cleanImages(raw.images), data: { v: 1, profile: { name: s(d.profile?.name, 40) }, posts, ideas, inspo, reminders, meals, recipes, closet, looks, deals, ...studio, kit: looseKit(d.kit), meta: { example: !!d.meta?.example, guideSeen: !!d.meta?.guideSeen } } };
}
// Merging a backup adds what is missing and never deletes or overwrites what is already here
export function mergeData(base, inc) {
  const keys = ["posts", "ideas", "inspo", "reminders", "meals", "recipes", "closet", "looks", "deals", ...Object.keys(SCHEMAS)]; const out = { ...base, kit: base.kit?.handle || base.kit?.bizName ? base.kit : inc.kit, profile: base.profile?.name ? base.profile : inc.profile, meta: { ...inc.meta, ...base.meta } }; let added = 0;
  for (const k of keys) { const ids = new Set(base[k].map((x) => x.id)); const fresh = inc[k].filter((x) => !ids.has(x.id)); added += fresh.length; out[k] = [...base[k], ...fresh]; }
  return { data: out, added };
}
// every photo id a record points at, so unused photos can be tidied away
export function usedImages(data) {
  const ids = new Set(); for (const k of ["posts", "inspo", "meals", "recipes", "closet", "looks"]) for (const x of data[k]) if (x.img) ids.add(x.img);
  for (const i of data.ideas) if (i.audio) ids.add(i.audio); for (const b of data.boards ?? []) for (const t of b.tiles) if (t.img) ids.add(t.img); return ids;
}
// the schedule as a calendar file
const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const fold = (line) => { const out = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = " " + s.slice(74); } out.push(s); return out.join("\r\n"); };
export function icsFor(data) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Verve//Planner//EN", "CALSCALE:GREGORIAN"]; const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  for (const p of data.posts.filter((x) => x.date && x.status !== "posted")) {
    const d = p.date.replace(/-/g, "");
    lines.push("BEGIN:VEVENT", `UID:${p.id}@verve`, `DTSTAMP:${stamp}`);
    if (p.time) { const [h, m] = p.time.split(":").map(Number); lines.push(`DTSTART:${d}T${p.time.replace(":", "")}00`, `DTEND:${h + 1 >= 24 ? addDays(p.date, 1).replace(/-/g, "") : d}T${pad((h + 1) % 24)}${pad(m)}00`); }
    else lines.push(`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${addDays(p.date, 1).replace(/-/g, "")}`);
    lines.push(`SUMMARY:${esc(`${PLATFORMS[p.platform]}: ${p.title}`)}`, `DESCRIPTION:${esc([STATUS_LABEL[p.status], p.collab && "With " + p.collab, p.notes].filter(Boolean).join(". "))}`, "END:VEVENT");
  }
  lines.push("END:VCALENDAR"); return lines.map(fold).join("\r\n") + "\r\n";
}

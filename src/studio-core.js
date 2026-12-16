// The studio's rules: shoot days, wear tracking and closet maths, capsules, wishlist, contacts, challenges, the daily card,
// the hooks calendar, results and best times, disclosure checks, invoices and media kits. Pure functions on the data: no DOM,
// no storage, no network, so all of it is tested on its own.
import { makeId, today, addDays, addMonths, daysBetween, weekday, isIso, PLATFORMS, FORMATS, STAT_KEYS, cleanStats, savePost } from "./core.js";
import { SCHEMAS, validateRec, validateKit } from "./schema.js";
import { COLOURS, NEUTRALS, harmony, score, CATEGORIES } from "./style-engine.js";

// ---- generic records -------------------------------------------------------------------------------------
export function saveRecord(data, key, raw, id) {
  const sc = SCHEMAS[key]; const r = validateRec(key, raw, data); if (!r.ok) return { ok: false, errors: r.errors };
  if (!id && data[key].length >= sc.max) return { ok: false, errors: { [sc.fields[0].k]: `That is the most ${sc.noun}s this studio holds.` } };
  const list = id ? data[key].map((x) => (x.id === id ? { ...x, ...r.value } : x)) : [...data[key], { id: makeId(), ...r.value }];
  return { ok: true, value: { ...data, [key]: list }, id: id ?? list.at(-1).id };
}
export const removeRecord = (data, key, id) => ({ ...data, [key]: data[key].filter((x) => x.id !== id) });
export const patchRecord = (data, key, id, patch) => ({ ...data, [key]: data[key].map((x) => (x.id === id ? { ...x, ...patch } : x)) });
export const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
export function saveKit(data, raw) { const r = validateKit({ ...data.kit, ...raw }); return r.ok ? { ok: true, value: { ...data, kit: r.value } } : { ok: false, errors: r.errors }; }

// ---- what you wore: streaks, counts, cost per wear ------------------------------------------------------------
export function logWear(data, { date = today(), items = [], lookId = "" }) {
  const look = data.looks.find((l) => l.id === lookId); const ids = [...new Set([...(look ? look.items : []), ...items])].filter((i) => data.closet.some((c) => c.id === i));
  if (!ids.length) return { ok: false, error: "Choose at least one piece you wore." };
  const day = data.wears.find((w) => w.date === date);
  const wears = day ? data.wears.map((w) => (w === day ? { ...w, items: [...new Set([...w.items, ...ids])], lookId: lookId || w.lookId } : w)) : [...data.wears, { id: makeId(), date, items: ids, lookId }];
  return { ok: true, value: { ...data, wears } };
}
export const unwear = (data, date, itemId) => ({ ...data, wears: data.wears.map((w) => (w.date === date ? { ...w, items: w.items.filter((i) => i !== itemId) } : w)).filter((w) => w.items.length) });
export function wearCounts(data) { const m = {}; for (const w of data.wears) for (const i of w.items) m[i] = (m[i] ?? 0) + 1; return m; }
export function lastWorn(data) { const m = {}; for (const w of data.wears) for (const i of w.items) if (!m[i] || w.date > m[i]) m[i] = w.date; return m; }
// consecutive days with something logged, counting back from today (or from yesterday if today is still open)
export function wearStreak(data, t = today()) {
  const days = new Set(data.wears.map((w) => w.date)); let d = days.has(t) ? t : addDays(t, -1), n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); } return { streak: n, today: days.has(t), total: days.size };
}
export function closetStats(data, t = today()) {
  const counts = wearCounts(data); const last = lastWorn(data);
  const rows = data.closet.map((c) => ({ id: c.id, name: c.name, category: c.category, price: c.price === "" ? null : c.price, bought: c.bought || "", wears: counts[c.id] ?? 0, last: last[c.id] ?? "", cpw: c.price !== "" && c.price != null && (counts[c.id] ?? 0) > 0 ? c.price / counts[c.id] : null }));
  const byWorn = [...rows].sort((a, b) => b.wears - a.wears || a.name.localeCompare(b.name));
  const spend = {}; for (const r of rows) if (r.price) spend[r.category] = (spend[r.category] ?? 0) + r.price;
  const tracking = data.wears.length >= 3;
  const stale = tracking ? rows.filter((r) => (r.last ? daysBetween(r.last, t) >= 90 : (r.bought ? daysBetween(r.bought, t) >= 90 : false))).sort((a, b) => (a.last || "0").localeCompare(b.last || "0")) : [];
  const unworn = tracking ? rows.filter((r) => !r.wears) : [];
  return { rows, most: byWorn.filter((r) => r.wears).slice(0, 5), least: [...byWorn].reverse().slice(0, 5), spend, totalSpend: rows.reduce((n, r) => n + (r.price ?? 0), 0), totalWears: data.wears.reduce((n, w) => n + w.items.length, 0), stale, unworn, tracking, best: rows.filter((r) => r.cpw != null).sort((a, b) => a.cpw - b.cpw).slice(0, 3) };
}

// ---- capsule wardrobes ------------------------------------------------------------------------------------
export const CAPSULES = [
  { id: "work-trip", name: "Five-day work trip", days: 5, q: { occasion: "work", vibes: ["polished", "minimal"], weather: "mild" }, need: { top: 4, bottom: 2, outerwear: 1, shoes: 2, bag: 1 } },
  { id: "city-break", name: "City break, three days", days: 3, q: { occasion: "travel", vibes: ["minimal"], weather: "mild" }, need: { top: 3, bottom: 2, outerwear: 1, shoes: 2, bag: 1 } },
  { id: "festival", name: "Festival weekend", days: 3, q: { occasion: "event", vibes: ["playful"], weather: "warm" }, need: { top: 3, bottom: 2, dress: 1, shoes: 2, bag: 1, accessory: 2 } },
  { id: "winter-weekend", name: "Cold weekend away", days: 3, q: { occasion: "travel", vibes: ["soft"], weather: "cold" }, need: { top: 3, bottom: 2, outerwear: 2, shoes: 2, bag: 1, accessory: 1 } },
  { id: "everyday-ten", name: "Ten-piece everyday", days: 7, q: { occasion: "everyday", vibes: ["minimal"], weather: "mild" }, need: { top: 4, bottom: 2, outerwear: 1, shoes: 2, bag: 1 } },
  { id: "beach", name: "Beach week", days: 7, q: { occasion: "travel", vibes: ["soft", "playful"], weather: "warm" }, need: { top: 4, bottom: 2, dress: 2, shoes: 2, bag: 1, accessory: 1 } },
];
export function buildCapsule(data, preset) {
  const picked = []; const gaps = [];
  for (const [cat, n] of Object.entries(preset.need)) {
    const pool = data.closet.filter((c) => c.category === cat).map((c) => ({ c, s: score(c, preset.q) + (NEUTRALS.includes(c.colour) ? 0.5 : 0) })).sort((a, b) => b.s - a.s || a.c.name.localeCompare(b.c.name));
    let got = 0; for (const { c } of pool) { if (got >= n) break; if (harmony([...picked.map((p) => p.colour), c.colour]) < 0) continue; picked.push(c); got++; }
    if (got < n) gaps.push({ category: cat, need: n, have: got, missing: n - got });
  }
  const count = (cat) => picked.filter((p) => p.category === cat).length;
  const outfits = Math.max(0, count("top") * count("bottom") + count("dress")) * Math.max(1, count("shoes"));
  return { items: picked.map((p) => p.id), gaps, outfits, enough: gaps.length === 0, pieces: picked.length };
}
export const gapLabel = (g) => `${g.missing} more ${CATEGORIES[g.category].toLowerCase()}`;

// ---- wishlist -------------------------------------------------------------------------------------------------
// closet pieces a wish would sit well beside: a different slot, and colours that agree
export function goesWith(data, w, limit = 4) {
  const slot = { top: ["bottom", "outerwear", "shoes"], bottom: ["top", "outerwear", "shoes"], dress: ["outerwear", "shoes", "bag"], outerwear: ["top", "bottom", "dress"], shoes: ["top", "bottom", "dress"], bag: ["top", "bottom", "dress"], accessory: ["top", "dress"], jewellery: ["top", "dress"] }[w.category] ?? [];
  const list = data.closet.filter((c) => slot.includes(c.category) && harmony([w.colour, c.colour]) > 0);
  const seen = new Set(); const out = []; for (const c of list.sort((a, b) => Number(NEUTRALS.includes(b.colour)) - Number(NEUTRALS.includes(a.colour)))) { const k = c.category; if ([...seen].filter((x) => x === k).length >= 2) continue; seen.add(k); seen.add(k + out.length); out.push(c); if (out.length >= limit) break; }
  return out;
}
export const wishState = (w) => (w.bought ? "bought" : w.price !== "" && w.target !== "" && w.price <= w.target ? "target" : w.price !== "" && w.target !== "" ? "waiting" : "open");
export function buyWish(data, id, t = today()) {
  const w = data.wishlist.find((x) => x.id === id); if (!w || w.bought) return { ok: false, error: "That wish is not here any more." };
  if (data.closet.length >= 800) return { ok: false, error: "The closet is full." };
  const piece = { id: makeId(), name: w.name, category: w.category, colour: w.colour, vibes: [], occasions: [], weight: 2, price: w.price, bought: t, img: "" };
  return { ok: true, value: { ...data, closet: [...data.closet, piece], wishlist: data.wishlist.map((x) => (x.id === id ? { ...x, bought: true } : x)) }, id: piece.id };
}

// ---- contacts ---------------------------------------------------------------------------------------------------
export function contactNudges(data, t = today()) {
  return data.contacts.filter((c) => c.every && c.lastContact && daysBetween(c.lastContact, t) >= c.every).map((c) => ({ contact: c, days: daysBetween(c.lastContact, t) })).sort((a, b) => b.days - a.days);
}
export const contactDeals = (data, c) => (c.brand ? data.deals.filter((d) => d.brand.trim().toLowerCase() === c.brand.trim().toLowerCase()) : []);
export const touchContact = (data, id, t = today()) => patchRecord(data, "contacts", id, { lastContact: t });

// ---- challenges -------------------------------------------------------------------------------------------------
export const CHALLENGE_PRESETS = [
  { name: "30 days, 30 outfits", days: 30, kind: "outfit" }, { name: "Post every day for a week", days: 7, kind: "post" }, { name: "A week of new silhouettes", days: 7, kind: "custom" }, { name: "21 days of creating", days: 21, kind: "custom" },
];
// days that count: ticked by hand, plus (for outfit and post challenges) days you logged an outfit or posted
export function challengeDays(data, ch) {
  const set = new Set(ch.done);
  if (ch.kind === "outfit") for (const w of data.wears) set.add(w.date);
  if (ch.kind === "post") for (const p of data.posts) if (p.status === "posted" && p.date) set.add(p.date);
  const end = addDays(ch.start, ch.days - 1); return [...set].filter((d) => d >= ch.start && d <= end).sort();
}
export function challengeInfo(data, ch, t = today()) {
  const done = challengeDays(data, ch); const end = addDays(ch.start, ch.days - 1);
  const day = t < ch.start ? 0 : Math.min(ch.days, daysBetween(ch.start, t) + 1);
  return { done: done.length, total: ch.days, pct: Math.round((done.length / ch.days) * 100), day, state: t < ch.start ? "upcoming" : t > end ? (done.length >= ch.days ? "complete" : "ended") : done.length >= ch.days ? "complete" : "running", end, doneToday: done.includes(t), auto: ch.kind !== "custom" };
}
export const tickChallenge = (data, id, date) => patchRecord(data, "challenges", id, { done: toggle(data.challenges.find((c) => c.id === id)?.done ?? [], date).sort() });

// ---- the daily card ---------------------------------------------------------------------------------------------
const FORMULAS = ["Tonal: one colour, three shades.", "Texture clash: smooth against chunky.", "Half-tuck and one bold accessory.", "Oversized on top, fitted below.", "All neutrals plus one bright bag.", "Print on print, same colour family.", "Sharp tailoring with soft shoes.", "A uniform: the same shape in a new colour.", "Layer a long piece under a short one.", "Monochrome with metallic jewellery."];
const FORMATS_TODAY = ["Get ready with me", "Three ways to wear one piece", "Outfit repeat, styled new", "Closet tour of one shelf", "Thrift or swap haul", "Style vs. budget", "Pack with me", "One look, four moods", "Day in the life, outfit by outfit", "Voiceover: why I love this piece"];
export function dailyCard(iso) {
  const n = Math.floor(Date.parse(iso + "T00:00:00Z") / 864e5); const names = Object.keys(COLOURS); const m = (a, b) => ((a % b) + b) % b;
  const colour = names[m(n * 7, names.length)];
  return { colour, hex: COLOURS[colour], formula: FORMULAS[m(n * 3, FORMULAS.length)], format: FORMATS_TODAY[m(n * 5 + 1, FORMATS_TODAY.length)] };
}

// ---- the hooks calendar: dates worth planning content around --------------------------------------------------
function nthWeekday(y, m, wd, n) { // wd: 0 = Monday. n = 1.. or -1 for last
  if (n > 0) { const first = `${y}-${String(m).padStart(2, "0")}-01`; const off = (wd - weekday(first) + 7) % 7; return addDays(first, off + (n - 1) * 7); }
  const last = addDays(addMonths(`${y}-${String(m).padStart(2, "0")}-01`, 1), -1); return addDays(last, -((weekday(last) - wd + 7) % 7));
}
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451); const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return `${y}-${String(mo).padStart(2, "0")}-${String(da).padStart(2, "0")}`; }
const fixed = (m, d, label, note) => ({ m, d, label, note });
const FIXED = [fixed(1, 1, "New Year", "Fresh starts, resets and goals."), fixed(2, 14, "Valentine's Day", "Gifting, date looks, self-love."), fixed(3, 8, "International Women's Day", "Spotlight women who inspire you."), fixed(4, 22, "Earth Day", "Secondhand, repair and slow style."),
  fixed(6, 1, "Pride Month begins", "Celebrate with care and real support."), fixed(10, 10, "World Mental Health Day", "Gentle, honest content lands well."), fixed(10, 31, "Halloween", "Costume ideas and spooky tablescapes."), fixed(11, 11, "Singles' Day", "A big shopping moment in some regions."),
  fixed(12, 24, "Christmas Eve", "Cosy looks and last-minute gifting."), fixed(12, 25, "Christmas Day", "Plan the quiet days around it."), fixed(12, 31, "New Year's Eve", "Party looks and a year in review.")];
const SEASON = [{ m: 2, label: "Fashion weeks (usually late Feb to early Mar)", note: "Runway recaps and trend reports." }, { m: 9, label: "Fashion weeks (usually September)", note: "Next season's trends." }, { m: 3, label: "Spring begins around now", note: "Fresh palettes, lighter layers." }, { m: 6, label: "Summer begins around now", note: "Holiday and festival looks." }, { m: 9, label: "Back to school and back to routine", note: "Capsule wardrobes and fresh starts." }, { m: 12, label: "Party season", note: "Occasion dressing and gift guides." }];
export function hooksBetween(from, days = 60) {
  const out = []; const end = addDays(from, days); const y0 = Number(from.slice(0, 4));
  for (const y of [y0, y0 + 1]) {
    const dated = [...FIXED.map((f) => ({ date: `${y}-${String(f.m).padStart(2, "0")}-${String(f.d).padStart(2, "0")}`, label: f.label, note: f.note })),
      { date: easter(y), label: "Easter Sunday", note: "Pastels, brunch and family looks." }, { date: nthWeekday(y, 5, 0, 1), label: "The Met Gala (traditionally the first Monday of May)", note: "Red carpet commentary and fashion history." },
      { date: nthWeekday(y, 6, 6, 3), label: "Father's Day (UK and US)", note: "Gifting and family content." }, { date: addDays(nthWeekday(y, 11, 3, 4), 1), label: "Black Friday", note: "Sales, wishlists and shopping edits." }, { date: addDays(nthWeekday(y, 11, 3, 4), 4), label: "Cyber Monday", note: "Online sales and gift picks." }];
    for (const e of dated) if (e.date >= from && e.date <= end) out.push(e);
  }
  for (const s of SEASON) for (const y of [y0, y0 + 1]) { const date = `${y}-${String(s.m).padStart(2, "0")}-01`; const last = addDays(addMonths(date, 1), -1); if (last >= from && date <= end) out.push({ date: date < from ? from : date, label: s.label, note: s.note, loose: true }); }
  return out.sort((a, b) => a.date.localeCompare(b.date)).filter((e, i, a) => a.findIndex((x) => x.label === e.label && x.date.slice(0, 7) === e.date.slice(0, 7)) === i);
}

// ---- results, best times, disclosure, platform checks, versions ---------------------------------------------
export const logStats = (data, postId, raw, t = today()) => { const s = cleanStats({ ...raw, on: t }); return s ? { ok: true, value: { ...data, posts: data.posts.map((p) => (p.id === postId ? { ...p, stats: s } : p)) } } : { ok: false, error: "Enter at least one number." }; };
export const engagement = (s) => (s ? s.likes + s.comments + s.saves + s.shares : 0);
const BUCKETS = [["Early morning", 0, 8], ["Morning", 8, 12], ["Afternoon", 12, 17], ["Evening", 17, 21], ["Late", 21, 24]];
export const bucketOf = (time) => { const h = Number((time || "").slice(0, 2)); return time ? BUCKETS.find(([, a, b]) => h >= a && h < b)?.[0] ?? "" : ""; };
const DAYNAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export function insights(data) {
  const logged = data.posts.filter((p) => p.stats); const group = (fn) => { const g = {}; for (const p of logged) { const k = fn(p); if (!k) continue; (g[k] ??= []).push(p); } return Object.entries(g).map(([k, l]) => ({ key: k, count: l.length, avg: Math.round(l.reduce((n, p) => n + engagement(p.stats), 0) / l.length), views: Math.round(l.reduce((n, p) => n + p.stats.views, 0) / l.length) })).sort((a, b) => b.avg - a.avg); };
  const byPlatform = group((p) => p.platform).map((r) => ({ ...r, label: PLATFORMS[r.key] })); const byFormat = group((p) => p.format).map((r) => ({ ...r, label: FORMATS[r.key] }));
  const byDay = group((p) => (p.date ? String(weekday(p.date)) : "")).map((r) => ({ ...r, label: DAYNAMES[Number(r.key)] })); const byTime = group((p) => bucketOf(p.time)).map((r) => ({ ...r, label: r.key }));
  const enough = (list) => list.filter((r) => r.count >= 2)[0] ?? null; const top = [...logged].sort((a, b) => engagement(b.stats) - engagement(a.stats)).slice(0, 3);
  const toLog = data.posts.filter((p) => p.status === "posted" && !p.stats && p.date && daysBetween(p.date, today()) >= 1);
  return { logged: logged.length, byPlatform, byFormat, byDay, byTime, bestDay: enough(byDay), bestTime: enough(byTime), top, toLog, totals: STAT_KEYS.reduce((o, k) => ({ ...o, [k]: logged.reduce((n, p) => n + p.stats[k], 0) }), {}) };
}
export function disclosureNudges(data, t = today()) {
  return data.posts.filter((p) => (p.paid || p.collab) && !p.disclosed && p.status !== "posted" && p.date && p.date <= addDays(t, 7)).sort((a, b) => a.date.localeCompare(b.date));
}
export const CHECKS = {
  _all: [["alt", "Alt text written"], ["cover", "Cover image or thumbnail chosen"], ["caption", "Caption read through once more"], ["tags", "Tags or hashtags added"]],
  instagram: [["ratio", "Right shape: 9:16 for reels and stories, 4:5 for the feed"], ["hook", "A hook in the first three seconds"], ["subs", "Captions or subtitles on video"], ["collab", "Collaborator tagged or invited"]],
  tiktok: [["ratio", "Vertical 9:16"], ["hook", "A hook in the first three seconds"], ["subs", "Captions on screen"], ["audio", "Sound chosen and licensed for use"]],
  youtube: [["ratio", "16:9 for long video, vertical for Shorts"], ["title", "A clear title and a thumbnail that matches"], ["chapters", "Chapters or description written"], ["end", "End screen or next video suggested"]],
  pinterest: [["ratio", "Tall image, around 2:3"], ["title", "A searchable title and description"], ["link", "Destination link added"]],
  blog: [["title", "Headline and preview text"], ["links", "Links checked"], ["proof", "Read aloud for typos"]],
  x: [["len", "Fits the length, or thread sorted"], ["alt", "Alt text on images"]],
  other: [],
};
export const disclosureCheck = ["paid", "Marked as a paid partnership using the platform's label, or #ad at the start"];
export function checksFor(post) { const own = CHECKS[post.platform] ?? []; const base = CHECKS._all.filter(([k]) => !own.some(([x]) => x === k)); const list = [...own, ...base]; if (post.paid || post.collab) list.push(disclosureCheck); return list.map(([id, text]) => ({ id, text, done: (post.checks ?? []).includes(id) })); }
export const toggleCheck = (data, postId, id) => ({ ...data, posts: data.posts.map((p) => (p.id === postId ? { ...p, checks: toggle(p.checks ?? [], id) } : p)) });
const TIPS = { tiktok: "Cut to under 30 seconds and open on the best moment.", instagram: "Re-crop to 4:5 or 9:16 and rewrite the first line of the caption.", youtube: "Use the strongest 60 seconds as a Short, with a new title.", pinterest: "Make a tall cover image and a keyword-rich title.", blog: "Expand the caption into a short story with a few photos.", x: "Boil it down to one line and one image.", other: "Adapt the caption to suit the place." };
export function repurpose(data, id, platforms) {
  const p = data.posts.find((x) => x.id === id); if (!p) return { ok: false, error: "That post is not here any more." };
  const made = []; let out = data;
  for (const pf of platforms) {
    if (!(pf in PLATFORMS) || pf === p.platform) continue; const copy = { ...p, platform: pf, status: "drafting", date: "", time: "", title: `${p.title} (${PLATFORMS[pf]})`, notes: `Reworked from ${PLATFORMS[p.platform]}. ${TIPS[pf] ?? ""}`.trim(), checks: [], stats: null, disclosed: false };
    const { id: _i, ...value } = copy; const r = savePost(out, value); if (!r.ok) return r; out = r.value; made.push(r.id);
  }
  return made.length ? { ok: true, value: out, made } : { ok: false, error: "Choose a platform other than the one this post is for." };
}

// ---- shoots -----------------------------------------------------------------------------------------------------
export function packList(data, shoot) {
  const pieces = []; const seen = new Set();
  for (const lid of shoot.looks) { const l = data.looks.find((x) => x.id === lid); if (!l) continue; for (const iid of l.items) { const c = data.closet.find((x) => x.id === iid); if (c && !seen.has(iid)) { seen.add(iid); pieces.push({ key: "p:" + iid, label: c.name, note: l.name }); } } }
  const props = shoot.props.map((x, i) => ({ key: "x:" + x, label: x, note: "" }));
  return { pieces, props, all: [...pieces, ...props] };
}
export const tickShoot = (data, id, field, key) => patchRecord(data, "shoots", id, { [field]: toggle(data.shoots.find((s) => s.id === id)?.[field] ?? [], key) });
export const shootProgress = (data, s) => { const pl = packList(data, s); const total = pl.all.length + s.shots.length; const done = pl.all.filter((x) => s.packed.includes(x.key)).length + s.shots.filter((x) => s.shotsDone.includes(x)).length; return { total, done }; };
export function nextShoots(data, t = today(), n = 3) { return data.shoots.filter((s) => s.date >= t).sort((a, b) => a.date.localeCompare(b.date) || (a.callTime || "99").localeCompare(b.callTime || "99")).slice(0, n); }

// ---- moodboards ---------------------------------------------------------------------------------------------------
export function addTile(data, boardId, tile) {
  const b = data.boards.find((x) => x.id === boardId); if (!b) return { ok: false, error: "That moodboard is not here any more." }; if (b.tiles.length >= 60) return { ok: false, error: "That board is full." };
  const n = b.tiles.length; const t = { id: makeId(), t: tile.t, img: tile.img || "", colour: tile.colour || "", text: String(tile.text ?? "").trim().slice(0, 200), x: 6 + (n * 9) % 55, y: 6 + (n * 11) % 60, w: tile.t === "note" ? 34 : 30 };
  if (t.t === "img" && !t.img) return { ok: false, error: "Choose a picture." }; if (t.t === "colour" && !t.colour) return { ok: false, error: "Choose a colour." }; if (t.t === "note" && !t.text) return { ok: false, error: "Write a few words." };
  return { ok: true, value: patchRecord(data, "boards", boardId, { tiles: [...b.tiles, t] }), id: t.id };
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export function moveTile(data, boardId, tileId, patch) {
  const b = data.boards.find((x) => x.id === boardId); if (!b) return data;
  return patchRecord(data, "boards", boardId, { tiles: b.tiles.map((t) => (t.id !== tileId ? t : { ...t, x: clamp(patch.x ?? t.x, 0, 100 - t.w * 0.5), y: clamp(patch.y ?? t.y, 0, 95), w: clamp(patch.w ?? t.w, 8, 70) })) });
}
export function removeTile(data, boardId, tileId) { const b = data.boards.find((x) => x.id === boardId); return b ? patchRecord(data, "boards", boardId, { tiles: b.tiles.filter((t) => t.id !== tileId) }) : data; }
export function raiseTile(data, boardId, tileId) { const b = data.boards.find((x) => x.id === boardId); if (!b) return data; const t = b.tiles.find((x) => x.id === tileId); return t ? patchRecord(data, "boards", boardId, { tiles: [...b.tiles.filter((x) => x !== t), t] }) : data; }

// ---- invoices and the media kit ----------------------------------------------------------------------------------
export function raiseInvoice(data, dealId, t = today()) {
  const d = data.deals.find((x) => x.id === dealId); if (!d) return { ok: false, error: "That deal is not here any more." }; if (d.invNo) return { ok: true, value: data };
  const n = Number(data.kit.next) || 1; const no = `${data.kit.prefix ?? "INV-"}${String(n).padStart(3, "0")}`;
  return { ok: true, value: { ...data, kit: { ...data.kit, next: n + 1 }, deals: data.deals.map((x) => (x.id === dealId ? { ...x, invNo: no, invDate: t } : x)) } };
}
export function invoiceFor(data, deal) {
  const fee = deal.fee || 0; const vat = Number(data.kit.vat) || 0; const tax = Math.round(fee * vat) / 100;
  return { no: deal.invNo, date: deal.invDate, due: deal.invoiceDue, from: { name: data.kit.bizName || data.kit.handle || data.profile.name, address: data.kit.bizAddress, email: data.kit.email }, to: deal.brand, contact: deal.contact, po: deal.po, currency: deal.currency,
    lines: [{ desc: deal.what || `Content collaboration with ${deal.brand}`, amount: fee }], subtotal: fee, vatPct: vat, tax, total: Math.round((fee + tax) * 100) / 100, payment: data.kit.payment, terms: data.kit.terms };
}
export function kitFacts(data) {
  const brands = [...new Set(data.deals.filter((d) => d.stage === "paid" || d.stage === "delivered" || d.stage === "invoiced").map((d) => d.brand))]; const posted = data.posts.filter((p) => p.status === "posted"); const by = {};
  for (const p of posted) by[p.platform] = (by[p.platform] ?? 0) + 1; const ins = insights(data);
  return { brands, posted: posted.length, byPlatform: by, avgEngagement: ins.logged ? Math.round(ins.totals.likes + ins.totals.comments + ins.totals.saves + ins.totals.shares) / ins.logged : 0, topPosts: ins.top };
}
export { isIso };

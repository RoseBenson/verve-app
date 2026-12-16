// Verve's studio collections, described as data: one place says what each record holds, how it is cleaned, and how it is
// checked. Forms, backups and tests all read from here, so a new kind of record is mostly a description, not new code.
// No DOM, no storage, no network. Imports nothing from core.js so core.js can import this.

const pad = (n) => String(n).padStart(2, "0");
export const isIso = (s) => { if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; const t = Date.parse(s + "T00:00:00Z"); return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s; };
export const isTime = (s) => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const ID = /^[\w-]{1,40}$/;

export const CATS = { top: "Tops", bottom: "Bottoms", dress: "Dresses and sets", outerwear: "Outerwear", shoes: "Shoes", bag: "Bags", accessory: "Accessories", jewellery: "Jewellery" };
export const COLS = ["black", "white", "cream", "grey", "navy", "denim", "camel", "brown", "olive", "green", "red", "pink", "lilac", "blue", "yellow", "orange", "metallic"];
const colOpts = Object.fromEntries(COLS.map((c) => [c, c[0].toUpperCase() + c.slice(1)]));

// field kinds: text, long, date, time, select, num, lines, bool, ids (record ids from another collection), strs
export const SCHEMAS = {
  captions: { max: 400, noun: "caption", title: "name", fields: [
    { k: "name", label: "A name to find it by", type: "text", max: 80, req: true },
    { k: "kind", label: "What it is", type: "select", opts: { caption: "Caption", hashtags: "Hashtag set", bio: "Bio line" }, def: "caption" },
    { k: "platform", label: "Best for", type: "select", opts: { any: "Anywhere", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", pinterest: "Pinterest", blog: "Blog or newsletter", x: "X" }, def: "any" },
    { k: "text", label: "The text", type: "long", max: 2200, req: true, rows: 5, hint: "Write it once, reuse it forever." },
  ] },
  shoots: { max: 300, noun: "shoot", title: "title", fields: [
    { k: "title", label: "Shoot", type: "text", max: 80, req: true },
    { k: "date", label: "Day", type: "date", req: true },
    { k: "callTime", label: "Call time (optional)", type: "time" },
    { k: "location", label: "Where (optional)", type: "text", max: 120 },
    { k: "looks", label: "Looks you are shooting", type: "ids", of: "looks", hint: "Their pieces go onto the pack list." },
    { k: "shots", label: "Shot list", type: "lines", max: 40, rows: 5, hint: "One shot per line." },
    { k: "props", label: "Props and extras", type: "lines", max: 40, rows: 3, hint: "One per line: tripod, steamer, ring light." },
    { k: "notes", label: "Notes (optional)", type: "long", max: 600, rows: 3 },
  ] },
  contacts: { max: 600, noun: "contact", title: "name", fields: [
    { k: "name", label: "Name", type: "text", max: 80, req: true },
    { k: "brand", label: "Brand or company (optional)", type: "text", max: 80 },
    { k: "role", label: "Role (optional)", type: "text", max: 80 },
    { k: "email", label: "Email (optional)", type: "text", max: 120 },
    { k: "phone", label: "Phone (optional)", type: "text", max: 40 },
    { k: "lastContact", label: "Last in touch (optional)", type: "date" },
    { k: "every", label: "Check in every (days, optional)", type: "num", min: 1, max: 365, hint: "Verve nudges you when it has been that long." },
    { k: "notes", label: "Notes (optional)", type: "long", max: 600, rows: 3 },
  ] },
  wishlist: { max: 500, noun: "wish", title: "name", fields: [
    { k: "name", label: "What is it", type: "text", max: 120, req: true },
    { k: "category", label: "Kind", type: "select", opts: CATS, def: "top" },
    { k: "colour", label: "Main colour", type: "select", opts: colOpts, def: "black" },
    { k: "price", label: "Price (optional)", type: "num", min: 0, max: 1e6 },
    { k: "target", label: "Price you would pay (optional)", type: "num", min: 0, max: 1e6, hint: "Verve tells you when the price is at or under it." },
    { k: "url", label: "Link (optional)", type: "text", max: 300, kind: "url" },
    { k: "note", label: "Note (optional)", type: "long", max: 600, rows: 2 },
  ] },
  clients: { max: 200, noun: "client", title: "name", fields: [
    { k: "name", label: "Client", type: "text", max: 80, req: true },
    { k: "email", label: "Email (optional)", type: "text", max: 120 },
    { k: "sizes", label: "Sizes and measurements", type: "long", max: 400, rows: 3, hint: "For example: height 168 cm, bust 86, waist 68, hips 94, UK 8, shoe 5." },
    { k: "brief", label: "The brief", type: "long", max: 600, rows: 3, hint: "Occasion, taste, budget, colours they love or avoid." },
    { k: "fittings", label: "Fitting notes", type: "lines", max: 60, rows: 4, hint: "One note per line, starting with the date if you like." },
    { k: "looks", label: "Looks for their lookbook", type: "ids", of: "looks" },
  ] },
  challenges: { max: 100, noun: "challenge", title: "name", fields: [
    { k: "name", label: "Challenge", type: "text", max: 80, req: true },
    { k: "days", label: "How many days", type: "num", min: 1, max: 365, req: true },
    { k: "start", label: "Starts", type: "date", req: true },
    { k: "kind", label: "It is about", type: "select", opts: { outfit: "Outfits (wear something new)", post: "Posting", custom: "Anything else" }, def: "custom" },
  ] },
  boards: { max: 200, noun: "moodboard", title: "name", fields: [
    { k: "name", label: "Moodboard", type: "text", max: 80, req: true },
    { k: "notes", label: "Notes (optional)", type: "long", max: 600, rows: 2 },
  ] },
  wears: { max: 6000, noun: "wear", title: "date", fields: [
    { k: "date", label: "Day", type: "date", req: true },
    { k: "items", label: "Pieces", type: "ids", of: "closet" },
    { k: "lookId", label: "Look", type: "text", max: 40 },
  ] },
};
export const KIT_FIELDS = [
  { k: "handle", label: "Name or handle", type: "text", max: 80 }, { k: "tagline", label: "One line about you", type: "text", max: 160 },
  { k: "bio", label: "About you", type: "long", max: 900, rows: 5 }, { k: "email", label: "Business email", type: "text", max: 120 }, { k: "website", label: "Website or link", type: "text", max: 200 },
  { k: "location", label: "Based in", type: "text", max: 80 },
  { k: "audience", label: "Audience", type: "lines", max: 12, rows: 4, hint: "One per line, for example: Instagram: 48k followers, 4.2% engagement." },
  { k: "rates", label: "Rates", type: "lines", max: 12, rows: 4, hint: "One per line, for example: Reel, £800." },
  { k: "offers", label: "What you offer", type: "lines", max: 12, rows: 3, hint: "One per line: styling, content, reviews, events." },
  { k: "bizName", label: "Name on invoices", type: "text", max: 80 }, { k: "bizAddress", label: "Address on invoices", type: "long", max: 300, rows: 3 },
  { k: "payment", label: "How to pay you", type: "long", max: 300, rows: 3, hint: "Bank details or a payment link, as you want them on an invoice." },
  { k: "vat", label: "Tax or VAT percentage (optional)", type: "num", min: 0, max: 50 },
  { k: "terms", label: "Payment terms line", type: "text", max: 160, def: "Payment due within 30 days." },
  { k: "prefix", label: "Invoice number prefix", type: "text", max: 8, def: "INV-" }, { k: "next", label: "Next invoice number", type: "num", min: 1, max: 999999, def: 1 },
];

const clean = (s, n) => (typeof s === "string" ? s.trim().slice(0, n) : "");
const strs = (a, n, m) => (Array.isArray(a) ? a.filter((x) => typeof x === "string").map((x) => x.trim().slice(0, n)).filter(Boolean).slice(0, m) : []);
const lineList = (v, max) => (Array.isArray(v) ? v : String(v ?? "").split(/\r?\n/)).map((x) => String(x).trim().slice(0, 240)).filter(Boolean).slice(0, max);

// One field, cleaned. Returns [value, errorMessage|null].
export function cleanField(f, raw, data) {
  const v = raw?.[f.k]; const noun = f.label.replace(/ \(optional\)$/i, "").toLowerCase();
  switch (f.type) {
    case "text": case "long": {
      const max = f.max ?? (f.type === "long" ? 600 : 120); const s = typeof v === "string" ? v.trim() : "";
      if (s.length > max) return [s.slice(0, max), `Keep ${noun} to ${max} characters or fewer.`];
      if (f.req && !s) return ["", `Add ${noun}.`];
      if (f.kind === "url" && s && !/^https?:\/\/\S+$/i.test(s)) return [s, "Paste a full link that starts with http:// or https://."];
      return [s, null];
    }
    case "date": { const s = typeof v === "string" ? v : ""; if (!s) return ["", f.req ? "Choose a day." : null]; return isIso(s) ? [s, null] : ["", "Choose a date from the calendar."]; }
    case "time": { const s = typeof v === "string" ? v : ""; if (!s) return ["", null]; return isTime(s) ? [s, null] : ["", "Enter the time as hours and minutes, like 09:30."]; }
    case "select": { const s = typeof v === "string" ? v : ""; return [s in f.opts ? s : f.def ?? Object.keys(f.opts)[0], null]; }
    case "num": {
      if (v === "" || v == null) return [f.def ?? "", f.req ? `Enter ${noun}.` : null];
      const n = Number(String(v).replace(/[,£$€\s]/g, "")); const lo = f.min ?? 0, hi = f.max ?? 1e9;
      if (!Number.isFinite(n) || n < lo || n > hi) return [f.def ?? "", `Enter ${noun} as a number from ${lo} to ${hi}.`];
      return [Math.round(n * 100) / 100, null];
    }
    case "lines": return [lineList(v, f.max ?? 40), null];
    case "bool": return [v === true || v === "on" || v === "true", null];
    case "ids": { const ids = strs(v, 40, 40).filter((x) => ID.test(x)); const pool = data?.[f.of]; return [pool ? ids.filter((x) => pool.some((r) => r.id === x)) : ids, null]; }
    default: return [clean(v, 120), null];
  }
}
function cleanTiles(v) {
  if (!Array.isArray(v)) return [];
  const n = (x, lo, hi, d) => (Number.isFinite(Number(x)) && x !== "" && x != null ? Math.min(hi, Math.max(lo, Number(x))) : d);
  return v.filter((t) => t && typeof t === "object").slice(0, 60).map((t, i) => ({
    id: ID.test(String(t.id)) ? String(t.id) : "t" + i, t: ["img", "colour", "note"].includes(t.t) ? t.t : "note",
    img: typeof t.img === "string" && ID.test(t.img) ? t.img : "", colour: typeof t.colour === "string" ? t.colour.slice(0, 20) : "", text: clean(t.text, 200),
    x: n(t.x, 0, 95, 5), y: n(t.y, 0, 95, 5), w: n(t.w, 8, 70, 30) })).filter((t) => (t.t === "img" ? t.img : t.t === "colour" ? t.colour : t.text));
}
// bookkeeping a form never edits directly (ticked items, progress, tiles) kept and cleaned by collection
function cleanHidden(key, raw) {
  const out = {};
  if (key === "shoots") { out.packed = strs(raw?.packed, 120, 200); out.shotsDone = strs(raw?.shotsDone, 240, 100); }
  if (key === "challenges") out.done = [...new Set(strs(raw?.done, 10, 400).filter(isIso))].sort();
  if (key === "wishlist") out.bought = raw?.bought === true;
  if (key === "boards") out.tiles = cleanTiles(raw?.tiles);
  return out;
}
// check and clean a whole record; `data` lets id-lists be checked against what exists
export function validateRec(key, raw, data) {
  const sc = SCHEMAS[key]; const errors = {}; const value = {};
  for (const f of sc.fields) { const [v, e] = cleanField(f, raw, data); value[f.k] = v; if (e) errors[f.k] = e; }
  Object.assign(value, cleanHidden(key, raw));
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}
// the same cleaning, never failing: used for backups, where bad fields are trimmed or dropped rather than refused
export function looseRec(key, raw) {
  const sc = SCHEMAS[key]; const value = {};
  for (const f of sc.fields) value[f.k] = cleanField(f, raw, null)[0];
  Object.assign(value, cleanHidden(key, raw));
  if (key === "challenges") { if (value.days === "") value.days = 7; if (!value.start) value.start = todayIso(); }
  if (["shoots", "wears"].includes(key) && !value.date) value.date = todayIso();
  const t = sc.fields[0].k; if (sc.fields[0].req && !value[t]) value[t] = sc.noun[0].toUpperCase() + sc.noun.slice(1);
  return value;
}
export function looseKit(raw) {
  const value = {}; for (const f of KIT_FIELDS) { const [v] = cleanField(f, raw, null); value[f.k] = v === "" && f.def !== undefined ? f.def : v; } return value;
}
export const newKit = () => looseKit({});
export function validateKit(raw) {
  const errors = {}; const value = {}; for (const f of KIT_FIELDS) { const [v, e] = cleanField(f, raw, null); value[f.k] = v === "" && f.def !== undefined ? f.def : v; if (e) errors[f.k] = e; }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}

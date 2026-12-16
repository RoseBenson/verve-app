// Verve's style engine: a closet, a rule-based outfit builder, plain-language style search, and a small library of looks.
// It reads what you write ("brunch, soft and androgynous, warm") and builds outfits from your own closet using ordinary
// rules (slots, weather, vibe, colour harmony). It does not use AI, a network, or anyone's photos but yours.
import { makeId } from "./core.js";

export const CATEGORIES = { top: "Tops", bottom: "Bottoms", dress: "Dresses and sets", outerwear: "Outerwear", shoes: "Shoes", bag: "Bags", accessory: "Accessories", jewellery: "Jewellery" };
export const COLOURS = { black: "#1b1a1f", white: "#fbfaf7", cream: "#efe4cf", grey: "#9a98a0", navy: "#1f2a4a", denim: "#4f6d96", camel: "#b98d58", brown: "#6a4630", olive: "#6c7142", green: "#3f7a5b", red: "#c23a3a", pink: "#f0a3c1", lilac: "#b9a2ee", blue: "#5b8de0", yellow: "#f2d04a", orange: "#ee8a3f", metallic: "#c9b27c" };
export const NEUTRALS = ["black", "white", "cream", "grey", "navy", "denim", "camel", "brown", "metallic"];
const FAMILY = { red: "warm", orange: "warm", yellow: "warm", olive: "warm", pink: "soft", lilac: "soft", blue: "cool", green: "cool" };
export const VIBES = { soft: "Soft", sharp: "Sharp", sporty: "Sporty", romantic: "Romantic", edgy: "Edgy", minimal: "Minimal", playful: "Playful", polished: "Polished" };
export const OCCASIONS = { everyday: "Everyday", brunch: "Brunch", work: "Work", night: "Night out", travel: "Travel", event: "Event", gym: "Move" };
export const WEATHER = { warm: "Warm", mild: "Mild", cool: "Cool", cold: "Cold", rainy: "Rainy" };
export const WEIGHTS = { 1: "Light", 2: "Medium", 3: "Heavy" };

export function validateItem(i) {
  const errors = {}; const name = String(i.name ?? "").trim();
  if (!name) errors.name = "Give the piece a name.";
  else if (name.length > 120) errors.name = "Keep the name to 120 characters or fewer.";
  if (!(i.category in CATEGORIES)) errors.category = "Choose what kind of piece it is.";
  if (!(i.colour in COLOURS)) errors.colour = "Choose the main colour.";
  const w = Number(i.weight); const weight = [1, 2, 3].includes(w) ? w : 2;
  const pick = (a, map) => (Array.isArray(a) ? a.filter((x) => x in map) : []);
  let price = ""; if (String(i.price ?? "").trim() !== "") { price = Number(String(i.price).replace(/[,£$€\s]/g, "")); if (!Number.isFinite(price) || price < 0 || price > 1e6) errors.price = "Enter what it cost as a number, or leave it blank."; else price = Math.round(price * 100) / 100; }
  if (i.bought && !/^\d{4}-\d{2}-\d{2}$/.test(i.bought)) errors.bought = "Choose a date from the calendar.";
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { name, category: i.category, colour: i.colour, vibes: pick(i.vibes, VIBES), occasions: pick(i.occasions, OCCASIONS), weight, price, bought: i.bought || "", img: i.img || "" } };
}
export function saveItem(data, value, id) {
  if (!id && data.closet.length >= 800) return { ok: false, error: "That is the most pieces the closet holds." };
  const closet = id ? data.closet.map((c) => (c.id === id ? { ...c, ...value } : c)) : [...data.closet, { id: makeId(), ...value }];
  return { ok: true, value: { ...data, closet }, id: id ?? closet.at(-1).id };
}
export const removeItem = (data, id) => ({ ...data, closet: data.closet.filter((c) => c.id !== id), looks: data.looks.map((l) => ({ ...l, items: l.items.filter((x) => x !== id) })) });
export function saveLook(data, look, id) {
  const value = { name: String(look.name ?? "").trim().slice(0, 120), items: (look.items ?? []).filter((x) => data.closet.some((c) => c.id === x)).slice(0, 12), occasion: look.occasion in OCCASIONS ? look.occasion : "", notes: String(look.notes ?? "").trim().slice(0, 600), img: look.img || "" };
  if (!value.name) return { ok: false, errors: { name: "Give the look a name." } };
  if (!value.items.length) return { ok: false, errors: { items: "Choose at least one piece." } };
  const looks = id ? data.looks.map((l) => (l.id === id ? { ...l, ...value } : l)) : [...data.looks, { id: makeId(), ...value }];
  return { ok: true, value: { ...data, looks }, id: id ?? looks.at(-1).id };
}
export const removeLook = (data, id) => ({ ...data, looks: data.looks.filter((l) => l.id !== id), posts: data.posts.map((p) => (p.lookId === id ? { ...p, lookId: "" } : p)) });

// ---- understanding a request ----------------------------------------------------------------------
const WORDS = {
  occasion: { brunch: /\b(brunch|lunch|coffee|cafe|café)\b/, work: /\b(work|office|meeting|presentation|interview)\b/, night: /\b(night|dinner|party|club|date|drinks|cocktail)\b/, travel: /\b(travel|airport|trip|holiday|flight|city break)\b/, event: /\b(event|wedding|gala|premiere|launch|red carpet|awards?)\b/, gym: /\b(gym|workout|run|running|yoga|pilates|studio|move)\b/, everyday: /\b(everyday|casual|errands|day to day|weekend)\b/ },
  vibe: { soft: /\b(soft|cosy|cozy|dreamy|gentle|pastel)\b/, sharp: /\b(sharp|tailored|structured|power|crisp)\b/, sporty: /\b(sporty|athleisure|active)\b/, romantic: /\b(romantic|feminine|flowy|delicate)\b/, edgy: /\b(edgy|grunge|rock|punk|leather|moody)\b/, minimal: /\b(minimal|minimalist|clean|quiet luxury|understated|simple)\b/, playful: /\b(playful|fun|colourful|colorful|bubbly|bold|bright)\b/, polished: /\b(polished|elegant|classy|sophisticated|refined|chic)\b/ },
  weather: { warm: /\b(hot|warm|summer|sunny|heatwave)\b/, mild: /\b(mild|spring|autumn|fall|spring-like)\b/, cool: /\b(cool|breezy|chilly|crisp morning)\b/, cold: /\b(cold|winter|freezing|snow|snowy)\b/, rainy: /\b(rain|rainy|wet|drizzle|showers)\b/ },
};
export function parseStyleQuery(text) {
  const t = String(text ?? "").toLowerCase(); const pick = (kind) => Object.entries(WORDS[kind]).filter(([, re]) => re.test(t)).map(([k]) => k);
  const vibes = pick("vibe"); const androgynous = /\b(androgynous|androgyny|gender[- ]?neutral|unisex|boyish|neutral|menswear)\b/.test(t);
  if (androgynous) for (const v of ["minimal", "sharp"]) if (!vibes.includes(v)) vibes.push(v);
  return { occasion: pick("occasion")[0] ?? null, vibes, weather: pick("weather")[0] ?? null, androgynous, text: t.trim() };
}
export function describeQuery(q) { return [q.occasion && OCCASIONS[q.occasion], ...q.vibes.map((v) => VIBES[v]), q.androgynous && "Androgynous", q.weather && WEATHER[q.weather]].filter(Boolean); }

// ---- the outfit builder -------------------------------------------------------------------------------------
// colours work together if at most one is a bright, or the brights share a family; neutrals go with everything
export function harmony(colours) {
  const bright = [...new Set(colours.filter((c) => !NEUTRALS.includes(c)))];
  if (bright.length <= 1) return 2;
  const fams = new Set(bright.map((c) => FAMILY[c] ?? c));
  return fams.size === 1 ? 1 : -2;
}
function hash(n) { let x = (n + 1) * 2654435761; x ^= x >>> 15; return Math.abs(x); }
export function score(item, q) {
  let s = 0; const vibes = q.vibes ?? [];
  s += item.vibes.filter((v) => vibes.includes(v)).length * 2;
  if (q.occasion) s += item.occasions.includes(q.occasion) ? 3 : item.occasions.length ? -1 : 0;
  const want = q.weather === "warm" ? 1 : q.weather === "cold" ? 3 : q.weather === "cool" || q.weather === "rainy" ? 2 : 0;
  if (want) s += item.weight === want ? 2 : Math.abs(item.weight - want) === 1 ? 0 : -3;
  if (q.androgynous && NEUTRALS.includes(item.colour)) s += 1;
  return s;
}
export function buildOutfit(data, q, variant = 0) {
  const by = (cat) => data.closet.filter((c) => c.category === cat); const pickFrom = (list, salt) => {
    if (!list.length) return null; const ranked = [...list].map((i) => ({ i, s: score(i, q) + (hash(variant * 7 + salt + i.id.length) % 3) * 0.1 })).sort((a, b) => b.s - a.s);
    const top = ranked.filter((r) => r.s >= ranked[0].s - 1.5).slice(0, 3); return top[hash(variant + salt) % top.length].i;
  };
  const chosen = []; const why = []; const missing = [];
  const dresses = by("dress"), tops = by("top"), bottoms = by("bottom");
  const useDress = dresses.length && (!tops.length || !bottoms.length || (variant % 2 === 0 && (q.occasion === "night" || q.occasion === "event" || q.vibes.includes("romantic"))));
  if (useDress) chosen.push(pickFrom(dresses, 1));
  else { const t = pickFrom(tops, 2), b = pickFrom(bottoms, 3); if (t) chosen.push(t); else missing.push("a top"); if (b) chosen.push(b); else missing.push("a bottom"); }
  const cool = ["cool", "cold", "rainy"].includes(q.weather);
  const outer = by("outerwear"); if (outer.length && (cool || q.occasion === "work" || (variant % 3 === 2))) { const o = pickFrom(outer, 4); if (o && (cool || score(o, q) > -2)) chosen.push(o); } else if (cool) missing.push("a layer");
  const shoes = pickFrom(by("shoes"), 5); if (shoes) chosen.push(shoes); else missing.push("shoes");
  const bag = pickFrom(by("bag"), 6); if (bag && q.occasion !== "gym") chosen.push(bag);
  const extra = pickFrom([...by("accessory"), ...by("jewellery")], 7); if (extra && !["gym"].includes(q.occasion)) chosen.push(extra);
  const items = chosen.filter(Boolean); const colours = items.map((i) => i.colour); const h = harmony(colours);
  if (h === 2 && colours.some((c) => !NEUTRALS.includes(c))) why.push("One colour does the talking and the rest stay quiet.");
  else if (h === 2) why.push("An all-neutral palette: easy and polished.");
  else if (h === 1) why.push("The colours sit in the same family, so they feel intentional.");
  else why.push("A bold colour mix: if it feels like too much, swap one piece for a neutral.");
  if (q.weather) why.push(`Chosen with ${WEATHER[q.weather].toLowerCase()} weather in mind.`);
  if (q.vibes.length) { const hit = items.filter((i) => i.vibes.some((v) => q.vibes.includes(v))).length; if (hit) why.push(`${hit} of ${items.length} pieces match the mood you asked for.`); }
  return { items: items.map((i) => i.id), why, missing, harmony: h };
}
// several different outfits, skipping repeats
export function suggestOutfits(data, q, count = 3) {
  const out = []; const seen = new Set();
  for (let v = 0; v < count * 6 && out.length < count; v++) { const o = buildOutfit(data, q, v); if (!o.items.length) break; const key = [...o.items].sort().join("|"); if (!seen.has(key)) { seen.add(key); out.push(o); } }
  return out;
}

// ---- a small library of looks to start from --------------------------------------------------------------------
export const LIBRARY = [
  { id: "quiet-brunch", name: "Quiet luxury brunch", occasion: "brunch", vibes: ["minimal", "polished", "soft"], palette: ["cream", "camel", "white"], pieces: ["Soft knit or crisp shirt", "Straight, tailored trousers", "Leather loafers or clean trainers", "One good bag, no logos"], tip: "Keep to three colours and let the fabrics do the work." },
  { id: "city-night", name: "City night, unbothered", occasion: "night", vibes: ["edgy", "sharp", "polished"], palette: ["black", "metallic", "grey"], pieces: ["Slip dress or sharp tailoring", "A leather or oversized blazer layer", "Chunky boots or minimal heels", "Statement earrings"], tip: "Pair something fluid with something structured." },
  { id: "soft-sunday", name: "Soft Sunday", occasion: "everyday", vibes: ["soft", "minimal"], palette: ["lilac", "cream", "grey"], pieces: ["Oversized knit", "Relaxed jersey trousers", "Clean white trainers", "A tote for the market"], tip: "Tone on tone looks effortless and photographs beautifully." },
  { id: "boardroom-easy", name: "Easy boardroom", occasion: "work", vibes: ["sharp", "polished", "minimal"], palette: ["navy", "white", "camel"], pieces: ["Tailored blazer", "Crisp shirt or fine knit", "Wide-leg trousers", "Structured bag and loafers"], tip: "Fit is everything: get the shoulders right and the rest follows." },
  { id: "airport-glow", name: "Airport glow", occasion: "travel", vibes: ["soft", "sporty", "minimal"], palette: ["grey", "cream", "white"], pieces: ["Matching set or soft joggers", "Zip layer for cold planes", "Slip-on trainers", "Roomy cross-body bag"], tip: "Comfort first, with one elevated detail such as a good coat." },
  { id: "main-character", name: "Main character, daytime", occasion: "event", vibes: ["playful", "romantic"], palette: ["pink", "yellow", "white"], pieces: ["A bold colour dress or co-ord", "Playful accessories", "Block heels or bright trainers", "A small shoulder bag"], tip: "One bold colour is a statement; two is a story." },
  { id: "studio-move", name: "Studio to street", occasion: "gym", vibes: ["sporty", "minimal"], palette: ["black", "grey", "olive"], pieces: ["Supportive sports top", "Sleek leggings or shorts", "An oversized shirt to throw on", "Trainers you can walk in"], tip: "A neutral set plus one oversized layer works for both worlds." },
  { id: "garden-party", name: "Garden party, bubbly", occasion: "event", vibes: ["romantic", "playful", "soft"], palette: ["pink", "lilac", "cream"], pieces: ["A flowing dress", "A light cardigan or shawl", "Flat sandals", "Delicate jewellery"], tip: "Movement is the point: choose fabrics that float." },
  { id: "rainy-edit", name: "Rainy day edit", occasion: "everyday", vibes: ["minimal", "sporty"], palette: ["navy", "olive", "brown"], pieces: ["A structured mac", "Dark straight jeans", "Waterproof boots", "A roomy bag with a zip"], tip: "Dark, waterproof and layered keeps you dry and still looking considered." },
  { id: "androgynous-edit", name: "The androgynous edit", occasion: "everyday", vibes: ["sharp", "minimal", "edgy"], palette: ["black", "white", "grey"], pieces: ["An oversized shirt", "Pleated trousers", "A boxy blazer", "Derby shoes or chunky trainers"], tip: "Play with proportion: a sharp top half with a relaxed bottom half." },
];
export function searchLibrary(text, limit = 4) {
  const q = parseStyleQuery(text); const words = q.text.split(/\s+/).filter((w) => w.length > 2);
  return LIBRARY.map((l) => { let s = 0; if (q.occasion && l.occasion === q.occasion) s += 3; s += l.vibes.filter((v) => q.vibes.includes(v)).length * 2; if (q.androgynous && l.id === "androgynous-edit") s += 4; for (const w of words) if (`${l.name} ${l.pieces.join(" ")}`.toLowerCase().includes(w)) s += 1; return { l, s }; })
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.l);
}
// places to look for pictures. Links only: Verve never fetches anything for you.
export function inspoLinks(text) {
  const q = String(text ?? "").trim().slice(0, 120) || "outfit inspiration"; const enc = encodeURIComponent(q + (/\boutfit|look|style/i.test(q) ? "" : " outfit"));
  const tag = q.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 40) || "ootd";
  return [{ label: "Pinterest", url: `https://www.pinterest.com/search/pins/?q=${enc}` }, { label: "Google Images", url: `https://www.google.com/search?tbm=isch&q=${enc}` }, { label: "Instagram tag", url: `https://www.instagram.com/explore/tags/${tag}/` }];
}

// ---- colours from your inspiration -------------------------------------------------------------------------
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const NAMED = Object.entries(COLOURS).map(([name, hex]) => [name, rgbOf(hex)]);
export function nearestColour(r, g, b) {
  let best = "", bd = Infinity; for (const [name, [cr, cg, cb]] of NAMED) { const d = (r - cr) ** 2 * 0.3 + (g - cg) ** 2 * 0.59 + (b - cb) ** 2 * 0.11; if (d < bd) { bd = d; best = name; } } return best;
}
// pixels: a flat [r,g,b,a, r,g,b,a, ...] array as a canvas gives it. Returns the most common named colours, most common first.
export function paletteFrom(rgba, top = 5) {
  const counts = {}; let n = 0;
  for (let i = 0; i + 3 < rgba.length; i += 4) { if (rgba[i + 3] < 128) continue; const c = nearestColour(rgba[i], rgba[i + 1], rgba[i + 2]); counts[c] = (counts[c] ?? 0) + 1; n++; }
  return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, top).map(([name, count]) => ({ name, share: n ? count / n : 0 }));
}
export function mergePalettes(lists, top = 6) {
  const t = {}; for (const l of lists) for (const c of l) t[c.name] = (t[c.name] ?? 0) + c.share;
  const sum = Object.values(t).reduce((a, b) => a + b, 0) || 1; return Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, top).map(([name, v]) => ({ name, share: v / sum }));
}
// closet pieces in the colours you are drawn to, and neutral pieces that sit quietly with them
export function piecesForPalette(data, names) {
  const set = new Set(names);
  return { inPalette: data.closet.filter((c) => set.has(c.colour)), neutral: data.closet.filter((c) => !set.has(c.colour) && NEUTRALS.includes(c.colour)) };
}

// Kitchen: a recipe directory and a food diary.
import { ctx } from "./ctx.js";
import { today, addDays, isIso, searchRecipes, allTags, validateRecipe, saveRecipe, toggleFav, removeRecipe, scaleIngredient, validateMeal, addMeal, removeMeal, mealsOn, diaryDays, MEAL_TYPES, FEELINGS } from "./core.js";
import { h, icon, put, plural, fmtDate, field, errorSummary, eyebrow, val, polaroid, photoField } from "./ui.js";
import { sparkle } from "./motion.js";
import { QUICK, MEALS, DIETS, fitsDiet } from "./recipes-library.js";
import { art } from "./art.js";
import { PHOTOS } from "./credits.js";
import { putImage } from "./images.js";
import { makeId } from "./core.js";
import { shareButton } from "./share.js";

let q = "", tag = "", favOnly = false, diaryDate = "";
let qq = "", qMeal = "", qDiet = "", qTime = 60;

function head(em, lede, active, lead = "The") {
  return [h("section", { class: "hero slim" }, eyebrow("Kitchen"), h("h1", { tabindex: "-1" }, lead + " ", h("em", {}, em)), lede && h("p", { class: "lede" }, lede)),
    h("nav", { class: "subnav", "aria-label": "Kitchen sections" }, h("a", { href: "#/kitchen", "aria-current": active === "recipes" ? "page" : false }, "My recipes"), h("a", { href: "#/kitchen/quick", "aria-current": active === "quick" ? "page" : false }, "Quick meals"), h("a", { href: "#/kitchen/diary", "aria-current": active === "diary" ? "page" : false }, "Food diary"))];
}

// ---- recipes -------------------------------------------------------------------------------------------------------
export function viewRecipes() {
  const d = ctx.data; const list = h("div", { "aria-live": "polite" });
  function paintList() {
    const found = searchRecipes(ctx.data, q, tag, favOnly);
    put(list, h("p", { class: "muted", role: "status" }, plural(found.length, "recipe") + (q || tag || favOnly ? " found" : "")),
      found.length ? h("ul", { class: "wall" }, ...found.map((r, i) => h("li", {}, polaroid({ img: r.img, caption: r.title, sub: [r.time && r.time + " min", r.fav && "favourite"].filter(Boolean).join(" · "), alt: r.title, href: "#/kitchen/" + r.id, label: "Open recipe: " + r.title, i })))) : h("p", { class: "muted" }, "Nothing matches. Try fewer words, or clear the filters."));
  }
  const tags = allTags(d);
  const form = h("form", { class: "searchform", role: "search", onsubmit: (e) => e.preventDefault() },
    h("label", { for: "rq" }, "Search recipes"), h("div", { class: "searchrow" }, h("input", { id: "rq", type: "search", value: q, autocomplete: "off", oninput: (e) => { q = e.target.value; paintList(); } }), h("a", { class: "btn", href: "#/kitchen/new" }, icon("plus"), "New recipe")),
    h("ul", { class: "pillrow", "aria-label": "Filter recipes" }, h("li", {}, h("button", { class: "pill", type: "button", "aria-pressed": String(favOnly), onclick: (e) => { favOnly = !favOnly; e.currentTarget.setAttribute("aria-pressed", String(favOnly)); paintList(); } }, icon("heart"), "Favourites")),
      ...tags.map((t) => h("li", {}, h("button", { class: "pill", type: "button", "aria-pressed": String(tag === t), onclick: (e) => { tag = tag === t ? "" : t; form.querySelectorAll(".pillrow button[data-tag]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tag === tag))); paintList(); }, "data-tag": t }, t)))));
  paintList();
  return h("div", { class: "view kitchen" }, head("recipe box", "Your own directory of favourites, searchable by ingredient.", "recipes"), form, list);
}

export function viewRecipe(id) {
  const r = ctx.data.recipes.find((x) => x.id === id);
  if (!r) return h("div", { class: "view" }, h("h1", { tabindex: "-1" }, "That recipe is not here"), h("a", { href: "#/kitchen" }, "Back to recipes"));
  let serves = r.serves; const ing = h("ul", { class: "ings" }); const sv = h("span", { id: "serves-n" }, String(serves));
  const paint = () => { put(ing, ...r.ingredients.map((x) => h("li", {}, scaleIngredient(x, serves / r.serves)))); sv.textContent = String(serves); };
  paint();
  return h("div", { class: "view recipe" }, h("p", { class: "crumb" }, h("a", { href: "#/kitchen" }, "Recipes")), h("h1", { tabindex: "-1" }, r.title),
    h("div", { class: "recipe-top" }, polaroid({ img: r.img, caption: r.title, alt: r.title, i: 3 }), h("div", {}, h("p", { class: "muted" }, [r.time && r.time + " minutes", ...r.tags].filter(Boolean).join(" · ")),
      h("div", { class: "actions" }, h("button", { class: "btn ghost small", type: "button", "aria-pressed": String(r.fav), onclick: (e) => { if (!r.fav) sparkle(e.currentTarget); ctx.commit(toggleFav(ctx.data, r.id)); ctx.say(r.fav ? "Removed from favourites." : "Added to favourites."); ctx.refresh(); } }, icon("heart"), r.fav ? "Favourite" : "Add to favourites"),
        shareButton({ title: r.title, sub: [r.time && r.time + " minutes", ...r.tags.slice(0, 3)].filter(Boolean).join(" · "), img: r.img }, "Share card"),
        h("a", { class: "btn ghost small", href: `#/kitchen/${r.id}/edit` }, icon("pencil"), "Edit"),
        h("button", { class: "btn danger small", type: "button", onclick: () => { if (confirm(`Delete "${r.title}"?`)) { ctx.commit(removeRecipe(ctx.data, r.id)); ctx.say("Recipe deleted."); ctx.go("#/kitchen"); } } }, icon("trash"), "Delete")))),
    h("section", { class: "card", "aria-labelledby": "ing-h" }, h("div", { class: "card-head" }, h("h2", { id: "ing-h" }, "Ingredients"),
      h("div", { class: "stepper", role: "group", "aria-label": "Servings" }, h("button", { class: "iconbtn", type: "button", "aria-label": "Fewer servings", onclick: () => { serves = Math.max(1, serves - 1); paint(); ctx.say(`${serves} servings`); } }, "−"), h("span", {}, "Serves ", sv), h("button", { class: "iconbtn", type: "button", "aria-label": "More servings", onclick: () => { serves = Math.min(100, serves + 1); paint(); ctx.say(`${serves} servings`); } }, "+"))), ing),
    h("section", { class: "card", "aria-labelledby": "st-h" }, h("h2", { id: "st-h" }, "Method"), h("ol", { class: "steps" }, ...r.steps.map((s) => h("li", {}, s)))), r.notes && h("section", { class: "card" }, h("h2", {}, "Notes"), h("p", {}, r.notes)));
}

export function viewRecipeForm(id) {
  const ex = id ? ctx.data.recipes.find((x) => x.id === id) : null;
  if (id && !ex) return h("div", { class: "view" }, h("h1", { tabindex: "-1" }, "That recipe is not here"));
  const st = ex ? { ...ex, ingredients: ex.ingredients.join("\n"), steps: ex.steps.join("\n"), tags: ex.tags.join(", "), time: ex.time ?? "" } : { title: "", serves: 2, time: "", ingredients: "", steps: "", tags: "", notes: "", img: "" }; let errors = {}; const box = h("div", { class: "view formview" });
  function paint() {
    const form = h("form", { class: "form", novalidate: true, onsubmit: (e) => {
      e.preventDefault(); for (const k of ["title", "serves", "time", "ingredients", "steps", "tags", "notes"]) st[k] = val(form, "rc-" + k);
      const r = validateRecipe(st); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; }
      const s = saveRecipe(ctx.data, r.value, ex?.id); if (!s.ok) { errors = { title: s.error }; paint(); return; }
      ctx.commit(s.value); ctx.say("Recipe saved."); ctx.go("#/kitchen/" + s.id); } },
    errorSummary(errors, box), field({ id: "rc-title", label: "Recipe name", value: st.title, required: true, errKey: "title" }, errors),
    h("div", { class: "row" }, field({ id: "rc-serves", label: "Serves", type: "number", min: 1, max: 100, inputmode: "numeric", value: String(st.serves), errKey: "serves" }, errors), field({ id: "rc-time", label: "Minutes (optional)", type: "number", min: 1, inputmode: "numeric", value: String(st.time), errKey: "time" }, errors)),
    field({ id: "rc-ingredients", label: "Ingredients", type: "textarea", rows: 6, value: st.ingredients, required: true, errKey: "ingredients", hint: "One per line. Start with an amount, like 2 tbsp olive oil, and servings will scale." }, errors),
    field({ id: "rc-steps", label: "Method", type: "textarea", rows: 6, value: st.steps, required: true, errKey: "steps", hint: "One step per line." }, errors),
    field({ id: "rc-tags", label: "Tags (optional)", value: st.tags, hint: "Separate with commas, like quick, vegetarian." }, errors),
    field({ id: "rc-notes", label: "Notes (optional)", type: "textarea", rows: 2, value: st.notes, errKey: "notes" }, errors),
    photoField(st, { id: "rc-photo", label: "Photo (optional)", hint: "Kept on this device only." }),
    h("div", { class: "actions" }, h("button", { class: "btn", type: "submit" }, "Save recipe"), h("a", { class: "btn ghost", href: ex ? "#/kitchen/" + ex.id : "#/kitchen" }, "Cancel")));
    put(box, h("p", { class: "crumb" }, h("a", { href: "#/kitchen" }, "Recipes")), h("h1", { tabindex: "-1" }, ex ? "Edit recipe" : "New recipe"), form);
  }
  paint(); return box;
}

// ---- food diary ---------------------------------------------------------------------------------------------------
export function viewDiary() {
  const d = ctx.data; const t = today(); if (!isIso(diaryDate)) diaryDate = t; const date = diaryDate; const meals = mealsOn(d, date);
  const go = (x) => { diaryDate = x; ctx.refresh(); };
  const nav = h("div", { class: "monthnav" }, h("button", { class: "iconbtn", type: "button", "aria-label": "Previous day", onclick: () => go(addDays(date, -1)) }, icon("left")), h("h2", { id: "dd-h", "aria-live": "polite" }, date === t ? "Today" : fmtDate(date, true)),
    h("button", { class: "iconbtn", type: "button", "aria-label": "Next day", onclick: () => go(addDays(date, 1)) }, icon("right")), date !== t ? h("button", { class: "btn ghost small", type: "button", onclick: () => go(t) }, "Back to today") : null);
  const box = h("div", {}); let errors = {}; const st = { what: "", type: "lunch", time: "", feeling: "", notes: "", img: "" };
  function paint() {
    const form = h("form", { class: "qform", novalidate: true, onsubmit: (e) => {
      e.preventDefault(); for (const k of ["what", "type", "time", "feeling", "notes"]) st[k] = val(form, "ml-" + k);
      const r = validateMeal({ ...st, date }); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; }
      const a = addMeal(ctx.data, r.value); if (!a.ok) { errors = { what: a.error }; paint(); return; }
      ctx.commit(a.value); ctx.say("Added to your diary."); ctx.refresh(); } },
    errorSummary(errors, box), field({ id: "ml-what", label: "What did you have?", value: st.what, required: true, errKey: "what" }, errors),
    h("div", { class: "row" }, field({ id: "ml-type", label: "Meal", type: "select", value: st.type, options: Object.entries(MEAL_TYPES), errKey: "type" }, errors), field({ id: "ml-time", label: "Time (optional)", type: "time", value: st.time, errKey: "time" }, errors)),
    field({ id: "ml-feeling", label: "How did it leave you feeling? (optional)", type: "select", value: st.feeling, options: [["", "Skip"], ...Object.entries(FEELINGS)] }, errors),
    field({ id: "ml-notes", label: "Notes (optional)", value: st.notes, errKey: "notes" }, errors),
    photoField(st, { id: "ml-photo", label: "Photo (optional)", hint: "Kept on this device only." }), h("button", { class: "btn", type: "submit" }, icon("plus"), "Add to diary"));
    put(box, form);
  }
  paint();
  const recent = diaryDays(d).filter((x) => x !== date).slice(0, 6);
  return h("div", { class: "view kitchen" }, head("food diary", "A gentle record of what you ate and how it felt. No counting, no targets.", "diary"), nav,
    meals.length ? h("ul", { class: "wall meals" }, ...meals.map((m, i) => h("li", {}, polaroid({ img: m.img, caption: m.what, sub: [MEAL_TYPES[m.type], m.time, m.feeling && FEELINGS[m.feeling]].filter(Boolean).join(" · "), alt: m.what, i }), m.notes && h("p", { class: "muted small" }, m.notes),
      h("button", { class: "iconbtn wall-x", type: "button", "aria-label": "Delete entry: " + m.what, onclick: () => { ctx.commit(removeMeal(ctx.data, m.id)); ctx.say("Entry deleted."); ctx.refresh(); } }, icon("x"))))) : h("p", { class: "muted" }, "Nothing logged for this day."),
    h("section", { class: "card", "aria-labelledby": "ad-h" }, h("h2", { id: "ad-h" }, "Add to ", date === t ? "today" : fmtDate(date)), box),
    recent.length ? h("section", { "aria-labelledby": "rd-h" }, h("h2", { id: "rd-h", class: "sect" }, "Other days"), h("ul", { class: "pillrow" }, ...recent.map((x) => h("li", {}, h("button", { class: "pill", type: "button", onclick: () => go(x) }, fmtDate(x)))))) : null);
}

// ---- quick meals: a browsable library, 30 minutes to an hour ----------------------------------------------------------
const artFor = (i) => art(i * 7 + 3, i);
const picFor = (r) => PHOTOS[r.id]?.file ?? artFor(QUICK.indexOf(r));
// a photo shipped with the app, turned into a data URL so it can be kept in your own recipe box
function toDataUrl(src) { return new Promise((res) => { if (src.startsWith("data:")) return res(src); const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0); res(c.toDataURL("image/jpeg", 0.82)); }; im.onerror = () => res(art(3, 0)); im.src = src; }); }
const creditText = (r) => { const p = PHOTOS[r.id]; return p ? `Photo: ${p.author}, ${p.license}, via Wikimedia Commons` : ""; };
const dietLabel = (r) => (r.diet ? DIETS[r.diet] : "");
export function viewQuick() {
  const list = h("div", { "aria-live": "polite" });
  function paintList() {
    const words = qq.toLowerCase().split(/\s+/).filter(Boolean);
    const found = QUICK.filter((r) => r.time <= qTime && (!qMeal || r.meal === qMeal) && fitsDiet(r, qDiet) && words.every((w) => `${r.title} ${r.tags.join(" ")} ${r.ingredients.join(" ")}`.toLowerCase().includes(w))).sort((a, b) => a.time - b.time || a.title.localeCompare(b.title));
    put(list, h("p", { class: "muted", role: "status" }, plural(found.length, "recipe") + " found"),
      found.length ? h("ul", { class: "wall" }, ...found.map((r) => h("li", {}, polaroid({ src: picFor(r), caption: r.title, sub: [r.time + " min", dietLabel(r)].filter(Boolean).join(" · "), alt: "", href: "#/kitchen/quick/" + r.id, label: "Open recipe: " + r.title, i: QUICK.indexOf(r) })))) : h("p", { class: "muted" }, "Nothing matches. Try a longer time, or clear a filter."));
  }
  const pills = (label, items, get, set, toggle) => { const ul = h("ul", { class: "pillrow", "aria-label": label }); const sync = () => ul.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(String(get()) === x.dataset.v)));
    put(ul, ...items.map(([v, l]) => h("li", {}, h("button", { class: "pill", type: "button", "data-v": String(v), onclick: () => { set(toggle && get() === v ? "" : v); sync(); paintList(); } }, l)))); sync(); return ul; };
  const form = h("form", { class: "searchform", role: "search", onsubmit: (e) => e.preventDefault() },
    h("label", { for: "qq" }, "Search quick meals"), h("p", { class: "hint", id: "qq-hint" }, "Every recipe here is ready in 30 to 60 minutes. Try an ingredient, like chickpeas."),
    h("input", { id: "qq", type: "search", value: qq, autocomplete: "off", "aria-describedby": "qq-hint", oninput: (e) => { qq = e.target.value; paintList(); } }),
    h("p", { class: "sect2" }, "Ready in"), pills("Time", [[30, "30 minutes"], [45, "Up to 45"], [60, "Up to an hour"]], () => qTime, (v) => (qTime = v), false),
    h("p", { class: "sect2" }, "Meal"), pills("Meal", Object.entries(MEALS), () => qMeal, (v) => (qMeal = v), true),
    h("p", { class: "sect2" }, "Eating"), pills("Diet", Object.entries(DIETS), () => qDiet, (v) => (qDiet = v), true));
  paintList();
  return h("div", { class: "view kitchen" }, head("fast", "Short on time? Find something good in under an hour and save it to your own box.", "quick", "Good food,"), form, list, h("p", { class: "muted small" }, "Check ingredient labels for allergens. Diet labels are a guide, not a guarantee."));
}
export function viewQuickRecipe(id) {
  const r = QUICK.find((x) => x.id === id);
  if (!r) return h("div", { class: "view" }, h("h1", { tabindex: "-1" }, "That recipe is not here"), h("a", { href: "#/kitchen/quick" }, "Back to quick meals"));
  let serves = r.serves; const ing = h("ul", { class: "ings" }); const sv = h("span", {}, String(serves));
  const paint = () => { put(ing, ...r.ingredients.map((x) => h("li", {}, scaleIngredient(x, serves / r.serves)))); sv.textContent = String(serves); }; paint();
  const mine = ctx.data.recipes.find((x) => x.title === r.title);
  const save = h("button", { class: "btn", type: "button", onclick: async (e) => {
    const iid = makeId(); await putImage(iid, await toDataUrl(picFor(r)));
    const v = validateRecipe({ title: r.title, serves: r.serves, time: r.time, ingredients: r.ingredients.join("\n"), steps: r.steps.join("\n"), tags: ["quick", r.meal, r.diet, ...r.tags].filter(Boolean).join(","), notes: [r.tip, creditText(r)].filter(Boolean).join(" ").slice(0, 590), img: iid });
    const s = saveRecipe(ctx.data, v.value); sparkle(e.currentTarget); ctx.commit(s.value); ctx.say("Saved to your recipes."); ctx.go("#/kitchen/" + s.id); } }, icon("plus"), "Save to my recipes");
  return h("div", { class: "view recipe" }, h("p", { class: "crumb" }, h("a", { href: "#/kitchen/quick" }, "Quick meals")), h("h1", { tabindex: "-1" }, r.title),
    h("div", { class: "recipe-top" }, polaroid({ src: picFor(r), caption: r.title, alt: r.title, i: 3 }), h("div", {}, h("p", { class: "muted" }, [r.time + " minutes", "serves " + r.serves, MEALS[r.meal], dietLabel(r), ...r.tags].filter(Boolean).join(" · ")),
      h("div", { class: "actions" }, mine ? h("a", { class: "btn ghost", href: "#/kitchen/" + mine.id }, "In your recipes") : save, shareButton({ title: r.title, sub: `${r.time} minutes · serves ${r.serves}`, img: picFor(r) }, "Share card")))),
    h("section", { class: "card", "aria-labelledby": "ing-h" }, h("div", { class: "card-head" }, h("h2", { id: "ing-h" }, "Ingredients"),
      h("div", { class: "stepper", role: "group", "aria-label": "Servings" }, h("button", { class: "iconbtn", type: "button", "aria-label": "Fewer servings", onclick: () => { serves = Math.max(1, serves - 1); paint(); ctx.say(`${serves} servings`); } }, "−"), h("span", {}, "Serves ", sv), h("button", { class: "iconbtn", type: "button", "aria-label": "More servings", onclick: () => { serves = Math.min(100, serves + 1); paint(); ctx.say(`${serves} servings`); } }, "+"))), ing),
    h("section", { class: "card", "aria-labelledby": "st-h" }, h("h2", { id: "st-h" }, "Method"), h("ol", { class: "steps" }, ...r.steps.map((x) => h("li", {}, x)))), h("section", { class: "card" }, h("h2", {}, "Tip"), h("p", {}, r.tip)),
    h("p", { class: "muted small" }, "Check ingredient labels for allergens."), PHOTOS[r.id] ? h("p", { class: "muted small" }, "Photo by ", PHOTOS[r.id].author, ", ", PHOTOS[r.id].license, ", via ", h("a", { href: PHOTOS[r.id].page, target: "_blank", rel: "noopener noreferrer" }, "Wikimedia Commons", h("span", { class: "sr" }, " (opens in a new tab)")), ". ", h("a", { href: "#/credits" }, "All photo credits")) : null);
}

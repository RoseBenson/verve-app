// Ideas: sticky notes you can turn into posts, a spark generator, and a polaroid inspiration wall.
import { ctx } from "./ctx.js";
import { validateIdea, addIdea, promoteIdea, removeIdea, validateInspo, makeId, PLATFORMS, promptAt, today } from "./core.js";
import { h, icon, put, field, errorSummary, eyebrow, val, polaroid, photoField } from "./ui.js";
import { sparkle } from "./motion.js";
import { getImage } from "./images.js";

let shift = 0;

function ideaForm() {
  const box = h("div", {}); let errors = {}; let st = { title: "", note: "", tag: "" };
  function paint() {
    const form = h("form", { class: "qform", novalidate: true, onsubmit: (e) => {
      e.preventDefault(); st = { title: val(form, "idea-title"), note: val(form, "idea-note"), tag: val(form, "idea-tag") };
      const r = validateIdea(st); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; }
      const a = addIdea(ctx.data, r.value); if (!a.ok) { errors = { title: a.error }; paint(); return; }
      ctx.commit(a.value); ctx.say("Idea added."); ctx.refresh(); document.getElementById("idea-title")?.focus(); } },
    errorSummary(errors, box), field({ id: "idea-title", label: "The idea, in a few words", value: st.title, required: true, errKey: "title" }, errors),
    h("div", { class: "row" }, field({ id: "idea-note", label: "A note (optional)", value: st.note, errKey: "note" }, errors), field({ id: "idea-tag", label: "Tag (optional)", value: st.tag, errKey: "tag" }, errors)),
    h("button", { class: "btn", type: "submit" }, icon("plus"), "Pin it up"));
    put(box, form);
  }
  paint(); return box;
}

function note(i, n) {
  const post = i.promoted && ctx.data.posts.find((p) => p.id === i.promoted);
  return h("li", { class: "sticky c" + (i.colour % 6), style: `--tilt:${[-1.6, 1.2, -0.7, 1.8, -1.2, 0.8][n % 6]}deg` },
    h("h3", {}, i.title), i.note && h("p", {}, i.note), i.audio ? (() => { const a = h("audio", { controls: true, "aria-label": "Voice note for: " + i.title }); getImage(i.audio).then((u) => { if (u) a.src = u; }); return a; })() : null, i.tag && h("p", { class: "tag" }, "#" + i.tag),
    h("div", { class: "sticky-actions" },
      post ? h("a", { class: "btn ghost small", href: "#/plan/" + post.id }, "See the post") : h("button", { class: "btn ghost small", type: "button", "aria-label": "Turn into a post: " + i.title, onclick: (e) => { sparkle(e.currentTarget); const r = promoteIdea(ctx.data, i.id); if (r.ok) { ctx.commit(r.value); ctx.say("Added to the planner as a post."); ctx.refresh(); } } }, "Make it a post"),
      h("button", { class: "iconbtn", type: "button", "aria-label": "Remove idea: " + i.title, onclick: () => { ctx.commit(removeIdea(ctx.data, i.id)); ctx.say("Idea removed."); ctx.refresh(); } }, icon("trash"))));
}

function inspoForm() {
  const box = h("div", {}); let errors = {}; const st = { caption: "", tag: "", img: "" };
  function paint() {
    const form = h("form", { class: "qform", novalidate: true, onsubmit: (e) => {
      e.preventDefault(); st.caption = val(form, "ins-caption"); st.tag = val(form, "ins-tag");
      const r = validateInspo(st); if (!r.ok) { errors = r.errors; paint(); document.getElementById("err-summary")?.focus(); return; }
      ctx.commit({ ...ctx.data, inspo: [...ctx.data.inspo, { id: makeId(), ...r.value }] }); ctx.say("Added to the wall."); ctx.refresh(); } },
    errorSummary(errors, box), photoField(st, { id: "ins-photo", label: "A picture that inspires you", hint: "Stays on this device." }), errors.img ? h("p", { class: "err", id: "ins-err" }, errors.img) : null,
    h("div", { class: "row" }, field({ id: "ins-caption", label: "Caption (optional)", value: st.caption, errKey: "caption" }, errors), field({ id: "ins-tag", label: "Tag (optional)", value: st.tag, errKey: "tag" }, errors)),
    h("button", { class: "btn", type: "submit" }, icon("camera"), "Pin to the wall"));
    put(box, form);
  }
  paint(); return box;
}

export function viewIdeas() {
  const d = ctx.data; const base = Math.floor(Date.parse(today() + "T00:00:00Z") / 864e5) + 7;
  const spark = h("section", { class: "card spark", "aria-labelledby": "ig-h" }, h("div", { class: "card-head" }, h("h2", { id: "ig-h" }, "Need a spark?"), h("button", { class: "btn ghost small", type: "button", onclick: () => { shift++; const el = document.getElementById("gen-text"); el.textContent = promptAt(base + shift * 7); sparkle(el); } }, icon("shuffle"), "Another")),
    h("p", { class: "spark-t", id: "gen-text", "aria-live": "polite" }, promptAt(base + shift * 7)),
    h("button", { class: "btn small", type: "button", onclick: () => { const a = addIdea(ctx.data, { title: document.getElementById("gen-text").textContent.slice(0, 120), note: "", tag: "prompt" }); if (a.ok) { ctx.commit(a.value); ctx.say("Saved as an idea."); ctx.refresh(); } } }, icon("plus"), "Save as an idea"));
  const notes = d.ideas;
  return h("div", { class: "view ideas" }, h("section", { class: "hero slim" }, eyebrow("Ideas"), h("h1", { tabindex: "-1" }, "Ideas & ", h("em", {}, "inspiration")), h("p", { class: "lede" }, "Catch a thought before it floats away, then give it a day in the planner.")),
    h("div", { class: "grid" }, h("section", { class: "card", "aria-labelledby": "ia-h" }, h("h2", { id: "ia-h" }, "Pin a new idea"), ideaForm()), spark),
    h("section", { "aria-labelledby": "bd-h" }, h("h2", { id: "bd-h", class: "sect" }, "The board", h("span", { class: "count" }, " " + notes.length)), notes.length ? h("ul", { class: "board" }, ...notes.map(note)) : h("p", { class: "muted" }, "No ideas pinned yet.")),
    h("section", { "aria-labelledby": "wl-h" }, h("h2", { id: "wl-h", class: "sect" }, "Inspiration wall", h("span", { class: "count" }, " " + d.inspo.length)),
      h("details", { class: "addbox" }, h("summary", {}, "Add a picture"), inspoForm()),
      d.inspo.length ? h("ul", { class: "wall" }, ...d.inspo.map((x, i) => h("li", {}, polaroid({ img: x.img, caption: x.caption, sub: x.tag && "#" + x.tag, alt: x.caption || "Inspiration photo", i }),
        h("button", { class: "iconbtn wall-x", type: "button", "aria-label": "Remove from the wall: " + (x.caption || "picture"), onclick: () => { ctx.commit({ ...ctx.data, inspo: ctx.data.inspo.filter((y) => y.id !== x.id) }); ctx.say("Removed from the wall."); ctx.refresh(); } }, icon("x"))))) : h("p", { class: "muted" }, "Your wall is empty. Pin something that makes you want to create.")));
}

// Small DOM helpers and shared components. Text only, never HTML, so nothing typed can run as code.
import { makeId } from "./core.js";
import { getImage, putImage, fileToDataUrl } from "./images.js";

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag); const late = {};
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === false || v == null) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "style") el.style.cssText = v; // set through the style object: the page's CSP forbids style attributes
    else if (k === "value" || k === "checked" || k === "selected") late[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  for (const [k, v] of Object.entries(late)) el[k] = v;
  return el;
}
const NS = "http://www.w3.org/2000/svg";
export function svg(tag, attrs, ...kids) { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs ?? {})) el.setAttribute(k, v); el.append(...kids.flat().map((k) => (k.nodeType ? k : document.createTextNode(String(k))))); return el; }
const ICONS = {
  "#/": "M10 7a3 3 0 100 6 3 3 0 000-6zM10 3v1.8M10 15.2V17M3 10h1.8M15.2 10H17M5 5l1.3 1.3M13.7 13.7L15 15M15 5l-1.3 1.3M6.3 13.7L5 15",
  "#/plan": "M4 5.5h12V16H4V5.5zM4 9h12M7.5 3.5v3M12.5 3.5v3",
  "#/ideas": "M10 3a4.7 4.7 0 00-2.8 8.5V14h5.6v-2.5A4.7 4.7 0 0010 3zM8 16.5h4",
  "#/style": "M10 6.3a1.8 1.8 0 10-1.8-1.8M10 6.3v1.4l-6.3 4.5a1 1 0 00.6 1.8h11.4a1 1 0 00.6-1.8L10 7.7",
  "#/deals": "M3.5 6.5h13V16h-13V6.5zM7.5 6.5V4.5h5v2M3.5 10.5h13",
  "#/studio": "M4 16V8.5L10 4l6 4.5V16H4zM8 16v-4.5h4V16",
  lock: "M5.5 9V7a4.5 4.5 0 119 0v2M4.5 9h11v7.5h-11V9z", recap: "M4 16V9M8 16V5M12 16v-5M16 16V7",
  "#/kitchen": "M6 3v5a2 2 0 002 2v7M4 3v5a2 2 0 002 2M8 3v5M14.5 3c-1.7 1.4-2.2 3.6-2.2 6h2.2v8",
  bubbles: "M7 13a3 3 0 100-6 3 3 0 000 6zM14 9a2 2 0 100-4 2 2 0 000 4zM13.5 16a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  plus: "M10 4v12M4 10h12", check: "M5 10.5l3.2 3.2L15 6.5", x: "M5.5 5.5l9 9M14.5 5.5l-9 9", heart: "M10 16s-6-3.6-6-8a3.2 3.2 0 016-1.6A3.2 3.2 0 0116 8c0 4.4-6 8-6 8z",
  camera: "M3.5 6.5h3l1-2h5l1 2h3v9h-13v-9zM10 13.5a2.6 2.6 0 100-5.2 2.6 2.6 0 000 5.2z", search: "M9 15a6 6 0 100-12 6 6 0 000 12zM13.5 13.5L17 17",
  shuffle: "M3 6h3l7 8h4M3 14h3l1.5-1.7M11.5 7.7L13 6h4M15 4l2 2-2 2M15 12l2 2-2 2", trash: "M4.5 6h11M8 6V4h4v2M6 6l.7 10h6.6L14 6", bell: "M5.5 14V9a4.5 4.5 0 119 0v5l1.5 1.5H4L5.5 14zM8.5 17.5h3",
  left: "M12 5l-5 5 5 5", right: "M8 5l5 5-5 5", pencil: "M4 16l.8-3.4L13.5 4a1.5 1.5 0 012.1 2.1l-8.7 8.6L4 16z", copy: "M7 7h9v9H7V7zM4 13V4h9", download: "M10 3v9M6.5 8.5L10 12l3.5-3.5M4 16h12", link: "M8 12l4-4M9 5.5l1-1a3 3 0 014.2 4.2l-1 1M11 14.5l-1 1a3 3 0 01-4.2-4.2l1-1",
  star: "M10 3l2.1 4.4 4.9.6-3.6 3.3.9 4.8L10 13.7 5.7 16.1l.9-4.8L3 8l4.9-.6L10 3z", spark: "M10 3l1.4 4.6L16 9l-4.6 1.4L10 15l-1.4-4.6L4 9l4.6-1.4L10 3z", clock: "M10 17a7 7 0 100-14 7 7 0 000 14zM10 6.5V10l2.5 1.5",
};
export const icon = (key) => svg("svg", { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" }, svg("path", { d: ICONS[key] ?? ICONS.spark }));
export const put = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));
export const plural = (n, w, ws) => `${n} ${n === 1 ? w : ws ?? w + "s"}`;
export const fmtDate = (iso, long = false) => { if (!iso) return ""; const d = new Date(iso + "T00:00:00"); const y = d.getFullYear() !== new Date().getFullYear(); return d.toLocaleDateString("en-GB", { weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short", ...(y ? { year: "numeric" } : {}) }); };
export const download = (name, text, type) => { const url = URL.createObjectURL(new Blob([text], { type })); const a = h("a", { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "verve";
export const val = (root, id) => root.querySelector("#" + CSS.escape(id))?.value ?? "";
export const eyebrow = (t) => h("p", { class: "eyebrow" }, t);
export const heading = (t) => h("h1", { tabindex: "-1" }, t);
export const notice = (kind, ...kids) => h("div", { class: "notice " + kind, role: kind === "bad" ? "alert" : false }, ...kids);

// a labelled form control with its hint and error wired up for screen readers
export function field(o, errors = {}) {
  const err = errors[o.errKey ?? o.id];
  const desc = [o.hint ? o.id + "-hint" : "", err ? o.id + "-err" : ""].filter(Boolean).join(" ") || false;
  const common = { id: o.id, name: o.id, "aria-describedby": desc, "aria-invalid": err ? "true" : false, "aria-required": o.required ? "true" : false, autocomplete: o.autocomplete ?? "off", list: o.list };
  let ctl;
  if (o.type === "textarea") ctl = h("textarea", { ...common, rows: o.rows ?? 3, value: o.value ?? "" });
  else if (o.type === "select") { ctl = h("select", common, ...o.options.map(([v, l]) => h("option", { value: v }, l))); ctl.value = o.value ?? ""; }
  else ctl = h("input", { ...common, type: o.type ?? "text", min: o.min, max: o.max, step: o.step, inputmode: o.inputmode, value: o.value ?? "" });
  return h("div", { class: "field" }, h("label", { for: o.id }, o.label, o.required ? h("span", { class: "sr" }, " (required)") : ""), o.hint && h("p", { class: "hint", id: o.id + "-hint" }, o.hint), ctl, err && h("p", { class: "err", id: o.id + "-err" }, err));
}
export const errorSummary = (errors, root) => Object.keys(errors).length > 0 ? h("div", { class: "notice bad", role: "alert", tabindex: "-1", id: "err-summary" }, h("p", {}, h("strong", {}, `Please fix ${plural(Object.keys(errors).length, "thing")}:`)),
  h("ul", {}, ...Object.entries(errors).map(([k, m]) => h("li", {}, h("a", { href: "#", onclick: (e) => { e.preventDefault(); (root ?? document).querySelector("#" + CSS.escape(k))?.focus(); } }, m))))) : null;
export const chip = (checked, name, value, label, extra = {}) => h("label", { class: "chipbtn" }, h("input", { type: extra.radio ? "radio" : "checkbox", class: "sr", name, value, checked }), h("span", {}, label));

// ---- polaroids: the signature --------------------------------------------------------------------------------
export const tiltFor = (i) => [-2.4, 1.6, -1.1, 2.6, -0.4, 1.1, -1.9, 0.6][((i % 8) + 8) % 8];
export function polaroid(o) {
  const i = o.i ?? 0; const outer = h(o.href ? "a" : "div", { class: "polaroid" + (o.small ? " small" : "") + (o.tape === false ? "" : " taped") + (o.dim ? " dim" : ""), href: o.href, style: `--tilt:${tiltFor(i)}deg;--tape:${i % 5};--i:${i}`, "aria-label": o.href ? o.label || o.caption || "Open" : false });
  const ph = h("div", { class: "ph" }); const letter = h("span", { class: "ph-letter", "aria-hidden": "true" }, (o.caption || o.alt || "").trim().charAt(0).toUpperCase());
  const img = h("img", { alt: o.alt ?? "", decoding: "async" });
  ph.append(letter, img);
  if (o.src) { img.src = o.src; ph.classList.add("loaded"); } else if (o.img) getImage(o.img).then((u) => { if (u) { img.src = u; ph.classList.add("loaded"); } });
  outer.append(h("figure", {}, ph, h("figcaption", {}, o.caption ? h("span", { class: "cap" }, o.caption) : null, o.sub ? h("span", { class: "sub" }, o.sub) : null)));
  return outer;
}
// choose a photo: it is shrunk and stored on this device. `state[key]` always holds the current photo id.
export function photoField(state, { id, label = "Photo", hint, key = "img" }) {
  const wrap = h("div", { class: "field photofield" }); let busy = false, err = "";
  function paint() {
    put(wrap, h("label", { for: id }, label), hint && h("p", { class: "hint", id: id + "-hint" }, hint),
      h("div", { class: "pf" }, state[key] ? polaroid({ img: state[key], caption: "", small: true, alt: "Your chosen photo" }) : h("div", { class: "pf-empty", "aria-hidden": "true" }, icon("camera")),
        h("div", { class: "pf-actions" }, h("input", { id, type: "file", accept: "image/*", "aria-describedby": [hint ? id + "-hint" : "", err ? id + "-err" : ""].filter(Boolean).join(" ") || false, "aria-invalid": err ? "true" : false, onchange: handle }),
          state[key] ? h("button", { class: "btn ghost small", type: "button", onclick: () => { state[key] = ""; paint(); wrap.querySelector("#" + CSS.escape(id))?.focus(); } }, "Remove photo") : null)),
      busy ? h("p", { class: "hint", role: "status" }, "Preparing your photo…") : null, err ? h("p", { class: "err", id: id + "-err", role: "alert" }, err) : null);
  }
  async function handle(e) {
    const f = e.target.files[0]; if (!f) return; busy = true; err = ""; paint();
    try { const url = await fileToDataUrl(f); const iid = makeId(); await putImage(iid, url); state[key] = iid; } catch (x) { err = x.message; }
    busy = false; paint(); wrap.querySelector("#" + CSS.escape(id))?.focus();
  }
  paint(); return wrap;
}

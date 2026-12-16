// Moodboards: pin pictures, colours and notes onto a board. Drag with a pointer, or use the arrow keys; export as an image.
import { ctx } from "./ctx.js";
import * as S from "./studio-core.js";
import { COLOURS } from "./style-engine.js";
import { getImage, putImage, fileToDataUrl } from "./images.js";
import { makeId } from "./core.js";
import { h, icon, put, plural, eyebrow, slug, polaroid } from "./ui.js";

const crumb = () => h("p", { class: "crumb" }, h("a", { href: "#/studio" }, "Studio"), " / ", h("a", { href: "#/studio/boards" }, "Moodboards"));

export function viewBoards() {
  const d = ctx.data; let msg = ""; const box = h("div", { class: "view studio" });
  const form = h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); const name = form.querySelector("#bd-name").value; const r = S.saveRecord(ctx.data, "boards", { name }); if (!r.ok) { msg = r.errors.name; paint(); return; } ctx.commit(r.value); ctx.say("Moodboard created."); ctx.go("#/studio/boards/" + r.id); } },
    h("div", { class: "field" }, h("label", { for: "bd-name" }, "Name your new board"), h("input", { id: "bd-name", name: "bd-name", autocomplete: "off", maxlength: "80", "aria-describedby": "bd-err" })), h("p", { class: "err", id: "bd-err" }), h("button", { class: "btn", type: "submit" }, icon("plus"), "Start a board"));
  function paint() {
    form.querySelector("#bd-err").textContent = msg;
    put(box, crumb(), h("section", { class: "hero slim" }, eyebrow("Studio"), h("h1", { tabindex: "-1" }, "Mood", h("em", {}, "boards")), h("p", { class: "lede" }, "Collect pictures, colours and notes for a shoot, a client or a season. Save the board as an image to share.")), form,
      d.boards.length ? h("ul", { class: "cards" }, ...d.boards.map((b) => h("li", { class: "card" }, h("h2", {}, h("a", { href: "#/studio/boards/" + b.id }, b.name)), h("p", { class: "muted small" }, plural(b.tiles.length, "piece")), h("div", { class: "swatchrow", "aria-hidden": "true" }, ...b.tiles.filter((t) => t.t === "colour").slice(0, 6).map((t) => h("span", { class: "swatch", style: `background:${COLOURS[t.colour] ?? t.colour}` }))), h("a", { class: "btn small", href: "#/studio/boards/" + b.id }, "Open")))) : h("p", { class: "muted" }, "No boards yet."));
  }
  paint(); return box;
}

function tileEl(b, t, onChange) {
  const label = t.t === "note" ? `note: ${t.text}` : t.t === "colour" ? `colour ${t.colour}` : "picture";
  const el = h("div", { class: "btile bt-" + t.t, tabindex: "0", role: "group", "aria-roledescription": "movable piece", "aria-label": `${label}. Arrow keys move it, plus and minus resize it, Delete removes it.`, "data-id": t.id, style: `left:${t.x}%;top:${t.y}%;width:${t.w}%` });
  if (t.t === "img") { const im = h("img", { alt: "", draggable: "false" }); getImage(t.img).then((u) => { if (u) im.src = u; }); el.append(im); }
  else if (t.t === "colour") { el.style.background = COLOURS[t.colour] ?? t.colour; el.append(h("span", { class: "btile-l" }, t.colour)); } else el.append(h("p", {}, t.text));
  const place = (x, y, w) => { el.style.left = x + "%"; el.style.top = y + "%"; el.style.width = w + "%"; };
  let cur = { x: t.x, y: t.y, w: t.w };
  const save = () => { ctx.commit(S.moveTile(ctx.data, b.id, t.id, cur)); const nt = ctx.data.boards.find((x) => x.id === b.id).tiles.find((x) => x.id === t.id); if (nt) { cur = { x: nt.x, y: nt.y, w: nt.w }; place(nt.x, nt.y, nt.w); } };
  el.addEventListener("keydown", (e) => {
    const big = e.shiftKey ? 8 : 2; let hit = true;
    if (e.key === "ArrowLeft") cur.x -= big; else if (e.key === "ArrowRight") cur.x += big; else if (e.key === "ArrowUp") cur.y -= big; else if (e.key === "ArrowDown") cur.y += big;
    else if (e.key === "+" || e.key === "=") cur.w += big; else if (e.key === "-" || e.key === "_") cur.w -= big;
    else if (e.key === "Delete" || e.key === "Backspace") { ctx.commit(S.removeTile(ctx.data, b.id, t.id)); ctx.say("Piece removed."); onChange(); return; } else hit = false;
    if (hit) { e.preventDefault(); save(); }
  });
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return; const area = el.parentElement.getBoundingClientRect(); const sx = e.clientX, sy = e.clientY, ox = cur.x, oy = cur.y; el.setPointerCapture(e.pointerId); el.classList.add("drag"); ctx.commit(S.raiseTile(ctx.data, b.id, t.id)); el.parentElement.append(el);
    const move = (m) => { cur.x = ox + ((m.clientX - sx) / area.width) * 100; cur.y = oy + ((m.clientY - sy) / area.height) * 100; place(Math.max(0, cur.x), Math.max(0, cur.y), cur.w); };
    const up = () => { el.releasePointerCapture?.(e.pointerId); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.classList.remove("drag"); save(); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  });
  return el;
}

async function exportBoard(board, status) {
  const W = 1200, H = 1500; const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.fillStyle = "#fbfaf7"; g.fillRect(0, 0, W, H);
  for (const t of board.tiles) {
    const x = (t.x / 100) * W, y = (t.y / 100) * H, w = (t.w / 100) * W;
    if (t.t === "img") { const u = await getImage(t.img); if (!u) continue; const im = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; }); if (!im) continue; const hh = (w * im.height) / im.width; g.save(); g.shadowColor = "rgba(40,30,70,.25)"; g.shadowBlur = 18; g.shadowOffsetY = 8; g.fillStyle = "#fff"; g.fillRect(x - 8, y - 8, w + 16, hh + 16); g.restore(); g.drawImage(im, x, y, w, hh); }
    else if (t.t === "colour") { g.fillStyle = COLOURS[t.colour] ?? t.colour; g.fillRect(x, y, w, w); g.strokeStyle = "rgba(0,0,0,.12)"; g.strokeRect(x, y, w, w); }
    else { g.font = "italic 400 30px 'Iowan Old Style', Georgia, serif"; const words = t.text.split(/\s+/); const lines = []; let line = ""; for (const wd of words) { const tt = line ? line + " " + wd : wd; if (g.measureText(tt).width > w - 36 && line) { lines.push(line); line = wd; } else line = tt; } lines.push(line); g.fillStyle = "#fff0a0"; g.fillRect(x, y, w, lines.length * 40 + 36); g.fillStyle = "#221e2b"; lines.forEach((l, i) => g.fillText(l, x + 18, y + 48 + i * 40)); }
  }
  g.fillStyle = "#57516a"; g.font = "400 24px 'Avenir Next', 'Segoe UI', sans-serif"; g.textAlign = "left"; g.fillText(board.name, 40, H - 40);
  c.toBlob((b) => { if (!b) { status.textContent = "Could not make the image."; return; } const url = URL.createObjectURL(b); const a = h("a", { href: url, download: `verve-${slug(board.name)}.png` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); status.textContent = "Saved to your downloads."; }, "image/png");
}

export function viewBoard(id) {
  const first = ctx.data.boards.find((x) => x.id === id); if (!first) return h("div", { class: "view" }, h("h1", { tabindex: "-1" }, "That board is not here"), h("a", { href: "#/studio/boards" }, "Back to moodboards"));
  const box = h("div", { class: "view studio boardview" }); const status = h("p", { class: "small muted", role: "status" }); let err = "";
  const cur = () => ctx.data.boards.find((x) => x.id === id);
  function add(tile) { const r = S.addTile(ctx.data, id, tile); if (!r.ok) { err = r.error; paint(); return; } err = ""; ctx.commit(r.value); ctx.say("Added to the board."); paint(); box.querySelector(`[data-id="${r.id}"]`)?.focus(); }
  function paint() {
    const b = cur();
    const area = h("div", { class: "board-area", role: "group", "aria-label": `Moodboard: ${b.name}` }); area.append(...b.tiles.map((t) => tileEl(b, t, paint)));
    const note = h("form", { class: "qform", novalidate: true, onsubmit: (e) => { e.preventDefault(); add({ t: "note", text: note.querySelector("#bt-note").value }); } }, h("div", { class: "field" }, h("label", { for: "bt-note" }, "Add a note"), h("input", { id: "bt-note", autocomplete: "off", maxlength: "200" })), h("button", { class: "btn small", type: "submit" }, icon("plus"), "Add note"));
    const colourSel = h("select", { id: "bt-col" }, ...Object.keys(COLOURS).map((c) => h("option", { value: c }, c[0].toUpperCase() + c.slice(1))));
    const colour = h("div", { class: "qform" }, h("div", { class: "field" }, h("label", { for: "bt-col" }, "Add a colour"), colourSel), h("button", { class: "btn small", type: "button", onclick: () => add({ t: "colour", colour: colourSel.value }) }, icon("plus"), "Add colour"));
    const upload = h("div", { class: "field" }, h("label", { for: "bt-file" }, "Add a picture from this device"), h("input", { id: "bt-file", type: "file", accept: "image/*", onchange: async (e) => { const f = e.target.files[0]; if (!f) return; try { const iid = makeId(); await putImage(iid, await fileToDataUrl(f)); add({ t: "img", img: iid }); } catch (x) { err = x.message; paint(); } } }));
    const pool = [...ctx.data.inspo.map((x) => ({ img: x.img, label: x.caption || "wall picture" })), ...ctx.data.closet.filter((c) => c.img).map((c) => ({ img: c.img, label: c.name }))].filter((x) => x.img).slice(0, 24);
    const pick = pool.length ? h("div", {}, h("p", { class: "hint" }, "Or pick from your inspiration wall and closet:"), h("ul", { class: "pickgrid" }, ...pool.map((p) => h("li", {}, h("button", { class: "pickbtn", type: "button", "aria-label": "Add " + p.label, onclick: () => add({ t: "img", img: p.img }) }, polaroid({ img: p.img, alt: "", small: true, tape: false })))))) : null;
    put(box, crumb(), h("h1", { tabindex: "-1" }, b.name), b.notes && h("p", { class: "lede" }, b.notes),
      h("div", { class: "actions noprint" }, h("button", { class: "btn", type: "button", onclick: () => { status.textContent = "Drawing…"; exportBoard(cur(), status); } }, icon("download"), "Save as an image"), h("button", { class: "btn ghost", type: "button", onclick: () => window.print() }, "Print"), h("a", { class: "btn ghost", href: `#/studio/boards/${id}/edit` }, icon("pencil"), "Rename or delete")), status,
      h("p", { class: "hint noprint" }, "Drag a piece to move it. With the keyboard, focus a piece, then use the arrow keys to move, plus and minus to resize, and Delete to remove."), area,
      h("details", { class: "addbox noprint", open: b.tiles.length === 0 }, h("summary", {}, "Add to the board"), note, colour, upload, pick, err ? h("p", { class: "err", role: "alert" }, err) : null),
      b.tiles.length ? h("section", { class: "noprint", "aria-labelledby": "bl-h" }, h("h2", { class: "sect2", id: "bl-h" }, "On this board"), h("ul", { class: "plain" }, ...b.tiles.map((t) => h("li", {}, t.t === "note" ? `Note: ${t.text}` : t.t === "colour" ? `Colour: ${t.colour}` : "Picture", " ", h("button", { class: "iconbtn", type: "button", "aria-label": "Remove from the board: " + (t.t === "note" ? t.text : t.t === "colour" ? t.colour : "picture"), onclick: () => { ctx.commit(S.removeTile(ctx.data, id, t.id)); ctx.say("Removed."); paint(); } }, icon("x")))))) : null);
  }
  paint(); return box;
}

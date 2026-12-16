// Share cards: a polaroid-style picture of a look, a recipe or a post, drawn on a canvas and saved as an image to post anywhere.
// Nothing is uploaded: the card is made in this browser and downloaded.
import { h, icon, put, slug } from "./ui.js";
import { getImage } from "./images.js";
import { COLOURS } from "./style-engine.js";

const W = 1080, H = 1350;
const loadImg = (url) => new Promise((res) => { if (!url) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
function wrap(g, text, x, y, maxW, lineH, maxLines) {
  const words = String(text).split(/\s+/); let line = ""; let n = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + " " + words[i] : words[i];
    if (g.measureText(test).width > maxW && line) { n++; if (n >= maxLines) { g.fillText(line.replace(/\s*\S*$/, "") + "…", x, y); return; } g.fillText(line, x, y); y += lineH; line = words[i]; } else line = test;
  }
  g.fillText(line, x, y);
}
export async function drawCard(canvas, { title, sub = "", img = "", colours = [], theme = "cream" }) {
  canvas.width = W; canvas.height = H; const g = canvas.getContext("2d");
  const bg = theme === "noir" ? "#17151c" : theme === "blush" ? "#ffe3ee" : theme === "sage" ? "#e3eddc" : "#f6f3ef"; g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[160, 140, 220, "#cdbaff"], [940, 220, 180, "#ffc7ad"], [900, 1180, 260, "#b6efd6"], [120, 1200, 160, "#b9e0ff"]]) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c + "cc"); gr.addColorStop(1, c + "00"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  g.save(); g.translate(W / 2, 700); g.rotate((-2 * Math.PI) / 180); g.shadowColor = "rgba(40,30,70,.28)"; g.shadowBlur = 50; g.shadowOffsetY = 24; g.fillStyle = "#fffdfa"; g.fillRect(-420, -560, 840, 1080); g.shadowColor = "transparent";
  const px = -380, py = -520, pw = 760, ph = 760; g.fillStyle = "#e9e2f2"; g.fillRect(px, py, pw, ph);
  const im = await loadImg(img ? await getImage(img) ?? img : "");
  if (im) { const k = Math.max(pw / im.width, ph / im.height); const sw = pw / k, sh = ph / k; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, px, py, pw, ph); }
  else if (colours.length) { const cw = pw / colours.length; colours.forEach((c, i) => { g.fillStyle = COLOURS[c] ?? c; g.fillRect(px + i * cw, py, cw + 1, ph); }); }
  else { g.fillStyle = "#cdbaff"; g.fillRect(px, py, pw, ph); g.fillStyle = "#221e2b"; g.font = "300 300px 'Iowan Old Style', Georgia, serif"; g.textAlign = "center"; g.fillText((title || "V")[0].toUpperCase(), 0, py + ph / 2 + 100); }
  g.fillStyle = "#221e2b"; g.textAlign = "center"; g.font = "italic 400 56px 'Iowan Old Style', Palatino, Georgia, serif"; wrap(g, title, 0, py + ph + 100, 700, 64, 2);
  if (sub) { g.fillStyle = "#57516a"; g.font = "400 32px 'Avenir Next', 'Segoe UI', system-ui, sans-serif"; wrap(g, sub, 0, py + ph + 220, 700, 42, 2); }
  g.restore(); g.save(); g.translate(W / 2 - 40, 150); g.rotate((-4 * Math.PI) / 180); g.fillStyle = "rgba(255,196,217,.8)"; g.fillRect(-90, -26, 180, 52); g.restore();
  g.fillStyle = theme === "noir" ? "#f3eff8" : "#221e2b"; g.textAlign = "center"; g.font = "400 26px 'Avenir Next', 'Segoe UI', system-ui, sans-serif"; try { g.letterSpacing = "10px"; } catch { /* older browsers */ } g.fillText("VERVE", W / 2, H - 70);
}
const THEMES = [["cream", "Cream"], ["blush", "Blush"], ["sage", "Sage"], ["noir", "Noir"]];
// opens a dialog with a preview and a download button. `opener` gets focus back when it closes.
export function openShare(opts, opener) {
  let theme = "cream"; const canvas = h("canvas", { class: "sharecanvas", role: "img", "aria-label": `Share card preview: ${opts.title}` });
  const status = h("p", { class: "small muted", role: "status" });
  const dlg = h("dialog", { class: "sharedlg", "aria-labelledby": "share-h" });
  const paint = async () => { status.textContent = "Drawing…"; await drawCard(canvas, { ...opts, theme }); status.textContent = ""; };
  const close = () => { dlg.close(); };
  const seg = h("div", { class: "seg", role: "group", "aria-label": "Card colour" }, ...THEMES.map(([k, l]) => h("button", { class: "segbtn", type: "button", "aria-pressed": String(k === theme), onclick: async (e) => { theme = k; for (const b of seg.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); await paint(); } }, l)));
  put(dlg, h("h2", { id: "share-h" }, "Share card"), h("p", { class: "muted" }, "A picture to post or send. It is made here and never uploaded."), seg, canvas, status,
    h("div", { class: "actions" }, h("button", { class: "btn", type: "button", onclick: () => canvas.toBlob((b) => { if (!b) { status.textContent = "Could not make the image."; return; } const url = URL.createObjectURL(b); const a = h("a", { href: url, download: `verve-${slug(opts.title)}.png` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); status.textContent = "Saved to your downloads."; }, "image/png") }, icon("download"), "Save the image"), h("button", { class: "btn ghost", type: "button", onclick: close }, "Close")));
  dlg.addEventListener("close", () => { dlg.remove(); opener?.focus(); }); dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
  document.body.append(dlg); dlg.showModal(); paint();
}
export const shareButton = (opts, label = "Make a share card") => h("button", { class: "btn ghost small", type: "button", onclick: (e) => openShare(opts, e.currentTarget) }, icon("camera"), label);

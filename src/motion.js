// Motion that adds delight without getting in the way. All decoration, hidden from screen readers, skipped for people who ask their
// device for reduced motion, and the drifting bubbles can be switched off at any time.
const KEY = "verve.motion";
export const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export function bubblesOn() { try { const v = localStorage.getItem(KEY); if (v) return v === "on"; } catch { /* default below */ } return !reduced(); }
export function setBubbles(on) { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* ignore */ } document.documentElement.dataset.bubbles = on ? "on" : "off"; }
export function initBubbles() {
  const box = document.getElementById("bubbles");
  if (box) for (let i = 0; i < 7; i++) { const s = document.createElement("span"); s.className = "bub b" + (i % 5); s.style.cssText = `--sz:${12 + (i % 4) * 7}rem;--x:${(i * 17 + 8) % 92}vw;--y:${(i * 29 + 6) % 80}vh;--d:${(-i * 3.1).toFixed(1)}s;--t:${22 + (i % 4) * 5}s`; box.append(s); }
  document.documentElement.dataset.bubbles = bubblesOn() ? "on" : "off";
}
// a pop of pastel confetti from an element, for finishing something
export function sparkle(el) {
  if (!el || reduced()) return;
  const r = el.getBoundingClientRect(); const cx = Math.min(Math.max(r.left + r.width / 2, 40), window.innerWidth - 40), cy = Math.min(Math.max(r.top + Math.min(r.height, 200) / 2, 60), window.innerHeight - 60);
  for (let i = 0; i < 26; i++) {
    const a = (Math.PI * 2 * i) / 26 + (i % 3) * 0.2, dist = 80 + ((i * 41) % 130); const s = document.createElement("span");
    s.className = "pop p" + (i % 5) + (i % 4 === 0 ? " star" : ""); s.setAttribute("aria-hidden", "true");
    s.style.cssText = `left:${cx}px;top:${cy}px;--dx:${Math.round(Math.cos(a) * dist)}px;--dy:${Math.round(Math.sin(a) * dist - 50)}px;--rot:${(i * 53) % 360}deg`;
    document.body.append(s); setTimeout(() => s.remove(), 1400);
  }
}
export function countUp(el) {
  const target = Number(el.dataset.count); if (!Number.isFinite(target) || reduced() || target < 2) { el.textContent = String(target); return; }
  const start = performance.now(), dur = 800; const tick = (t) => { const p = Math.min(1, (t - start) / dur); el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}

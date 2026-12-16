// Colour themes. The choice is kept in this browser only.
export const THEMES = { auto: "Blush (follows your device)", sage: "Sage", noir: "Noir (dark)", sunset: "Sunset" };
const KEY = "verve.theme";
export const getTheme = () => { try { const t = localStorage.getItem(KEY); return t in THEMES ? t : "auto"; } catch { return "auto"; } };
export function setTheme(t) {
  if (!(t in THEMES)) t = "auto"; try { localStorage.setItem(KEY, t); } catch { /* storage blocked: the theme lasts for this visit */ }
  if (t === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
}
export const applyTheme = () => setTheme(getTheme());

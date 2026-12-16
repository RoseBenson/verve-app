// Small generated artworks used as stand-in photos, so nothing is downloaded and nothing real is shown.
const PAL = [["#cdbaff", "#ffc7ad"], ["#b6efd6", "#b9e0ff"], ["#ffc4d9", "#fff0a0"], ["#b9e0ff", "#cdbaff"], ["#ffc7ad", "#b6efd6"], ["#fff0a0", "#ffc4d9"]];
export function art(n, kind = 0) {
  const [a, b] = PAL[n % PAL.length]; const ink = "#2a2438";
  const shapes = [
    `<circle cx="150" cy="170" r="78" fill="${b}"/><path d="M60 360V230a90 90 0 01180 0v130z" fill="${ink}" opacity=".88"/>`,
    `<rect x="52" y="70" width="196" height="196" rx="98" fill="${b}"/><circle cx="150" cy="168" r="44" fill="#fff" opacity=".85"/><path d="M0 330q150-80 300 0v70H0z" fill="${ink}" opacity=".85"/>`,
    `<path d="M40 340V190l110-110 110 110v150z" fill="${b}"/><circle cx="150" cy="200" r="52" fill="${ink}" opacity=".88"/><circle cx="150" cy="200" r="22" fill="#fff"/>`,
    `<circle cx="96" cy="120" r="46" fill="${b}"/><circle cx="196" cy="206" r="62" fill="#fff" opacity=".8"/><circle cx="110" cy="290" r="34" fill="${ink}" opacity=".85"/>`,
  ][kind % 4];
  const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 380"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="300" height="380" fill="url(#g)"/>${shapes}</svg>`;
  return "data:image/svg+xml," + encodeURIComponent(s);
}

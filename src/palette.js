// Reads the colours out of your inspiration photos, entirely on this device, using a small canvas.
import { getImage } from "./images.js";
import { paletteFrom, mergePalettes } from "./style-engine.js";

export async function samplePalette(ids, top = 6) {
  const lists = [];
  for (const id of ids) {
    const url = await getImage(id); if (!url) continue;
    try {
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement("canvas"); c.width = c.height = 24; const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(img, 0, 0, 24, 24); lists.push(paletteFrom(x.getImageData(0, 0, 24, 24).data, 4));
    } catch { /* a photo that cannot be read is skipped */ }
  }
  return mergePalettes(lists, top);
}

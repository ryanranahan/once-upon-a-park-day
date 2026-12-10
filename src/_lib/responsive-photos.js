// Gives page photos that were written as a plain <img> (resort guide galleries,
// hotel pages) a srcset, so browsers can pick a smaller file. It uses the
// "<name>-800" and "<name>-1200" copies next to the original when they exist
// (scripts/make-responsive-variants.py makes them). Photos that already have a
// srcset, or that sit inside a <picture>, are left alone.
import { existsSync } from "node:fs";

const SIZES = "(max-width: 820px) 100vw, 800px";

export function addResponsivePhotos(html) {
  // Leave <picture> blocks untouched: their <source> elements already choose a file.
  return html.replace(/<picture\b[\s\S]*?<\/picture>|<img\b[^>]*>/g, (tag) => {
    if (!tag.startsWith("<img") || /\ssrcset=/.test(tag)) return tag;
    const src = (tag.match(/\ssrc="(\/images\/[^"]+\.(webp|jpe?g))"/) || [])[1];
    const width = parseInt((tag.match(/\swidth="(\d+)"/) || [])[1], 10);
    if (!src || !width) return tag;
    const dot = src.lastIndexOf(".");
    const stem = src.slice(0, dot).replace(/-(1200|1500|1600|2000)$/, "");
    const ext = src.slice(dot);
    const parts = [];
    for (const w of [800, 1200]) {
      const file = `${stem}-${w}${ext}`;
      if (w < width && file !== src && existsSync("src" + file)) parts.push(`${file} ${w}w`);
    }
    if (!parts.length) return tag;
    parts.push(`${src} ${width}w`);
    // Eager photos are page heroes, which can run full width.
    const sizes = /\sloading="lazy"/.test(tag) ? SIZES : "100vw";
    return tag.replace(/<img\b/, `<img srcset="${parts.join(", ")}" sizes="${sizes}"`);
  });
}

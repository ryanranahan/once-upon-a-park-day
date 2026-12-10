#!/usr/bin/env python3
"""Make smaller copies of large page photos so phones and laptops can load less.

For every photo in public/ shown with an <img> that has no srcset, and that is
wider than 1000 px and over 150 KB, this writes "<name>-800.<ext>" and
"<name>-1200.<ext>" next to the original in src/images (when missing).
A name that already ends in a width ("pool-1500.webp") gets "pool-800.webp".
The "responsive-photos" transform in eleventy.config.js then adds a srcset.

Run after a build, then build again:  python3 scripts/make-responsive-variants.py
"""
import glob, os, re
from PIL import Image, ImageOps

MIN_BYTES = 150_000
seen = set()
for page in glob.glob("public/**/*.html", recursive=True):
    if "/pagefind/" in page:
        continue
    for tag in re.findall(r"<img\b[^>]*>", open(page, encoding="utf-8").read()):
        m = re.search(r'\ssrc="(/images/[^"]+\.(?:webp|jpe?g))"', tag)
        if m and "srcset" not in tag:
            seen.add(m.group(1))

made = 0
for src in sorted(seen):
    path = "src" + src
    if not os.path.exists(path) or os.path.getsize(path) < MIN_BYTES:
        continue
    base, ext = os.path.splitext(path)
    stem = re.sub(r"-(1200|1500|1600|2000)$", "", base)
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im)
        if im.width <= 1000:
            continue
        for w in (800, 1200):
            out = f"{stem}-{w}{ext}"
            if os.path.exists(out) or im.width <= w:
                continue
            small = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            if ext == ".webp":
                small.save(out, "WEBP", quality=80, method=6)
            else:
                small.convert("RGB").save(out, "JPEG", quality=82, optimize=True, progressive=True)
            made += 1
            print("made", out, os.path.getsize(out) // 1024, "KB")
print(made, "files made")

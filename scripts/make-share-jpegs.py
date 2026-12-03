"""Make JPEG copies of social-share (Open Graph) images.

Some apps (LinkedIn, older Facebook and iMessage previews, many chat apps)
don't show WebP or AVIF link previews. The site's templates point og:image
at "<name>-share.jpg" whenever that file exists next to the WebP/AVIF
original in src/images/ (see shareImage in src/_lib/seo.js).

Run after a build, then build again:

    npx --yes @11ty/eleventy@3.1.7
    python3 scripts/make-share-jpegs.py
    npx --yes @11ty/eleventy@3.1.7

Needs Python with Pillow (pip install pillow).
"""
import pathlib
import re

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OG = re.compile(r'<meta property="og:image" content="https?://[^/"]+(/images/[^"]+\.(?:webp|avif))"')

made = 0
for page in (ROOT / "public").rglob("*.html"):
    m = OG.search(page.read_text(encoding="utf-8"))
    if not m:
        continue
    src = ROOT / "src" / m.group(1).lstrip("/")
    out = src.with_name(src.stem + "-share.jpg")
    if out.exists() or not src.exists():
        continue
    with Image.open(src) as im:
        im = im.convert("RGB")
        if im.width > 1200:
            im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
        im.save(out, "JPEG", quality=82, optimize=True, progressive=True)
    made += 1
    print("made", out.relative_to(ROOT))
print(f"{made} share JPEG(s) made")

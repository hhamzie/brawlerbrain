"""Build the public static site, excluding local review clips and their player."""
from pathlib import Path
import re
import shutil

root = Path(__file__).resolve().parent
out = root / "dist"
if out.exists():
    shutil.rmtree(out)
out.mkdir()
page = (root / "index.html").read_text()
for block in ("local-reel",):
    page, n = re.subn(rf"<!-- {block} -->.*?<!-- /{block} -->", "", page, flags=re.S)
    if n != 1:
        raise ValueError(f"Missing or duplicated local block: {block}")
if any(fragment in page for fragment in ("assets/clips", "#highlights", "t.me/", "reel.js")):
    raise ValueError("Local fight footage cannot be included in the public build")
(out / "index.html").write_text(page)
for path in (
    "assets/film/high-guard.mp4", "assets/film/guard.jpg", "impact.js", "film.js",
    "styles.css", "script.js", "assets/bottle.webp", "assets/favicon.png",
    "assets/brawler-brain.svg", "assets/fonts/barlow-semi-800.woff2",
    "assets/fonts/barlow-OFL.txt", "assets/fonts/dm-sans.woff2", "assets/fonts/dmsans-OFL.txt",
):
    dest = out / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / path, dest)

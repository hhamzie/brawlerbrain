"""Publish only reviewed assets. Never copy the private reel directory."""
from hashlib import sha256
from pathlib import Path
import re
import shutil

root = Path(__file__).resolve().parent
out = root / "dist"
for page in ("index.html", "shop.html"):
    text = (root / page).read_text()
    if any(fragment in text for fragment in ("assets/clips", "dist-local", "reel.js", "data-shots=")):
        raise ValueError(f"Private review footage in {page}")
if out.exists():
    shutil.rmtree(out)
out.mkdir()
for path in (
    "index.html", "shop.html", "store.js", "pricing.js", "shop.css", "styles.css", "script.js",
    "film.js", "impact.js",
    "assets/highlights/fights.jpg", "assets/highlights/fights.mp4", "assets/highlights/impact-poses.webp",
    "assets/bottle-small.webp", "assets/huddle-small.webp",
    "assets/bottle.webp", "assets/three-pack.webp", "assets/red-softgels.webp", "assets/brain-icon.svg", "assets/brain-icon.png",
    "assets/icons.svg", "assets/brawler-brain-share.jpg",
    *(f"assets/ingredients/{name}.webp" for name in ("salmon-judo", "fish", "turmeric-muay-thai", "algae-longsword", "sunflower-combat-sambo")),
    *(f"assets/fighters/{name}.webp" for name in (
        "huddle-six", "knee-intercept", "boxing-uppercut", "sword-duck", "sambo-lift",
        "judo-throw", "roundhouse-block", "challenge", "approach", "standoff", "elevated-split")),
    "assets/fonts/lilita-one.woff2", "assets/fonts/lilitaone-OFL.txt",
    "assets/brawler-brain.svg", "assets/fonts/barlow-semi-800.woff2",
    "assets/fonts/barlow-OFL.txt", "assets/fonts/dm-sans.woff2", "assets/fonts/dmsans-OFL.txt",
):
    dest = out / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / path, dest)

# Render caches /assets/* for a year. Only a changed file should get a new URL.
assets = {
    path.relative_to(out).as_posix(): sha256(path.read_bytes()).hexdigest()[:16]
    for path in (out / "assets").rglob("*") if path.is_file()
}


def version(match):
    path = match.group()
    return f"{path}?v={assets[path]}"


# Only opt a fragmented H.264 export into streaming. Other preview cuts still
# play as regular MP4 files, with their own cache keys and contact timing.
with (out / "assets/highlights/fights.mp4").open("rb") as video:
    header = video.read(4096)
streamable = b"moof" in header and b"avcC\x01\x64\x00\x1f" in header

for path in out.iterdir():
    if path.suffix in {".html", ".css", ".js"}:
        text = re.sub(r"assets/[\w/-]+\.(?:webp|jpg|png|svg|woff2|mp4)\b", version, path.read_text())
        if path.name == "index.html" and streamable:
            text = text.replace("<video ", "<video data-stream ", 1)
        path.write_text(text)

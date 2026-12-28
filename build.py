"""Publish only reviewed assets. Never copy the private reel directory."""
from hashlib import sha256
from pathlib import Path
import re
import shutil

root = Path(__file__).resolve().parent
out = root / "dist"
pages = ("index.html", "mission.html", "shop.html")
# Process pricing.js before its importer, then stamp all pages.
code = ("pricing.js", "store.js", "script.js", "impact.js", "film.js", "styles.css", "shop.css")
for page in pages:
    text = (root / page).read_text()
    if any(fragment in text for fragment in ("assets/clips", "dist-local", "reel.js", "data-shots=")):
        raise ValueError(f"Private review footage in {page}")
if out.exists():
    shutil.rmtree(out)
out.mkdir()
for path in (
    *pages, *code,
    "assets/highlights/fights.jpg", "assets/highlights/fights.mp4", "assets/highlights/impact-poses.webp",
    "assets/bottle-small.webp", "assets/huddle-small.webp",
    "assets/bottle.webp", "assets/three-pack.webp", "assets/red-softgels.webp", "assets/brain-icon.svg", "assets/brain-icon.png",
    "assets/icons.svg", "assets/brawlerbrain-qr.svg", "assets/brawler-brain-share.jpg",
    *(f"assets/ingredients/{name}.webp" for name in ("salmon-judo", "fish", "turmeric-muay-thai", "algae-longsword", "sunflower-combat-sambo")),
    *(f"assets/mission/{name}.webp" for name in ("longsword", "jiu-jitsu", "sambo")),
    *(f"assets/fighters/{name}.webp" for name in ("huddle-six", "standoff", "elevated-split", "shop-invite")),
    "assets/fonts/lilita-one.woff2", "assets/fonts/lilitaone-OFL.txt",
    "assets/brawler-brain.svg", "assets/fonts/barlow-semi-800.woff2",
    "assets/fonts/barlow-OFL.txt", "assets/fonts/dm-sans.woff2", "assets/fonts/dmsans-OFL.txt",
):
    dest = out / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / path, dest)


# Hash the final bytes, including URLs inside CSS and module imports. A price
# change must invalidate both pricing.js and the script that imports it.
def versioned(path):
    digest = sha256(path.read_bytes()).hexdigest()[:16]
    return f"{path.relative_to(out).as_posix()}?v={digest}"


urls = {
    path.relative_to(out).as_posix(): versioned(path)
    for path in (out / "assets").rglob("*") if path.is_file()
}
references = re.compile(r"assets/[\w/-]+\.(?:webp|jpg|png|svg|woff2|mp4)\b|(?<=[\"'/])[\w-]+\.(?:js|css)(?=[\"'])")


def version(match):
    return urls[match.group()]


# Only opt a fragmented H.264 export into streaming. Other preview cuts still
# play as regular MP4 files, with their own cache keys and contact timing.
with (out / "assets/highlights/fights.mp4").open("rb") as video:
    header = video.read(4096)
streamable = b"moof" in header and b"avcC\x01\x64\x00\x1f" in header

# Use the shop's label on the homepage so the ingredient amounts stay in sync.
_, _, after_marker = (out / "shop.html").read_text().partition("<!-- bottle-back:start -->")
back_label, label_end, _ = after_marker.partition("<!-- bottle-back:end -->")
if not label_end or not back_label.strip():
    raise ValueError("Missing back label in shop.html")

for name in (*code, *pages):
    path = out / name
    text = path.read_text()
    if name == "index.html":
        text = text.replace("<!-- formula-bottle-back -->", back_label.strip(), 1)
    text = references.sub(version, text)
    if name == "index.html" and streamable:
        text = text.replace("<video ", "<video data-stream ", 1)
    path.write_text(text)
    if name in code:
        urls[name] = versioned(path)

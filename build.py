"""Publish only reviewed assets. Never copy the private reel directory."""
from pathlib import Path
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
sports = ("boxing", "muay-thai", "kickboxing", "mma", "hema", "judo", "sambo")
for path in (
    "index.html", "shop.html", "store.js", "shop.css", "styles.css", "script.js",
    "impact.js", "film.js", "assets/fighters/lookdown.webp",
    *(f"assets/highlights/{sport}.{ext}" for sport in sports for ext in ("jpg", "mp4")),
    "assets/bottle.webp", "assets/brain-icon.svg", "assets/brain-icon.png",
    "assets/icons.svg",
    *(f"assets/ingredients/{name}.webp" for name in ("salmon", "turmeric", "algae", "sunflower")),
    "assets/ingredients/fish.svg",
    *(f"assets/fighters/{name}.webp" for name in ("duck", "single-leg", "throw", "slip", "lineup")),
    "assets/fonts/lilita-one.woff2", "assets/fonts/lilitaone-OFL.txt",
    "assets/brawler-brain.svg", "assets/fonts/barlow-semi-800.woff2",
    "assets/fonts/barlow-OFL.txt", "assets/fonts/dm-sans.woff2", "assets/fonts/dmsans-OFL.txt",
):
    dest = out / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / path, dest)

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
for path in (
    "index.html", "shop.html", "store.js", "shop.css", "styles.css", "script.js",
    "film.js", "impact.js", "assets/fighters/lookdown-six.webp",
    "assets/fighters/shoulder-throw.webp",
    "assets/highlights/fights.jpg", "assets/highlights/fights.mp4", "assets/highlights/impact-poses.webp",
    "assets/bottle.webp", "assets/red-softgels.webp", "assets/brain-icon.svg", "assets/brain-icon.png",
    "assets/icons.svg",
    *(f"assets/ingredients/{name}.webp" for name in ("salmon-judo", "fish", "turmeric-muay-thai", "algae-longsword", "sunflower-combat-sambo")),
    *(f"assets/fighters/{name}.webp" for name in (
        "flying-knee", "left-uppercut", "sword-slip",
        "staredown", "high-teep", "arched-guard", "sambo-cross", "low-stance", "thai-elbow-fixed",
        "single-leg", "boxing-cross", "kick-finish", "rising-knee-fixed", "challenge", "approach", "hip-throw", "mask-kick", "back-flex")),
    "assets/fonts/lilita-one.woff2", "assets/fonts/lilitaone-OFL.txt",
    "assets/brawler-brain.svg", "assets/fonts/barlow-semi-800.woff2",
    "assets/fonts/barlow-OFL.txt", "assets/fonts/dm-sans.woff2", "assets/fonts/dmsans-OFL.txt",
):
    dest = out / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / path, dest)

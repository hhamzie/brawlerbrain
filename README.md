# Brawler Brain

[Brawler Brain](https://brawlerbrain.com) offers a single bottle for $38.99 or a one-time 3-pack for $99.99 ($33.33 per bottle). Each complete group of three saves $16.98 automatically. Extra bottles cost $38.99 each. The bag and inventory count bottles. Comparing pack sizes leaves the bag untouched. Saved links restore a one-time bottle count. The experimental formula and two softgels per day are design targets. The planned 200-bottle run is a static estimate. The dark red softgels are illustrative. Checkout is closed. The static build contains no payment processing or order management code.

## Release

Run `python3 build.py` and serve `dist` locally. Render publishes this directory from the `render` branch. Keep `main` in sync. Private media stays outside the build. Never publish raw clips. The icon sheet and favicon are SVG artwork. The five ingredient illustrations live in `assets/ingredients`.

### Bandwidth and caching

The build adds a content hash to each media, font, script and stylesheet URL, including the pricing module imported by the shop. Render serves `/assets/*`, `/*.js` and `/*.css` with `Cache-Control: public, max-age=31536000, immutable`. Keep HTML revalidating so the next visit picks up a new version. When the hero or bottle changes, refresh its small WebP too. The shop uses the full-size bottle for label zoom.

Run the playback and layout matrix against the local build. After deployment, verify the live commit, check changed files and use one browser session for the public playback check. Reuse that session instead of repeatedly streaming the public reel from clean profiles.

## Fighter continuity

Use the [fighter reference](art-direction/fighters.html) and `assets/fighters/lineup.webp` before making any new art. Each sport has one recurring illustrated fighter. Preserve their appearance across poses and matchups unless the owner requests a change. Match the portrait and the relevant action image, including hair, skin tone, equipment and proportions. Keep faces expressive, with smooth tapered contours and crisp shadows. The roster is an internal art reference excluded from the storefront build.

## Footage

One muted 30 fps video loops through Muay Thai, boxing, HEMA, combat sambo, judo and MMA. Each shot shows one decisive strike or throw and its immediate reaction. Keep at most two setup strikes leading directly to that hit. It starts as soon as any part of the picture is visible, including with Data Saver and Reduce Motion. Click, tap or press Space or Enter on the video to pause and resume. Opening a dialog, leaving the page or scrolling out of view pauses playback. Reduce Motion keeps the ink poses and a stationary impact burst without camera shake, zoom, flying debris or title movement. If the browser blocks autoplay, the six ink panels animate in sequence until a page gesture allows the footage to play.

Where storage is available, the browser keeps one complete copy of the current reel in Cache Storage. Streaming browsers request the first 384 KiB immediately. If the viewer scrolls away within the first quarter second, the next request waits until the reel returns, then continues from the next byte. For immediate playback while downloading, export fragmented H.264 High Level 3.1 at 960 × 720, 30 fps, without B-frames, using `-movflags +empty_moov+frag_keyframe+default_base_moof -frag_duration 200000`. Browsers without Media Source Extensions play the completed file. A new cut gets a new cache key.

When recutting the reel, update the sport boundaries in `film.js` and the contact frames in `impact.js` together. Mark the first contact and the clearest compressed pose separately. Each hit has eight extra frames in the edit, including four held on that pose. The player follows the decoded frame through the slowdown, then clears the artwork for the fall. The six halftone poses in `assets/highlights/impact-poses.webp` form a 3 × 2 sheet in playback order. Rebuild them from the held frames whenever the footage changes. Coordinates are fractions of the full 4:3 frame and angles are in radians. Keep the poster aligned with the opening shot. After building, test the player with a server that supports HTTP byte ranges.

The owner confirmed rights to the competition footage. The [current footage credits](LICENSES.md) are kept in the repository. The [earlier clips and their licenses](https://github.com/hhamzie/brawlerbrain/blob/a7a34a102ff6ea3de66fa8d96fafcd7e35e434c1/LICENSES.md) remain outside the storefront build.

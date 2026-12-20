# Brawler Brain

The static concept site for [brawlerbrain.com](https://brawlerbrain.com). The proposed formula and packaging are in development. This site does not take orders.

## Public site

Run `python3 build.py` and then `python3 -m http.server 4182 --bind 127.0.0.1 --directory dist`. Open [the public build](http://127.0.0.1:4182/).

Render serves brawlerbrain.com from the `render` branch. It runs `python3 build.py` and publishes `dist`. The default branch is `main`. Fast-forward both branches to the same reviewed commit for releases. GitHub Pages is a separate legacy deployment.

## Local footage review

The source page enables an automatic six-sport reel only on localhost when all the optional media files are present. Run a range-capable local server at the repository root with the local video files in `assets/clips`. The reel uses `reel.js` for playback and `impact.js` for frame timing. The public build excludes those six clips and the local reel player.

## Published boxing film

The short, silent high-guard montage and its poster use [40967](https://mixkit.co/free-stock-video/boxers-hitting-in-a-fight-40967/), [40956](https://mixkit.co/free-stock-video/boxers-in-the-ring-in-a-fight-40956/), and [40966](https://mixkit.co/free-stock-video/slow-motion-video-of-a-boxing-fight-40966/) under the [Mixkit Stock Video Free License](https://mixkit.co/license/modal/videoFree/). The crops, color grade, cuts and contact marks are specific to this site. The athletes are demonstrating boxing technique. No athlete endorsement or use of the product is implied. Keep product claims out of the fight film.

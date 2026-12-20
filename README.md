# Brawler Brain

The static concept site for [brawlerbrain.com](https://brawlerbrain.com). The proposed formula and packaging are in development. This site does not take orders.

## Public site

Run `python3 build.py` and then `python3 -m http.server 4182 --bind 127.0.0.1 --directory dist`. Open [the public build](http://127.0.0.1:4182/).

The Render static site tracks the `render` branch, runs `python3 build.py`, and publishes `dist`. GitHub Pages on `main` is separate. Keep DNS pointed at the current host until the replacement has been verified.

## Local footage review

The source page includes an automatic six-sport reel for local review. Run a range-capable local server at the repository root with the local video files in `assets/clips`. The reel uses `reel.js` for playback and `impact.js` for frame timing. The public build excludes the reel, scripts and footage. Confirm marketing rights and review implied health claims before making any sports footage public.

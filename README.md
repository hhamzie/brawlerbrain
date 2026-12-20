# Brawler Brain

Static preview of the $50 single purchase, $45 monthly plan and experimental formula at [brawlerbrain.com](https://brawlerbrain.com). Two softgels per day and the ingredient amounts are design targets. One delivery plan applies to the whole bag. Comparing prices leaves the bag untouched. Switching an existing bag requires confirmation. Quantity and cadence stay in session storage until saved to local storage. The planned 200-bottle run is a static estimate. The dark red softgels are illustrative. There is no inventory, order, subscription or payment backend.

## Release

Run `python3 build.py` and serve `dist` locally. Render publishes this directory from the `render` branch. Keep `main` in sync. Private media stays outside the build. Never publish raw clips. The icon sheet and favicon are SVG artwork. The five ingredient illustrations live in `assets/ingredients`.

## Fighter continuity

Use the [fighter reference](art-direction/fighters.html) and `assets/fighters/lineup.webp` before making any new art. Each sport has one recurring illustrated fighter. Preserve their appearance across poses and matchups unless the owner requests a change. Match the portrait and the relevant action image, including hair, skin tone, equipment and proportions. Keep faces expressive, with smooth tapered contours and crisp shadows. The roster is an internal art reference excluded from the storefront build.

## Footage

The silent reel contains fourteen scenes in seven chapters, two scenes per sport. One MP4 loops at 0.86× when at least half the video enters the viewport. Reduced motion waits for an explicit start. Tap or click the picture or use Space/Enter to pause and resume. Use the arrows to change sports. Pauses hold the current frame. The reel also pauses offscreen, in the background and while a dialog is open. Use a server supporting HTTP byte ranges to test seeking.

The 30 fps chapter starts in `film.js` are 0, 114, 236, 353, 444, 560 and 685. The storefront footer links to [media licenses](LICENSES.md) in this repository, including the edited Lamai download. Keep this document and the separate clip outside the storefront build. There is one MMA training exchange and one judo demonstration among the competition scenes.

- ONE Championship [boxing](https://www.onefc.com/videos/the-first-ever-boxing-fight-in-one-was-madness/) and [kickboxing](https://www.onefc.com/videos/one-kick-ko-now-superbon-takes-on-the-man-who-defeated-tawanchai-masaaki-noiri-at-one-173/).
- HEMA [Longsword Tournament, Simon vs. Michael](https://www.youtube.com/watch?v=TqSEfbQAMgk) by Ochs - historical Martial Arts at Swordtrip The Gathering 2022, [Creative Commons Attribution](https://www.youtube.com/t/creative_commons).
- UFC MMA, Muay Thai, World Judo Championships and [FIAS World Sambo Cup](https://t.me/sambo_fias_official/1640) use the project footage. The owner confirmed rights to these four clips and the ONE competition footage. No endorsements implied.

- Additional footage includes [Muay Thai in Lamai](https://commons.wikimedia.org/wiki/File:Muay_Thai_in_Lamai.webm) by Christophe95 (CC BY-SA 4.0), [Kata-Guruma](https://commons.wikimedia.org/wiki/File:Kata-Guruma.webm) by 1muffe (CC BY 3.0), and a [Mixkit MMA training exchange](https://mixkit.co/free-stock-video/intense-mixed-martial-arts-combat-between-two-women-40985/) under the Mixkit Free License.

// Run after python3 build.py with node --test test/storefront.test.js.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));

// Check the cache key before comparing stable paths in the markup assertions.
function built(file) {
  return readFileSync(join(dist, file), 'utf8').replace(
    /(?:assets\/[\w/-]+\.(?:jpg|webp|png|mp4|woff2|svg)\b|(?<=["'/])[\w-]+\.(?:js|css)\b)(?:\?v=[\da-f]+)?/g, url => {
      const [path, version] = url.split('?v=');
      const expected = createHash('sha256').update(readFileSync(join(dist, path))).digest('hex').slice(0, 16);
      assert.equal(version, expected, file + ' cache key for ' + path);
      return path;
    });
}

test('the storefront contains only static pages, browser code and public media', () => {
  const rootFiles = ['assets', 'film.js', 'impact.js', 'index.html', 'mission.html', 'pricing.js', 'script.js', 'shop.css', 'shop.html', 'store.js', 'styles.css'];
  assert.deepEqual(readdirSync(dist).sort(), rootFiles);
  const media = [
    /^assets\/brawler-brain-share\.jpg$/,
    /^assets\/[\w-]+\.(webp|png|svg)$/,
    /^assets\/(fighters|ingredients|mission)\/[\w-]+\.webp$/,
    /^assets\/fonts\/[\w-]+(\.woff2|-OFL\.txt)$/i,
    /^assets\/highlights\/[\w-]+\.(jpg|mp4)$/,
    /^assets\/highlights\/impact-poses\.webp$/,
  ];
  const home = built('index.html');
  for (const file of readdirSync(dist, { recursive: true })) {
    const entry = lstatSync(join(dist, file));
    assert.ok(!entry.isSymbolicLink(), `Unexpected symlink: ${file}`);
    if (!file.startsWith('assets/')) continue;
    if (entry.isDirectory()) {
      assert.match(file, /^assets\/(fighters|fonts|highlights|ingredients|mission)$/);
    } else {
      assert.ok(media.some(pattern => pattern.test(file)), `Unexpected asset: ${file}`);
      if (file.startsWith('assets/highlights/')) {
        assert.ok(home.includes(`"${file}"`), `Unreferenced highlight: ${file}`);
      }
    }
  }
});

test('both links advertise the product image before scripts run', () => {
  const image = 'assets/brawler-brain-share.jpg';
  const jpeg = readFileSync(join(dist, image));
  assert.equal(jpeg.readUInt16BE(0), 0xffd8);
  assert.equal(jpeg.readUInt16BE(jpeg.length - 2), 0xffd9);
  for (const page of ['index.html', 'shop.html']) {
    const head = built(page).split('</head>')[0];
    const tags = [...head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)"/g)];
    const meta = Object.fromEntries(tags.map(([, name, value]) => [name, value]));
    assert.equal(meta['og:url'], head.match(/<link rel="canonical" href="([^"]+)"/)[1]);
    assert.equal(meta['og:title'], head.match(/<title>(.+)<\/title>/)[1]);
    assert.equal(meta['og:image'], 'https://brawlerbrain.com/' + image);
    assert.equal(meta['og:image:type'], 'image/jpeg');
    assert.equal(meta['og:image:width'], '1200');
    assert.equal(meta['og:image:height'], '630');
    assert.match(meta['og:image:alt'], /bottle.*softgels/i);
    assert.equal(meta['twitter:card'], 'summary_large_image');
    assert.equal(meta['twitter:image'], meta['og:image']);
    assert.equal(meta['twitter:image:alt'], meta['og:image:alt']);
  }
});

test('both pages link to the Brawler Brain profiles from the header and footer', () => {
  const icons = built('assets/icons.svg');
  const profiles = [
    ['Instagram', 'https://www.instagram.com/brawler.brain/'],
    ['TikTok', 'https://www.tiktok.com/@brawlerbrain'],
  ];
  for (const page of ['index.html', 'shop.html']) {
    const html = built(page);
    for (const tag of ['header', 'footer']) {
      const section = html.split('<' + tag)[1].split('</' + tag + '>')[0];
      for (const [name, url] of profiles) {
        const id = name.toLowerCase();
        const links = [...section.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].filter(([link]) => link.includes('href="' + url + '"'));
        assert.equal(links.length, 1, page + ' ' + tag + ' ' + name);
        const [[link]] = links;
        assert.ok(link.includes('aria-label="Brawler Brain on ' + name));
        assert.match(link, /target="_blank"/);
        assert.match(link, /rel="[^"]*\bnoopener\b/);
        assert.ok(link.includes('href="assets/icons.svg#' + id + '"'));
        assert.ok(icons.includes('<symbol id="' + id + '"'));
      }
    }
  }
});

test('the local poster loads before the deferred, versioned reel', () => {
  const html = built('index.html');
  const videos = html.match(/<video\b[^>]*>/gi) ?? [];
  assert.equal(videos.length, 1, 'One continuous reel');
  assert.match(html, /<script defer src="impact\.js"><\/script>\s*<script defer src="film\.js"><\/script>/);
  assert.match(html, /<\/video>\s*<canvas [^>]*aria-hidden="true"/);
  const poses = 'assets/highlights/impact-poses.webp';
  assert.ok(html.includes('hidden class="impact-poses" data-src="' + poses + '"'));
  assert.ok(lstatSync(join(dist, poses)).size > 0);
  for (const video of videos) {
    assert.match(video, /\bmuted\b/);
    assert.match(video, /\bplaysinline\b/);
    assert.doesNotMatch(video, /\bautoplay\b|\ssrc=/);
    assert.match(video, /preload="none"/);
    assert.match(video, /\baria-label="[^"]+"/);
    for (const [attribute, suffix] of [['poster', '.jpg'], ['data-src', '.mp4']]) {
      const path = video.match(new RegExp(`\\b${attribute}="([^"]+)"`))?.[1];
      assert.match(path, /^assets\/highlights\/[\w-]+\.(jpg|mp4)$/);
      assert.ok(path.endsWith(suffix), path);
      const file = lstatSync(join(dist, path));
      assert.ok(file.isFile() && file.size > 0, path);
    }
  }
});

test('the storefront keeps direct contact links without launch alerts', () => {
  for (const page of ['index.html', 'shop.html']) {
    const html = built(page);
    assert.match(html, /<footer\b[\s\S]*?href="mailto:contact@brawlerbrain\.com"/);
    assert.doesNotMatch(html, /(?:id|aria-controls)="launch"|launch alert|email me at launch|mailto:[^"]*launch/i);
  }
  const store = built('store.js');
  assert.doesNotMatch(store, /request launch email|ask us to email|mailto:[^"]*launch/i);
});

test('page copy, accessible labels and link previews omit dashes', () => {
  for (const page of ['index.html', 'shop.html']) {
    const html = built(page);
    const copy = html.replace(/<[^>]*>/g, ' ');
    const labels = [...html.matchAll(/\b(?:alt|aria-label|title|content)="([^"]*)"/g)]
      .map(match => match[1]).filter(value => !value.startsWith('https://') && !value.startsWith('width='));
    for (const text of [copy, ...labels]) {
      assert.doesNotMatch(text, /\p{Dash_Punctuation}|&(?:[mn]dash|hyphen|#(?:45|820[8-9]|821[0-3]|x201[0-5]));/iu, page);
    }
  }
});

test('the homepage introduces the founders and explains why they started Brawler Brain', () => {
  const home = built('index.html');
  assert.match(home, /Founded by Fighters/);
  assert.match(home, /trained in Combat Sambo, Muay Thai, BJJ, and HEMA/);
  assert.match(home, /We started Brawler Brain to bring those ingredients together in one daily supplement/);
  assert.match(home, /class="founder-byline"><b>Michael &amp; Hamzeh<\/b><small>Cofounders<\/small><\/p>\s*<a class="mission-more"/);
});

test('only the fighter art used by the storefront ships', () => {
  const home = built('index.html');
  const shop = built('shop.html');
  const hero = home.match(/<figure class="art">[\s\S]*?<\/figure>/)[0];
  assert.match(hero, /huddle-six\.webp/);
  assert.doesNotMatch(home, /data-exchange/);
  const scene = home.match(/<figure class="scene">[\s\S]*?<\/figure>/)[0];
  assert.match(scene, /<h2 id="sport-name">[^<]+<\/h2>\s*<div class="guard">\s*<video\b/);
  const bag = built('store.js');
  const faq = home.match(/<section class="faq"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(home, /(?:approach|challenge)[.]webp|kit-(?:approach|challenge)/);
  assert.match(faq, /class="faq-illustration" src="assets\/fighters\/shop-invite\.webp"/);
  assert.match(shop, /class="fighter standoff">\s*<img data-near="assets\/fighters\/standoff\.webp"/);
  assert.match(bag, /class="fighter bag-art">\s*<img src="assets\/fighters\/elevated-split\.webp"/);
  const cutouts = ['standoff', 'elevated-split'];
  const art = ['huddle-six', 'shop-invite', ...cutouts];
  assert.deepEqual(readdirSync(join(dist, 'assets/fighters')).sort(), art.map(name => name + '.webp').sort());
  const kit = built('assets/brawler-brain.svg');
  for (const pose of ['challenge', 'approach']) {
    const marks = kit.split('id="kit-' + pose + '">')[1].split('</g>')[0];
    assert.equal(marks.match(/href="#rumble"/g)?.length, 4);
    assert.doesNotMatch(marks, /#(?:cotton|band|knit|leather)/);
  }
  for (const html of [home, shop, bag]) {
    assert.doesNotMatch(html, /kickbox/i, 'Use only the six athletes in the reel');
    for (const m of html.matchAll(/(?:data-near|src)="(assets\/fighters\/[\w-]+\.webp)" width="(\d+)" height="(\d+)"/g)) {
      const data = readFileSync(join(dist, m[1]));
      assert.ok(data.length > 0, m[1]);
      if (cutouts.some(name => m[1].endsWith('/' + name + '.webp'))) {
        assert.equal(Number(m[2]) / Number(m[3]), 1.5, m[1]);
        // Every fight cutout needs alpha so the section's own color shows through.
        assert.equal(data.toString('ascii', 12, 16), 'VP8X', m[1]);
        assert.ok(data[20] & 0x10, 'Missing WebP alpha in ' + m[1]);
      }
    }
    for (const m of html.matchAll(/brawler-brain\.svg#((?:kit|strike)-[\w-]+)/g)) {
      assert.ok(kit.includes('id="' + m[1] + '"'), m[1]);
    }
  }
});

test('each ingredient links to research and matches both shop amount lists', () => {
  const home = built('index.html');
  const shop = built('shop.html');
  const formula = home.match(/<section class="wrap formula"[\s\S]*?<\/section>/)?.[0];
  assert.ok(formula);
  const list = formula.match(/<ol class="ingredients"[^>]*>([\s\S]*?)<\/ol>/)?.[1];
  assert.ok(list);
  const rows = Array.from(list.matchAll(/<li>([\s\S]*?)<\/li>/g), ([, item]) => {
    const [, name, amount] = item.match(/<h3>([^<]+)<\/h3>\s*<strong>([^<]+)<\/strong>/);
    return [name, amount];
  });
  assert.equal(rows.length, 5);
  assert.doesNotMatch(list, /ingredient-study|<(?:details|summary)\b/);
  assert.match(formula, /<\/ol>\s*<p class="targets" id="ingredient-serving">Amounts per two softgels<\/p>/);
  assert.match(formula, /<div class="formula-details">\s*<div class="formula-overview">[\s\S]*?<details class="formula-research" id="research">[\s\S]*?<\/details>\s*<figure class="formula-bottle">/);
  const research = formula.match(/<details class="formula-research" id="research">\s*<summary>Research<\/summary>([\s\S]*?)<\/details>/)?.[1];
  assert.ok(research);
  const studies = Array.from(research.matchAll(/<div class="ingredient-study">\s*<h4>([^<]+)<\/h4>\s*<p>[^<]*<a href="https:\/\/[^"]+">[^<]+<\/a>/g), ([, name]) => name);
  assert.deepEqual(studies, rows.map(([name]) => name));
  const lists = Array.from(shop.matchAll(/<dl(?: class="facts")?>([\s\S]*?)<\/dl>/g));
  assert.equal(lists.length, 2);
  const previewFacts = formula.match(/<figure class="formula-bottle">[\s\S]*?<dl>([\s\S]*?)<\/dl>/)?.[1];
  assert.equal(previewFacts, lists[0][1]);
  const labels = [formula, shop].map(page => page.match(/<div class="label back-label">[\s\S]*?<small>Scan to visit<\/small>/)?.[0]);
  assert.ok(labels[0]);
  assert.equal(labels[0], labels[1]);
  assert.match(labels[0], /<b class="label-title">Formula:<\/b>/);
  assert.match(labels[0], /brawlerbrain\.com[\s\S]*?@brawler\.brain[\s\S]*?@brawlerbrain[\s\S]*?src="assets\/brawlerbrain-qr\.svg"/);
  assert.doesNotMatch(labels[0], /Formula preview|Amounts per two softgels/);
  assert.match(formula, /aria-controls="formula-label-view"/);
  assert.match(home, /<dialog class="lightbox formula-lightbox" id="formula-label-view"/);
  for (const [, facts] of lists) {
    const pairs = Array.from(facts.matchAll(/<dt>([^<]+)<\/dt>\s*<dd>([^<]+)<\/dd>/g), match => match.slice(1));
    assert.deepEqual(pairs, rows);
  }
  assert.match(shop, /<dl class="facts">[\s\S]*?<a href="\.\/#formula">/);
});

test('the homepage and shop ship a dedicated three-bottle photo alongside the single bottle', () => {
  const photo = readFileSync(join(dist, 'assets/three-pack.webp'));
  assert.equal(photo.toString('ascii', 8, 12), 'WEBP');
  assert.notDeepEqual(photo, readFileSync(join(dist, 'assets/bottle.webp')));
  for (const page of ['index.html', 'shop.html']) {
    const html = built(page);
    assert.match(html, /<img class="three-pack" data-src="assets\/three-pack\.webp"[^>]+alt="Three Brawler Brain bottles/);
    const bottle = page === 'index.html' ? 'bottle-small.webp' : 'bottle.webp';
    assert.ok(html.includes('<img src="assets/' + bottle + '"'));
  }
});

test('bottles and three-packs use exact cents for totals, savings and prices', async () => {
  const { priceFor, formatPrice } = await import('../dist/pricing.js');
  for (const [count, packs, singles, totalCents] of [
    [0, 0, 0, 0], [1, 0, 1, 3899], [2, 0, 2, 7798], [3, 1, 0, 9999], [4, 1, 1, 13898],
    [5, 1, 2, 17797], [6, 2, 0, 19998], [200, 66, 2, 667732]
  ]) assert.deepEqual(priceFor(count), { packs, singles, totalCents, savingsCents: packs * 1698 });
  assert.equal(formatPrice(priceFor(3).totalCents - priceFor(2).totalCents), '$22.01');
  assert.equal(formatPrice(priceFor(3).savingsCents), '$16.98');
  assert.equal(formatPrice(priceFor(200).totalCents), '$6,677.32');
});

test('only one-time purchases are offered on the storefront and in the bag', () => {
  for (const file of ['index.html', 'shop.html', 'store.js', 'script.js']) {
    const source = built(file);
    assert.doesNotMatch(source, /monthly|subscribe|subscription|cadence|\$45|\$1\.50|\/mo\b/i, file);
  }
  for (const page of ['index.html', 'shop.html']) {
    const html = built(page);
    const options = html.match(/<fieldset class="plans">([\s\S]*?)<\/fieldset>/)?.[1];
    assert.match(options, /name="pack" value="1" checked> 1 bottle <b>\$38\.99<\/b>/);
    assert.match(options, /name="pack" value="3"> 3 bottles <b>\$99\.99<\/b>.*Save \$16\.98.*\$33\.33 per bottle/);
    assert.doesNotMatch(html, /data-checkout|checkout\.stripe/);
  }
  const home = built('index.html');
  const shopLink = /class="cta shop-link" href="shop\.html\?pack=1">Shop Brawler Brain/;
  assert.match(home.match(/<div class="buy">[\s\S]*?<\/div>/)?.[0], shopLink);
  const invite = home.match(/<section class="wrap shop-invite"[\s\S]*?<\/section>/)[0];
  assert.equal(invite.match(/<h2\b/g)?.length, 1);
  assert.match(invite, /<p>We made Brawler Brain for the people who keep showing up\./);
  assert.match(invite, shopLink);
  assert.match(built('shop.html'), /class="cta add" aria-haspopup="dialog".*Add to bag.*\$38\.99/);
  const store = built('store.js');
  assert.match(store, /id="review".*Preview checkout/);
  assert.match(store, /Checkout opens at launch/);
  assert.match(store, /id="edit-bag"/);
  assert.match(store, /id="save"/);
  assert.match(store, /No order has been placed/);
});

test('the mission links open a standalone page with the founders’ story', () => {
  const home = built('index.html');
  const mission = built('mission.html');
  for (const page of [home, built('shop.html')]) {
    assert.match(page, /<a class="mission-link" href="mission\.html">Our Mission<\/a>/);
  }
  assert.match(home, /<a class="mission-more" href="mission\.html">Read our mission/);
  assert.match(mission, /<h1 id="mission-title">Beyond the Mat/);
  assert.match(mission, /Michael Benfield &amp; Hamzeh Hammad/);
  for (const image of ['longsword', 'jiu-jitsu', 'sambo']) {
    assert.ok(mission.includes(`src="assets/mission/${image}.webp"`));
  }
  assert.doesNotMatch(built('script.js'), /mission\.showModal/);
});

test('all pages preload the exact pricing module imported by the versioned shop script', () => {
  const script = readFileSync(join(dist, 'script.js'), 'utf8');
  const version = name => createHash('sha256').update(readFileSync(join(dist, name))).digest('hex').slice(0, 16);
  const pricing = 'pricing.js?v=' + version('pricing.js');
  assert.ok(script.includes("from './" + pricing + "'"));
  for (const page of ['index.html', 'mission.html', 'shop.html']) {
    const html = readFileSync(join(dist, page), 'utf8');
    assert.ok(html.includes('rel="modulepreload" href="' + pricing + '"'));
    assert.ok(html.includes('src="script.js?v=' + version('script.js') + '"'));
    assert.ok(html.includes('href="styles.css?v=' + version('styles.css') + '"'));
  }
});

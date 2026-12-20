// Run after python3 build.py with node --test test/storefront.test.js.
import assert from 'node:assert/strict';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));

test('the storefront contains only static pages, browser code and public media', () => {
  const rootFiles = ['assets', 'film.js', 'impact.js', 'index.html', 'script.js', 'shop.css', 'shop.html', 'store.js', 'styles.css'];
  assert.deepEqual(readdirSync(dist).sort(), rootFiles);
  const media = [
    /^assets\/[\w-]+\.(webp|png|svg)$/,
    /^assets\/(fighters|ingredients)\/[\w-]+\.webp$/,
    /^assets\/fonts\/[\w-]+(\.woff2|-OFL\.txt)$/i,
    /^assets\/highlights\/[\w-]+\.(jpg|mp4)$/,
    /^assets\/highlights\/impact-poses\.webp$/,
  ];
  const home = readFileSync(join(dist, 'index.html'), 'utf8');
  for (const file of readdirSync(dist, { recursive: true })) {
    const entry = lstatSync(join(dist, file));
    assert.ok(!entry.isSymbolicLink(), `Unexpected symlink: ${file}`);
    if (!file.startsWith('assets/')) continue;
    if (entry.isDirectory()) {
      assert.match(file, /^assets\/(fighters|fonts|highlights|ingredients)$/);
    } else {
      assert.ok(media.some(pattern => pattern.test(file)), `Unexpected asset: ${file}`);
      if (file.startsWith('assets/highlights/')) {
        assert.ok(home.includes(`"${file}"`), `Unreferenced highlight: ${file}`);
      }
    }
  }
});

test('both pages link to the Brawler Brain profiles from the header and footer', () => {
  const icons = readFileSync(join(dist, 'assets/icons.svg'), 'utf8');
  const profiles = [
    ['Instagram', 'https://www.instagram.com/brawler.brain/'],
    ['TikTok', 'https://www.tiktok.com/@brawlerbrain'],
  ];
  for (const page of ['index.html', 'shop.html']) {
    const html = readFileSync(join(dist, page), 'utf8');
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

test('each highlight starts with a local poster and a nonempty inline video source', () => {
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  const videos = html.match(/<video\b[^>]*>/gi) ?? [];
  assert.equal(videos.length, 1, 'One continuous reel');
  assert.match(html, /<script defer src="impact\.js"><\/script>\s*<script defer src="film\.js"><\/script>/);
  assert.match(html, /<\/video>\s*<canvas [^>]*aria-hidden="true"/);
  const poses = 'assets/highlights/impact-poses.webp';
  assert.ok(html.includes('hidden class="impact-poses" src="' + poses + '"'));
  assert.ok(lstatSync(join(dist, poses)).size > 0);
  for (const video of videos) {
    assert.match(video, /\bmuted\b/);
    assert.match(video, /\bplaysinline\b/);
    assert.doesNotMatch(video, /\bautoplay\b/);
    assert.match(video, /\baria-label="[^"]+"/);
    for (const [attribute, suffix] of [['poster', '.jpg'], ['src', '.mp4']]) {
      const path = video.match(new RegExp(`\\b${attribute}="([^"]+)"`))?.[1];
      assert.match(path, /^assets\/highlights\/[\w-]+\.(jpg|mp4)$/);
      assert.ok(path.endsWith(suffix), path);
      const file = lstatSync(join(dist, path));
      assert.ok(file.isFile() && file.size > 0, path);
    }
  }
});

test('both launch buttons offer the same email request without collecting payment', () => {
  const home = readFileSync(join(dist, 'index.html'), 'utf8');
  assert.equal(home.match(/aria-controls="launch"/g)?.length, 2);
  const dialog = home.match(/<dialog id="launch"[\s\S]*?<\/dialog>/)?.[0];
  assert.ok(dialog);
  const request = new URL(dialog.match(/href="(mailto:[^"]+)"/)[1].replaceAll('&amp;', '&'));
  assert.equal(request.pathname, 'contact@brawlerbrain.com');
  assert.equal(request.searchParams.get('subject'), 'Brawler Brain launch alert');
  assert.match(request.searchParams.get('body'), /email me when Brawler Brain launches/);
  assert.doesNotMatch(dialog, /<input|checkout|stripe/i);
  assert.match(home, /train in combat sambo, BJJ and HEMA/);
});

test('the hero, three chapter pairings and shop fight strip ship with their artwork', () => {
  const home = readFileSync(join(dist, 'index.html'), 'utf8');
  const shop = readFileSync(join(dist, 'shop.html'), 'utf8');
  const hero = home.match(/<figure class="art">[\s\S]*?<\/figure>/)[0];
  assert.match(hero, /lookdown-six\.webp/);
  const exchanges = Array.from(home.matchAll(/data-exchange="(\d+)"([^>]*)>/g));
  assert.deepEqual(exchanges.map(m => [m[1], m[2].includes('hidden')]),
    [['0', false], ['1', true], ['2', true]]);
  const strip = shop.split('class="fight-strip"')[1].split('</main>')[0];
  assert.equal(strip.match(/<img /g).length, 3);
  const kit = readFileSync(join(dist, 'assets/brawler-brain.svg'), 'utf8');
  for (const html of [home, shop]) {
    for (const m of html.matchAll(/src="(assets\/fighters\/[\w-]+\.webp)"/g)) {
      assert.ok(lstatSync(join(dist, m[1])).size > 0);
    }
    for (const m of html.matchAll(/brawler-brain\.svg#(kit-[\w-]+)/g)) {
      assert.ok(kit.includes('id="' + m[1] + '"'), m[1]);
    }
  }
});

test('each ingredient links to research and matches both shop amount lists', () => {
  const home = readFileSync(join(dist, 'index.html'), 'utf8');
  const shop = readFileSync(join(dist, 'shop.html'), 'utf8');
  const list = home.split('<ol class="ingredients">')[1].split('</ol>')[0];
  const rows = Array.from(list.matchAll(/<li>([\s\S]*?)<\/li>/g), ([, item]) => {
    const [, name, amount] = item.match(/<h3>([^<]+)<\/h3>\s*<strong>([^<]+)<\/strong>/);
    assert.match(item, /<a href="https:\/\/[^"]+">[^<]+<\/a>/, name);
    return [name, amount];
  });
  assert.equal(rows.length, 5);
  const lists = Array.from(shop.matchAll(/<dl(?: class="facts")?>([\s\S]*?)<\/dl>/g));
  assert.equal(lists.length, 2);
  for (const [, facts] of lists) {
    const pairs = Array.from(facts.matchAll(/<dt>([^<]+)<\/dt>\s*<dd>([^<]+)<\/dd>/g), match => match.slice(1));
    assert.deepEqual(pairs, rows);
  }
  assert.match(shop, /<dl class="facts">[\s\S]*?<a href="\.\/#formula">/);
});

test('the bag exposes both delivery choices as a separate keyboard-accessible group', () => {
  const store = readFileSync(join(dist, 'store.js'), 'utf8');
  const group = store.match(/<fieldset class="cadence">([\s\S]+?)<\/fieldset>/)?.[1];
  assert.ok(group?.includes('<legend>Delivery for all bottles</legend>'));
  const choices = [...group.matchAll(/<label><input type="radio" name="cadence" value="(\w+)">([^<]+)<\/label>/g)];
  assert.deepEqual(choices.map(([, value, label]) => [value, label]), [['once', 'Buy once'], ['monthly', 'Monthly']]);
  assert.doesNotMatch(store, /<select/);
});

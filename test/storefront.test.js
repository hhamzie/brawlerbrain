// Run after python3 build.py with node --test test/storefront.test.js.
import assert from 'node:assert/strict';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));

test('the storefront contains only static pages, browser code and public media', () => {
  const rootFiles = ['assets', 'film.js', 'index.html', 'script.js', 'shop.css', 'shop.html', 'store.js', 'styles.css'];
  assert.deepEqual(readdirSync(dist).sort(), rootFiles);
  const media = [
    /^assets\/[\w-]+\.(webp|png|svg)$/,
    /^assets\/(fighters|ingredients)\/[\w-]+\.webp$/,
    /^assets\/fonts\/[\w-]+(\.woff2|-OFL\.txt)$/i,
    /^assets\/highlights\/[\w-]+\.(jpg|mp4)$/,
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

test('each highlight starts with a local poster and a nonempty inline video source', () => {
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  const videos = html.match(/<video\b[^>]*>/gi) ?? [];
  assert.ok(videos.length > 0, 'The homepage has highlights');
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

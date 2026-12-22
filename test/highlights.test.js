import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const effects = readFileSync(new URL('../impact.js', import.meta.url), 'utf8');
const source = readFileSync(new URL('../film.js', import.meta.url), 'utf8');

const cuts = [[0, 'Muay Thai'], [61, 'Boxing'], [113, 'HEMA'], [169, 'Combat sambo'], [230, 'Judo'], [286, 'MMA']];
const frameCount = 355;

function mount(reducedMotion, frameCallbacks = false, browser = {}) {
  const target = () => new EventTarget();
  const film = Object.assign(target(), {
    paused: true, currentTime: 0, duration: frameCount / 30, playbackRate: 1, defaultPlaybackRate: 1,
    play() { this.paused = false; this.dispatchEvent(new Event('playing')); return Promise.resolve(); },
    pause() { this.paused = true; this.dispatchEvent(new Event('pause')); },
  });
  let onFrame;
  if (frameCallbacks) film.requestVideoFrameCallback = callback => { onFrame = callback; };
  const sport = {
    textContent: 'Muay Thai', transitions: [], active: 0,
    animate() {
      this.transitions.push(this.textContent);
      this.active++;
      return { cancel: () => { this.active--; } };
    },
  };
  const progress = { style: {} };
  const ink = {
    visible: false, panels: [],
    clearRect() { this.visible = false; },
    fill() { this.visible = true; },
    save() {}, restore() {}, scale() {}, rotate() {}, translate() {}, fillRect() {},
    createRadialGradient() { return { addColorStop() {} }; },
    drawImage(source, x, y) { if (source !== film) this.panels.push([x, y]); },
  };
  const canvas = { width: 960, height: 720, getContext: () => ink };
  const elements = { video: film, canvas, '.chapter-progress > span': progress, '#sport-name': sport,
    '.impact-poses': { complete: true, naturalWidth: 1728, naturalHeight: 864 },
    '[role="status"]': {} };
  const exchanges = cuts.map((_, i) => ({ dataset: { exchange: String(i) }, hidden: i !== 0 }));
  const reel = Object.assign(target(), {
    querySelector: key => elements[key],
    querySelectorAll: key => key === '[data-exchange]' ? exchanges : [],
  });
  const dialog = {};
  const document = Object.assign(target(), {
    querySelector: key => ({ '.reel': reel, 'dialog[open]': dialog.open && dialog })[key] ?? null,
    querySelectorAll: key => key === 'dialog' ? [dialog] : [],
  });
  const media = Object.assign(target(), { matches: reducedMotion });
  let observe;
  const context = {
    performance, setTimeout,
    ...browser,
    Path2D: class {},
    requestAnimationFrame(fn) { onFrame = fn; return 1; },
    cancelAnimationFrame() { onFrame = undefined; },
    document, matchMedia: () => media,
    MutationObserver: class { constructor(fn) { this.callback = fn; } observe(el) { el.changed = this.callback; } },
    IntersectionObserver: class { constructor(fn) { observe = fn; } observe() {} },
  };
  context.window = context;
  const contacts = runInNewContext(effects + '\n' + source + '\ncontacts', context);
  const visible = ratio => observe([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]);
  const showFrame = frame => {
    film.currentTime = frame / 30;
    onFrame(0, { mediaTime: film.currentTime });
  };
  return { context, exchanges, poses: elements['.impact-poses'], film, document, reel, sport, progress, dialog, visible, showFrame, ink, contacts, media };
}

test('reduced motion autoplays, pauses while hidden and respects manual pause', () => {
  const { film, document, visible } = mount(true);
  visible(0.001);
  assert.equal(film.paused, false);
  for (const hidden of [true, false]) {
    document.hidden = hidden;
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(film.paused, hidden);
  }
  film.dispatchEvent(new Event('click'));
  visible(0);
  visible(1);
  assert.equal(film.paused, true);
});

test('the reel offers only playback, with no sport selection', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const section = html.match(/<section\b[^>]*id="highlights"[^>]*>[\s\S]*?<\/section>/)[0];
  const buttons = section.match(/<button\b[^>]*>/g) || [];
  assert.equal(buttons.length, 1);
  assert.match(buttons[0], /aria-controls="mission"/);
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /video:paused/);
  assert.doesNotMatch(section, /chapter-count|1\s*\/\s*6/);
  assert.match(section, /class="chapter-progress" aria-hidden="true"><span><\/span>/);
  assert.match(section, /<video\b[^>]*\bloop\b[^>]*aria-keyshortcuts="Space Enter"/);
  assert.doesNotMatch(section, /\scontrols\b|arrow|sport-picker/i);

  const { film, reel, sport, visible } = mount(false);
  visible(0.5);
  film.currentTime = 1;
  for (const target of [film, reel]) {
    for (const key of ['ArrowLeft', 'ArrowRight']) {
      const event = Object.assign(new Event('keydown', { cancelable: true }), { key });
      target.dispatchEvent(event);
      assert.equal(event.defaultPrevented, false);
      assert.equal(film.currentTime, 1);
      assert.equal(sport.textContent, 'Muay Thai');
    }
  }
});

test('autoplay starts at the first visible sliver and pauses for dialogs and scrolling away', () => {
  const { film, visible, dialog } = mount(false);
  visible(0);
  assert.equal(film.paused, true);
  visible(0.001);
  assert.equal(film.paused, false);
  assert.equal(film.muted, true);
  assert.equal(film.playsInline, true);
  visible(0.5);
  assert.equal(film.paused, false);
  assert.equal(film.defaultPlaybackRate, 1);
  assert.equal(film.playbackRate, 1);
  for (const open of [true, false]) {
    dialog.open = open;
    dialog.changed();
    assert.equal(film.paused, open);
  }
  visible(0);
  assert.equal(film.paused, true);
});

test('the video accepts Space and Enter without a separate playback button', () => {
  const { film, visible } = mount(true);
  visible(1);
  for (const key of [' ', 'Enter']) {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key });
    film.dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    assert.equal(film.paused, key === ' ');
  }
});

test('each sport fills its own bar, then resets and animates the new name once per cut', () => {
  for (const frameCallbacks of [true, false]) {
    const { film, sport, progress, visible, showFrame, exchanges } = mount(false, frameCallbacks);
    visible(1);
    for (const [i, [start, name]] of cuts.entries()) {
      const last = (cuts[i + 1]?.[0] ?? frameCount) - 1;
      showFrame(start);
      assert.equal(sport.textContent, name);
      assert.deepEqual(exchanges.map(e => e.hidden), cuts.map((_, j) => j !== i));
      assert.equal(progress.style.transform, 'scaleX(0)');
      const middle = Math.floor((start + last) / 2);
      showFrame(middle);
      assert.equal(progress.style.transform, `scaleX(${(middle - start) / (last - start)})`);
      showFrame(last);
      assert.equal(progress.style.transform, 'scaleX(1)');
      assert.equal(sport.textContent, name);
      assert.equal(film.paused, false);
    }
    showFrame(0);
    assert.equal(progress.style.transform, 'scaleX(0)');
    assert.equal(sport.textContent, cuts[0][1]);
    assert.deepEqual(sport.transitions, [...cuts.slice(1), cuts[0]].map(([, name]) => name));
  }
});

test('reduced motion cancels title movement without interrupting the film', () => {
  const { film, sport, progress, visible, showFrame, media } = mount(false, true);
  visible(1);
  showFrame(61);
  showFrame(113);
  assert.equal(sport.active, 1);
  media.matches = true;
  media.dispatchEvent(Object.assign(new Event('change'), { matches: true }));
  assert.equal(sport.active, 0);
  assert.equal(film.paused, false);
  showFrame(169);
  assert.equal(sport.textContent, 'Combat sambo');
  assert.equal(progress.style.transform, 'scaleX(0)');
  showFrame(229);
  assert.equal(progress.style.transform, 'scaleX(1)');
  assert.deepEqual(sport.transitions, ['Boxing', 'HEMA']);
});

test('each shot accents only the decisive hit and clears before the next shot', () => {
  const { contacts, visible, showFrame, ink, media, film } = mount(false, true);
  visible(1);
  const hits = [16, 78, 131, 185, 257, 303];
  assert.deepEqual(Array.from(contacts, cue => cue[0]), hits);
  const first = hits[0];
  assert.deepEqual(Array.from(contacts, c => c[0] + c[6]), [20, 79, 133, 187, 258, 306]);
  for (const [i, [frame, , , , , length]] of contacts.entries()) {
    const end = cuts[i + 1]?.[0] ?? frameCount;
    assert.ok(frame > cuts[i][0] && frame + length < end, 'one complete accent inside ' + cuts[i][1]);
  }
  showFrame(first - 1);
  assert.equal(ink.visible, false);
  for (const [start, x, y, angle, , duration] of contacts) {
    assert.ok(x > 0 && x < 1 && y > 0 && y < 1 && Number.isFinite(angle));
    showFrame(start - 1);
    assert.equal(ink.visible, false, 'no setup effect before frame ' + start);
    showFrame(start);
    assert.equal(ink.visible, true, 'contact at frame ' + start);
    showFrame(start + 2);
    assert.equal(ink.visible, true, 'accent at frame ' + (start + 2));
    showFrame(start + duration);
    assert.equal(ink.visible, false, 'clear at frame ' + (start + duration));
  }
  showFrame(first);
  media.matches = true;
  media.dispatchEvent(Object.assign(new Event('change'), { matches: true }));
  assert.equal(film.paused, false);
  assert.equal(ink.visible, false);
  showFrame(first + 1);
  assert.equal(ink.visible, true);
  const before = ink.panels.length;
  showFrame(20);
  assert.equal(ink.panels.length, before + 1);
  showFrame(34);
  assert.equal(ink.visible, false);
});

test('a single three-frame ink pose per hit, with no graphics on the resulting fall', () => {
  for (const frameCallbacks of [true, false]) {
    const { visible, showFrame, ink, contacts } = mount(false, frameCallbacks);
    visible(1);
    for (let frame = 0; frame < frameCount; frame++) {
      const active = contacts.find(([start, , , , , length]) => frame >= start && frame < start + length);
      const before = ink.panels.length;
      showFrame(frame);
      assert.equal(ink.visible, !!active, 'frame ' + frame);
      if (active) {
        const age = frame - active[0] - active[6];
        assert.equal(ink.panels.length - before, age >= 0 && age < 3 ? 1 : 0);
      }
    }
    assert.deepEqual(ink.panels.filter((_, i) => i % 3 === 0), [[0, 0], [576, 0], [1152, 0], [0, 432], [576, 432], [1152, 432]]);
  }
});

test('a delayed pose sheet leaves the fight and strike animation playing', () => {
  const { poses, visible, showFrame, ink, film } = mount(false, true);
  poses.complete = false;
  visible(1);
  showFrame(20);
  assert.equal(ink.panels.length, 0);
  assert.equal(ink.visible, true);
  assert.equal(film.paused, false);
});

// Response.clone() can finish on a later event loop turn depending on Node.
async function waitForSource(film) {
  const deadline = Date.now() + 2000;
  while (!film.src && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 5));
  }
  assert.match(film.src, /^blob:/);
}

test('one download survives pause, scroll and revisits until the edit changes', async () => {
  const saves = new Map();
  const cache = {
    match: async path => saves.get(path)?.clone(),
    put: async (path, response) => saves.set(path, response),
    keys: async () => [...saves.keys()].map(path => new Request(path)),
    delete: async key => saves.delete(key.url),
  };
  let downloads = 0;
  const browser = {
    URL, Response, caches: { open: async () => cache },
    fetch: async () => {
      downloads++;
      return new Response('reel', { headers: { 'Content-Type': 'video/mp4' } });
    },
  };
  for (const version of [1, 1, 2]) {
    const { film, visible } = mount(false, true, browser);
    const src = 'https://example.org/fights.mp4?v=' + version;
    film.dataset = { src };
    visible(0);
    assert.equal(film.src, undefined);
    visible(0.001);
    visible(1);
    film.dispatchEvent(new Event('click'));
    await waitForSource(film);
    assert.equal(film.paused, true, 'the download must not undo a pause');
    assert.equal(downloads, version);
    assert.deepEqual([...saves.keys()], [src]);
    film.dispatchEvent(new Event('click'));
    visible(0);
    visible(1);
    assert.equal(film.paused, false);
    URL.revokeObjectURL(film.src);
  }
});

test('Data Saver and denied storage do not require a tap', async () => {
  let downloads = 0;
  const { film, visible } = mount(false, true, {
    navigator: { connection: { saveData: true } }, URL, Response,
    caches: { open: async () => { throw Error('blocked'); } },
    fetch: async () => {
      downloads++;
      return new Response('reel', { headers: { 'Content-Type': 'video/mp4' } });
    },
  });
  film.dataset = { src: 'https://example.org/fights.mp4?v=1' };
  visible(0);
  assert.equal(downloads, 0);
  visible(0.001);
  await waitForSource(film);
  assert.equal(downloads, 1);
  assert.equal(film.paused, false);
  URL.revokeObjectURL(film.src);
});

test('a quick swipe streams the opening, then resumes from the next byte on return', async () => {
  const requests = [];
  let finishDelay;
  const { context, visible, film } = mount(false, true, {
    Response, TransformStream, performance: { now: () => 0 },
    setTimeout(fn) { finishDelay = fn; },
    fetch: async (url, options) => {
      requests.push(options.headers.Range);
      assert.equal(options.cache, 'force-cache');
      const first = requests.length === 1;
      return new Response(first ? 'abcd' : 'efgh', {
        status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': first ? 'bytes 0-3/8' : 'bytes 4-7/8' },
      });
    },
  });
  visible(0.001);
  const response = await context.fetchReel('film.mp4?v=1', true, true);
  const reader = response.body.getReader();
  const read = async () => new TextDecoder().decode((await reader.read()).value);
  assert.equal(await read(), 'abcd');
  visible(0);
  await new Promise(resolve => setImmediate(resolve));
  finishDelay();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(requests, ['bytes=0-393215']);
  assert.equal(film.paused, true);
  visible(0.001);
  assert.equal(await read(), 'efgh');
  assert.deepEqual(requests, ['bytes=0-393215', 'bytes=4-']);
  assert.ok((await reader.read()).done);
  assert.equal(film.paused, false);
});

test('a browser autoplay denial shows the ink sequence, then recovers on an ordinary page gesture', async () => {
  const { context, film, document, visible, ink, sport } = mount(false, true, { performance: { now: () => 0 } });
  let tick;
  context.requestAnimationFrame = callback => { tick = callback; return 1; };
  context.cancelAnimationFrame = () => { tick = undefined; };
  const play = film.play;
  film.play = async () => { throw new DOMException('Gesture required', 'NotAllowedError'); };
  visible(1);
  await new Promise(resolve => setImmediate(resolve));
  tick(680);
  assert.equal(ink.visible, true);
  assert.deepEqual(ink.panels.at(-1), [0, 0]);
  tick(2100);
  assert.equal(sport.textContent, 'Boxing');
  assert.deepEqual(ink.panels.at(-1), [576, 0]);
  visible(0);
  assert.equal(tick, undefined);
  document.dispatchEvent(new Event('click'));
  assert.equal(film.paused, true);
  visible(1);
  film.play = play;
  document.dispatchEvent(new Event('touchend'));
  assert.equal(tick, undefined);
  assert.equal(film.paused, false);
  film.dispatchEvent(new Event('click'));
  document.dispatchEvent(new Event('click'));
  assert.equal(film.paused, true);
});

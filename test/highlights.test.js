import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const effects = readFileSync(new URL('../impact.js', import.meta.url), 'utf8');
const source = readFileSync(new URL('../film.js', import.meta.url), 'utf8');

function mount(reducedMotion, frameCallbacks = false) {
  const target = () => new EventTarget();
  const film = Object.assign(target(), {
    paused: true, currentTime: 0, playbackRate: 1, defaultPlaybackRate: 1,
    play() { this.paused = false; this.dispatchEvent(new Event('playing')); return Promise.resolve(); },
    pause() { this.paused = true; this.dispatchEvent(new Event('pause')); },
  });
  let onFrame;
  if (frameCallbacks) film.requestVideoFrameCallback = callback => { onFrame = callback; };
  const sport = { textContent: 'Boxing' };
  const count = { textContent: '1 / 5' };
  const ink = {
    visible: false,
    clearRect() { this.visible = false; },
    fill() { this.visible = true; },
    save() {}, restore() {}, scale() {}, rotate() {}, translate() {}, beginPath() {}, arc() {},
  };
  const canvas = { width: 1152, height: 864, getContext: () => ink };
  const elements = { video: film, canvas, '.chapter-count': count, '#sport-name': sport,
    '[role="status"]': {} };
  const reel = Object.assign(target(), { querySelector: key => elements[key] });
  const dialog = {};
  const document = Object.assign(target(), {
    querySelector: key => ({ '.reel': reel, 'dialog[open]': dialog.open && dialog })[key] ?? null,
    querySelectorAll: key => key === 'dialog' ? [dialog] : [],
  });
  const media = Object.assign(target(), { matches: reducedMotion });
  let observe;
  const context = {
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
  return { film, document, reel, sport, count, dialog, visible, showFrame, ink, contacts, media };
}

test('reduced motion waits for play, pauses while hidden and respects manual pause', () => {
  const { film, document, visible } = mount(true);
  visible(1);
  assert.equal(film.paused, true);
  film.dispatchEvent(new Event('click'));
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
  assert.doesNotMatch(section, /<button\b/);
  assert.match(section, /class="chapter-count"[^>]*>1 \/ 5<\/span>/);
  assert.match(section, /<video\b[^>]*\bloop\b[^>]*aria-keyshortcuts="Space Enter"/);
  assert.doesNotMatch(section, /\bcontrols\b|arrow|sport-picker/i);

  const { film, reel, sport, visible } = mount(false);
  visible(0.5);
  film.currentTime = 1;
  for (const target of [film, reel]) {
    for (const key of ['ArrowLeft', 'ArrowRight']) {
      const event = Object.assign(new Event('keydown', { cancelable: true }), { key });
      target.dispatchEvent(event);
      assert.equal(event.defaultPrevented, false);
      assert.equal(film.currentTime, 1);
      assert.equal(sport.textContent, 'Boxing');
    }
  }
});

test('autoplay waits for half visibility and pauses for dialogs and scrolling away', () => {
  const { film, visible, dialog } = mount(false);
  visible(0.49);
  assert.equal(film.paused, true);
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
    assert.equal(film.paused, key === 'Enter');
  }
});

test('sport and count follow all five cuts and wrap with the video', () => {
  const cuts = [[0, 'Boxing'], [187, 'Muay Thai'], [324, 'Kickboxing'], [490, 'MMA'], [639, 'Combat sambo']];
  for (const frameCallbacks of [true, false]) {
    const { film, sport, count, visible, showFrame } = mount(false, frameCallbacks);
    visible(1);
    for (const [i, [frame, name]] of [...cuts, cuts[0]].entries()) {
      if (frame > 0) {
        showFrame(frame - 1);
        assert.equal(sport.textContent, cuts[i - 1][1]);
      }
      showFrame(frame);
      assert.equal(sport.textContent, name);
      assert.equal(count.textContent, (i % cuts.length + 1) + ' / ' + cuts.length);
      assert.equal(film.paused, false);
    }
  }
});

test('impact art follows the decoded hits and clears between combinations', () => {
  const { contacts, visible, showFrame, ink, media, film } = mount(false, true);
  visible(1);
  const first = contacts[0][0];
  showFrame(first - 1);
  assert.equal(ink.visible, false);
  for (const [i, [start, x, y, angle, , duration]] of contacts.entries()) {
    assert.ok(x > 0 && x < 1 && y > 0 && y < 1 && Number.isFinite(angle));
    showFrame(start);
    assert.equal(ink.visible, true, 'contact at frame ' + start);
    if (i + 1 === contacts.length || contacts[i + 1][0] > start + duration) {
      showFrame(start + duration);
      assert.equal(ink.visible, false, 'clear at frame ' + (start + duration));
    }
  }
  showFrame(first);
  media.matches = true;
  media.dispatchEvent(Object.assign(new Event('change'), { matches: true }));
  assert.equal(film.paused, true);
  assert.equal(ink.visible, false);
  film.dispatchEvent(new Event('click'));
  showFrame(first + 1);
  assert.equal(ink.visible, false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../film.js', import.meta.url), 'utf8');

function mount(reducedMotion) {
  const target = () => new EventTarget();
  const film = Object.assign(target(), {
    paused: true, readyState: 1, currentTime: 0,
    play() { this.paused = false; return Promise.resolve(); },
    pause() { this.paused = true; },
    removeAttribute() {},
  });
  const sport = { textContent: 'Boxing' };
  const status = {};
  const elements = { video: film, '.chapter-count': {}, '#sport-name': sport,
    '[role="status"]': status };
  const reel = Object.assign(target(), { querySelector: key => elements[key], querySelectorAll: () => [target(), target()] });
  const credits = Object.assign(target(), { matches: () => false });
  const document = Object.assign(target(), {
    querySelector: key => ({ '.reel': reel, '#film-credits': credits })[key] ?? null,
    querySelectorAll: () => [],
  });
  const media = Object.assign(target(), { matches: reducedMotion });
  let observe;
  runInNewContext(source, {
    document, matchMedia: () => media, MutationObserver: class {},
    IntersectionObserver: class { constructor(fn) { observe = fn; } observe() {} },
  });
  const visible = ratio => observe([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]);
  return { film, document, reel, sport, status, visible };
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

test('keyboard navigation seeks and announces the selected sport, including wraparound', () => {
  const { film, reel, sport, status, visible } = mount(false);
  visible(1);
  assert.equal(film.paused, false);
  for (const [key, name, frame] of [['ArrowLeft', 'Combat sambo', 685], ['ArrowRight', 'Boxing', 0], ['ArrowRight', 'Muay Thai', 114]]) {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key });
    reel.dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    assert.equal(sport.textContent, name);
    assert.equal(status.textContent, name + ' highlights selected');
    assert.equal(film.currentTime, frame / 30);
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

test('the reel advances through seven sports and wraps without replacing the video', () => {
  const { film, sport, visible } = mount(false);
  visible(1);
  for (const [frame, name] of [[0, 'Boxing'], [114, 'Muay Thai'], [236, 'Kickboxing'],
    [353, 'MMA'], [444, 'HEMA'], [560, 'Judo'], [685, 'Combat sambo'], [0, 'Boxing']]) {
    film.currentTime = frame / 30;
    film.dispatchEvent(new Event('timeupdate'));
    assert.equal(sport.textContent, name);
    assert.equal(film.paused, false);
  }
});

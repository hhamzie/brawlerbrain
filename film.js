// Each sport starts on the indicated frame of the continuous 30 fps reel.
const reel = document.querySelector('.reel');
const film = reel.querySelector('video');
const progress = reel.querySelector('.chapter-progress > span');
const sportName = reel.querySelector('#sport-name');
const announcement = reel.querySelector('[role="status"]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const poses = reel.querySelector('.impact-poses');
const paintImpact = window.createImpactLayer?.(reel.querySelector('canvas'), film, poses);
const exchanges = reel.querySelectorAll('[data-exchange]');
const chapters = [
  [0, 'Muay Thai'], [61, 'Boxing'], [113, 'HEMA'], [169, 'Combat sambo'], [230, 'Judo'], [286, 'MMA']
];
let chapter = 0;
let nameTransition;
let inView = false;
let mostlyVisible = false;
let manuallyStarted = false;
let enabled = !reduced.matches && !window.navigator?.connection?.saveData;

// Warm just the next exchange while the current one plays.
function prepareNext() {
  const next = exchanges[(chapter + 1) % exchanges.length];
  const image = next?.querySelector?.('img');
  if (image) image.loading = 'eager';
}

function setChapter(index) {
  if (chapter === index) return;
  chapter = index;
  prepareNext();
  sportName.textContent = chapters[index][1];
  for (const scene of exchanges) scene.hidden = Number(scene.dataset.exchange) !== index;
  if (!reduced.matches) {
    nameTransition?.cancel();
    nameTransition = sportName.animate?.([
      { transform: 'translateX(-.7em) skewX(-13deg)', textShadow: '-.14em .04em var(--pink)' },
      { transform: 'translateX(.08em) skewX(3deg)', textShadow: 'none', offset: .62 },
      { transform: 'none' }
    ], { duration: 240, easing: 'ease-out' });
  }
}

function shouldPlay() {
  return enabled && (mostlyVisible || manuallyStarted);
}

// Play the first fragment while the same download fills the local cache.
async function streamReel(body, type) {
  const media = new MediaSource();
  const ready = new Promise(resolve => media.addEventListener('sourceopen', resolve, { once: true }));
  film.src = URL.createObjectURL(media);
  await ready;
  const buffer = media.addSourceBuffer(type);
  syncFilm();
  await body.pipeTo(new WritableStream({
    write(chunk) {
      return new Promise((resolve, reject) => {
        buffer.onupdateend = resolve;
        buffer.onerror = buffer.onabort = reject;
        buffer.appendBuffer(chunk);
      });
    },
  }));
  media.endOfStream();
}

// Keep only the latest complete reel. Cached playback, looping and seeking all
// use local bytes. If browser storage is blocked, playback still works in memory.
async function loadReel(src) {
  const versioned = src.includes('?v=');
  let cache;
  try {
    if (versioned) cache = await caches.open('brawler-reel-v1');
    const saved = await cache?.match(src);
    if (saved) {
      film.src = URL.createObjectURL(await saved.blob());
      return;
    }
  } catch { /* Storage is optional. */ }

  // Versioned requests can share an in-flight transfer across tabs. Raw previews
  // lack a build hash, so keep normal HTTP revalidation for them.
  const response = await fetch(src, { cache: versioned ? 'force-cache' : 'default' });
  if (response.status !== 200 || !response.headers.get('Content-Type')?.startsWith('video/mp4')) {
    throw new Error('Incomplete reel');
  }
  const type = 'video/mp4; codecs="avc1.64001f"';
  const stream = film.dataset.stream !== undefined && window.MediaSource?.isTypeSupported(type)
    && response.body?.pipeTo && window.WritableStream;
  const [blob, playing] = await Promise.all([
    stream ? response.clone().blob() : response.blob(),
    stream && streamReel(response.body, type).then(() => true, () => false),
  ]);
  if (!blob.size) throw new Error('Empty reel');
  if (!playing) film.src = URL.createObjectURL(blob);
  if (cache) {
    cache.put(src, new Response(blob)).then(async () => {
      const current = new URL(src, document.baseURI).href;
      for (const key of await cache.keys()) {
        if (key.url !== current) await cache.delete(key);
      }
    }).catch(() => {});
  }
}

let loading = false;
function syncFilm() {
  if (!shouldPlay() || document.hidden || document.querySelector('dialog[open]')) {
    film.pause();
    return;
  }
  if (!film.paused) return;
  if (!reduced.matches && !poses.src && poses.dataset?.src) poses.src = poses.dataset.src;
  prepareNext();
  if (!film.src && film.dataset?.src) {
    if (loading) return;
    loading = true;
    const src = film.dataset.src;
    loadReel(src).catch(() => { film.src = src; }).then(() => {
      loading = false;
      syncFilm(); // Respect a pause, scroll or dialog during the download.
    });
    return;
  }
  film.play().catch(error => {
    if (error.name === 'AbortError') return;
    enabled = false;
    if (film.error) announcement.textContent = 'Footage unavailable';
  });
}

function showFrame(frame) {
  setChapter(chapters.findLastIndex(([start]) => frame >= start));
  // Fill on the last displayed frame, then reset on the first frame of the next sport.
  const start = chapters[chapter][0];
  const end = chapters[chapter + 1]?.[0] ?? 355;
  const fraction = Math.min(1, (frame - start) / (end - 1 - start));
  progress.style.transform = `scaleX(${fraction})`;
  if (!reduced.matches) paintImpact?.(frame);
}

if (film.requestVideoFrameCallback) {
  function onFrame(now, metadata) {
    showFrame(Math.round(metadata.mediaTime * 30));
    film.requestVideoFrameCallback(onFrame);
  }
  film.requestVideoFrameCallback(onFrame);
} else {
  // timeupdate alone can skip an entire punch on older browsers.
  let timer, lastFrame;
  function tick() {
    // Allow for rounding just below integer frame boundaries.
    const frame = Math.floor(film.currentTime * 30 + 1e-6);
    if (frame !== lastFrame) showFrame(frame);
    lastFrame = frame;
    timer = requestAnimationFrame(tick);
  }
  film.addEventListener('playing', () => {
    cancelAnimationFrame(timer);
    tick();
  });
  film.addEventListener('pause', () => cancelAnimationFrame(timer));
}

// A fast swipe can cross the 50% threshold for only a few frames. Confirm
// visibility at the next paint before committing to a cold automatic download.
let pendingStart = 0;
function syncVisibility() {
  if (pendingStart) cancelAnimationFrame(pendingStart);
  pendingStart = 0;
  if (!film.src && !loading && !manuallyStarted && shouldPlay() && window.scrollY) {
    const y = window.scrollY;
    const start = performance.now();
    pendingStart = requestAnimationFrame(() => {
      pendingStart = 0;
      // Measure viewport heights per second so 60 and 120 Hz screens agree.
      const elapsed = Math.max(1, performance.now() - start);
      const speed = Math.abs(window.scrollY - y) * 1000 / (window.innerHeight * elapsed);
      if (speed > 1.5) syncVisibility();
      else syncFilm();
    });
    return;
  }
  syncFilm();
}

function togglePlayback() {
  enabled = !!pendingStart || !shouldPlay();
  if (pendingStart) cancelAnimationFrame(pendingStart);
  pendingStart = 0;
  manuallyStarted = enabled && inView;
  syncFilm();
}

film.addEventListener('click', togglePlayback);
film.addEventListener('keydown', event => {
  if (event.key !== ' ' && event.key !== 'Enter') return;
  event.preventDefault();
  if (!event.repeat) togglePlayback();
});
reduced.addEventListener('change', event => {
  if (event.matches) {
    enabled = false;
    nameTransition?.cancel();
    paintImpact?.(-1);
    syncFilm();
  }
});
document.addEventListener('visibilitychange', syncFilm);
const dialogs = new MutationObserver(syncFilm);
document.querySelectorAll('dialog').forEach(dialog =>
  dialogs.observe(dialog, { attributes: true, attributeFilter: ['open'] }));
new IntersectionObserver(entries => {
  const entry = entries.at(-1);
  inView = entry.isIntersecting;
  mostlyVisible = entry.intersectionRatio >= 0.5;
  if (!inView) manuallyStarted = false;
  syncVisibility();
}, { threshold: [0, 0.5] }).observe(film);

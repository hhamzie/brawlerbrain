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
let manuallyPaused = false;
let blocked = false;
let resumeDownload;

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
  return inView && !manuallyPaused && !document.hidden && !document.querySelector('dialog[open]');
}

// Stream the opening immediately. A quick pass through the viewport needs
// only the first ~1.6 seconds. Continue from the next byte if still watching.
async function fetchReel(src, versioned, stream) {
  const options = { cache: versioned ? 'force-cache' : 'default' };
  const initialBytes = 384 * 1024;
  const start = stream && performance.now();
  const first = await fetch(src, stream
    ? { ...options, headers: { Range: `bytes=0-${initialBytes - 1}` } }
    : options);
  const contentType = first.headers.get('Content-Type');
  if (!contentType?.startsWith('video/mp4')) throw new Error('Invalid reel');
  if (first.status === 200) return first; // Some hosts ignore Range.
  const range = first.headers.get('Content-Range')?.match(/^bytes 0-(\d+)\/(\d+)$/);
  if (!stream || first.status !== 206 || !range || !first.body) throw new Error('Incomplete reel');
  const offset = Number(range[1]) + 1, size = Number(range[2]);
  const { readable, writable } = new TransformStream();
  async function join() {
    await first.body.pipeTo(writable, { preventClose: true });
    if (offset < size) {
      const delay = 250 - (performance.now() - start);
      if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
      if (!shouldPlay() || blocked) await new Promise(resolve => { resumeDownload = resolve; });
      const rest = await fetch(src, { ...options, headers: { Range: `bytes=${offset}-` } });
      if (rest.status !== 206 || rest.headers.get('Content-Range') !== `bytes ${offset}-${size - 1}/${size}`) {
        throw new Error('Incomplete reel');
      }
      await rest.body.pipeTo(writable);
    } else {
      await writable.close();
    }
  }
  join().catch(error => writable.abort(error));
  return new Response(readable, { headers: { 'Content-Type': contentType } });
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

  const type = 'video/mp4; codecs="avc1.64001f"';
  const canStream = film.dataset.stream !== undefined && window.MediaSource?.isTypeSupported(type)
    && typeof TransformStream === 'function' && typeof WritableStream === 'function';
  const response = await fetchReel(src, versioned, canStream);
  const stream = canStream && response.body?.pipeTo;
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
  if (!shouldPlay()) {
    stopPreview();
    film.pause();
    return;
  }
  if (blocked) {
    startPreview();
    return;
  }
  resumeDownload?.();
  resumeDownload = undefined;
  if (!film.paused) return;
  if (!poses.src && poses.dataset?.src) poses.src = poses.dataset.src;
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
  film.muted = true;
  film.playsInline = true;
  film.play().catch(error => {
    if (error.name === 'AbortError' || !film.paused) return;
    if (error.name === 'NotAllowedError') {
      blocked = true;
      if (shouldPlay()) startPreview();
    } else if (film.error) {
      announcement.textContent = 'Footage unavailable';
    }
  });
}

function showFrame(frame, illustrated = false) {
  let index = chapters.length - 1;
  while (index && frame < chapters[index][0]) index--;
  setChapter(index);
  // Fill on the last displayed frame, then reset on the first frame of the next sport.
  const start = chapters[chapter][0];
  const end = chapters[chapter + 1]?.[0] ?? 355;
  const fraction = Math.min(1, (frame - start) / (end - 1 - start));
  progress.style.transform = `scaleX(${fraction})`;
  paintImpact?.(frame, reduced.matches, illustrated ? chapter : -1);
}

if (film.requestVideoFrameCallback) {
  function onFrame(now, metadata) {
    if (!previewTimer) showFrame(Math.round(metadata.mediaTime * 30));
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

// When the browser requires a gesture, animate the six existing ink panels
// on the same timeline. A normal page interaction can start the muted footage.
let previewTimer = 0, previewFrame = 0;
function startPreview() {
  if (previewTimer) return;
  const start = performance.now() - previewFrame * 1000 / 30;
  let last = -1;
  function tick(now) {
    previewFrame = Math.max(0, Math.floor((now - start) * 30 / 1000)) % 355;
    if (last !== previewFrame) showFrame(previewFrame, true);
    last = previewFrame;
    previewTimer = requestAnimationFrame(tick);
  }
  previewTimer = requestAnimationFrame(tick);
}

function stopPreview() {
  if (previewTimer) cancelAnimationFrame(previewTimer);
  previewTimer = 0;
}

film.addEventListener('playing', () => {
  stopPreview();
  blocked = false;
  announcement.textContent = '';
});
function retryPlayback(event) {
  if (!blocked || event.target === film || !shouldPlay()) return;
  blocked = false;
  syncFilm();
}
for (const event of ['touchend', 'click', 'keydown']) {
  document.addEventListener(event, retryPlayback, { passive: true });
}

function togglePlayback() {
  manuallyPaused = !manuallyPaused;
  if (!manuallyPaused) blocked = false;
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
    nameTransition?.cancel();
    paintImpact?.(-1);
  }
});
document.addEventListener('visibilitychange', syncFilm);
const dialogs = new MutationObserver(syncFilm);
document.querySelectorAll('dialog').forEach(dialog =>
  dialogs.observe(dialog, { attributes: true, attributeFilter: ['open'] }));
new IntersectionObserver(entries => {
  const entry = entries[entries.length - 1];
  inView = entry.isIntersecting && entry.intersectionRatio > 0;
  syncFilm();
}, { threshold: [0, 0.000001] }).observe(film);

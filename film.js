// Each sport starts on the indicated frame of the continuous 30 fps reel.
const reel = document.querySelector('.reel');
const film = reel.querySelector('video');
const progress = reel.querySelector('.chapter-progress > span');
const sportName = reel.querySelector('#sport-name');
const announcement = reel.querySelector('[role="status"]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const paintImpact = window.createImpactLayer?.(reel.querySelector('canvas'), film, reel.querySelector('.impact-poses'));
const exchanges = reel.querySelectorAll('[data-exchange]');
const chapters = [
  [0, 'Muay Thai'], [61, 'Boxing'], [113, 'HEMA'], [169, 'Combat sambo'], [230, 'Judo'], [286, 'MMA']
];
let chapter = 0;
let nameTransition;
let inView = false;
let mostlyVisible = false;
let manuallyStarted = false;
let enabled = !reduced.matches;

function setChapter(index) {
  if (chapter === index) return;
  chapter = index;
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

function syncFilm() {
  if (!shouldPlay() || document.hidden || document.querySelector('dialog[open]')) {
    film.pause();
    return;
  }
  if (!film.paused) return;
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
  const end = chapters[chapter + 1]?.[0] ?? Math.round(film.duration * 30);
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

function togglePlayback() {
  enabled = !shouldPlay();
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
  syncFilm();
}, { threshold: [0, 0.5] }).observe(film);

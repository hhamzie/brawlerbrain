// One continuous 30 fps timeline. Chapter cuts are keyframes, so manual
// navigation never needs to replace the video or flash a fresh poster.
const reel = document.querySelector('.reel');
const film = reel.querySelector('video');
const count = reel.querySelector('.chapter-count');
const sportName = reel.querySelector('#sport-name');
const [previous, next] = reel.querySelectorAll('.sport-picker button');
const announcement = reel.querySelector('[role="status"]');
const credits = document.querySelector('#film-credits');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const chapters = [
  [0, 'Boxing'], [114, 'Muay Thai'], [236, 'Kickboxing'], [353, 'MMA'],
  [444, 'HEMA'], [560, 'Judo'], [685, 'Combat sambo']
];
let chapter = 0;
let inView = false;
let mostlyVisible = false;
let manuallyStarted = false;
let pendingChapter;
let enabled = !reduced.matches;
film.defaultPlaybackRate = film.playbackRate = 0.86;

function setChapter(index) {
  if (chapter === index) return;
  chapter = index;
  sportName.textContent = chapters[index][1];
  count.textContent = (index + 1) + ' / ' + chapters.length;
}

function shouldPlay() {
  return enabled && (mostlyVisible || manuallyStarted);
}

function syncFilm() {
  if (!shouldPlay() || document.hidden || credits.matches(':popover-open') ||
      document.querySelector('dialog[open]')) {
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

function goToSport(direction) {
  const index = (chapter + direction + chapters.length) % chapters.length;
  setChapter(index);
  announcement.textContent = chapters[index][1] + ' highlights selected';
  if (film.readyState === 0) {
    if (pendingChapter === undefined) {
      film.preload = 'auto';
      film.load();
    }
    pendingChapter = index;
  } else {
    seek(index);
  }
  syncFilm();
}

function seek(index) {
  film.removeAttribute('poster');
  film.currentTime = chapters[index][0] / 30;
}

film.addEventListener('loadedmetadata', () => {
  if (pendingChapter === undefined) return;
  seek(pendingChapter);
  pendingChapter = undefined;
});
function followChapter(time) {
  if (pendingChapter !== undefined || film.seeking) return;
  const frame = Math.round(time * 30);
  setChapter(chapters.findLastIndex(([start]) => frame >= start));
}

if (film.requestVideoFrameCallback) {
  function onFrame(now, metadata) {
    followChapter(metadata.mediaTime);
    film.requestVideoFrameCallback(onFrame);
  }
  film.requestVideoFrameCallback(onFrame);
} else {
  film.addEventListener('timeupdate', () => followChapter(film.currentTime));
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
previous.addEventListener('click', () => goToSport(-1));
next.addEventListener('click', () => goToSport(1));
reel.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  goToSport(event.key === 'ArrowLeft' ? -1 : 1);
});
reduced.addEventListener('change', event => {
  if (event.matches) {
    enabled = false;
    syncFilm();
  }
});
document.addEventListener('visibilitychange', syncFilm);
credits.addEventListener('toggle', syncFilm);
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
previous.disabled = next.disabled = false;

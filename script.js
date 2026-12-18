const scenes = [
  { label: 'MUAY THAI', src: 'assets/clips/muay-thai.mp4', impactStart: 0.77, trackStart: 1.47, focusImpact: '48% 33%', focusFall: '48% 37%' },
  { label: 'BOXING', src: 'assets/clips/boxing.mp4', impactStart: 0.18, trackStart: 3.75, focusImpact: '54% 18%', focusFall: '48% 42%' },
];

const scene = document.querySelector('.opening');
const sceneVideo = document.getElementById('sceneVideo');
const scenePreload = document.getElementById('scenePreload');
const currentSport = document.getElementById('currentSport');

const playback = document.querySelector('.playback');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let paused = reducedMotion.matches;
let sceneIndex = 0;
let heroInView = true;

function setPhase(phase, item = scenes[sceneIndex]) {
  if (!sceneVideo.classList.contains(`is-${phase}`)) {
    sceneVideo.classList.remove('is-setup', 'is-impact', 'is-fall', 'is-aftermath');
    sceneVideo.classList.add(`is-${phase}`);
  }
  const focus = phase === 'fall' || phase === 'aftermath' ? item.focusFall : item.focusImpact;
  // Reframe within the video so tracking never reveals the edge of the frame.
  sceneVideo.style.objectPosition = focus;
  sceneVideo.style.transformOrigin = focus;
}

function updatePhase() {
  const item = scenes[sceneIndex];
  const time = sceneVideo.currentTime;
  const aftermathStart = Number.isFinite(sceneVideo.duration) ? sceneVideo.duration - 0.48 : Infinity;
  if (time < item.impactStart) setPhase('setup', item);
  else if (time < item.trackStart) setPhase('impact', item);
  else if (time < aftermathStart) setPhase('fall', item);
  else setPhase('aftermath', item);
}

function preloadNextScene() {
  const next = scenes[(sceneIndex + 1) % scenes.length];
  if (scenePreload.src !== new URL(next.src, document.baseURI).href) {
    scenePreload.src = next.src;
    scenePreload.load();
  }
}

function playScene(index) {
  sceneIndex = index % scenes.length;
  const item = scenes[sceneIndex];
  sceneVideo.pause();
  sceneVideo.src = item.src;
  sceneVideo.load();
  currentSport.textContent = item.label;
  setPhase('setup', item);
  if (!paused && heroInView && document.visibilityState === 'visible') {
    startVideo();
  }
  if (!paused) preloadNextScene();
}

function syncPlayback() {
  const shouldPlay = !paused && heroInView && document.visibilityState === 'visible';
  if (!shouldPlay) {
    sceneVideo.pause();
    return;
  }
  if (sceneVideo.paused) startVideo();
}

sceneVideo.addEventListener('timeupdate', updatePhase);
sceneVideo.addEventListener('ended', () => playScene((sceneIndex + 1) % scenes.length));
sceneVideo.addEventListener('loadedmetadata', updatePhase);
window.addEventListener('resize', updatePhase);
document.addEventListener('visibilitychange', syncPlayback);
if ('IntersectionObserver' in window) {
  const sceneObserver = new IntersectionObserver(([entry]) => {
    heroInView = entry.isIntersecting && entry.intersectionRatio > 0.05;
    syncPlayback();
  }, { threshold: [0, 0.05, 0.2] });
  sceneObserver.observe(scene);
}


function showPlaybackState() {
  playback.setAttribute('aria-label', paused ? 'Play highlights' : 'Pause highlights');
  playback.classList.toggle('is-paused', paused);
}

function startVideo() {
  sceneVideo.play().catch(error => {
    if (error.name === 'NotAllowedError') {
      paused = true;
      showPlaybackState();
    }
  });
}

playback.addEventListener('click', () => {
  paused = !paused;
  showPlaybackState();
  syncPlayback();
  if (!paused) preloadNextScene();
});
reducedMotion.addEventListener('change', event => {
  paused = event.matches;
  showPlaybackState();
  syncPlayback();
});

showPlaybackState();
playScene(0);

const toggle = document.querySelector('.menu-toggle');
const navigation = document.getElementById('navigation');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}

toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    toggle.focus();
  }
});

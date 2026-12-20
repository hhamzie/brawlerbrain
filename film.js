// The native poster stays in place until playback. Pausing leaves the frame intact.
const allMotion = document.querySelector('.motion-all');
const clips = [];

function showAction(button, enabled, subject) {
  const action = enabled ? 'Pause' : 'Play';
  const label = action + ' ' + subject;
  if (button.getAttribute('aria-label') === label) return;
  button.setAttribute('aria-label', label);
  button.querySelector('use').setAttribute('href', 'assets/icons.svg#' + action.toLowerCase());
  if (button === allMotion) button.lastChild.textContent = label;
}

function syncAll() {
  showAction(allMotion, clips.some(clip => clip.enabled), 'all clips');
}

for (const video of document.querySelectorAll('.guard video')) {
  const frame = video.parentElement;
  const sport = frame.querySelector('.discipline').textContent;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'motion';
  toggle.append(allMotion.querySelector('svg').cloneNode(true));
  frame.append(toggle);
  video.defaultPlaybackRate = video.playbackRate = 0.86;
  let visible = false;
  let enabled = false;

  function syncPlayback() {
    if (!visible || !enabled || document.hidden) {
      video.pause();
    } else if (video.paused) {
      video.play().catch(error => {
        if (error.name !== 'AbortError') stop();
      });
    }
  }

  function setMotion(value) {
    enabled = value;
    showAction(toggle, enabled, sport);
    syncPlayback();
  }

  function stop() {
    setMotion(false);
    syncAll();
  }

  clips.push({ setMotion, get enabled() { return enabled; } });
  toggle.addEventListener('click', () => {
    setMotion(!enabled);
    syncAll();
  });
  video.addEventListener('ended', stop);
  video.addEventListener('error', stop);
  document.addEventListener('visibilitychange', syncPlayback);
  showAction(toggle, false, sport);
  new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting;
    syncPlayback();
  }).observe(frame);
}

function setAllMotion(enabled) {
  for (const clip of clips) clip.setMotion(enabled);
  syncAll();
}
allMotion.addEventListener('click', () => setAllMotion(!clips.some(clip => clip.enabled)));
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', event => {
  if (event.matches) setAllMotion(false);
});
syncAll();
allMotion.disabled = false;

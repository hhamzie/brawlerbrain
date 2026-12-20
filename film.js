// Every visible panel runs independently. A stopped panel shows its contact frame.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
for (const video of document.querySelectorAll('.guard video')) {
  const frame = video.parentElement;
  frame.style.backgroundImage = 'url("' + video.poster + '")';
  // Apply the same modest slowdown on first load and on media reloads.
  video.defaultPlaybackRate = video.playbackRate = 0.86;
  comicImpact(frame);
  let visible = false;
  let enabled = !reducedMotion.matches;

  function syncPlayback() {
    if (visible && enabled && !document.hidden) {
      video.play().catch(() => frame.classList.remove('playing'));
    } else {
      video.pause();
      frame.classList.remove('playing');
    }
  }

  video.addEventListener('playing', () => frame.classList.toggle('playing', !video.paused));
  video.addEventListener('pause', () => frame.classList.remove('playing'));
  video.addEventListener('error', () => frame.classList.remove('playing'));
  const toggle = document.createElement('button');
  toggle.className = 'motion';
  const sport = frame.querySelector('.discipline').textContent;
  function setMotion(value) {
    enabled = value;
    toggle.textContent = (enabled ? 'Pause ' : 'Play ') + sport;
    syncPlayback();
  }
  toggle.addEventListener('click', () => setMotion(!enabled));
  frame.append(toggle);
  reducedMotion.addEventListener('change', () => setMotion(!reducedMotion.matches));
  document.addEventListener('visibilitychange', syncPlayback);
  setMotion(enabled);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(frame);
}

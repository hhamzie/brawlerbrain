(() => {
  const video = document.querySelector('.guard video');
  const effect = createImpactLayer(document.querySelector('.guard .impact'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let onScreen = false;

  function sync() {
    if (reduced.matches || !onScreen || document.hidden) {
      video.pause();
      effect.stop();
      effect.clear();
      return;
    }
    // The poster remains in place if a device blocks muted playback.
    video.play().catch(() => {});
  }
  video.addEventListener('playing', () => effect.follow(video));
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  }).observe(video);
})();

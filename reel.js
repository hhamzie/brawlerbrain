(async () => {
  // The unbuilt repository is also served by GitHub Pages. Keep review media
  // inert there and in fresh local checkouts without the optional footage.
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)) return;
  const template = document.getElementById('review-film');
  const sources = template.content.querySelectorAll('video');
  const available = await Promise.all([...sources].map(async source => {
    try {
      const response = await fetch(source.getAttribute('src'), { method: 'HEAD' });
      return response.ok && response.headers.get('content-type')?.startsWith('video/');
    } catch {
      return false;
    }
  }));
  if (!available.every(Boolean)) return;
  template.replaceWith(document.importNode(template.content, true));
  if (location.hash === '#highlights') document.getElementById('highlights').scrollIntoView({ behavior: 'instant' });

  const frame = document.querySelector('.footage');
  const clips = [...frame.querySelectorAll('video')];
  const labels = document.querySelectorAll('.disciplines li');
  const effects = createImpactLayer(frame.querySelector('.impact'));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let current = 0;
  const unavailable = new Set();

  function play() {
    const clip = clips[current];
    if (!visible || motion.matches || document.hidden) {
      clip.pause();
      effects.stop();
      effects.clear();
      return;
    }
    if (clip.error) unavailable.add(clip);
    if (clip.ended || clip.error) return advance();
    if (!clip.paused) return;
    clip.play().catch(error => {
      if (clip !== clips[current] || error.name === 'AbortError') return;
      // In low-power mode the user agent may forbid even muted playback.
      if (error.name === 'NotAllowedError') return;
      unavailable.add(clip);
      advance();
    });
  }
  function advance() {
    effects.stop();
    effects.clear();
    if (unavailable.size === clips.length) return;
    do { current = (current + 1) % clips.length; } while (unavailable.has(clips[current]));
    const clip = clips[current];
    if (clip.currentTime) clip.currentTime = 0;
    play();
  }
  clips.forEach((clip, index) => {
    clip.addEventListener('playing', () => {
      if (current !== index) return;
      // Keep the last visible frame until the next clip has started.
      clips.forEach(item => item.classList.toggle('is-current', item === clip));
      labels.forEach((item, i) => {
        if (i === index) item.setAttribute('aria-current', 'true');
        else item.removeAttribute('aria-current');
      });
      effects.follow(clip);
      const next = clips[(index + 1) % clips.length];
      if (next.preload === 'none') next.preload = 'auto';
    });
    clip.addEventListener('ended', () => { if (current === index) advance(); });
    clip.addEventListener('error', () => {
      unavailable.add(clip);
      if (current === index) advance();
    });
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  }).observe(frame);
  motion.addEventListener('change', play);
  document.addEventListener('visibilitychange', play);
})();

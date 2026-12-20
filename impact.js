// Each edit has one contact. Time, fractional position and angle of the blow.
const contacts = {
  boxing: [.63, .51, .36, 2.94],
  kickboxing: [1, .43, .39, -.21],
  'muay-thai': [.51, .26, .45, -2.97],
  mma: [.73, .71, .57, -.1],
  hema: [.84, .72, .35, .04],
  sambo: [.68, .29, .24, -2.85],
  judo: [1.02, .74, .80, 1.34]
};

function comicImpact(frame) {
  const video = frame.querySelector('video');
  const canvas = frame.querySelector('canvas');
  const [t, x, y, direction] = contacts[video.dataset.cut];
  const ctx = canvas.getContext('2d');
  let painted = false;
  let handle;

  function clear() {
    if (!painted) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    painted = false;
    frame.classList.remove('contact');
  }

  // Brush silhouettes for the contact cel and the two edges of a dissipating arc.
  const slash = new Path2D('M-85 3Q-27 -7 -7 -4L-25 -30L-3 -15L4 -61L10 -21L63 -51L29 -14L125 -31L31 0L50 9L16 9L53 62L9 24L5 42L-5 12L-39 24L-16 7Z');
  const arc = new Path2D('M-30 -91Q68 -48 42 31L48 22Q31 73 -40 91Q48 50 29 -27L27 -9Q23 -58 -30 -91Z');
  const stroke = new Path2D('M0 0 Q36 -6 100 -1 L64 0 L92 2 Q32 4 0 0');

  function paint(time) {
    const elapsed = time - t;
    if (elapsed < -.06 || elapsed >= .39) return clear();
    const { width, height } = canvas;
    const cel = Math.floor(elapsed * 24);
    const phase = Math.max(cel, 0) / 10;
    const ink = '#260f28';
    const paper = '#fff9e2';
    ctx.clearRect(0, 0, width, height);
    frame.classList.toggle('contact', cel === 0 || cel === 1);
    painted = true;
    ctx.save();
    ctx.translate(width * x, height * y);
    ctx.scale(width / 500, width / 500);
    ctx.rotate(direction);

    // Tapered smears along the incoming strike rather than a full-frame flash.
    if (cel < 4) {
      for (let i = 0; i < 11; i++) {
        ctx.save();
        ctx.translate(-30 - i * 9 + 45 * phase, (i % 2 ? -1 : 1) * (27 + (i * 13 % 70)));
        ctx.rotate(i % 2 ? .17 : -.17);
        ctx.scale(-5, i % 4 === 0 ? 1.5 : .47);
        ctx.fillStyle = i % 3 ? paper : ink;
        ctx.globalAlpha = (cel < 0 ? .4 : .9) - phase * 2;
        ctx.fill(stroke);
        ctx.restore();
      }
    }
    if (cel >= 0 && cel < 2) {
      ctx.save();
      ctx.scale(cel ? .88 : .62, cel ? .8 : .64);
      ctx.lineWidth = 4;
      ctx.strokeStyle = ink;
      ctx.stroke(slash);
      ctx.fillStyle = cel ? '#fc518d' : paper;
      ctx.fill(slash);
      ctx.scale(.65, .54);
      ctx.fillStyle = cel ? paper : '#ff5698';
      ctx.fill(slash);
      ctx.restore();
    }
    if (cel >= 1) {
      ctx.globalAlpha = 1 - phase;
      ctx.save();
      ctx.translate(18 + 104 * phase, 0);
      ctx.scale(.66 + phase, .43 + phase * 1.4);
      ctx.fillStyle = ink;
      ctx.fill(arc);
      ctx.translate(4, 0);
      ctx.fillStyle = paper;
      ctx.fill(arc);
      ctx.restore();
      // Staggered flecks travel with the strike and drop under gravity.
      for (let i = 0; i < 27; i++) {
        ctx.save();
        const angle = (i * 2.39996 % 3.8) - 1.9;
        const d = (70 + (i * 113 % 220)) * Math.sqrt(phase);
        ctx.translate(d * Math.cos(angle), d * Math.sin(angle) + phase * phase * 52);
        ctx.rotate(angle + phase * .35);
        ctx.scale((1 - phase) * (.06 + (i % 5) * .135), (i % 4 + 1) * .34);
        ctx.fillStyle = i % 6 === 0 ? '#ff6199' : i % 3 ? paper : ink;
        ctx.fill(stroke);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function next(now, info) {
    handle = undefined;
    if (video.paused || video.ended) return;
    paint(info ? info.mediaTime : video.currentTime);
    if (!video.paused && !video.ended) schedule();
  }
  function schedule() {
    if (handle !== undefined) return;
    handle = video.requestVideoFrameCallback ? video.requestVideoFrameCallback(next) : requestAnimationFrame(next);
  }
  video.addEventListener('playing', schedule);
  video.addEventListener('pause', () => {
    if (handle !== undefined) {
      if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(handle);
      else cancelAnimationFrame(handle);
    }
    handle = undefined;
    clear();
  });
  new ResizeObserver(() => {
    const scale = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
  }).observe(frame);
}

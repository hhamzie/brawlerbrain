// Each cue uses the first contact frame and a position in the uncropped source.
const contacts = {
  'High guard': [
    { start: 9 * 1001 / 24000, x: .548, y: .52, direction: -42, size: .60, duration: .18 },
    { start: 37 * 1001 / 24000, x: .60, y: .50, direction: -157, size: .58, duration: .18 },
    { start: 64 * 1001 / 24000, x: .597, y: .706, direction: -48, size: .60, duration: .18 }
  ],
  'Muay Thai': [
    { start: 24 / 60, x: .293, y: .425, direction: -165, size: 1, duration: .205 }
  ],
  'Boxing': [
    { start: 5 / 30, x: .265, y: .312, direction: -158, size: .83, duration: .205 },
    { start: 10 / 30, x: .48, y: .315, direction: -12, size: .52, duration: .205 }
  ],
  'MMA': [
    { start: 53 / 60, x: .704, y: .439, direction: -19, size: .96, duration: .205 }
  ],
  'Combat Sambo': [
    { start: 24 / 30, x: .29, y: .183, direction: -149, size: .83, duration: .205 }
  ],
  'Judo': [
    { start: 40 / 30, x: .947, y: .82, direction: 66, size: 1.12, duration: .205 }
  ],
  'HEMA': [
    { start: 24 / 30, x: .76, y: .422, direction: -24, size: .86, duration: .205 }
  ]
};

function createImpactLayer(canvas) {
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let source, frameId, painted = false;
  let fit, offsetX, offsetY;

  function clear() {
    if (painted) ctx.clearRect(0, 0, canvas.width, canvas.height);
    painted = false;
  }

  function paint(time) {
    clear();
    if (!source || !source.videoWidth || motion.matches) return;
    for (const cue of contacts[source.dataset.sport]) {
      const phase = (time - cue.start) / cue.duration;
      if (phase < -.0001 || phase >= 1) continue;

      // Apply the player's fixed object-fit and object-position to the source point.
      const { width, height } = canvas;
      const { videoWidth, videoHeight } = source;
      const scale = fit(width / videoWidth, height / videoHeight);
      const x = (width - videoWidth * scale) * offsetX + cue.x * videoWidth * scale;
      const y = (height - videoHeight * scale) * offsetY + cue.y * videoHeight * scale;
      ctx.save();
      ctx.translate(x, y);
      const unit = width / 440 * cue.size;
      ctx.scale(unit, unit);
      ctx.rotate(cue.direction * Math.PI / 180);
      drawHit(ctx, Math.max(0, phase));
      ctx.restore();
      painted = true;
    }
  }

  function drawFrame(now, info) {
    frameId = undefined;
    paint(info ? info.mediaTime : source.currentTime);
    if (!source.paused && !source.ended) schedule();
  }

  function schedule() {
    if (frameId !== undefined || motion.matches) return;
    frameId = source.requestVideoFrameCallback
      ? source.requestVideoFrameCallback(drawFrame)
      : requestAnimationFrame(drawFrame);
  }

  function stop() {
    if (frameId !== undefined) {
      if (source.cancelVideoFrameCallback) source.cancelVideoFrameCallback(frameId);
      else cancelAnimationFrame(frameId);
      frameId = undefined;
    }
  }

  function follow(video) {
    stop();
    source = video;
    const style = getComputedStyle(video);
    fit = style.objectFit === 'contain' ? Math.min : Math.max;
    [offsetX, offsetY] = style.objectPosition.split(' ').map(value => parseFloat(value) / 100);
    paint(source.currentTime);
    if (!source.paused) schedule();
  }

  new ResizeObserver(() => {
    const density = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    if (source) paint(source.currentTime);
  }).observe(canvas);
  motion.addEventListener('change', () => { if (source) follow(source); });
  return { follow, stop, clear };
}

// A momentary white glint and three tapered strokes leave the contact visible.
// Media time drives every mark so the cue stays in step at both 30 and 60 fps.
function drawHit(ctx, t) {
  const travel = 1 - (1 - t) ** 2;
  ctx.globalAlpha = Math.min(1, (1 - t) * 2);
  ctx.fillStyle = '#fffaf4';
  if (t < .4) {
    ctx.save();
    const scale = 1 - t / .4;
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(-23, 0);
    ctx.quadraticCurveTo(-2, -2, 0, -19);
    ctx.quadraticCurveTo(2, -2, 27, 0);
    ctx.quadraticCurveTo(2, 2, 0, 19);
    ctx.quadraticCurveTo(-2, 2, -23, 0);
    ctx.fill();
    ctx.restore();
  }
  for (const [angle, length, offset] of [[-.78, 34, 3], [-.08, 54, 0], [.54, 28, 4]]) {
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(12 + 50 * travel + offset, 0);
    ctx.scale(1 - travel * .66, 1 - t * .6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length - 3, -3.7);
    ctx.quadraticCurveTo(length + 3, 0, length - 3, 3.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// Local edits are 30 fps. Use the decoded frame, independent of playback speed.
// The contact point is a fraction of the full image, including the judo sidebars.
const contacts = {
  boxing:      { at: 13, x: .58,  y: .45, angle: -2.20, frames: 10, draw: hook },
  'muay-thai': { at: 16, x: .26,  y: .54, angle: -2.92, frames: 14, draw: spray },
  kickboxing:  { at: 31, x: .42,  y: .42, angle: -.29,  frames: 12, draw: scythe },
  mma:         { at: 22, x: .70,  y: .55, angle: -.32,  frames: 12, draw: pressure },
  hema:        { at: 26, x: .74,  y: .36, angle: -.31,  frames: 13, draw: steel },
  sambo:       { at: 21, x: .35,  y: .34, angle: -2.88, frames: 10, draw: snap },
  judo:        { at: 38, x: .747, y: .93, angle: 0,     frames: 13, draw: landing }
};

const plum = '#2b0e26', ivory = '#fff9e7', pink = '#ff4f91', gold = '#ffbc38';
const flick = new Path2D('M0 0Q24 -3 56 -2L100 0L84 2L93 3Q54 6 0 0');
const curve = new Path2D('M-103 -75Q-23 -38 0 5Q-26 -55 -103 -75');
const star = new Path2D('M-95 0Q-3 -4 0 -12L5 -67L10 -10Q13 -3 89 0Q14 4 8 8L3 79L-1 14Q-4 3 -95 0');
const burst = new Path2D('M-52 -6L-14 -10L-32 -44L-5 -23L2 -81L11 -18L64 -61L33 -17L99 -13L28 4L76 33L19 20L27 59L-4 20L-39 34L-20 7Z');
const edge = new Path2D('M-216 60C-75 -16 16 -18 117 -9L84 -5L140 -2C8 -1 -71 3 -216 60');
const crescent = new Path2D('M-36 -128Q39 -71 36 -12L41 -36Q46 44 -30 112Q38 29 16 -45L25 -31Q11 -85 -36 -128');
const bolt = new Path2D('M-126 -19L-48 -20L-57 -6L4 -16L-2 -4L92 -27L77 -12L152 -34L60 1L69 -10L-23 14L-16 1L-79 7L-66 -9Z');
const dust = new Path2D('M0 0L-43 -11L-25 -13L-66 -40Q-48 -41 -31 -33Q-24 -58 0 -41Q16 -43 16 -27Q36 -32 43 -11L69 -2Z');

function mark(ctx, shape, color, x, y, sx, sy, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(sx, sy);
  ctx.fillStyle = color;
  ctx.fill(shape);
  ctx.restore();
}

// A short, asymmetric punch accent rises with the glove.
function hook(ctx, p) {
  const size = .8 * (1 - p);
  if (p < .4) {
    mark(ctx, burst, plum, 4, 1, size, size);
    mark(ctx, burst, pink, 3, 0, size * .87, size * .87);
    mark(ctx, burst, ivory, 0, 0, size * .64, size * .64);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * .49;
    const d = 30 + (120 + i % 3 * 45) * p;
    mark(ctx, flick, i % 3 ? ivory : pink, d * Math.cos(a), d * Math.sin(a), size * .7, size * 1.4, a);
  }
}

// Follow the spray already in the Muay Thai footage, fanning up off the jaw.
function spray(ctx, p) {
  if (p < .3) {
    mark(ctx, curve, plum, 4, 0, 1.8, .53, .06);
    mark(ctx, curve, ivory, 5, 1, 1.85, .54, .06);
  }
  for (let i = 0; i < 35; i++) {
    const a = .1 + (i * 1.6316 % 2.64);
    const distance = (34 + i * 67 % 175) * Math.sqrt(p + .05);
    const x = distance * Math.cos(a), y = distance * Math.sin(a) - p * p * 61;
    const radius = (1 - p) * (i % 4 + 1);
    mark(ctx, flick, i % 5 ? ivory : '#ffc2dd', x, y, radius * .109, radius * .23, a);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = ivory;
    ctx.fill();
  }
}

// Two long, tapering brush strokes follow the arc of the shin.
function scythe(ctx, p) {
  const x = 148 * p, size = Math.max(0, 1 - p * 1.35);
  mark(ctx, edge, plum, x - 9, 2, 1.05, 1.4 * size, .04);
  mark(ctx, edge, gold, x - 6, 0, 1.06, 1.22 * size, .04);
  mark(ctx, edge, ivory, x, 0, 1, size, .04);
  mark(ctx, edge, ivory, x + 11, 17 + p * 42, .69, .7 * size, -.17);
  mark(ctx, star, ivory, x, 0, size * .48, size * .93, -.12);
}

// A bent double wave rolls through the raised guard.
function pressure(ctx, p) {
  for (let i = 0; i < 2; i++) {
    const q = p - i * .19;
    if (q < 0) continue;
    const x = q * 108, h = .45 + 1.18 * q, w = 1 - q;
    mark(ctx, crescent, plum, x + 3, 0, w, h);
    mark(ctx, crescent, i ? pink : ivory, x, 0, w, h);
    mark(ctx, crescent, ivory, x - 22, -6, -.36 * w, h * .71);
  }
}

// A glint slides along the mesh, briefly catching again as the blade drops.
function steel(ctx, p) {
  const glint = p < .5 ? 1 - p * 2 : .65 * (1 - p) * 2;
  mark(ctx, star, '#9ddfff', 0, -p * 14, glint * 1.5, glint * 1.1, -.04);
  mark(ctx, star, ivory, 0, -p * 14, glint * 1.2, glint * .8, .09);
  for (let i = 0; i < 16; i++) {
    const a = (i % 2 ? 1 : -1) * (.46 + i * .16);
    const r = Math.sqrt(p + .018) * (68 + i * 53 % 104);
    const x = r * Math.cos(a), y = r * Math.sin(a) + 69 * p * p;
    mark(ctx, flick, gold, x, y, -.62 * (1 - p), .76, a + p * .6);
    mark(ctx, flick, ivory, x, y, -.38 * (1 - p), .38, a + p * .6);
  }
}

// Broken lightning follows the sudden sideways snap of the red headguard.
function snap(ctx, p) {
  const dx = p * 123, h = 1 - p;
  mark(ctx, bolt, plum, dx, 1, 1.06, h * 1.5, .22);
  mark(ctx, bolt, pink, dx, 0, 1, h * 1.2, .22);
  mark(ctx, bolt, ivory, dx, 0, .97, h * .7, .22);
  mark(ctx, bolt, ivory, dx - 14, -25 - 48 * p, .6, h * .64, -.11);
  mark(ctx, bolt, pink, dx + 9, 18 + 60 * p, .64, -h * .7, .34);
}

// Anchor the rebound to the mat. The impact is very close to the bottom edge.
function landing(ctx, p) {
  for (const side of [-1, 1]) {
    const spread = Math.sqrt(p + .04);
    mark(ctx, flick, ivory, 0, 0, side * spread * 2.7, (1 - p) * 2.2);
    for (let i = 0; i < 3; i++) {
      const x = side * (40 + i * 60) * spread, y = -p * (20 + i * 35);
      const size = (.48 + i * .14) * (1 - p * .63);
      mark(ctx, dust, plum, x, y - 3, side * size, size);
      mark(ctx, dust, ivory, x, y, side * size, size);
    }
  }
  for (let i = -3; i <= 3; i++) {
    mark(ctx, flick, i % 2 ? ivory : gold, i * 12, -p * 95, .82 * (1 - p), .77, -1.57 + i * .39);
  }
}

function comicImpact(frame) {
  const video = frame.querySelector('video');
  const canvas = frame.querySelector('canvas');
  const cue = contacts[video.dataset.cut];
  const ctx = canvas.getContext('2d');
  let painted = false;
  let handle;

  function clear() {
    if (painted) ctx.clearRect(0, 0, canvas.width, canvas.height);
    painted = false;
  }

  function paint(time) {
    const age = Math.round(time * 30) - cue.at;
    clear();
    if (age < 0 || age >= cue.frames) return;
    const { width, height } = canvas;
    const p = age / cue.frames;
    ctx.save();
    ctx.translate(width * cue.x, height * cue.y);
    ctx.scale(width / 480, width / 480);
    ctx.rotate(cue.angle);
    ctx.globalAlpha = 1 - p * p;
    cue.draw(ctx, p);
    ctx.restore();
    painted = true;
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

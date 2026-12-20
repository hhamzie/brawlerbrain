// The reel and its transparent overlay share the same 4:3 frame.
// Each row specifies a 30 fps contact frame, position, strike angle, art and duration.
const contacts = [
  [21, .29, .49, -2.91, spray, 11],     // Muay Thai high kick
  [84, .315, .319, -2.97, snap, 8],     // Combat sambo counter
  [142, .42, .46, -.35, scythe, 9],     // Kickboxing high kick
  [191, .724, .448, -.4, pressure, 10]  // MMA head kick
];

const plum = '#2b0e26', ivory = '#fff9e7', pink = '#ff4f91', gold = '#ffbc38';
const flick = new Path2D('M0 0Q24 -3 56 -2L100 0L84 2L93 3Q54 6 0 0');
const curve = new Path2D('M-103 -75Q-23 -38 0 5Q-26 -55 -103 -75');
const star = new Path2D('M-95 0Q-3 -4 0 -12L5 -67L10 -10Q13 -3 89 0Q14 4 8 8L3 79L-1 14Q-4 3 -95 0');
const edge = new Path2D('M-216 60C-75 -16 16 -18 117 -9L84 -5L140 -2C8 -1 -71 3 -216 60');
const crescent = new Path2D('M-36 -128Q39 -71 36 -12L41 -36Q46 44 -30 112Q38 29 16 -45L25 -31Q11 -85 -36 -128');
const bolt = new Path2D('M-126 -19L-48 -20L-57 -6L4 -16L-2 -4L92 -27L77 -12L152 -34L60 1L69 -10L-23 14L-16 1L-79 7L-66 -9Z');

function mark(ctx, shape, color, x, y, sx, sy, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(sx, sy);
  ctx.fillStyle = color;
  ctx.fill(shape);
  ctx.restore();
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
  ctx.scale(.84, .84);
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

// Broken lightning follows the sudden sideways snap of the red headguard.
function snap(ctx, p) {
  ctx.scale(.62, .54);
  const dx = p * 123, h = 1 - p;
  mark(ctx, bolt, plum, dx, 1, 1.06, h * 1.5, .22);
  mark(ctx, bolt, pink, dx, 0, 1, h * 1.2, .22);
  mark(ctx, bolt, ivory, dx, 0, .97, h * .7, .22);
  mark(ctx, bolt, ivory, dx - 14, -25 - 48 * p, .6, h * .64, -.11);
  mark(ctx, bolt, pink, dx + 9, 18 + 60 * p, .64, -h * .7, .34);
}

// Ink at the edges converges on the hit, keeping the middle of the shot clear.
function speedLines(ctx, x, y, angle, p) {
  for (let i = 0; i < 31; i++) {
    const a = angle + i * 2.4;
    const dx = Math.cos(a), dy = Math.sin(a);
    const edgeX = (dx > 0 ? 1 - x : x) * 480 / Math.abs(dx);
    const edgeY = (dy > 0 ? 1 - y : y) * 360 / Math.abs(dy);
    const edge = Math.min(edgeX, edgeY);
    const r = Math.max(84, edge * (.51 + i * 23 % 37 / 100 + p * .6));
    if (r >= edge) continue;
    const w = i % 4 ? .55 : 1.8;
    mark(ctx, flick, plum, dx * r, dy * r + 1, 3, w + .6, a);
    mark(ctx, flick, i % 5 ? ivory : pink, dx * r, dy * r, 3, w, a);
    if (i % 3 === 0) mark(ctx, flick, ivory, dx * r, dy * r + 7, 2, .45, a + .02);
  }
}

function createImpactLayer(canvas) {
  const ctx = canvas?.getContext('2d');
  let painted = false;
  return function paint(frame) {
    if (!ctx) return;
    const cue = contacts.findLast(([start]) => frame >= start);
    if (painted) ctx.clearRect(0, 0, canvas.width, canvas.height);
    painted = false;
    if (!cue) return;
    const [start, x, y, angle, draw, duration] = cue;
    const age = frame - start;
    if (age >= duration) return;
    const p = age / duration;
    ctx.save();
    ctx.translate(canvas.width * x, canvas.height * y);
    ctx.scale(canvas.width / 480, canvas.height / 360);
    if (age < 5) {
      ctx.globalAlpha = .85 * (1 - age / 5);
      speedLines(ctx, x, y, angle, p);
    }
    // Leave the first two contact frames clear so the strike reads before the accent.
    if (age >= 2) {
      ctx.rotate(angle);
      ctx.globalAlpha = 1 - p * p;
      draw(ctx, p);
    }
    ctx.restore();
    painted = true;
  };
}

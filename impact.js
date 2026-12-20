// The reel and its transparent overlay share the same 4:3 frame.
// Each row specifies a 30 fps contact frame, position, strike angle, art and duration.
const contacts = [
  [17, .298, .506, -2.91, spray, 10],   // Muay Thai high kick
  [70, .29, .476, -3.04, cross, 8],      // Boxing counter at ringside
  [115, .734, .432, -.4, pressure, 9],   // MMA head kick
  [174, .352, .385, -2.97, snap, 8]      // Combat sambo counter
];

const plum = '#2b0e26', ivory = '#fff9e7', pink = '#ff4f91', gold = '#ffbc38';
const flick = new Path2D('M0 0Q24 -3 56 -2L100 0L84 2L93 3Q54 6 0 0');
const shard = new Path2D('M0 0L36 -6L32 -2L94 -10L56 -3L64 -1L25 4Z');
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

// Extend the real plume of sweat above the head, leaving the strike in view.
function spray(ctx, p) {
  for (let i = 0; i < 28; i++) {
    const a = .34 + (i * 1.6316 % 1.88);
    const distance = 62 + i * 29 % 46 + (39 + i * 67 % 92) * Math.sqrt(p);
    const x = distance * Math.cos(a), y = distance * Math.sin(a);
    const size = (1 - p) * (i % 5 + 1);
    mark(ctx, flick, i % 5 ? ivory : '#ffc2dd', x, y, size * .046, size * .119, a);
  }
}

// Short ink splinters open out from the glove.
function cross(ctx, p) {
  for (let i = 0; i < 13; i++) {
    const a = i * .49 + .13;
    const r = 54 + (39 + i * 19 % 41) * p;
    const x = r * Math.cos(a), y = r * Math.sin(a);
    const length = (.43 + i * 31 % 54 / 100) * (1 - p * p);
    mark(ctx, shard, plum, x + 1, y + 1, length, 1.38 - p, a);
    mark(ctx, shard, i % 3 ? ivory : gold, x, y, length, 1.08 - p, a);
  }
}

// The wave travels past the guard as the fighter recoils.
function pressure(ctx, p) {
  for (let i = 0; i < 2; i++) {
    const q = p - i * .22;
    if (q < 0) continue;
    const x = 68 + q * 120, h = .55 + .77 * q, w = 1 - q;
    mark(ctx, crescent, plum, x + 3, 0, w, h);
    mark(ctx, crescent, i ? pink : ivory, x, 0, w, h);
    mark(ctx, crescent, ivory, x - 8, -6, -.28 * w, h * .71);
  }
}

// Lightning splits above and below the red headguard.
function snap(ctx, p) {
  for (const side of [-1, 1]) {
    const x = 36 + p * 107, y = side * (69 + p * 40);
    const sx = .68 - p * .33, sy = side * (1 - p);
    mark(ctx, bolt, plum, x, y + 1, sx, sy, side * .22);
    mark(ctx, bolt, pink, x, y, sx, sy * .8, side * .22);
    mark(ctx, bolt, ivory, x, y, sx * .99, sy * .43, side * .22);
  }
}

// Ink at the edges converges on the hit, keeping the middle of the shot clear.
function speedLines(ctx, x, y, angle, p) {
  for (let i = 0; i < 31; i++) {
    const a = angle + i * 2.4;
    const dx = Math.cos(a), dy = Math.sin(a);
    const edgeX = (dx > 0 ? 1 - x : x) * 480 / Math.abs(dx);
    const edgeY = (dy > 0 ? 1 - y : y) * 360 / Math.abs(dy);
    const edge = Math.min(edgeX, edgeY);
    const r = Math.max(95, edge * (.56 + i * 23 % 37 / 100 + p * .63));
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
    // Edge lines lead by two frames. The accents travel away from the point of contact.
    if (age >= 2) {
      ctx.rotate(angle);
      ctx.globalAlpha = 1 - p * p;
      draw(ctx, (age - 2) / (duration - 2));
    }
    ctx.restore();
    painted = true;
  };
}

// The reel and its transparent overlay share the same 4:3 frame.
// Each row specifies a 30 fps contact frame, position, strike angle, art and duration.
const contacts = [
  // Boxing
  [14, 0.595, 0.331, -1.13, jab, 5],
  [24, 0.66, 0.299, -0.18, hook, 8],
  [41, 0.368, 0.327, -2.68, hook, 8],
  [81, 0.438, 0.365, -2.96, jab, 5],
  [89, 0.687, 0.381, -0.4, snap, 6],
  [124, 0.625, 0.4, -0.19, snap, 8],
  [168, 0.479, 0.363, 3.04, hook, 8],
  // Muay Thai
  [215, 0.29, 0.48, -2.91, scythe, 10],
  [277, 0.329, 0.54, -2.98, spray, 12],
  // Kickboxing
  [333, 0.199, 0.255, -2.78, hook, 6],
  [376, 0.144, 0.414, -2.98, jab, 5],
  [439, 0.253, 0.336, -2.85, jab, 5],
  [458, 0.42, 0.46, -0.35, scythe, 10],
  // MMA
  [522, 0.724, 0.448, -0.4, scythe, 10],
  [596, 0.555, 0.479, -0.36, pressure, 11],
  // Combat sambo
  [662, 0.25, 0.31, -2.84, hook, 8],
  [723, 0.315, 0.319, -2.97, snap, 8]
];

const plum = '#2b0e26', ivory = '#fff9e7', pink = '#ff4f91', gold = '#ffbc38';
const flick = new Path2D('M0 0Q24 -3 56 -2L100 0L84 2L93 3Q54 6 0 0');
const curve = new Path2D('M-103 -75Q-23 -38 0 5Q-26 -55 -103 -75');
const star = new Path2D('M-95 0Q-3 -4 0 -12L5 -67L10 -10Q13 -3 89 0Q14 4 8 8L3 79L-1 14Q-4 3 -95 0');
const burst = new Path2D('M-52 -6L-14 -10L-32 -44L-5 -23L2 -81L11 -18L64 -61L33 -17L99 -13L28 4L76 33L19 20L27 59L-4 20L-39 34L-20 7Z');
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

// A quick glint for the setup punches, saving the larger burst for the finish.
function jab(ctx, p) {
  const size = .53 * (1 - p);
  mark(ctx, star, gold, 0, 0, size, size, .17);
  mark(ctx, star, ivory, 0, 0, size * .86, size * .68, .17);
  for (const angle of [-.72, -.12, .46]) {
    const r = 17 + 97 * p;
    mark(ctx, flick, ivory, r * Math.cos(angle), r * Math.sin(angle), size, size * 1.8, angle);
  }
}

// A short, asymmetric punch accent rises with the glove.
function hook(ctx, p) {
  const size = .68 * (1 - p);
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
    if (draw !== jab && age < 5) {
      ctx.globalAlpha = .85 * (1 - age / 5);
      speedLines(ctx, x, y, angle, p);
    }
    ctx.rotate(angle);
    ctx.globalAlpha = 1 - p * p;
    draw(ctx, p);
    ctx.restore();
    painted = true;
  };
}

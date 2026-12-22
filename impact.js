// The palette ties the impact frame, speed lines and trailing debris together.
const sun =   { hot: '#ffec71', edge: '#ff5b19' };
const frost = { hot: '#83fffe', edge: '#087aff' };
const storm = { hot: '#f6b1ff', edge: '#aa42ff' };
const ember = { hot: '#ffac44', edge: '#ff124c' };

const steel = { hot: '#a0fff6', edge: '#008f88' };
const mat =   { hot: '#fff072', edge: '#c14a0a' };

// Contact frame at 30 fps, x/y, direction, palette, duration, frames to full compression, final x/y.
const contacts = [
  [16, 0.315, 0.517, -2.85, sun, 18, 4, 0.327, 0.498],  // Muay Thai
  [78, 0.303, 0.47, 3.056, frost, 18, 1, 0.294, 0.461],  // Boxing
  [131, 0.341, 0.348, 2.66, steel, 18, 2, 0.285, 0.316],  // HEMA
  [185, 0.365, 0.4, -3.02, ember, 18, 2, 0.327, 0.409],  // Combat sambo
  [257, 0.455, 0.841, 1.57, mat, 18, 1, 0.461, 0.843],   // Judo
  [303, 0.748, 0.423, -0.36, storm, 18, 3, 0.724, 0.433] // MMA
];

// All the art is in video pixels, with +X pointing along the strike.
const ink = '#10091c';
const paper = '#fffef3';
const taper = new Path2D('M0 0Q66 -1 100 -7L91 -2 105 0 77 1 93 4Q38 1 0 0');
const chip = new Path2D('M0 0L26 -8 17 -1 50 -3 21 5 23 2Z');
const spear = new Path2D('M0 0L64 -8 50 -3 118 -5 99 0 175 1 45 4 52 8Z');
const slash = new Path2D('M-32 -268Q79 -146 98 -56L100 -91Q154 90 -118 252Q93 90 74 -6L69 23Q86 -105 -32 -268');
const fire = new Path2D('M0 0Q84 -30 92 -83L95 -69Q129 -98 154 -92Q127 -84 113 -49L138 -60Q104 -13 67 -16L82 -25Q41 -7 0 0');
const fork = new Path2D('M0 0L62 -19 49 -8 137 -19 122 -1 190 -17 214 -39 202 -15 361 2 189 -3 94 17 109 -6 29 7 38 0Z');
const forkTip = new Path2D('M0 0L37 -21 28 -6 107 -62 63 -16 75 -17 15 10 23 -2Z');

function stamp(ctx, path, color, x, y, angle, sx, sy) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(sx, sy);
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.restore();
}

function speedLines(ctx, x, y, color, power) {
  if (power <= 0) return;
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4;
    const dx = Math.cos(a), dy = Math.sin(a);
    const edge = Math.min((dx >= 0 ? 960 - x : -x) / dx, (dy >= 0 ? 720 - y : -y) / dy);
    const length = edge * (.17 + (i * 29 % 52) / 100) * power;
    const r = Math.max(135, edge - length);
    if (r >= edge) continue;
    const w = i % 5 === 0 ? 3.7 : i % 3 ? .84 : 1.7;
    const sx = (edge - r) / 84;
    stamp(ctx, taper, ink, dx * r, dy * r, a, sx, w * 1.7);
    stamp(ctx, taper, i % 4 ? paper : color.hot, dx * r, dy * r, a, sx, w);
    if (!(i % 5)) stamp(ctx, taper, color.edge, dx * r, dy * r, a + .034, sx, .8);
  }
}

// Jagged energy travels out from a sharp, small core. The silhouette opens
// immediately so the foot or glove is visible inside the wave.
function discharge(ctx, color, age, peak) {
  const t = Math.max(0, age - peak);
  const r = age === 0 ? 15 : 62 + age * 10 + t * t * 2;
  const power = Math.max(0, 1 - t / 8);
  ctx.save();
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 190 + t * 20);
  glow.addColorStop(0, age === 0 ? paper : color.hot + '00');
  glow.addColorStop(.36, color.edge + '38');
  glow.addColorStop(1, color.edge + '00');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = glow;
  ctx.fillRect(-520, -520, 1040, 1040);
  ctx.restore();
  if (power <= 0) return;
  for (let i = 0; i < 16; i++) {
    const a = 2.4 * i + .075;
    const distance = r * (.83 + i * 17 % 38 / 100);
    const size = (.35 + (i * 37 % 91) / 100) * power;
    const x = Math.cos(a) * distance, y = Math.sin(a) * distance;
    stamp(ctx, spear, color.edge, x, y, a, size * 1.26, size * 2.5);
    stamp(ctx, spear, i % 3 ? paper : color.hot, x, y, a, size, size * 1.12);
  }
  if (!age) {
    stamp(ctx, spear, paper, -49, 0, 0, 2, 2);
    stamp(ctx, spear, paper, 49, 0, Math.PI, 2.8, 2);
  }
}

// The six silhouettes follow the different lines of force.
function energy(ctx, color, age, peak) {
  const t = Math.max(0, age - peak);
  const reach = 65 + age * 9 + t * t * 2.1;
  const width = Math.max(0, 1 - t / 11);
  if (!width) return;
  const paint = (path, x, y, angle, sx, sy) => {
    stamp(ctx, path, ink, x, y + 4, angle, sx * 1.02, sy * 1.36);
    stamp(ctx, path, color.edge, x, y, angle, sx, sy * 1.22);
    stamp(ctx, path, color.hot, x, y, angle, sx * .97, sy * .91);
    stamp(ctx, path, paper, x, y, angle, sx * .94, sy * .54);
  };
  for (const side of [-1, 1]) {
    if (color === steel) {
      // A blade glint and a spray of sparks split along the cut.
      const x = side * reach;
      const a = side === 1 ? 0 : Math.PI;
      paint(spear, x, 0, a, 2.7, width * 1.6);
      paint(spear, x, 12 * side, a + .08, 1.76, width * .75);
      paint(forkTip, x, 0, a - .25, 1.45, width * 1.35);
    } else if (color === mat) {
      // The shock runs across the mat and throws fragments upward.
      const a = side * Math.PI / 2;
      paint(fork, 0, side * reach, a, 1.25, side * width);
      for (let i = 0; i < 4; i++) {
        paint(chip, -t * (4 + i), side * (reach + i * 48),
          a + side * (1.1 - i * .26), (3.5 - .6 * i) * width, width * 1.45);
      }
    } else if (color === sun) {
      for (let i = 0; i < 2; i++) {
        const a = side * (i * 1.23 - .3 + t * .038);
        paint(fire, Math.cos(a) * reach, Math.sin(a) * reach, a, 1.69 + .05 * t - i * .23, -side * width);
      }
    } else if (color === storm) {
      // A leading blade and two torn afterimages sweep along the shin.
      const scale = 1.06 + t * .115;
      const a = -.66 + .094 * t + (side === 1 ? 0 : 2.5);
      const offset = reach + t * 5 - 63;
      for (let i = 0; i < 2; i++) {
        const r = (offset + 36 * i) * (side === 1 ? 1 : 1.38);
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        const w = scale * (i ? .8 : 1);
        stamp(ctx, slash, color.edge, x, y, a, scale, w);
        stamp(ctx, slash, i ? color.hot : paper, x + Math.cos(a) * 6, y + Math.sin(a) * 6, a, scale, w * .98);
      }
    } else {
      const a = (color === frost ? .12 : .72) + .03 * Math.sin(age * 1.6);
      for (const sign of [-1, 1]) {
        const theta = (side === 1 ? 0 : Math.PI) + a * sign;
        const x = Math.cos(theta) * reach, y = Math.sin(theta) * reach;
        const k = .84 + (sign === 1 ? .34 : 0) + .034 * age;
        paint(fork, x, y, theta, k, sign * width * (color === frost ? .92 : 1.35));
        paint(forkTip, x + Math.cos(theta) * 124, y + Math.sin(theta) * 124,
          theta, .94, -sign * width * 1.8);
      }
    }
  }
}

function debris(ctx, age, color) {
  for (let i = 0; i < 58; i++) {
    const a = i * 2.4 + .24;
    const v = 10 + i * 37 % 39;
    const r = 69 + v * age;
    const x = r * Math.cos(a), y = r * Math.sin(a) + .23 * age * age;
    const s = (i % 5 + 1) * .18;
    stamp(ctx, i % 3 ? chip : taper, i % 4 ? color.hot : paper, x, y, a + age * .022, s, s * 1.08);
  }
}

// Drive the camera, hold and art from the same decoded frame. No timers run
// while the user pauses the reel, or when a dialog or background tab stops it.
function createImpactLayer(canvas, video, poses) {
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  let drawn = false;
  function drawPose(panel, x, y, width = 960, height = 720) {
    const w = poses.naturalWidth / 3, h = poses.naturalHeight / 2;
    ctx.drawImage(poses, (panel % 3) * w, Math.floor(panel / 3) * h, w, h, x, y, width, height);
  }
  return function paint(frame, reduced = false, panel = -1) {
    if (drawn) ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawn = false;
    const ready = poses?.complete && poses.naturalWidth;
    const cue = contacts.find(hit => frame >= hit[0] && frame < hit[0] + hit[5]);
    if (panel >= 0 && !ready) return;
    if (!cue) {
      if (panel >= 0) {
        drawPose(panel, 0, 0, canvas.width, canvas.height);
        drawn = true;
      }
      return;
    }
    const [start, x, y, angle, color, duration, peak, endX, endY] = cue;
    const age = frame - start;
    const t = age - peak;
    const mix = reduced ? 1 : Math.min(1, age / peak);
    const cx = (x + (endX - x) * mix) * 960;
    const cy = (y + (endY - y) * mix) * 720;
    const fade = Math.min(1, (duration - age) / 7);
    const kick = reduced ? 0 : t < 0 ? .06 + mix * .07 : .21 * (1 - t / (duration - peak)) ** 2;
    const recoil = t < 0 ? 0 : Math.cos(t * 2.21) * kick * 65;
    const dx = Math.cos(angle) * recoil, dy = Math.sin(angle) * recoil;
    ctx.save();
    ctx.scale(canvas.width / 960, canvas.height / 720);
    ctx.translate(cx + dx, cy + dy);
    // Six halftone poses share one 3 × 2 sheet, in chapter order. Preparing
    // these ahead of time keeps pixel readback off the playback thread.
    const size = 1 + kick;
    ctx.save();
    ctx.scale(size, size);
    if (ready && (panel >= 0 || (t >= 0 && t < 3))) {
      drawPose(contacts.indexOf(cue), -cx, -cy);
    } else {
      ctx.drawImage(video, -cx, -cy, 960, 720);
    }
    ctx.restore();
    // Keep the ink and a stationary burst without shake, zoom or flying debris.
    if (reduced) {
      ctx.globalAlpha = Math.min(fade, (age + 1) / 4) * .8;
      ctx.rotate(angle);
      energy(ctx, color, peak, peak);
      ctx.restore();
      drawn = true;
      return;
    }
    ctx.globalAlpha = fade;
    speedLines(ctx, cx + dx, cy + dy, color, Math.max(0, 1 - Math.max(0, t) / 12));
    ctx.rotate(angle);
    if (t < 10) discharge(ctx, color, age, peak);
    ctx.globalAlpha = fade * Math.max(0, Math.min(1, (11 - t) / 5));
    energy(ctx, color, age, peak);
    ctx.globalAlpha = fade;
    debris(ctx, age, color);
    ctx.restore();
    drawn = true;
  };
}

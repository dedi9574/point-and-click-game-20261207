// Painted scenes for Wren & the Dark Lighthouse. Every room is drawn with canvas
// gradients and shapes — no image files — so the game plays fully offline.
// Layout constants live here so hotspots in story.js line up with the painting.

export const W = 1280;
export const SCENE_H = 648; // inventory strip occupies 648..800

// Deterministic pseudo-random from a seed, so stars and fireflies never flicker
// between frames and screenshots are reproducible.
export function seeded(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
function stars(ctx, seed, count, maxY, t) {
  const rnd = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x = rnd() * W, y = rnd() * maxY, r = 0.8 + rnd() * 1.8;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + i * 2.39);
    ctx.globalAlpha = tw * (0.35 + rnd() * 0.65);
    circle(ctx, x, y, r, '#fdf6d8');
  }
  ctx.globalAlpha = 1;
}
function moon(ctx, x, y, r) {
  glow(ctx, x, y, r * 3.4, 'rgba(250,240,190,0.55)', 0.8);
  circle(ctx, x, y, r, '#f7ecc4');
  circle(ctx, x - r * 0.35, y - r * 0.2, r * 0.16, '#e8d9a8');
  circle(ctx, x + r * 0.3, y + r * 0.35, r * 0.12, '#e8d9a8');
  circle(ctx, x + r * 0.45, y - r * 0.4, r * 0.09, '#e8d9a8');
}
function planks(ctx, x, y, w, h, base, dark, vertical = false) {
  ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = dark; ctx.lineWidth = 2;
  const step = 34;
  ctx.beginPath();
  if (vertical) for (let px = x + step; px < x + w; px += step) { ctx.moveTo(px, y); ctx.lineTo(px, y + h); }
  else for (let py = y + step; py < y + h; py += step) { ctx.moveTo(x, py); ctx.lineTo(x + w, py); }
  ctx.stroke();
}
function vignette(ctx) {
  const g = ctx.createRadialGradient(W / 2, SCENE_H / 2, SCENE_H * 0.42, W / 2, SCENE_H / 2, W * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(5,6,20,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SCENE_H);
}

// ---------------------------------------------------------------- character
export function paintWren(ctx, x, y, scale, facing, walkPhase, t) {
  const s = scale;
  const bob = walkPhase > 0 ? Math.abs(Math.sin(walkPhase)) * 5 : Math.sin(t * 1.6) * 1.4;
  ctx.save();
  ctx.translate(x, y);
  // soft shadow
  ctx.fillStyle = 'rgba(10,10,30,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 2, 34 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(facing * s, s);
  ctx.translate(0, -bob);
  const swing = walkPhase > 0 ? Math.sin(walkPhase) * 13 : 0;
  // boots / legs
  ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(-6 + swing, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -52); ctx.lineTo(8 - swing, -4); ctx.stroke();
  ctx.fillStyle = '#33231a';
  rr(ctx, -16 + swing, -12, 24, 11, 5); ctx.fill();
  rr(ctx, -2 - swing, -12, 24, 11, 5); ctx.fill();
  // cloak (teal, bell-shaped)
  const cloak = ctx.createLinearGradient(0, -168, 0, -40);
  cloak.addColorStop(0, '#2e7d86'); cloak.addColorStop(1, '#1c4f5e');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-14, -160);
  ctx.quadraticCurveTo(-44, -110, -40, -44);
  ctx.quadraticCurveTo(-20, -34, 0, -40);
  ctx.quadraticCurveTo(22, -34, 40, -44);
  ctx.quadraticCurveTo(42, -112, 16, -160);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-38, -50); ctx.quadraticCurveTo(0, -36, 38, -50); ctx.stroke();
  // arm reaching forward when walking
  ctx.strokeStyle = '#25616e'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(14, -138);
  ctx.quadraticCurveTo(34, -112, 30 + swing * 0.5, -86); ctx.stroke();
  circle(ctx, 30 + swing * 0.5, -84, 7, '#f2c49b');
  // satchel
  ctx.fillStyle = '#8a5a33'; rr(ctx, -38, -104, 30, 36, 7); ctx.fill();
  ctx.fillStyle = '#a06a3c'; rr(ctx, -38, -104, 30, 14, 7); ctx.fill();
  circle(ctx, -23, -92, 4, '#e8c15a');
  // scarf (mustard) with a fluttering tail
  const flutter = Math.sin(t * 3.1) * 4;
  ctx.fillStyle = '#e0a83c';
  ctx.beginPath();
  ctx.moveTo(-16, -156); ctx.quadraticCurveTo(-44, -140 + flutter, -52, -104 + flutter);
  ctx.lineTo(-34, -100); ctx.quadraticCurveTo(-28, -132, -8, -146); ctx.closePath(); ctx.fill();
  rr(ctx, -19, -168, 40, 17, 8); ctx.fill();
  ctx.fillStyle = '#c98f2a'; rr(ctx, -19, -158, 40, 4, 2); ctx.fill();
  // head + bob hair: back hair first, then face, then a fringe swoop
  ctx.fillStyle = '#5d3a24';
  ctx.beginPath(); ctx.ellipse(-2, -178, 33, 38, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, 3, -184, 26, '#f6cfa5');
  ctx.fillStyle = '#6b4429';
  ctx.beginPath();
  ctx.arc(1, -190, 29, Math.PI * 1.02, Math.PI * 2.02);
  ctx.quadraticCurveTo(28, -196, 18, -186);
  ctx.quadraticCurveTo(4, -198, -10, -190);
  ctx.quadraticCurveTo(-24, -184, -27, -196);
  ctx.closePath(); ctx.fill();
  // side locks framing the face
  ctx.beginPath(); ctx.ellipse(-24, -168, 8, 20, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(28, -170, 7, 17, -0.12, 0, Math.PI * 2); ctx.fill();
  // face: eye, cheek, smile (profile-ish three-quarter)
  circle(ctx, 14, -186, 3.2, '#2b1c12');
  ctx.globalAlpha = 0.55; circle(ctx, 20, -174, 6, '#f09a7a'); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#8a5638'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(13, -176, 7, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  // hair clip star
  ctx.fillStyle = '#ffd76a';
  ctx.save(); ctx.translate(-16, -206); ctx.rotate(0.4);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, rad = i % 2 ? 3.4 : 8;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.restore();
}

export function paintCat(ctx, x, y, scale, t, sitting = true) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(10,10,30,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 2, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  const tailSway = Math.sin(t * 2.2) * 9;
  ctx.strokeStyle = '#d9822e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-24, -14);
  ctx.quadraticCurveTo(-46, -26, -42 + tailSway, -58); ctx.stroke();
  ctx.strokeStyle = '#b8641f'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(-43 + tailSway * 0.9, -50); ctx.lineTo(-42 + tailSway, -58); ctx.stroke();
  // body
  const body = ctx.createLinearGradient(0, -64, 0, 0);
  body.addColorStop(0, '#eda04a'); body.addColorStop(1, '#d9822e');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(-4, -26, 30, 27, 0, 0, Math.PI * 2); ctx.fill();
  if (sitting) { rr(ctx, 8, -34, 11, 32, 5); ctx.fill(); rr(ctx, 22, -34, 11, 32, 5); ctx.fill(); }
  // stripes
  ctx.strokeStyle = 'rgba(150,80,25,0.65)'; ctx.lineWidth = 4;
  [-16, -4, 8].forEach((sx) => { ctx.beginPath(); ctx.moveTo(sx, -50); ctx.quadraticCurveTo(sx + 3, -38, sx, -28); ctx.stroke(); });
  // head
  circle(ctx, 16, -62, 21, '#f0a44e');
  ctx.fillStyle = '#e08a35';
  ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(3, -94); ctx.lineTo(14, -80); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(20, -80); ctx.lineTo(31, -94); ctx.lineTo(33, -74); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6c1a0';
  ctx.beginPath(); ctx.moveTo(4, -78); ctx.lineTo(5, -88); ctx.lineTo(11, -79); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(24, -79); ctx.lineTo(30, -88); ctx.lineTo(31, -77); ctx.closePath(); ctx.fill();
  // sleepy content eyes + nose
  ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(9, -62, 5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(24, -62, 5, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  ctx.fillStyle = '#c25e6e';
  ctx.beginPath(); ctx.moveTo(14, -54); ctx.lineTo(20, -54); ctx.lineTo(17, -50); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,26,0.7)'; ctx.lineWidth = 1.6;
  [[30, -52, 44, -55], [30, -48, 44, -45], [4, -52, -10, -55]].forEach(([a, b, c, d]) => {
    ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke();
  });
  // collar with bell
  ctx.strokeStyle = '#2e7d86'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(16, -48, 15, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  circle(ctx, 16, -32, 5, '#ffd76a');
  ctx.restore();
}

// ---------------------------------------------------------------- item icons
export function paintItem(ctx, id, cx, cy, s, flags = {}) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  if (id === 'matches') {
    ctx.fillStyle = '#b8433a'; rr(ctx, -30, -16, 60, 34, 5); ctx.fill();
    ctx.fillStyle = '#f3e2b8'; rr(ctx, -30, -16, 60, 13, 5); ctx.fill();
    ctx.fillStyle = '#7a2a24'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('MATCHES', 0, 12);
    // two matches poking out
    ctx.strokeStyle = '#e8c98f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, -16); ctx.lineTo(-20, -36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, -16); ctx.lineTo(4, -38); ctx.stroke();
    circle(ctx, -20, -38, 5, '#d94f30'); circle(ctx, 4, -40, 5, '#d94f30');
  } else if (id === 'oilcan') {
    const full = flags.oilFull;
    const metal = ctx.createLinearGradient(-24, 0, 24, 0);
    metal.addColorStop(0, '#7d8a96'); metal.addColorStop(0.5, '#c3ced6'); metal.addColorStop(1, '#6d7a86');
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(-22, 26); ctx.lineTo(-18, -12); ctx.quadraticCurveTo(0, -22, 18, -12);
    ctx.lineTo(22, 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#55626d'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(16, -8); ctx.quadraticCurveTo(38, -26, 44, -40); ctx.stroke();
    ctx.beginPath(); ctx.arc(-24, 4, 12, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
    rr(ctx, -9, -30, 18, 10, 3); ctx.fillStyle = '#55626d'; ctx.fill();
    // gauge window showing oil level
    ctx.fillStyle = '#2c3844'; rr(ctx, -8, -6, 16, 26, 4); ctx.fill();
    ctx.fillStyle = full ? '#f0a83c' : '#46545f';
    rr(ctx, -6, full ? -2 : 12, 12, full ? 20 : 6, 3); ctx.fill();
    ctx.fillStyle = '#33414d'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(full ? 'OIL' : 'EMPTY', 0, 40);
  } else if (id === 'key') {
    ctx.strokeStyle = '#d9a83c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-18, 0, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(34, 0); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(24, 13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(34, 17); ctx.stroke();
    circle(ctx, -18, 0, 5, '#f4cf6a');
  } else if (id === 'cloth') {
    ctx.fillStyle = '#7fb3c8';
    ctx.beginPath();
    ctx.moveTo(-30, -22); ctx.quadraticCurveTo(0, -34, 30, -20);
    ctx.quadraticCurveTo(36, 8, 24, 28); ctx.quadraticCurveTo(0, 18, -24, 28);
    ctx.quadraticCurveTo(-36, 4, -30, -22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-26, -8); ctx.quadraticCurveTo(0, -16, 28, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-24, 8); ctx.quadraticCurveTo(0, 0, 26, 10); ctx.stroke();
    ctx.fillStyle = '#eaf6fb';
    [[-14, -18], [12, 16], [20, -14]].forEach(([x, y]) => {
      ctx.save(); ctx.translate(x, y);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, rad = i % 2 ? 2 : 6;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    });
  }
  ctx.restore();
}

// ---------------------------------------------------------------- rooms
function paintCottage(ctx, st, t) {
  // warm plaster wall + floorboards
  const wall = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  wall.addColorStop(0, '#5d4a63'); wall.addColorStop(0.62, '#7a5c58'); wall.addColorStop(1, '#6b4a3a');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, SCENE_H);
  planks(ctx, 0, 470, W, SCENE_H - 470, '#7c5638', 'rgba(50,30,16,0.55)');
  ctx.fillStyle = 'rgba(255,190,110,0.10)'; ctx.fillRect(0, 462, W, 10);
  // beams
  ctx.fillStyle = '#4c3423';
  [150, 470, 790, 1110].forEach((x) => ctx.fillRect(x, 0, 26, 470));
  ctx.fillRect(0, 0, W, 30);
  // window with moon + sea
  ctx.fillStyle = '#3d2b1e'; rr(ctx, 408, 78, 224, 214, 14); ctx.fill();
  const sky = ctx.createLinearGradient(0, 90, 0, 280);
  sky.addColorStop(0, '#16224d'); sky.addColorStop(1, '#33507e');
  ctx.fillStyle = sky; rr(ctx, 420, 90, 200, 190, 10); ctx.fill();
  ctx.save(); rr(ctx, 420, 90, 200, 190, 10); ctx.clip();
  stars(ctx, 7, 40, 220, t);
  moon(ctx, 556, 142, 26);
  ctx.fillStyle = '#1d3a5f'; ctx.fillRect(420, 238, 200, 42);
  ctx.strokeStyle = 'rgba(190,220,255,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const yy = 246 + i * 8, off = Math.sin(t * 1.3 + i * 2) * 8;
    ctx.beginPath(); ctx.moveTo(436 + off, yy); ctx.lineTo(486 + off, yy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(520 - off, yy + 3); ctx.lineTo(596 - off, yy + 3); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#3d2b1e'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(520, 90); ctx.lineTo(520, 280); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(420, 185); ctx.lineTo(620, 185); ctx.stroke();
  // curtains
  ctx.fillStyle = '#9c4a52';
  ctx.beginPath(); ctx.moveTo(408, 78); ctx.quadraticCurveTo(448, 180, 428, 292); ctx.lineTo(404, 292); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(632, 78); ctx.quadraticCurveTo(592, 180, 612, 292); ctx.lineTo(636, 292); ctx.closePath(); ctx.fill();
  // fireplace (left)
  glow(ctx, 180, 430, 300, 'rgba(255,150,60,0.55)', 0.75);
  ctx.fillStyle = '#6e5548'; rr(ctx, 52, 238, 262, 300, 10); ctx.fill();
  ctx.fillStyle = '#7d6455';
  const rnd = seeded(31);
  for (let row = 0; row < 9; row++) for (let col = 0; col < 4; col++) {
    rr(ctx, 62 + col * 64 + (row % 2) * 22, 248 + row * 32, 56, 24, 6);
    ctx.globalAlpha = 0.5 + rnd() * 0.5; ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#2a1a12';
  ctx.beginPath(); ctx.moveTo(102, 538); ctx.lineTo(102, 400);
  ctx.quadraticCurveTo(183, 338, 264, 400); ctx.lineTo(264, 538); ctx.closePath(); ctx.fill();
  // logs + flames
  ctx.fillStyle = '#4c2f1c';
  rr(ctx, 126, 506, 116, 20, 9); ctx.fill();
  rr(ctx, 140, 488, 92, 18, 9); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const fx = 140 + i * 22, fh = 66 + Math.sin(t * 6 + i * 1.7) * 16 + (i % 2) * 22;
    const fg = ctx.createLinearGradient(0, 512, 0, 512 - fh);
    fg.addColorStop(0, 'rgba(255,110,30,0.95)');
    fg.addColorStop(0.55, 'rgba(255,180,60,0.9)');
    fg.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(fx - 15, 512);
    ctx.quadraticCurveTo(fx - 6, 512 - fh * 0.6, fx + Math.sin(t * 5 + i) * 6, 512 - fh);
    ctx.quadraticCurveTo(fx + 8, 512 - fh * 0.55, fx + 15, 512);
    ctx.closePath(); ctx.fill();
  }
  // mantel + matches + clock + plant
  ctx.fillStyle = '#4c3423'; rr(ctx, 40, 222, 286, 20, 6); ctx.fill();
  if (!st.flags.tookMatches) paintItem(ctx, 'matches', 238, 200, 0.62, st.flags);
  circle(ctx, 120, 188, 30, '#e8dcc0');
  ctx.strokeStyle = '#4c3423'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(120, 188, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(120, 188); ctx.lineTo(120, 168); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(120, 188); ctx.lineTo(136, 196); ctx.stroke();
  ctx.fillStyle = '#b85c48'; rr(ctx, 288, 196, 30, 26, 4); ctx.fill();
  ctx.strokeStyle = '#4d7d4a'; ctx.lineWidth = 4;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(303, 198);
    ctx.quadraticCurveTo(288 + i * 8, 168, 282 + i * 11, 156 - (i % 2) * 12); ctx.stroke();
  }
  // picture frame
  ctx.fillStyle = '#4c3423'; rr(ctx, 700, 96, 150, 116, 6); ctx.fill();
  const pic = ctx.createLinearGradient(0, 106, 0, 202);
  pic.addColorStop(0, '#2b4470'); pic.addColorStop(1, '#7fa8c9');
  ctx.fillStyle = pic; rr(ctx, 710, 106, 130, 96, 4); ctx.fill();
  ctx.fillStyle = '#f2ead2';
  ctx.beginPath(); ctx.moveTo(762, 202); ctx.lineTo(776, 128); ctx.lineTo(790, 202); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c24a4a'; ctx.fillRect(768, 150, 16, 12); ctx.fillRect(765, 176, 22, 12);
  glow(ctx, 776, 122, 42, 'rgba(255,230,150,0.8)', 0.8);
  // table with teapot + mug + book
  ctx.fillStyle = '#5d4028';
  rr(ctx, 736, 424, 280, 22, 6); ctx.fill();
  ctx.fillRect(756, 446, 20, 104); ctx.fillRect(976, 446, 20, 104);
  ctx.fillStyle = '#a8433f';
  ctx.beginPath(); ctx.ellipse(876, 448, 118, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c2554f';
  ctx.beginPath(); ctx.ellipse(876, 444, 118, 14, 0, 0, Math.PI * 2); ctx.fill();
  // teapot
  ctx.fillStyle = '#2e7d86';
  ctx.beginPath(); ctx.ellipse(828, 398, 40, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(792, 392); ctx.quadraticCurveTo(762, 378, 758, 356);
  ctx.quadraticCurveTo(780, 362, 798, 378); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#25616e'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(874, 396, 18, -1.2, 1.2); ctx.stroke();
  circle(ctx, 828, 366, 9, '#25616e');
  // steam
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const sx = 818 + i * 20, sway = Math.sin(t * 2.4 + i * 2.1) * 6;
    ctx.beginPath(); ctx.moveTo(sx, 348);
    ctx.quadraticCurveTo(sx + sway, 326, sx - sway, 304); ctx.stroke();
  }
  // mug + book
  ctx.fillStyle = '#e0a83c'; rr(ctx, 916, 396, 34, 30, 5); ctx.fill();
  ctx.strokeStyle = '#c98f2a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(956, 410, 10, -1.2, 1.2); ctx.stroke();
  ctx.fillStyle = '#5d6fa8'; rr(ctx, 952, 408, 56, 16, 3); ctx.fill();
  ctx.fillStyle = '#f3e2b8'; rr(ctx, 956, 411, 48, 10, 2); ctx.fill();
  // shelf with jars + oil can
  ctx.fillStyle = '#4c3423';
  rr(ctx, 1006, 268, 158, 14, 5); ctx.fill();
  rr(ctx, 1006, 368, 158, 14, 5); ctx.fill();
  const jarCols = ['#c96f4a', '#7fae7a', '#c9a44a', '#8a6fae'];
  jarCols.forEach((c, i) => {
    ctx.fillStyle = c; rr(ctx, 1018 + i * 38, 232, 28, 36, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; rr(ctx, 1022 + i * 38, 238, 7, 24, 3); ctx.fill();
  });
  if (!st.flags.tookOilcan) paintItem(ctx, 'oilcan', 1078, 330, 0.85, st.flags);
  ctx.fillStyle = '#7a4a5e'; rr(ctx, 1122, 322, 34, 46, 5); ctx.fill();
  ctx.fillStyle = '#e8dcc0'; rr(ctx, 1128, 332, 22, 16, 2); ctx.fill();
  // rug (moved aside reveals the key)
  const rugX = st.flags.rugMoved ? 640 : 440;
  ctx.fillStyle = '#8a3d4d';
  ctx.beginPath(); ctx.ellipse(rugX + 150, 592, 168, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a84a5c';
  ctx.beginPath(); ctx.ellipse(rugX + 150, 590, 140, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e0a83c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(rugX + 150, 590, 108, 24, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(rugX + 150, 590, 62, 14, 0, 0, Math.PI * 2); ctx.stroke();
  if (st.flags.rugMoved && !st.flags.tookKey) {
    glow(ctx, 548, 588, 52, 'rgba(255,215,106,0.7)', 0.8);
    paintItem(ctx, 'key', 548, 588, 0.8, st.flags);
  }
  // door to garden (right)
  ctx.fillStyle = '#3d2b1e'; rr(ctx, 1176, 292, 96, 256, 8); ctx.fill();
  planks(ctx, 1186, 302, 76, 236, '#6b4a30', 'rgba(40,24,12,0.6)', true);
  ctx.fillStyle = '#16224d'; rr(ctx, 1204, 322, 40, 56, 18); ctx.fill();
  stars(ctx, 12, 8, 380, t);
  circle(ctx, 1200, 432, 7, '#e8c15a');
  // hanging herbs + lantern
  ctx.strokeStyle = '#4d7d4a'; ctx.lineWidth = 4;
  [356, 668].forEach((hx) => {
    ctx.beginPath(); ctx.moveTo(hx, 30); ctx.lineTo(hx, 84); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(hx, 84);
      ctx.quadraticCurveTo(hx - 16 + i * 6, 112, hx - 20 + i * 8, 132); ctx.stroke();
    }
  });
  glow(ctx, 920, 120, 130, 'rgba(255,200,110,0.6)', 0.7);
  ctx.strokeStyle = '#3d2b1e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(920, 30); ctx.lineTo(920, 92); ctx.stroke();
  ctx.fillStyle = '#3d2b1e'; rr(ctx, 900, 92, 40, 56, 8); ctx.fill();
  ctx.fillStyle = '#ffd98a'; rr(ctx, 907, 100, 26, 40, 6); ctx.fill();
  paintCat(ctx, 668, 556, 0.95, t);
  vignette(ctx);
}

function paintGarden(ctx, st, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, '#0d1738'); sky.addColorStop(0.7, '#27406e'); sky.addColorStop(1, '#3d5a86');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, SCENE_H);
  stars(ctx, 41, 130, 380, t);
  moon(ctx, 150, 96, 38);
  // distant headland + sea
  ctx.fillStyle = '#1c3157';
  ctx.beginPath(); ctx.moveTo(0, 420);
  ctx.quadraticCurveTo(300, 356, 620, 404);
  ctx.quadraticCurveTo(950, 448, 1280, 396);
  ctx.lineTo(1280, 470); ctx.lineTo(0, 470); ctx.closePath(); ctx.fill();
  const sea = ctx.createLinearGradient(0, 430, 0, 560);
  sea.addColorStop(0, '#24507e'); sea.addColorStop(1, '#16365c');
  ctx.fillStyle = sea; ctx.fillRect(0, 438, W, 120);
  ctx.strokeStyle = 'rgba(200,226,255,0.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  const rnd = seeded(97);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = 448 + rnd() * 96, len = 18 + rnd() * 42;
    const off = Math.sin(t * 1.4 + i * 1.9) * 9;
    ctx.globalAlpha = 0.25 + rnd() * 0.5;
    ctx.beginPath(); ctx.moveTo(x + off, y); ctx.lineTo(x + off + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // little fishing boats with lanterns, waiting for the light
  [[300, 472, 0.8], [700, 492, 1.0], [1080, 466, 0.7]].forEach(([bx, by, bs], i) => {
    const bobY = Math.sin(t * 1.5 + i * 2.2) * 3;
    ctx.save(); ctx.translate(bx, by + bobY); ctx.scale(bs, bs);
    ctx.fillStyle = '#101c33';
    ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(42, 0); ctx.lineTo(28, 16); ctx.lineTo(-28, 16); ctx.closePath(); ctx.fill();
    ctx.fillRect(-2, -44, 4, 44);
    ctx.beginPath(); ctx.moveTo(2, -44); ctx.lineTo(2, -6); ctx.lineTo(30, -6); ctx.closePath();
    ctx.fillStyle = 'rgba(230,238,250,0.85)'; ctx.fill();
    glow(ctx, -26, -14, 30, 'rgba(255,205,110,0.8)', 0.85);
    circle(ctx, -26, -14, 4, '#ffd98a');
    ctx.restore();
  });
  // cliff-top ground
  const ground = ctx.createLinearGradient(0, 500, 0, SCENE_H);
  ground.addColorStop(0, '#2c5a44'); ground.addColorStop(1, '#1d4030');
  ctx.fillStyle = ground;
  ctx.beginPath(); ctx.moveTo(0, 528);
  ctx.quadraticCurveTo(420, 492, 820, 520);
  ctx.quadraticCurveTo(1100, 540, 1280, 524);
  ctx.lineTo(1280, SCENE_H); ctx.lineTo(0, SCENE_H); ctx.closePath(); ctx.fill();
  // winding path
  ctx.fillStyle = '#8a7355';
  ctx.beginPath();
  ctx.moveTo(60, 648); ctx.quadraticCurveTo(360, 566, 640, 590);
  ctx.quadraticCurveTo(920, 612, 1120, 648); ctx.lineTo(920, 648);
  ctx.quadraticCurveTo(640, 624, 380, 606); ctx.quadraticCurveTo(200, 622, 60, 648);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.16)';
  const prnd = seeded(53);
  for (let i = 0; i < 40; i++) circle(ctx, 80 + prnd() * 1080, 578 + prnd() * 62, 2 + prnd() * 4, 'rgba(255,240,200,0.16)');
  // cottage edge (left) with lit window + door
  ctx.fillStyle = '#e3d3b8'; rr(ctx, -30, 330, 170, 222, 8); ctx.fill();
  ctx.fillStyle = '#8a4a3d';
  ctx.beginPath(); ctx.moveTo(-46, 338); ctx.lineTo(56, 262); ctx.lineTo(156, 338); ctx.closePath(); ctx.fill();
  glow(ctx, 52, 420, 90, 'rgba(255,200,110,0.65)', 0.8);
  ctx.fillStyle = '#ffd98a'; rr(ctx, 22, 388, 58, 64, 6); ctx.fill();
  ctx.strokeStyle = '#5d4028'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(51, 388); ctx.lineTo(51, 452); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(22, 420); ctx.lineTo(80, 420); ctx.stroke();
  planks(ctx, 96, 420, 52, 132, '#6b4a30', 'rgba(40,24,12,0.6)', true);
  circle(ctx, 106, 490, 5, '#e8c15a');
  // shed
  ctx.fillStyle = '#7a5c40'; rr(ctx, 252, 356, 236, 196, 6); ctx.fill();
  planks(ctx, 252, 356, 236, 196, '#7a5c40', 'rgba(46,30,16,0.55)', true);
  ctx.fillStyle = '#5d4430';
  ctx.beginPath(); ctx.moveTo(232, 364); ctx.lineTo(370, 288); ctx.lineTo(508, 364); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4c3826';
  ctx.beginPath(); ctx.moveTo(232, 364); ctx.lineTo(370, 288); ctx.lineTo(508, 364); ctx.lineTo(492, 364);
  ctx.lineTo(370, 302); ctx.lineTo(248, 364); ctx.closePath(); ctx.fill();
  if (st.flags.shedOpen) {
    ctx.fillStyle = '#241812'; rr(ctx, 312, 392, 118, 160, 4); ctx.fill();
    glow(ctx, 371, 470, 110, 'rgba(255,205,120,0.4)', 0.7);
    // oil barrel inside
    ctx.fillStyle = '#8a5a33'; rr(ctx, 388, 462, 62, 90, 12); ctx.fill();
    ctx.strokeStyle = '#5d3d20'; ctx.lineWidth = 5;
    [482, 512, 538].forEach((yy) => { ctx.beginPath(); ctx.moveTo(388, yy); ctx.lineTo(450, yy); ctx.stroke(); });
    ctx.fillStyle = '#f0a83c'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('OIL', 419, 506);
    if (!st.flags.tookCloth) paintItem(ctx, 'cloth', 338, 500, 0.8, st.flags);
    // open door swung aside
    planks(ctx, 252, 392, 54, 160, '#6b4a30', 'rgba(40,24,12,0.6)', true);
  } else {
    planks(ctx, 312, 392, 118, 160, '#6b4a30', 'rgba(40,24,12,0.65)', true);
    ctx.strokeStyle = '#4c3826'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(312, 392); ctx.lineTo(430, 552); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(430, 392); ctx.lineTo(312, 552); ctx.stroke();
    // padlock
    ctx.fillStyle = '#c9a44a'; rr(ctx, 356, 462, 32, 28, 5); ctx.fill();
    ctx.strokeStyle = '#a8853a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(372, 462, 11, Math.PI, 0); ctx.stroke();
    circle(ctx, 372, 474, 4.5, '#4c3826');
  }
  // well
  ctx.fillStyle = '#6e7a86'; rr(ctx, 576, 478, 164, 76, 10); ctx.fill();
  ctx.fillStyle = '#7d8a96';
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    rr(ctx, 584 + col * 52 + (row % 2) * 18, 486 + row * 24, 46, 18, 5); ctx.fill();
  }
  ctx.fillStyle = '#101c33';
  ctx.beginPath(); ctx.ellipse(658, 480, 74, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(140,190,240,0.5)';
  ctx.beginPath(); ctx.ellipse(658, 482, 56, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d4430';
  ctx.fillRect(590, 392, 14, 92); ctx.fillRect(712, 392, 14, 92);
  ctx.fillStyle = '#8a4a3d';
  ctx.beginPath(); ctx.moveTo(566, 398); ctx.lineTo(658, 344); ctx.lineTo(750, 398); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#cbb98f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(658, 398); ctx.lineTo(658, 452); ctx.stroke();
  ctx.fillStyle = '#7a5c40'; rr(ctx, 640, 450, 36, 30, 4); ctx.fill();
  ctx.strokeStyle = '#5d4430'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(658, 450, 17, Math.PI, 0); ctx.stroke();
  // signpost
  ctx.fillStyle = '#5d4430'; ctx.fillRect(824, 420, 13, 132);
  ctx.save(); ctx.translate(830, 438); ctx.rotate(-0.05);
  ctx.fillStyle = '#8a6a44'; rr(ctx, -8, -15, 128, 30, 5); ctx.fill();
  ctx.fillStyle = '#f3e2b8'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('LIGHTHOUSE →', 56, 6); ctx.restore();
  ctx.save(); ctx.translate(830, 482); ctx.rotate(0.04);
  ctx.fillStyle = '#7a5c40'; rr(ctx, -104, -14, 112, 28, 5); ctx.fill();
  ctx.fillStyle = '#f3e2b8'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('← COTTAGE', -48, 6); ctx.restore();
  // fence + cat
  ctx.fillStyle = '#5d4a36';
  for (let i = 0; i < 6; i++) ctx.fillRect(872 + i * 34, 500, 9, 58);
  ctx.fillRect(864, 514, 196, 8); ctx.fillRect(864, 538, 196, 8);
  paintCat(ctx, 936, 516, 0.8, t);
  // lighthouse (right): striped tower, dark or lit lamp
  const lit = st.flags.lampLit;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(1032, 552); ctx.lineTo(1064, 150); ctx.lineTo(1176, 150); ctx.lineTo(1208, 552);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(1020, 140, 200, 420);
  ctx.fillStyle = '#c24a4a';
  [196, 300, 404].forEach((yy) => ctx.fillRect(1020, yy, 200, 52));
  const shade = ctx.createLinearGradient(1030, 0, 1210, 0);
  shade.addColorStop(0, 'rgba(10,16,40,0.35)');
  shade.addColorStop(0.45, 'rgba(10,16,40,0)');
  shade.addColorStop(1, 'rgba(10,16,40,0.45)');
  ctx.fillStyle = shade; ctx.fillRect(1020, 140, 200, 420);
  ctx.restore();
  // lamp room
  ctx.fillStyle = '#33414d'; rr(ctx, 1052, 132, 136, 16, 5); ctx.fill();
  if (lit) {
    glow(ctx, 1120, 96, 230, 'rgba(255,225,150,0.85)', 0.95);
    const beamA = Math.sin(t * 0.55) * 0.5;
    ctx.save(); ctx.translate(1120, 96); ctx.rotate(beamA);
    const beam = ctx.createLinearGradient(0, 0, -760, 0);
    beam.addColorStop(0, 'rgba(255,236,170,0.55)');
    beam.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-760, -86); ctx.lineTo(-760, 86); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = lit ? '#ffe9a8' : '#22304a';
  rr(ctx, 1078, 66, 84, 68, 6); ctx.fill();
  ctx.strokeStyle = '#33414d'; ctx.lineWidth = 6;
  ctx.strokeRect(1078, 66, 84, 68);
  ctx.beginPath(); ctx.moveTo(1120, 66); ctx.lineTo(1120, 134); ctx.stroke();
  ctx.fillStyle = '#8a4a3d';
  ctx.beginPath(); ctx.moveTo(1062, 68); ctx.lineTo(1120, 26); ctx.lineTo(1178, 68); ctx.closePath(); ctx.fill();
  // tower windows + door
  [[1104, 272], [1112, 376]].forEach(([wx, wy]) => {
    ctx.fillStyle = '#ffd98a'; rr(ctx, wx, wy, 26, 36, 12); ctx.fill();
    ctx.strokeStyle = '#5d4430'; ctx.lineWidth = 4; ctx.strokeRect(wx, wy, 26, 36);
  });
  planks(ctx, 1084, 440, 72, 112, '#5d4430', 'rgba(30,20,10,0.65)', true);
  ctx.strokeStyle = '#3d2b1e'; ctx.lineWidth = 5; ctx.strokeRect(1084, 440, 72, 112);
  circle(ctx, 1144, 500, 6, '#e8c15a');
  // flowers + grass tufts + fireflies
  const frnd = seeded(71);
  const petal = ['#e88bb0', '#f2d06b', '#b49ae0', '#f6f0e0'];
  for (let i = 0; i < 46; i++) {
    const x = 30 + frnd() * 1220, y = 548 + frnd() * 92;
    ctx.strokeStyle = 'rgba(90,160,110,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 10); ctx.stroke();
    if (i % 3 === 0) circle(ctx, x, y - 12, 3.4, petal[i % 4]);
  }
  for (let i = 0; i < 16; i++) {
    const fx = (seeded(200 + i)() * W + Math.sin(t * 0.7 + i * 2.4) * 26 + W) % W;
    const fy = 420 + seeded(300 + i)() * 180 + Math.cos(t * 0.9 + i * 1.7) * 14;
    glow(ctx, fx, fy, 15, 'rgba(255,240,160,0.8)', 0.5 + 0.4 * Math.sin(t * 2.6 + i * 3.1));
    circle(ctx, fx, fy, 2.2, '#fff3b0');
  }
  vignette(ctx);
}

function paintLampRoom(ctx, st, t) {
  // curved stone wall + gallery windows onto the night sea
  const wall = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  wall.addColorStop(0, '#3a3f5e'); wall.addColorStop(1, '#2c3049');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, SCENE_H);
  ctx.strokeStyle = 'rgba(16,18,38,0.5)'; ctx.lineWidth = 3;
  for (let y = 70; y < 500; y += 58) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // arched windows
  [120, 1010].forEach((wx, wi) => {
    ctx.fillStyle = '#1a2447';
    ctx.beginPath();
    ctx.moveTo(wx, 430); ctx.lineTo(wx, 190);
    ctx.quadraticCurveTo(wx + 75, 96, wx + 150, 190);
    ctx.lineTo(wx + 150, 430); ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(wx, 430); ctx.lineTo(wx, 190);
    ctx.quadraticCurveTo(wx + 75, 96, wx + 150, 190);
    ctx.lineTo(wx + 150, 430); ctx.closePath(); ctx.clip();
    stars(ctx, 500 + wi * 17, 34, 330, t);
    if (wi === 1) moon(ctx, wx + 96, 196, 24);
    ctx.fillStyle = '#1d3a5f'; ctx.fillRect(wx, 356, 150, 74);
    ctx.strokeStyle = 'rgba(190,220,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const off = Math.sin(t * 1.4 + i * 2 + wi) * 8;
      ctx.beginPath(); ctx.moveTo(wx + 16 + off, 372 + i * 15); ctx.lineTo(wx + 66 + off, 372 + i * 15); ctx.stroke();
    }
    if (st.flags.lampLit) {
      const beamA = Math.sin(t * 0.55) * 0.5;
      ctx.fillStyle = 'rgba(255,236,170,0.28)';
      ctx.beginPath();
      ctx.moveTo(640, 250);
      ctx.lineTo(wx + 75, 250 + Math.tan(beamA) * (wx + 75 - 640) - 60);
      ctx.lineTo(wx + 75, 250 + Math.tan(beamA) * (wx + 75 - 640) + 60);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = '#22263f'; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(wx, 430); ctx.lineTo(wx, 190);
    ctx.quadraticCurveTo(wx + 75, 96, wx + 150, 190);
    ctx.lineTo(wx + 150, 430); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(wx + 75, 130); ctx.lineTo(wx + 75, 430); ctx.stroke();
  });
  // floor: riveted iron plates
  planks(ctx, 0, 500, W, SCENE_H - 500, '#3d4356', 'rgba(14,16,30,0.6)');
  const rrnd = seeded(88);
  for (let i = 0; i < 60; i++) circle(ctx, rrnd() * W, 512 + rrnd() * 126, 3, 'rgba(200,212,230,0.35)');
  // stairs down (left)
  ctx.fillStyle = '#2c3049';
  ctx.beginPath(); ctx.moveTo(40, 648); ctx.lineTo(40, 470); ctx.lineTo(230, 560); ctx.lineTo(230, 648); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#59617c'; ctx.lineWidth = 5;
  for (let i = 0; i < 5; i++) {
    const sx = 52 + i * 38, sy = 492 + i * 20;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 52, sy); ctx.stroke();
  }
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(48, 442); ctx.lineTo(238, 540); ctx.stroke();
  ctx.lineWidth = 5;
  [70, 130, 190].forEach((bx) => {
    ctx.beginPath(); ctx.moveTo(bx, 452 + (bx - 48) * 0.52); ctx.lineTo(bx, 500 + (bx - 48) * 0.52); ctx.stroke();
  });
  // the great lens on its pedestal
  const lit = st.flags.lampLit;
  if (lit) glow(ctx, 640, 252, 460, 'rgba(255,226,150,0.9)', 1);
  else glow(ctx, 640, 252, 240, 'rgba(150,175,230,0.35)', 0.6);
  ctx.fillStyle = '#4a3b2a'; rr(ctx, 540, 452, 200, 62, 8); ctx.fill();
  ctx.fillStyle = '#5d4a34'; rr(ctx, 520, 438, 240, 20, 7); ctx.fill();
  ctx.fillStyle = '#33414d'; rr(ctx, 596, 398, 88, 44, 8); ctx.fill();
  // oil reservoir tank beside pedestal
  const tank = ctx.createLinearGradient(824, 0, 966, 0);
  tank.addColorStop(0, '#6d7a86'); tank.addColorStop(0.5, '#aebac4'); tank.addColorStop(1, '#5d6a76');
  ctx.fillStyle = tank; rr(ctx, 830, 420, 128, 112, 16); ctx.fill();
  ctx.strokeStyle = '#46545f'; ctx.lineWidth = 5; ctx.strokeRect(830, 420, 128, 112);
  ctx.fillStyle = '#2c3844'; rr(ctx, 876, 438, 36, 76, 6); ctx.fill();
  ctx.fillStyle = st.flags.lampOiled ? '#f0a83c' : '#3d4c59';
  rr(ctx, 880, st.flags.lampOiled ? 448 : 492, 28, st.flags.lampOiled ? 62 : 18, 4); ctx.fill();
  ctx.fillStyle = '#33414d'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('OIL', 894, 412);
  ctx.strokeStyle = '#46545f'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(830, 452); ctx.quadraticCurveTo(760, 452, 700, 430); ctx.stroke();
  // lens: concentric prism rings around the burner
  const lensCx = 640, lensCy = 252;
  for (let ring = 5; ring >= 1; ring--) {
    const rx = ring * 34, ry = ring * 40;
    const lg = ctx.createRadialGradient(lensCx - rx * 0.4, lensCy - ry * 0.4, 6, lensCx, lensCy, rx);
    if (lit) { lg.addColorStop(0, 'rgba(255,246,200,0.95)'); lg.addColorStop(1, 'rgba(255,190,80,0.75)'); }
    else if (st.flags.lensClean) { lg.addColorStop(0, 'rgba(205,232,250,0.85)'); lg.addColorStop(1, 'rgba(120,170,215,0.55)'); }
    else { lg.addColorStop(0, 'rgba(150,160,170,0.85)'); lg.addColorStop(1, 'rgba(95,105,118,0.7)'); }
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(lensCx, lensCy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(40,50,70,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  }
  // burner flame / cold wick
  if (lit) {
    const fh = 74 + Math.sin(t * 7) * 8;
    const fg = ctx.createLinearGradient(0, lensCy + 34, 0, lensCy + 34 - fh);
    fg.addColorStop(0, 'rgba(255,130,40,0.98)');
    fg.addColorStop(0.5, 'rgba(255,205,90,0.98)');
    fg.addColorStop(1, 'rgba(255,250,220,0.9)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(lensCx - 20, lensCy + 36);
    ctx.quadraticCurveTo(lensCx - 10, lensCy - fh * 0.5, lensCx + Math.sin(t * 6) * 5, lensCy + 36 - fh);
    ctx.quadraticCurveTo(lensCx + 12, lensCy - fh * 0.45, lensCx + 20, lensCy + 36);
    ctx.closePath(); ctx.fill();
    circle(ctx, lensCx, lensCy + 16, 13, '#fff6d8');
  } else {
    ctx.fillStyle = '#2c2620'; rr(ctx, lensCx - 7, lensCy + 6, 14, 30, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(200,205,215,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lensCx, lensCy + 2);
    ctx.quadraticCurveTo(lensCx + Math.sin(t * 1.8) * 8, lensCy - 34, lensCx - 4, lensCy - 62); ctx.stroke();
  }
  if (!st.flags.lensClean && !lit) {
    // salt grime smears on the glass
    ctx.fillStyle = 'rgba(210,215,205,0.28)';
    const grnd = seeded(123);
    for (let i = 0; i < 22; i++) {
      const a = grnd() * Math.PI * 2, rad = 30 + grnd() * 128;
      ctx.beginPath();
      ctx.ellipse(lensCx + Math.cos(a) * rad * 0.85, lensCy + Math.sin(a) * rad,
        12 + grnd() * 30, 6 + grnd() * 14, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // brass frame + finial
  ctx.strokeStyle = '#a8853a'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.ellipse(lensCx, lensCy, 178, 208, 0, 0, Math.PI * 2); ctx.stroke();
  circle(ctx, lensCx, lensCy - 222, 13, '#d9a83c');
  ctx.fillStyle = '#a8853a'; ctx.fillRect(lensCx - 5, lensCy - 216, 10, 16);
  // crank + logbook desk + tools
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(352, 512, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 6;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath(); ctx.moveTo(352, 512);
    ctx.lineTo(352 + Math.cos(a) * 34, 512 + Math.sin(a) * 34); ctx.stroke();
  }
  circle(ctx, 352, 512, 9, '#5d4430');
  ctx.fillStyle = '#5d4028'; rr(ctx, 1006, 486, 190, 18, 6); ctx.fill();
  ctx.fillRect(1022, 504, 16, 66); ctx.fillRect(1162, 504, 16, 66);
  ctx.fillStyle = '#f3e2b8'; rr(ctx, 1040, 452, 92, 36, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,50,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(1050, 462 + i * 7); ctx.lineTo(1122 - (i % 2) * 18, 462 + i * 7); ctx.stroke();
  }
  ctx.fillStyle = '#7a3d4d'; rr(ctx, 1034, 446, 104, 10, 4); ctx.fill();
  // spare lantern hanging
  glow(ctx, 452, 150, 96, 'rgba(255,200,110,0.55)', 0.65);
  ctx.strokeStyle = '#22263f'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(452, 0); ctx.lineTo(452, 118); ctx.stroke();
  ctx.fillStyle = '#33414d'; rr(ctx, 430, 118, 44, 62, 9); ctx.fill();
  ctx.fillStyle = '#ffd98a'; rr(ctx, 438, 128, 28, 42, 6); ctx.fill();
  paintCat(ctx, 972, 584, 0.9, t);
  vignette(ctx);
}

export function paintRoom(ctx, roomId, st, t) {
  if (roomId === 'cottage') paintCottage(ctx, st, t);
  else if (roomId === 'garden') paintGarden(ctx, st, t);
  else paintLampRoom(ctx, st, t);
}

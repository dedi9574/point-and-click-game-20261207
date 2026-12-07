// Engine for Wren & the Dark Lighthouse: walking, hotspots, dialogue, inventory.
// Mouse: click to walk / interact, right-click to look. Keyboard: arrows or A/D
// walk, E interacts, Tab cycles hotspots, L looks, H asks Miso for a hint.

import { paintRoom, paintWren, paintItem, W, SCENE_H } from './art.js';
import { ROOMS, ITEMS, newState, interact, objective, hintFor, INTRO } from './story.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || 1);

let st = newState();
const player = { x: 520, y: 606, tx: null, ty: null, facing: 1, phase: 0, moving: false };
let mouse = { x: -100, y: -100, inside: false };
let hover = null;          // hotspot under cursor
let focusIdx = -1;         // Tab-cycled hotspot
let dialogue = [];         // queue of {who, text}
let dlgShown = 0;          // typewriter characters shown
let dlgDone = null;        // callback after queue empties
let pending = null;        // {id, mode} to run on arrival
let fade = 0;              // room transition fade 0..1
let fadeDir = 0;
let nextRoom = null;
let roomBanner = 0;        // seconds left showing room name
let titleCard = !SHOT;     // big title until first interaction
let lookMode = false;
let winAt = 0;
let toast = '';            // small transient message (item gained)
let toastT = 0;
const keys = new Set();

const api = {
  say(lines, done) {
    dialogue = lines.slice();
    dlgShown = 0;
    dlgDone = done || null;
    if (lines.length) statusEl.textContent = lines[0].text;
  },
  give(item) {
    if (!st.inventory.includes(item)) st.inventory.push(item);
    toast = `Picked up: ${ITEMS[item].name}`;
    toastT = 2.6;
  },
  deselect() { st.selected = null; },
  sfx(name) { if (!SHOT) sfx[name]?.(); },
  goto(room, x) {
    if (fadeDir !== 0) return;
    nextRoom = { room, x };
    fadeDir = 1;
    sfx.blip();
  },
  win() {
    st.won = true;
    winAt = performance.now();
    if (!SHOT) sfx.fanfare();
    statusEl.textContent = 'You relit the lighthouse. The boats are coming home safe.';
  },
};

function hotspots() {
  return ROOMS[st.room].hotspots.filter((h) => !h.visible || h.visible(st));
}
function hotspotAt(x, y) {
  // Later hotspots win ties (small items sit inside big scenery).
  const list = hotspots();
  for (let i = list.length - 1; i >= 0; i--) {
    const [hx, hy, hw, hh] = list[i].rect;
    if (x >= hx && x <= hx + hw && y >= hy && y <= hy + hh) return list[i];
  }
  return null;
}
function scaleFor(y) { return 0.8 + ((y - 510) / 140) * 0.38; }

function walkTo(x, y, then) {
  player.tx = Math.max(46, Math.min(W - 46, x));
  player.ty = Math.max(516, Math.min(640, y));
  pending = then || null;
}

function useHotspot(h, mode) {
  titleCard = false;
  const [wx, wy] = h.walk;
  if (Math.abs(player.x - wx) < 26 && Math.abs(player.y - wy) < 30) {
    interact(st, h.id, mode, api);
  } else {
    walkTo(wx, wy, () => interact(st, h.id, mode, api));
  }
}

function advanceDialogue() {
  if (!dialogue.length) return false;
  const line = dialogue[0];
  if (dlgShown < line.text.length) { dlgShown = line.text.length; return true; }
  dialogue.shift();
  dlgShown = 0;
  if (dialogue.length) statusEl.textContent = dialogue[0].text;
  else if (dlgDone) { const d = dlgDone; dlgDone = null; d(); }
  return true;
}

// ------------------------------------------------------------ shot states
function setupShot() {
  titleCard = SHOT === 'start';
  if (SHOT === 'start') {
    st.room = 'cottage';
    player.x = 520; player.y = 608; player.facing = 1;
    hover = hotspots().find((h) => h.id === 'matches');
    mouse = { x: 238, y: 196, inside: true };
  } else if (SHOT === 'play') {
    st.room = 'garden';
    st.flags.tookMatches = true;
    st.flags.tookOilcan = true;
    st.flags.oilFull = true;
    st.inventory = ['matches', 'oilcan'];
    player.x = 688; player.y = 612; player.facing = 1;
    dialogue = [{ who: 'Wren', text: 'Hold on, everyone. Your light is coming back.' }];
    dlgShown = 999;
    hover = hotspots().find((h) => h.id === 'shed');
    mouse = { x: 372, y: 420, inside: true };
  } else if (SHOT === 'end') {
    st.room = 'lamp';
    st.flags = { tookMatches: true, tookOilcan: true, tookKey: true, tookCloth: true,
      rugMoved: true, shedOpen: true, lensClean: true, lampOiled: true, lampLit: true };
    st.inventory = ['matches', 'oilcan', 'key', 'cloth'];
    st.won = true;
    winAt = performance.now() - 4000;
    player.x = 452; player.y = 614; player.facing = 1;
    dialogue = [];
    dlgShown = 999;
  }
}
if (SHOT) setupShot();
else api.say(INTRO);

// ------------------------------------------------------------ input
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * W,
    y: ((e.clientY - r.top) / r.height) * 800,
  };
}
const SLOT = { x: 26, y: 680, size: 100, gap: 14 };
function slotAt(x, y) {
  for (let i = 0; i < 6; i++) {
    const sx = SLOT.x + i * (SLOT.size + SLOT.gap);
    if (x >= sx && x <= sx + SLOT.size && y >= SLOT.y && y <= SLOT.y + SLOT.size) return i;
  }
  return -1;
}
const BUTTONS = [
  { id: 'look', label: '👁 Look (L)', x: 1010, y: 664, w: 118, h: 46 },
  { id: 'hint', label: '🐾 Hint (H)', x: 1140, y: 664, w: 118, h: 46 },
  { id: 'again', label: '↺ Restart', x: 1140, y: 722, w: 118, h: 46 },
];
function buttonAt(x, y) {
  return BUTTONS.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
}

canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e);
  mouse = { ...p, inside: true };
  hover = p.y < SCENE_H ? hotspotAt(p.x, p.y) : null;
});
canvas.addEventListener('pointerleave', () => { mouse.inside = false; hover = null; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = toGame(e);
  st.clicks++;
  if (dialogue.length && p.y < SCENE_H) { advanceDialogue(); return; }
  if (st.won && winPanelButton(p)) { restart(); return; }
  const btn = buttonAt(p.x, p.y);
  if (btn) {
    if (btn.id === 'look') { lookMode = !lookMode; sfx.blip(); }
    if (btn.id === 'hint') api.say([{ who: 'Miso', text: `Mrrp. ${hintFor(st)}` }]);
    if (btn.id === 'again') restart();
    return;
  }
  const slot = slotAt(p.x, p.y);
  if (slot >= 0) {
    const item = st.inventory[slot];
    if (item) {
      if (e.button === 2 || st.selected === item) {
        if (e.button === 2) api.say(ITEMS[item].examine.map((text) => ({ who: 'Wren', text })));
        st.selected = null;
      } else {
        st.selected = item;
        sfx.blip();
        toast = `${ITEMS[item].name} — now click where to use it`;
        toastT = 2.6;
      }
    }
    return;
  }
  if (p.y >= SCENE_H) return;
  titleCard = false;
  const h = hotspotAt(p.x, p.y);
  if (h) {
    const mode = (e.button === 2 || lookMode) ? 'look' : 'use';
    lookMode = false;
    useHotspot(h, mode);
  } else {
    st.selected = null;
    walkTo(p.x, Math.max(516, p.y));
  }
});

window.addEventListener('keydown', (e) => {
  ensureAudio();
  const k = e.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'tab'].includes(k)) e.preventDefault();
  keys.add(k);
  if (dialogue.length && (k === ' ' || k === 'enter' || k === 'e')) { advanceDialogue(); return; }
  if (k === 'tab') {
    const list = hotspots();
    focusIdx = (focusIdx + (e.shiftKey ? -1 : 1) + list.length) % list.length;
    hover = list[focusIdx];
    sfx.blip();
  } else if (k === 'e' || k === 'enter') {
    const list = hotspots();
    const h = (focusIdx >= 0 && list[focusIdx]) ||
      list.slice().sort((a, b) =>
        Math.abs(a.walk[0] - player.x) - Math.abs(b.walk[0] - player.x))[0];
    if (h) useHotspot(h, 'use');
  } else if (k === 'l') {
    const list = hotspots();
    const h = hover || (focusIdx >= 0 && list[focusIdx]);
    if (h) useHotspot(h, 'look');
    else lookMode = !lookMode;
  } else if (k === 'h') {
    api.say([{ who: 'Miso', text: `Mrrp. ${hintFor(st)}` }]);
  } else if (k === 'escape') {
    st.selected = null; lookMode = false; focusIdx = -1;
  } else if (k >= '1' && k <= '6') {
    const item = st.inventory[Number(k) - 1];
    if (item) st.selected = st.selected === item ? null : item;
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function restart() {
  st = newState();
  player.x = 520; player.y = 606; player.tx = null; pending = null;
  dialogue = []; focusIdx = -1; titleCard = true; lookMode = false;
  roomBanner = 2.4;
  api.say(INTRO);
}

function winPanelButton(p) {
  return p.x >= 540 && p.x <= 740 && p.y >= 556 && p.y <= 610;
}

// ------------------------------------------------------------ update
let last = performance.now();
let elapsed = 0;
function update(dt) {
  elapsed += dt;
  if (toastT > 0) toastT -= dt;
  if (roomBanner > 0) roomBanner -= dt;
  if (dialogue.length && dlgShown < dialogue[0].text.length) {
    dlgShown += dt * 46;
    if (Math.floor(dlgShown) % 3 === 0 && !SHOT) sfx.blip();
  }
  // room fade
  if (fadeDir === 1) {
    fade = Math.min(1, fade + dt * 3.4);
    if (fade >= 1 && nextRoom) {
      st.room = nextRoom.room;
      player.x = nextRoom.x; player.y = 606; player.tx = null; pending = null;
      focusIdx = -1; hover = null;
      roomBanner = 2.4;
      nextRoom = null;
      fadeDir = -1;
    }
  } else if (fadeDir === -1) {
    fade = Math.max(0, fade - dt * 3.4);
    if (fade <= 0) fadeDir = 0;
  }
  if (dialogue.length || fadeDir !== 0) { player.moving = false; return; }
  // keyboard walking
  let kx = 0, ky = 0;
  if (keys.has('arrowleft') || keys.has('a')) kx -= 1;
  if (keys.has('arrowright') || keys.has('d')) kx += 1;
  if (keys.has('arrowup') || keys.has('w')) ky -= 1;
  if (keys.has('arrowdown') || keys.has('s')) ky += 1;
  if (kx || ky) {
    player.tx = null; pending = null;
    const sp = 300 * dt;
    player.x = Math.max(46, Math.min(W - 46, player.x + kx * sp));
    player.y = Math.max(516, Math.min(640, player.y + ky * sp * 0.55));
    if (kx) player.facing = kx > 0 ? 1 : -1;
    player.phase += dt * 11;
    player.moving = true;
    return;
  }
  // click-to-walk
  if (player.tx !== null) {
    const dx = player.tx - player.x, dy = player.ty - player.y;
    const dist = Math.hypot(dx, dy);
    const step = 340 * dt;
    if (dist <= step || dist < 4) {
      player.x = player.tx; player.y = player.ty;
      player.tx = null; player.moving = false;
      if (pending) { const fn = pending; pending = null; fn(); }
    } else {
      player.x += (dx / dist) * step;
      player.y += (dy / dist) * step;
      if (Math.abs(dx) > 6) player.facing = dx > 0 ? 1 : -1;
      player.phase += dt * 11;
      player.moving = true;
      if (Math.floor(player.phase / Math.PI) !== Math.floor((player.phase - dt * 11) / Math.PI) && !SHOT) sfx.step();
    }
  } else player.moving = false;
}

// ------------------------------------------------------------ drawing UI
function pill(x, y, text, opts = {}) {
  ctx.font = `600 ${opts.size || 21}px Georgia, serif`;
  const w = ctx.measureText(text).width + 30;
  const h = (opts.size || 21) + 18;
  const px = Math.max(8, Math.min(W - w - 8, x - w / 2));
  const py = Math.max(8, y - h);
  ctx.fillStyle = opts.bg || 'rgba(16,20,44,0.88)';
  ctx.beginPath(); ctx.roundRect(px, py, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = opts.border || 'rgba(255,214,140,0.85)';
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = opts.fg || '#fdf3d8';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, px + w / 2, py + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  return { x: px, y: py, w, h };
}

function drawHotspotMarkers(t) {
  for (const h of hotspots()) {
    const [hx, hy, hw, hh] = h.rect;
    const cx = hx + hw / 2, cy = hy + hh / 2;
    const active = hover === h;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3 + cx * 0.01);
    if (active) {
      ctx.strokeStyle = `rgba(255,214,140,${0.75 + pulse * 0.25})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -t * 30;
      ctx.beginPath(); ctx.roundRect(hx, hy, hw, hh, 14); ctx.stroke();
      ctx.setLineDash([]);
    }
    // little sparkle so usable things read as usable in stills too
    const r = active ? 9 : 6.5;
    ctx.save();
    ctx.translate(cx, hy + 14 + Math.sin(t * 2.6 + cx) * 3);
    ctx.fillStyle = `rgba(255,224,150,${active ? 0.98 : 0.55 + pulse * 0.3})`;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, rad = i % 2 ? r * 0.38 : r;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawDialogue() {
  if (!dialogue.length) return;
  const line = dialogue[0];
  const x = 90, y = 492, w = W - 180, h = 138;
  ctx.fillStyle = 'rgba(13,17,40,0.92)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.9)'; ctx.lineWidth = 2.5; ctx.stroke();
  if (line.who) {
    ctx.font = 'bold 22px Georgia, serif';
    const nw = ctx.measureText(line.who).width + 36;
    ctx.fillStyle = line.who === 'Miso' ? '#d9822e' : '#2e7d86';
    ctx.beginPath(); ctx.roundRect(x + 22, y - 20, nw, 40, 20); ctx.fill();
    ctx.fillStyle = '#fff8e8'; ctx.textAlign = 'center';
    ctx.fillText(line.who, x + 22 + nw / 2, y + 8);
  }
  // wrap text
  ctx.font = '27px Georgia, serif';
  ctx.fillStyle = '#fdf6e0'; ctx.textAlign = 'left';
  const shown = line.text.slice(0, Math.floor(dlgShown));
  const words = shown.split(' ');
  let row = '', rows = [];
  for (const word of words) {
    if (ctx.measureText(`${row} ${word}`).width > w - 64 && row) { rows.push(row); row = word; }
    else row = row ? `${row} ${word}` : word;
  }
  if (row) rows.push(row);
  rows.slice(0, 3).forEach((r, i) => ctx.fillText(r, x + 32, y + 56 + i * 36));
  if (dlgShown >= line.text.length) {
    const bob = Math.sin(elapsed * 5) * 4;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(x + w - 44, y + h - 30 + bob);
    ctx.lineTo(x + w - 24, y + h - 30 + bob);
    ctx.lineTo(x + w - 34, y + h - 16 + bob);
    ctx.closePath(); ctx.fill();
  }
}

function drawInventory() {
  // wooden strip
  const g = ctx.createLinearGradient(0, SCENE_H, 0, 800);
  g.addColorStop(0, '#5d4028'); g.addColorStop(1, '#3f2a18');
  ctx.fillStyle = g; ctx.fillRect(0, SCENE_H, W, 800 - SCENE_H);
  ctx.fillStyle = 'rgba(255,214,140,0.5)'; ctx.fillRect(0, SCENE_H, W, 3);
  ctx.strokeStyle = 'rgba(30,18,8,0.55)'; ctx.lineWidth = 2;
  for (let y = SCENE_H + 38; y < 800; y += 38) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#e8cf9e'; ctx.textAlign = 'left';
  ctx.fillText('SATCHEL', SLOT.x + 2, SCENE_H + 22);
  for (let i = 0; i < 6; i++) {
    const sx = SLOT.x + i * (SLOT.size + SLOT.gap);
    const item = st.inventory[i];
    const sel = item && st.selected === item;
    ctx.fillStyle = sel ? 'rgba(255,214,140,0.30)' : 'rgba(20,14,8,0.45)';
    ctx.beginPath(); ctx.roundRect(sx, SLOT.y, SLOT.size, SLOT.size, 14); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd76a' : 'rgba(232,207,158,0.4)';
    ctx.lineWidth = sel ? 3.5 : 2; ctx.stroke();
    if (item) {
      paintItem(ctx, item, sx + SLOT.size / 2, SLOT.y + SLOT.size / 2 - 6, 1.05, st.flags);
      ctx.font = '600 15.5px Georgia, serif';
      ctx.fillStyle = '#fdf3d8'; ctx.textAlign = 'center';
      const label = item === 'oilcan' && st.flags.oilFull ? 'Oil Can (full)' : ITEMS[item].name;
      ctx.fillText(label, sx + SLOT.size / 2, SLOT.y + SLOT.size - 10);
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillStyle = 'rgba(253,243,216,0.65)'; ctx.textAlign = 'left';
      ctx.fillText(String(i + 1), sx + 9, SLOT.y + 20);
    }
  }
  // objective + buttons
  ctx.font = 'italic 600 20px Georgia, serif';
  ctx.fillStyle = '#f6e7c4'; ctx.textAlign = 'left';
  const obj = `✦ ${objective(st)}`;
  const words = obj.split(' ');
  let row = '', rows = [];
  for (const word of words) {
    if (ctx.measureText(`${row} ${word}`).width > 252 && row) { rows.push(row); row = word; }
    else row = row ? `${row} ${word}` : word;
  }
  if (row) rows.push(row);
  rows.slice(0, 4).forEach((r, i) => ctx.fillText(r, 748, 692 + i * 27));
  for (const b of BUTTONS) {
    const active = b.id === 'look' && lookMode;
    ctx.fillStyle = active ? 'rgba(255,214,140,0.4)' : 'rgba(20,14,8,0.5)';
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = active ? '#ffd76a' : 'rgba(232,207,158,0.45)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '600 18px Georgia, serif';
    ctx.fillStyle = '#fdf3d8'; ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 6);
  }
}

function drawTitle(t) {
  if (!titleCard) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
  ctx.font = 'bold 62px Georgia, serif';
  ctx.fillStyle = '#fdf3d8';
  ctx.fillText('Wren & the', W / 2, 88);
  ctx.font = 'bold 82px Georgia, serif';
  const grad = ctx.createLinearGradient(0, 120, 0, 210);
  grad.addColorStop(0, '#ffe9a8'); grad.addColorStop(1, '#f0a83c');
  ctx.fillStyle = grad;
  ctx.fillText('Dark Lighthouse', W / 2, 168);
  ctx.shadowBlur = 10;
  ctx.font = 'italic 600 27px Georgia, serif';
  ctx.fillStyle = '#eaf2ff';
  ctx.fillText('a point-and-click adventure  ·  click to begin', W / 2, 212);
  ctx.restore();
}

function drawWin(t) {
  if (!st.won) return;
  const age = SHOT ? 4 : (performance.now() - winAt) / 1000;
  const a = Math.min(1, Math.max(0, (age - 0.6) / 0.8));
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  // A banner across the top, so the lit lens stays the star of the scene.
  const pw = 820, ph = 168, px = (W - pw) / 2, py = 26;
  ctx.fillStyle = 'rgba(16,20,48,0.88)';
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 24); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('★ The Light Is Back ★', W / 2, py + 68);
  ctx.font = '25px Georgia, serif';
  ctx.fillStyle = '#fdf6e0';
  ctx.fillText('The beam sweeps the sea, and three little lanterns turn for home.', W / 2, py + 112);
  const secs = Math.max(1, Math.round((winAt - st.startedAt) / 1000));
  ctx.font = '600 21px Georgia, serif';
  ctx.fillStyle = '#bcd2f2';
  ctx.fillText(SHOT ? 'Solved with one cat, four items and no panic (much).'
    : `Time ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}  ·  Clicks ${st.clicks}  ·  Supervisor: Miso`, W / 2, py + 146);
  ctx.fillStyle = '#2e7d86';
  ctx.beginPath(); ctx.roundRect(540, 556, 200, 54, 27); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#fff8e8';
  ctx.fillText('Play again', W / 2, 591);
  ctx.restore();
}

function draw(t) {
  ctx.clearRect(0, 0, W, 800);
  paintRoom(ctx, st.room, st, t);
  drawHotspotMarkers(t);
  paintWren(ctx, player.x, player.y, scaleFor(player.y), player.facing,
    player.moving ? player.phase : 0, t);
  if (roomBanner > 0 && !SHOT) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, roomBanner);
    pill(W / 2, 66, ROOMS[st.room].name, { size: 24 });
    ctx.restore();
  }
  drawTitle(t);
  drawDialogue();
  drawInventory();
  if (toastT > 0 && toast) pill(W / 2, SCENE_H - 18, toast, { size: 20, bg: 'rgba(46,90,60,0.92)' });
  // hover label + selected item at cursor
  if (hover && mouse.inside && !dialogue.length) {
    const verb = st.selected ? `Use ${ITEMS[st.selected].name} on ` : lookMode ? 'Look at ' : '';
    pill(mouse.x, mouse.y - 26, `${verb}${hover.label}`, { size: 20 });
  }
  if (st.selected && mouse.inside) {
    paintItem(ctx, st.selected, mouse.x + 34, mouse.y + 30, 0.72, st.flags);
  }
  drawWin(t);
  if (fade > 0) {
    ctx.fillStyle = `rgba(6,8,24,${fade})`;
    ctx.fillRect(0, 0, W, 800);
  }
}

const SHOT_T = { start: 2.0, play: 3.0, end: 4.2 };
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  draw(SHOT ? SHOT_T[SHOT] + SEED * 0.01 : elapsed);
  requestAnimationFrame(frame);
}
roomBanner = SHOT ? 0 : 2.4;
requestAnimationFrame(frame);

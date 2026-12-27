// Where the installer is: on GitHub, in the "v3.8.1" release of the repository that this page is served from; on this PC, next to the website folder.
const FILE = 'Moontune-Setup-3.8.1.exe', RELEASE = 'v3.8.1';
// The Android app sits in the same release: the newest one is where both apps look for updates.
const ANDROID = 'Moontune-Android-1.1.apk';
const installer = (host, path, file) => host.endsWith('.github.io')
  ? `https://github.com/${host.split('.')[0]}/${path.split('/')[1] || host}/releases/download/${RELEASE}/${file}`
  : `../${file}`;
const DOWNLOAD = installer(location.hostname, location.pathname, FILE);

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
document.querySelectorAll('[data-download]').forEach(a => { a.href = DOWNLOAD; a.setAttribute('download', ''); });
document.querySelectorAll('[data-android]').forEach(a => { a.href = installer(location.hostname, location.pathname, ANDROID); a.setAttribute('download', ''); });
// On a phone, the phone's button comes first.
if (/Android/i.test(navigator.userAgent)) document.querySelectorAll('.actions').forEach(d => { const a = d.querySelector('[data-android]'), p = d.querySelector('[data-download]'); if (a && p) { d.prepend(a); if (a.classList.contains('second')) { a.classList.remove('second'); p.classList.add('second'); } } });

// ---------------- the sky ----------------
// Progress through the page, top and bottom colour of the sky, how much of a night it is.
const SKY = [
  [0.00, [31, 25, 84], [152, 74, 110], 0.15],
  [0.16, [23, 18, 70], [84, 46, 110], 0.6],
  [0.45, [11, 9, 38], [30, 24, 84], 1],
  [0.80, [13, 12, 46], [40, 38, 108], 0.95],
  [0.90, [52, 66, 138], [150, 112, 160], 0.35],
  [1.00, [150, 172, 226], [255, 205, 172], 0],
];
const root = document.documentElement.style;
const rgb = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join()})`;

/** The lit part of a moon, from 0 to 1: half a disc plus or minus half an ellipse, as the real shadow falls. */
const moonPath = lit => { const k = Math.abs(1 - 2 * lit) * 50; return `M0 -50A50 50 0 0 1 0 50A${k} 50 0 0 ${lit >= 0.5 ? 1 : 0} 0 -50Z`; };

const parts = [...document.querySelectorAll('section')];
let page = 1, starts = [];
const measure = () => { page = Math.max(1, document.documentElement.scrollHeight - innerHeight); starts = parts.map(s => s.offsetTop); };
let current = null;

function paint() {
  const p = clamp(scrollY / page);
  let i = 1; while (i < SKY.length - 1 && p > SKY[i][0]) i++;
  const [p0, a0, b0, n0] = SKY[i - 1], [p1, a1, b1, n1] = SKY[i], t = clamp((p - p0) / (p1 - p0));
  root.setProperty('--top', rgb(a0, a1, t)); root.setProperty('--low', rgb(b0, b1, t)); root.setProperty('--night', mix(n0, n1, t));

  // Large in the opening, then smaller and out of the way of the words. It is full at midnight and sets towards dawn.
  const small = innerWidth < 860, go = clamp(scrollY / (innerHeight * 0.9)), e = go * go * (3 - 2 * go);
  const r0 = small ? Math.min(innerWidth * 0.25, innerHeight * 0.12) : Math.min(innerWidth * 0.19, innerHeight * 0.33), r1 = small ? 30 : Math.min(72, innerWidth * 0.05);
  const down = clamp((p - 0.86) / 0.12);
  const x = mix(small ? innerWidth * 0.5 : innerWidth * 0.76, innerWidth - (small ? 46 : r1 + 34), e);
  const y = mix(small ? innerHeight * 0.205 : innerHeight * 0.42, small ? 50 : r1 + 40, e) + down * innerHeight * 0.7;
  const size = mix(r0, r1, e) * 2.4; $('moon').style.width = $('moon').style.height = size + 'px'; $('moon').style.transform = `translate(${x - size / 2}px,${y - size / 2}px)`;
  $('moon').style.opacity = (small ? mix(1, 0.3, e) : 1) * (1 - clamp((p - 0.86) / 0.09)); // faint on a phone, where words pass over it
  $('lit').setAttribute('d', moonPath(clamp(0.22 + p / 0.62 * 0.78, 0.22, 1)));

  // The bar: the page is the song.
  const minutes = 20 * 60 + 40 + p * (9 * 60 + 50), h = Math.floor(minutes / 60) % 24, m = Math.floor(minutes % 60);
  $('clock').textContent = `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  if (document.activeElement !== $('seek') || !seeking) $('seek').value = p * 1000;
  $('seek').style.setProperty('--at', p * 100 + '%');
  let k = 0; starts.forEach((s, j) => { if (scrollY + innerHeight * 0.45 >= s) k = j; }); if (p > 0.995) k = parts.length - 1;
  if (parts[k] !== current) { current = parts[k]; $('barTitle').textContent = current.dataset.title; $('barCover').src = `img/cover-${current.dataset.cover}.webp`; root.setProperty('--glow', current.id === 'glass' ? 1 : 0); }
}
let queued = false;
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } };

function stars() {
  const c = $('stars'), d = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * d; c.height = innerHeight * d;
  const g = c.getContext('2d'); let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < innerWidth * innerHeight / 9000; i++) { g.fillStyle = `rgba(255,250,235,${0.25 + rnd() * 0.65})`; g.beginPath(); g.arc(rnd() * c.width, rnd() ** 1.3 * c.height, (0.5 + rnd() * 0.9) * d, 0, 7); g.fill(); }
}

// ---------------- the player ----------------
let playing = false, seeking = false, last = 0, at = 0;
const setPlaying = on => {
  playing = on; last = 0; at = scrollY;
  $('playIcon').setAttribute('d', on ? 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z' : 'M7 4.5v15l13-7.5z');
  $('play').setAttribute('aria-label', on ? 'Pause the page' : 'Play the page');
  if (on) requestAnimationFrame(roll);
};
function roll(t) { // the whole page in about a minute and a half
  if (!playing) return;
  if (last) { at += (t - last) * page / 90000; scrollTo(0, at); }
  last = t;
  if (at >= page) return setPlaying(false);
  requestAnimationFrame(roll);
}
$('play').onclick = () => { if (!playing && scrollY >= page - 2) scrollTo(0, 0); setPlaying(!playing); };
['wheel', 'touchstart'].forEach(e => addEventListener(e, () => playing && setPlaying(false), { passive: true }));
addEventListener('keydown', e => { if (playing && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Escape'].includes(e.key)) setPlaying(false); });
const jump = d => { setPlaying(false); const i = clamp(parts.indexOf(current) + d, 0, parts.length - 1); scrollTo({ top: i ? starts[i] - 90 : 0, behavior: calm ? 'auto' : 'smooth' }); };
$('prev').onclick = () => jump(-1); $('next').onclick = () => jump(1);
$('seek').oninput = e => { seeking = true; setPlaying(false); scrollTo(0, e.target.value / 1000 * page); };
$('seek').onchange = () => { seeking = false; };

// ---------------- covers and glass ----------------
const SONGS = [['Harbour Lights', 'Low Tide Radio', '255,122,89'], ['Slow Weather', 'Ida Marlowe', '242,193,78'], ['Neon Orchard', 'The Night Buses', '255,93,143'], ['City on Mute', 'Paper Satellites', '79,176,198'],
  ['Two Hills Over', 'Ansel Quay', '244,157,110'], ['Greenhouse', 'Mira Oduya', '168,198,108'], ['Half Past Violet', 'Low Tide Radio', '142,124,255'], ['Saffron Road', 'Teo Vantage', '255,177,61'],
  ['Ripple Effect', 'Ida Marlowe', '217,66,126'], ['Bar Chart Romance', 'Paper Satellites', '228,87,46'], ['Cold Summit', 'Ansel Quay', '38,198,185'], ['Marble Run', 'Mira Oduya', '233,196,106']];
SONGS.forEach(([title, artist, colour], i) => {
  const b = document.createElement('button'); b.setAttribute('aria-pressed', i === 2); b.setAttribute('aria-label', `${title} by ${artist}`);
  b.innerHTML = `<img src="img/cover-${i}.webp" alt="" width="320" height="320" loading="lazy" draggable="false">`;
  b.onclick = () => { root.setProperty('--song', colour); $('lensTitle').textContent = title; $('lensArtist').textContent = artist; [...$('covers').children].forEach(o => o.setAttribute('aria-pressed', o === b)); };
  $('covers').append(b);
});

const lens = $('lens'), wall = $('wall'); let lx = 0, ly = 0;
const place = (x, y) => { lx = clamp(x, -16, wall.clientWidth - lens.offsetWidth + 16); ly = clamp(y, -16, wall.clientHeight - lens.offsetHeight + 16); lens.style.transform = `translate(${lx}px,${ly}px)`; };
let grip = null;
lens.onpointerdown = e => { grip = [e.clientX - lx, e.clientY - ly]; lens.setPointerCapture(e.pointerId); };
lens.onpointermove = e => { if (grip) place(e.clientX - grip[0], e.clientY - grip[1]); };
lens.onpointerup = lens.onpointercancel = () => { grip = null; };
lens.onkeydown = e => { const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (d) { e.preventDefault(); place(lx + d[0], ly + d[1]); } };

/** A picture of which way, and how far, each point of the glass bends the light: nothing in the middle, a lot at the edge. */
function grind() {
  const w = lens.offsetWidth, h = lens.offsetHeight, r = h / 2, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h), bezel = r * 0.72;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cx = clamp(x, r, w - r), dx = x - cx, dy = y - r, d = Math.hypot(dx, dy) || 1, t = clamp(1 - (r - d) / bezel), k = t * t * t, i = (y * w + x) * 4;
    im.data[i] = 128 - dx / d * k * 127; im.data[i + 1] = 128 - dy / d * k * 127; im.data[i + 2] = 128; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const f = $('bendMap'); f.setAttribute('width', w); f.setAttribute('height', h); f.setAttribute('href', c.toDataURL());
  // Only Chrome, Edge and their relatives can bend what is behind an element; the others get frosted glass.
  lens.classList.toggle('bends', !!window.chrome || /Chrome\//.test(navigator.userAgent));
}

// ---------------- something that circles you ----------------
let audio = null, turning = false, angle = 0, then = 0, timer = 0, step = 0;
const TUNE = [57, 64, 69, 72, 76, 72, 69, 64, 53, 60, 65, 69, 72, 69, 65, 60, 55, 62, 67, 71, 74, 71, 67, 62, 52, 59, 64, 67, 71, 67, 64, 59];
function startAudio() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)(), out = ctx.createGain(), pan = ctx.createPanner(), echo = ctx.createDelay(1), back = ctx.createGain(), limit = ctx.createDynamicsCompressor();
  pan.panningModel = 'HRTF'; pan.distanceModel = 'linear'; pan.rolloffFactor = 0; echo.delayTime.value = 0.36; back.gain.value = 0.34; out.gain.value = 0;
  pan.connect(out); out.connect(limit); limit.connect(ctx.destination); echo.connect(back); back.connect(echo); echo.connect(pan);
  return { ctx, out, pan, echo, limit };
}
function note(midi) {
  const { ctx, pan, echo } = audio; pluck(ctx, midi, [pan, echo]);
}
function pluck(ctx, midi, into) {
  const t = ctx.currentTime + 0.02, f = 440 * 2 ** ((midi - 69) / 12);
  [[1, 0.20, 'triangle'], [2.001, 0.05, 'sine']].forEach(([k, v, type]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f * k;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.3);
    o.connect(g); into.forEach(n => g.connect(n)); o.start(t); o.stop(t + 1.4);
  });
}
function turn(t) {
  const dt = then ? Math.min(0.1, (t - then) / 1000) : 0; then = t;
  if (turning) angle += dt * Math.PI * 2 / 9; else if (!calm) angle += dt * Math.PI * 2 / 30;
  const x = Math.sin(angle), z = -Math.cos(angle);
  $('source').setAttribute('transform', `translate(${x * 118},${z * 118})`);
  if (audio) { const p = audio.pan; if (p.positionX) { p.positionX.value = x * 2; p.positionZ.value = z * 2; } else p.setPosition(x * 2, 0, z * 2); }
  if (seen || turning) requestAnimationFrame(turn); else then = 0;
}
let seen = false;
new IntersectionObserver(([e]) => { const was = seen || turning; seen = e.isIntersecting; if (seen && !was) requestAnimationFrame(turn); if (!seen && turning) listen(false); }).observe($('orbit'));
function listen(on) {
  if (on) visit(null);
  turning = on; $('listen').setAttribute('aria-pressed', on); $('listen').textContent = on ? 'Stop' : 'Hear something circle you';
  if (on) { audio = audio || startAudio(); audio.ctx.resume(); clearInterval(timer); step = 0; timer = setInterval(() => note(TUNE[step++ % TUNE.length]), 280); }
  if (!on) clearInterval(timer);
  if (audio) audio.out.gain.setTargetAtTime(on ? 0.8 : 0, audio.ctx.currentTime, on ? 0.15 : 0.25);
}
$('listen').onclick = () => listen(!turning);

// ---------------- the same song, somewhere else ----------------
// low and high: what gets through (Hz). wet: echo of the room, dry: the song itself, wow: how much the tape wobbles (s), dirt: distortion, hiss and pops: noise, loud: evens out the loudness.
const VIBES = {
  'As it was': { low: 20, high: 20000, q: 0.7, wet: 0, dry: 1, wow: 0, dirt: 0, hiss: 0, pops: 0, loud: 1 },
  'Lo-fi tape': { low: 60, high: 3200, q: 0.8, wet: 0.05, dry: 1, wow: 0.0022, dirt: 0.6, hiss: 0.012, pops: 0, loud: 1.15 },
  'Vinyl': { low: 45, high: 7500, q: 0.7, wet: 0, dry: 1, wow: 0.0008, dirt: 0.25, hiss: 0.003, pops: 0.5, loud: 1.1 },
  'Old radio': { low: 480, high: 2500, q: 1.5, wet: 0.04, dry: 1, wow: 0.0002, dirt: 1, hiss: 0.016, pops: 0.06, loud: 1 },
  'Underwater': { low: 25, high: 430, q: 2.2, wet: 0.6, dry: 0.8, wow: 0.0032, dirt: 0, hiss: 0, pops: 0, loud: 1.3 },
  'Party next door': { low: 30, high: 190, q: 1.6, wet: 0.2, dry: 1, wow: 0, dirt: 0.1, hiss: 0, pops: 0, loud: 1.15 },
  'Empty mall': { low: 240, high: 3200, q: 0.8, wet: 1.5, dry: 0.3, wow: 0.0002, dirt: 0.1, hiss: 0, pops: 0, loud: 3.6 },
};
let room = null, vibe = null, beat = 0, drum = 0;
function buildVibes() {
  audio = audio || startAudio(); const { ctx, limit } = audio, G = () => ctx.createGain(), F = (type, f) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; return n; };
  const noise = (sec, f) => { const b = ctx.createBuffer(2, ctx.sampleRate * sec, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = f(i / d.length, i); } return b; };
  const loop = (buffer, to) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.connect(to); s.start(); };
  const n = { bus: G(), wow: ctx.createDelay(0.1), depth: G(), sway: ctx.createOscillator(), hp: F('highpass', 20), lp: F('lowpass', 20000), lp2: F('lowpass', 20000), clean: G(), dirt: G(), bend: ctx.createWaveShaper(), dry: G(), wet: G(), hall: ctx.createConvolver(), hiss: G(), pops: G(), loud: G(), out: G(), eye: ctx.createAnalyser() };
  n.wow.delayTime.value = 0.012; n.sway.frequency.value = 0.6; n.sway.connect(n.depth); n.depth.gain.value = 0; n.depth.connect(n.wow.delayTime); n.sway.start();
  n.bend.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 3.2) * 0.62);
  n.hall.buffer = noise(2.8, (x, i) => (i % 2 ? 1 : -1) * (Math.random() * 2 - 1) * (1 - x) ** 5 * 0.6);
  n.bus.connect(n.wow); n.wow.connect(n.clean); n.wow.connect(n.bend); n.bend.connect(n.dirt); n.clean.connect(n.hp); n.dirt.connect(n.hp); n.hp.connect(n.lp); n.lp.connect(n.lp2);
  n.lp2.connect(n.dry); n.lp2.connect(n.hall); n.hall.connect(n.wet); n.dry.connect(n.loud); n.wet.connect(n.loud); n.hiss.connect(n.loud); n.pops.connect(n.loud); n.loud.connect(n.out); n.out.connect(n.eye); n.eye.connect(limit);
  loop(noise(3, () => Math.random() * 2 - 1), n.hiss); let pop = 0; loop(noise(4, () => { if (Math.random() < 0.00022) pop = (Math.random() * 2 - 1) * (Math.random() < 0.12 ? 1 : 0.35); return pop *= 0.8; }), n.pops);
  n.hiss.gain.value = n.pops.gain.value = n.out.gain.value = n.wet.gain.value = n.dirt.gain.value = 0; n.eye.fftSize = 8192; n.eye.minDecibels = -82; n.eye.maxDecibels = -20; n.eye.smoothingTimeConstant = 0.6; n.seen = new Uint8Array(n.eye.frequencyBinCount);
  return n;
}
/** A kick on the beat, a brush in between, and a bass note under the tune. */
function groove(i) {
  const { ctx } = audio, t = ctx.currentTime + 0.02, to = room.bus;
  const hit = (type, from, end, len, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(end, t + len * 0.5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + 0.05); };
  pluck(ctx, TUNE[i % TUNE.length], [to]);
  if (i % 4 === 0) hit('sine', 130, 46, 0.3, 0.55);
  if (i % 4 === 0 || i % 8 === 3) { const f = 440 * 2 ** ((TUNE[Math.floor(i / 8) * 8 % TUNE.length] - 81) / 12); hit('triangle', f, f * 0.999, 0.8, 0.26); }
  if (i % 2) { const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6500; s.buffer = brush = brush || (() => { const b = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate), d = b.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length) ** 4; return b; })(); g.gain.value = i % 4 === 1 ? 0.10 : 0.16; s.connect(f); f.connect(g); g.connect(to); s.start(t); }
}
let brush = null;
/** Moves the music into a place; null stops it. */
function visit(name) {
  const was = vibe; vibe = name; [...$('pills').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.vibe === name));
  if (!name) { clearInterval(drum); if (room) room.out.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.12); return; }
  if (turning) listen(false);
  room = room || buildVibes(); audio.ctx.resume();
  const v = VIBES[name], n = room, t = audio.ctx.currentTime, go = (p, x) => p.setTargetAtTime(x, t, 0.06);
  go(n.hp.frequency, v.low); go(n.lp.frequency, v.high); go(n.lp2.frequency, Math.min(20000, v.high * 1.15)); go(n.lp.Q, v.q); go(n.wet.gain, v.wet); go(n.dry.gain, v.dry); go(n.depth.gain, v.wow); go(n.dirt.gain, v.dirt); go(n.clean.gain, 1 - v.dirt * 0.85); go(n.hiss.gain, v.hiss); go(n.pops.gain, v.pops); go(n.loud.gain, v.loud);
  n.out.gain.setTargetAtTime(0.8, t, 0.1);
  if (!was) { beat = 0; clearInterval(drum); drum = setInterval(() => groove(beat++), 280); drawBars(); }
}
Object.keys(VIBES).forEach(name => { const b = document.createElement('button'); b.textContent = name; b.dataset.vibe = name; b.setAttribute('aria-pressed', false); b.onclick = () => visit(vibe === name ? null : name); $('pills').append(b); });

let frame = 0;
const heights = Array.from({ length: 44 }, () => 0);
function drawBars() {
  const c = $('bars'), d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth * d, h = c.clientHeight * d; if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'), n = heights.length, side = 26 * d, step = (w - side * 2) / n; g.clearRect(0, 0, w, h);
  if (room && vibe) room.eye.getByteFrequencyData(room.seen);
  const hz = room ? audio.ctx.sampleRate / room.eye.fftSize : 1; let most = 0;
  g.fillStyle = 'rgba(255,241,207,.88)'; g.beginPath();
  heights.forEach((was, i) => {
    // At rest: a low, calm hill, so the picture isn't empty.
    const rest = 0.05 + 0.09 * Math.sin(Math.PI * (i + 0.5) / n) ** 2; let to = rest;
    if (vibe && room) { const a = 38 * (15000 / 38) ** (i / n), b = 38 * (15000 / 38) ** ((i + 1) / n); let v = 0; for (let k = Math.max(1, Math.floor(a / hz)); k <= Math.max(1, Math.floor(b / hz)); k++) v = Math.max(v, room.seen[k] || 0); to = Math.max(0.02, (v / 255) ** 1.7 * 1.05); }
    heights[i] = to > was ? to : was + (to - was) * 0.14; most = Math.max(most, Math.abs(heights[i] - to));
    const tall = Math.max(4 * d, Math.min(1, heights[i]) * (h - 44 * d)), bw = step * 0.66; g.roundRect(side + i * step + (step - bw) / 2, h - 22 * d - tall, bw, tall, bw / 2);
  });
  g.fill();
  cancelAnimationFrame(frame); if (vibe || most > 0.004) frame = requestAnimationFrame(drawBars); // never two at once
}
new IntersectionObserver(([e]) => { if (!e.isIntersecting && vibe) visit(null); }).observe(document.querySelector('.stage'));

// ---------------- begin ----------------
function resize() { measure(); stars(); grind(); drawBars(); place(wall.clientWidth * 0.5 - lens.offsetWidth * 0.5, wall.clientHeight * 0.5 - lens.offsetHeight * 0.5); paint(); }
addEventListener('scroll', ask, { passive: true });
let wide = 0; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; resize(); } else { measure(); ask(); } });
addEventListener('load', () => { wide = innerWidth; resize(); });
new ResizeObserver(() => { measure(); ask(); }).observe(document.body);
resize();

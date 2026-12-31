// All sound is made here, live, from notes. No recordings. The tune is our own.
import { save } from './store.js';

let ctx = null, master, musicBus, fxBus, echo, playing = null, noiseBuf;

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function wake() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* older phones */ }   // her own music keeps playing
    ctx = new AC({ latencyHint: 'interactive' });
    build(ctx);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

function build(c) {
  master = c.createGain(); master.gain.value = 1.9;
  const squash = c.createDynamicsCompressor();
  squash.threshold.value = -16; squash.ratio.value = 5; squash.attack.value = 0.004; squash.release.value = 0.18;
  master.connect(squash).connect(c.destination);
  musicBus = c.createGain(); musicBus.gain.value = save.music ? 0.5 : 0;
  fxBus = c.createGain(); fxBus.gain.value = save.sound ? 0.85 : 0;
  // a small wooden room
  const len = Math.floor(c.sampleRate * 1.3), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4); }
  echo = c.createConvolver(); echo.buffer = ir;
  const wet = c.createGain(); wet.gain.value = 0.2;
  const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 3400;
  echo.connect(soft).connect(wet).connect(master);
  const warm = c.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 5200;
  musicBus.connect(warm).connect(master); musicBus.connect(echo);
  fxBus.connect(master); fxBus.connect(echo);
  noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
}

// one note: a few sine waves with a quick start and a soft end
function note(c, out, midi, at, len, vol, parts, attack = 0.006) {
  const f = hz(midi);
  for (const [ratio, level, decay] of parts) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = f * ratio;
    const end = at + len * decay;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * level), at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(g).connect(out);
    o.start(at); o.stop(end + 0.02);
  }
}

function puff(c, out, at, len, vol, freq, q = 0.8, type = 'bandpass', slide = 1) {
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf; s.loop = true;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * slide), at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(f).connect(g).connect(out);
  s.start(at, Math.random() * 0.7); s.stop(at + len + 0.02);
}

const MARIMBA = [[1, 1, 1], [3.93, 0.16, 0.32], [9.2, 0.04, 0.14]];
const BOX = [[1, 1, 1], [2, 0.22, 0.8], [4, 0.14, 0.45], [5.4, 0.05, 0.25]];
const PIANO = [[1, 1, 1], [2, 0.36, 0.7], [3, 0.12, 0.5], [4, 0.05, 0.3]];
const PLUCK = [[1, 1, 0.8], [2, 0.5, 0.45], [3, 0.24, 0.3], [4, 0.12, 0.2]];
const BELL = [[1, 1, 1], [2.76, 0.32, 0.6], [5.4, 0.16, 0.35]];

// a happy scale without wrong notes: every find in a row climbs one step
const STEPS = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
const wobble = () => (Math.random() - 0.5) * 0.35;

export const sound = {
  pick(streak = 1) { fx((c, o, t) => { const m = STEPS[Math.min(STEPS.length - 1, (streak - 1) % 11)]; note(c, o, m, t, 0.42, 0.3, MARIMBA); puff(c, o, t, 0.05, 0.1, 2600); }); },
  land() { fx((c, o, t) => { note(c, o, 57 + wobble() * 4, t, 0.14, 0.28, [[1, 1, 1], [2.3, 0.3, 0.5]], 0.003); puff(c, o, t, 0.06, 0.14, 700); }); },
  shelf() { fx((c, o, t) => { note(c, o, 64 + wobble(), t, 0.12, 0.26, [[1, 1, 1], [2.6, 0.35, 0.4]], 0.002); note(c, o, 60 + wobble(), t + 0.06, 0.1, 0.12, [[1, 1, 1]], 0.002); puff(c, o, t, 0.04, 0.12, 1500); }); },
  mistake() { fx((c, o, t) => { note(c, o, 58, t + 0.05, 0.22, 0.2, MARIMBA); note(c, o, 55, t + 0.19, 0.34, 0.2, MARIMBA); }); },
  pinned() { fx((c, o, t) => { for (const d of [0, 0.09]) { note(c, o, 48, t + d, 0.09, 0.3, [[1, 1, 1], [1.6, 0.4, 0.6]], 0.002); puff(c, o, t + d, 0.04, 0.12, 420); } }); },
  back() { fx((c, o, t) => { note(c, o, 69, t, 0.14, 0.18, MARIMBA); note(c, o, 64, t + 0.07, 0.2, 0.18, MARIMBA); }); },
  full() { fx((c, o, t) => { [60, 64, 67, 72].forEach((m, i) => note(c, o, m + 12, t + i * 0.065, 0.6, 0.2, BOX)); puff(c, o, t + 0.02, 0.12, 0.1, 900, 0.7, 'bandpass', 2); }); },
  open() { fx((c, o, t) => { puff(c, o, t, 0.16, 0.3, 600, 0.9, 'bandpass', 2.6); note(c, o, 67, t + 0.05, 0.18, 0.14, MARIMBA); }); },
  warn() { fx((c, o, t) => { [0, 0.12, 0.24].forEach((d, i) => note(c, o, 63 + (i % 2), t + d, 0.12, 0.18, [[1, 1, 1], [2, 0.4, 0.6]])); }); },
  crash() { fx((c, o, t) => {
    for (let i = 0; i < 16; i++) { const d = 0.05 + Math.random() * 0.75; note(c, o, 50 + Math.random() * 34, t + d, 0.1 + Math.random() * 0.2, 0.13, Math.random() < 0.5 ? BELL : MARIMBA, 0.002); }
    puff(c, o, t, 0.5, 0.3, 900, 0.5, 'bandpass', 0.3); puff(c, o, t + 0.25, 0.4, 0.18, 2400, 0.6);
  }); },
  star(n = 0) { fx((c, o, t) => { [79, 83, 88].forEach((m, i) => note(c, o, m + n * 2, t + i * 0.055, 0.9, 0.17, BELL)); }); },
  win() { fx((c, o, t) => { [[60, 0], [64, 0.1], [67, 0.2], [72, 0.3], [76, 0.46], [79, 0.46], [84, 0.62]].forEach(([m, d]) => note(c, o, m, t + d, 1.4, 0.18, BOX)); }); },
  keepsake() { fx((c, o, t) => { [[76, 0], [83, 0.16], [81, 0.32], [88, 0.56]].forEach(([m, d]) => note(c, o, m, t + d, 1.6, 0.16, BOX, 0.01)); }); },
  click() { fx((c, o, t) => { note(c, o, 76, t, 0.07, 0.2, MARIMBA, 0.002); }); },
  whoosh() { fx((c, o, t) => puff(c, o, t, 0.32, 0.6, 380, 0.7, 'bandpass', 4.5)); },
  thud(i) { fx((c, o, t) => { note(c, o, 48 + (i % 7), t, 0.1, 0.2, [[1, 1, 1], [2.2, 0.3, 0.5]], 0.002); }); },
  meow(mood = 0) { fx((c, o, t) => meow(c, o, t, mood)); },
  // New Year's Eve: a rocket goes up, bursts and crackles; a clock ticks, a church bell strikes twelve
  whistle(size = 1) { fx((c, o, t) => {
    const v = c.createOscillator(), g = c.createGain(), len = 0.5 + Math.random() * 0.2, f = 620 + Math.random() * 260;
    v.type = 'sine'; v.frequency.setValueAtTime(f, t); v.frequency.exponentialRampToValueAtTime(f * 3.1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045 * size, t + 0.07); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    v.connect(g).connect(o); v.start(t); v.stop(t + len + 0.02);
    puff(c, o, t, 0.34, 0.16, 900, 0.7, 'bandpass', 3);
  }); },
  boom(size = 1) { size = Math.min(1.05, size); fx((c, o, t) => {
    const v = c.createOscillator(), g = c.createGain(), low = 118 + Math.random() * 30;
    v.frequency.setValueAtTime(low, t); v.frequency.exponentialRampToValueAtTime(42, t + 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.42 * size, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    v.connect(g).connect(o); v.start(t); v.stop(t + 0.45);
    puff(c, o, t, 0.06, 0.34 * size, 1700, 0.5, 'lowpass', 0.4); puff(c, o, t, 0.75, 0.42 * size, 520, 0.4, 'lowpass', 0.22);
  }); },
  crackle(n = 18) { fx((c, o, t) => { for (let i = 0; i < n; i++) puff(c, o, t + 0.25 + Math.random() * 1.1, 0.018, 0.1 + Math.random() * 0.16, 2600 + Math.random() * 3600, 1.3); }); },
  fizz() { fx((c, o, t) => { for (let i = 0; i < 3; i++) puff(c, o, t + i * 0.03, 0.03, 0.09, 4200 + Math.random() * 2600, 1); }); },
  tick(last = false) { fx((c, o, t) => { note(c, o, last ? 84 : 76, t, 0.16, 0.3, MARIMBA, 0.002); puff(c, o, t, 0.02, 0.16, 3000); if (last) note(c, o, 60, t, 0.3, 0.2, MARIMBA, 0.002); }); },
  chime(v = 1) { fx((c, o, t) => note(c, o, 57, t, 4.4, 0.16 * v, [[0.5, 0.4, 1], [1, 0.8, 0.8], [1.19, 0.4, 0.66], [1.5, 0.3, 0.55], [2, 0.5, 0.5], [2.67, 0.2, 0.36], [4.1, 0.08, 0.2]], 0.004)); },
  oink() { fx((c, o, t) => { for (const d of [0, 0.19]) {
    const v = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), a = t + d;
    v.type = 'sawtooth'; v.frequency.setValueAtTime(230, a); v.frequency.linearRampToValueAtTime(360, a + 0.05); v.frequency.linearRampToValueAtTime(190, a + 0.13);
    f.type = 'bandpass'; f.frequency.value = 1050; f.Q.value = 1.8;
    g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(0.5, a + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.14);
    v.connect(f).connect(g).connect(o); v.start(a); v.stop(a + 0.16); puff(c, o, a, 0.12, 0.2, 800, 1.1);
  } }); },
  cork() { fx((c, o, t) => { puff(c, o, t, 0.05, 0.6, 950, 1.1, 'bandpass', 0.4); note(c, o, 62, t, 0.08, 0.36, [[1, 1, 1], [1.5, 0.4, 0.6]], 0.001); puff(c, o, t + 0.06, 1, 0.07, 5200, 0.5, 'highpass'); }); },
  pour() { fx((c, o, t) => { puff(c, o, t, 1.3, 0.16, 700, 1.4, 'bandpass', 2.1); for (let i = 0; i < 9; i++) note(c, o, 80 + Math.random() * 12, t + 0.1 + i * 0.12, 0.07, 0.05, [[1, 1, 1]], 0.004); }); },
  hiss() { fx((c, o, t) => { puff(c, o, t, 1.2, 0.3, 4600, 0.5, 'highpass', 0.6); for (let i = 0; i < 12; i++) note(c, o, 64 + Math.random() * 20, t + 0.05 + Math.random() * 0.9, 0.06, 0.07, [[1, 1, 1]], 0.004); }); },
  purr() { fx((c, o, t) => { for (let i = 0; i < 26; i++) puff(c, o, t + i * 0.042, 0.034, 0.9 * Math.sin((i + 1) / 27 * Math.PI), 330, 0.9); }); },
};

// A small voice: a buzzing tone that glides, through two moving "mouth" filters. mood 0 = hello, 1 = cross, 2 = tiny
function meow(c, out, t, mood) {
  const len = [0.52, 0.72, 0.26][mood], top = [760, 640, 980][mood], low = [520, 380, 760][mood];
  const v = c.createOscillator(); v.type = 'sawtooth';
  v.frequency.setValueAtTime(low, t); v.frequency.linearRampToValueAtTime(top, t + len * 0.32); v.frequency.linearRampToValueAtTime(low * 0.82, t + len);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + len * 0.18); g.gain.linearRampToValueAtTime(0.3, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  for (const [a, b, d, q, l] of [[420, 980, 620, 5, 1], [2300, 1500, 1150, 8, 0.55]]) {
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + len * 0.45); f.frequency.linearRampToValueAtTime(d, t + len);
    const k = c.createGain(); k.gain.value = l;
    v.connect(f).connect(k).connect(g);
  }
  g.connect(out);
  v.start(t); v.stop(t + len + 0.03);
}

function fx(play) {
  if (!ctx || !save.sound || ctx.state !== 'running') return;
  play(ctx, fxBus, ctx.currentTime + 0.004);
}

// ---------- the music ----------
// A slow little waltz in two parts. Chords: [bass, notes]. Melody: [beat, note, length] in every bar of three beats.

const CHORDS = {
  C: [36, [55, 59, 64]], Am: [33, [55, 60, 64]], F: [29, [57, 60, 64]], G: [31, [53, 59, 62]], Em: [28, [55, 59, 62]], Dm: [38, [53, 57, 60]], Fm: [29, [56, 60, 62]], A7: [33, [55, 61, 64]], D7: [38, [54, 60, 64]], C6: [36, [55, 57, 64]], G7: [31, [53, 59, 65]],
};
const PARTS = [
  { chords: 'C Am F G C Em F G'.split(' '), tune: [[[0, 76, 1.5], [1.5, 79, 0.5], [2, 81, 1]], [[0, 79, 2], [2, 76, 1]], [[0, 74, 1], [1, 72, 1], [2, 69, 1]], [[0, 71, 3]], [[0, 72, 1.5], [1.5, 76, 0.5], [2, 79, 1]], [[0, 83, 2], [2, 79, 1]], [[0, 81, 1], [1, 77, 1], [2, 74, 1]], [[0, 74, 3]]] },
  { chords: 'F Fm Em A7 Dm G C C6'.split(' '), tune: [[[0, 81, 1], [1, 84, 1], [2, 81, 1]], [[0, 80, 2], [2, 77, 1]], [[0, 79, 1], [1, 76, 1], [2, 71, 1]], [[0, 73, 2], [2, 76, 1]], [[0, 74, 1], [1, 77, 1], [2, 81, 1]], [[0, 79, 1], [1, 77, 1], [2, 74, 1]], [[0, 72, 3]], [[1, 67, 1], [2, 72, 1]]] },
  { chords: 'Am Em F C Dm Am D7 G'.split(' '), tune: [[[0, 72, 1], [1, 76, 2]], [[0, 71, 1], [1, 74, 2]], [[0, 69, 1], [1, 72, 1], [2, 77, 1]], [[0, 76, 3]], [[0, 77, 1], [1, 76, 1], [2, 74, 1]], [[0, 72, 2], [2, 69, 1]], [[0, 74, 1], [1, 72, 1], [2, 66, 1]], [[0, 67, 3]]] },
];
const ORDER = [0, 0, 1, 0, 2, 1];
// At midnight everybody sings the same old song. "Auld Lang Syne", Scottish, more than 200 years old.
const AULD = [{ chords: 'C G7 C F C G7 Am C C G7 C F C G7 F C'.split(' '), tune: [
  [[0, 72, 1.5], [1.5, 72, 0.5], [2, 72, 1], [3, 76, 1]], [[0, 74, 1.5], [1.5, 72, 0.5], [2, 74, 1], [3, 76, 1]], [[0, 72, 1.5], [1.5, 72, 0.5], [2, 76, 1], [3, 79, 1]], [[0, 81, 3], [3, 81, 1]],
  [[0, 79, 1.5], [1.5, 76, 0.5], [2, 76, 1], [3, 72, 1]], [[0, 74, 1.5], [1.5, 72, 0.5], [2, 74, 1], [3, 76, 1]], [[0, 72, 1.5], [1.5, 69, 0.5], [2, 69, 1], [3, 67, 1]], [[0, 72, 3], [3, 81, 1]],
  [[0, 79, 1.5], [1.5, 76, 0.5], [2, 76, 1], [3, 72, 1]], [[0, 74, 1.5], [1.5, 72, 0.5], [2, 74, 1], [3, 81, 1]], [[0, 79, 1.5], [1.5, 76, 0.5], [2, 76, 1], [3, 79, 1]], [[0, 81, 3], [3, 81, 1]],
  [[0, 79, 1.5], [1.5, 76, 0.5], [2, 76, 1], [3, 72, 1]], [[0, 74, 1.5], [1.5, 72, 0.5], [2, 74, 1], [3, 76, 1]], [[0, 72, 1.5], [1.5, 69, 0.5], [2, 69, 1], [3, 67, 1]], [[0, 72, 3], [3, 67, 1]]] }];
const BANDS = {
  home: { key: 0, bpm: 92, lead: BOX, chord: PIANO, lv: 0.12, cv: 0.05 },
  kitchen: { key: 0, bpm: 104, lead: MARIMBA, chord: PIANO, lv: 0.15, cv: 0.048 },
  living: { key: -4, bpm: 80, lead: PIANO, chord: PIANO, lv: 0.12, cv: 0.05 },
  playroom: { key: 3, bpm: 112, lead: BOX, chord: MARIMBA, lv: 0.12, cv: 0.075 },
  garden: { key: -2, bpm: 96, lead: PLUCK, chord: PIANO, lv: 0.12, cv: 0.045 },
  beach: { key: 2, bpm: 106, lead: PLUCK, chord: PLUCK, lv: 0.12, cv: 0.055 },
  winter: { key: 5, bpm: 86, lead: BOX, chord: BOX, lv: 0.11, cv: 0.045 },
  silvester: { key: 2, bpm: 118, lead: PLUCK, chord: PIANO, lv: 0.13, cv: 0.05 },
  newyear: { key: 0, bpm: 84, lead: BOX, chord: PIANO, lv: 0.12, cv: 0.045 },
  show: { key: -2, bpm: 96, lead: BOX, chord: PIANO, lv: 0.17, cv: 0.055, parts: AULD, beats: 4, start: 15 },
};

function bar(c, out, band, index, at, beat) {
  const parts = band.parts || PARTS, bars = parts[0].chords.length, own = !!band.parts;
  const part = own ? parts[0] : parts[ORDER[Math.floor(index / 8) % ORDER.length]], b = index % bars;
  const round = Math.floor(index / (8 * ORDER.length));
  const [bass, notes] = CHORDS[part.chords[b]];
  const up = band.key;
  note(c, out, bass + up + 12, at, beat * 2.6, 0.16, [[1, 1, 1], [2, 0.18, 0.5]], 0.012);
  if (own) note(c, out, bass + up + 19, at + beat * 2, beat * 1.6, 0.1, [[1, 1, 1], [2, 0.18, 0.5]], 0.012);
  for (const q of own ? [1, 3] : [1, 2]) notes.forEach((m, i) => note(c, out, m + up, at + beat * q + i * 0.012, beat * 1.25, band.cv, band.chord, 0.01));
  const rest = !own && ((index % 48 >= 24 && index % 48 < 32) || (round % 2 === 1 && Math.floor(index / 8) % 6 === 1));   // let it breathe now and then
  if (!rest) for (const [q, m, l] of part.tune[b]) note(c, out, m + up, at + beat * q + Math.random() * 0.012, beat * l * 1.5 + 0.25, band.lv * (0.85 + Math.random() * 0.3), band.lead, 0.008);
  puff(c, out, at + beat * 1, 0.04, 0.012, 6200, 0.6, 'highpass'); puff(c, out, at + beat * 2, 0.05, 0.016, 6200, 0.6, 'highpass');
}

export function music(name) {
  if (playing?.name === name) return;
  if (playing) { clearInterval(playing.timer); playing = null; }
  if (!name) return;
  const band = BANDS[name] || BANDS.home, beat = 60 / band.bpm;
  const me = (playing = { name, index: band.start || 0, next: 0, timer: 0 });
  const tick = () => {
    if (!ctx || ctx.state !== 'running' || !save.music || document.hidden) { me.next = 0; return; }
    if (me.next < ctx.currentTime) me.next = ctx.currentTime + 0.12;
    while (me.next < ctx.currentTime + 0.7) { bar(ctx, musicBus, band, me.index++, me.next, beat); me.next += beat * (band.beats || 3); }
  };
  me.timer = setInterval(tick, 220);
  tick();
}

export function applyVolume() {
  if (!ctx) return;
  musicBus.gain.setTargetAtTime(save.music ? 0.5 : 0, ctx.currentTime, 0.15);
  fxBus.gain.setTargetAtTime(save.sound ? 0.85 : 0, ctx.currentTime, 0.05);
}

// Quieter music while something is being told.
export function hush(on) { if (ctx && save.music) musicBus.gain.setTargetAtTime(on ? 0.22 : 0.5, ctx.currentTime, 0.4); }

// Used by the tests: draws a piece of sound into memory instead of the speaker.
export async function renderForTest(seconds, what) {
  const off = new OfflineAudioContext(2, 44100 * seconds, 44100);
  const old = [ctx, master, musicBus, fxBus, echo, noiseBuf];
  build(off);
  what({ bar: (name, i, at) => bar(off, musicBus, BANDS[name], i, at, 60 / BANDS[name].bpm), fx: (n, at, ...a) => { const k = ctx; ctx = { state: 'running', currentTime: at, __proto__: off, createOscillator: () => off.createOscillator(), createGain: () => off.createGain(), createBiquadFilter: () => off.createBiquadFilter(), createBufferSource: () => off.createBufferSource() }; sound[n](...a); ctx = k; } });
  const buf = await off.startRendering();
  [ctx, master, musicBus, fxBus, echo, noiseBuf] = old;
  return buf;
}

// ---------- a small tap you can feel ----------
let tapper = null;
export function buzz(kind = 'light') {
  if (navigator.vibrate) { navigator.vibrate(kind === 'light' ? 8 : kind === 'good' ? [10, 40, 14] : [24, 50, 24]); return; }
  if (!('switch' in HTMLInputElement.prototype)) return;                     // iPhones give a tap when a switch flips
  if (!tapper) {
    tapper = document.createElement('label');
    tapper.setAttribute('aria-hidden', 'true');
    tapper.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
    const input = document.createElement('input');
    input.type = 'checkbox'; input.setAttribute('switch', ''); input.tabIndex = -1;
    tapper.appendChild(input);
    document.body.appendChild(tapper);
  }
  tapper.click();
}

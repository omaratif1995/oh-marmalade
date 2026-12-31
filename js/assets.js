// Loads pictures when they are needed and draws single things for labels and shelves.
import { buildCatalog } from './catalog.js';

export const pics = {};
const waiting = {};
export let catalog = null;
export let extras = null;                 // where the cat, blankets and keepsakes are

const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function load(name) {
  for (let t = 0; ; t++) {
    try {
      const im = new Image();
      im.src = `assets/${name}`;
      await im.decode();
      return (pics[name] = im);
    } catch (e) {
      if (t >= 3) throw new Error(`Could not load ${name}`);
      await pause(400 * (t + 1));
    }
  }
}

export function picture(name) {
  return (waiting[name] ||= load(name).catch((e) => { delete waiting[name]; throw e; }));
}

export async function loadCatalog() {
  const res = await fetch('assets/sprites.json');
  if (!res.ok) throw new Error('Could not load the catalogue');
  catalog = buildCatalog(await res.json());
  return catalog;
}

export const atlas = (room) => Promise.all([picture(`atlas/${room}.webp`), picture(`atlas/${room}_s.webp`)]);

// Keep only the sheets and the room that are in use, so the phone does not run out of memory.
const drop = (name) => { pics[name].src = ''; delete pics[name]; delete waiting[name]; };
export function tidyMemory(rooms) {
  const wanted = new Set([...rooms, 'extras', 'keep'].flatMap((r) => [`atlas/${r}.webp`, `atlas/${r}_s.webp`]));
  for (const name of Object.keys(pics)) if (name.startsWith('atlas/') && !wanted.has(name)) drop(name);
}
export function onlyRoom(room) { for (const name of Object.keys(pics)) if (name.startsWith('rooms/') && name !== room && !name.startsWith('rooms/home') && name !== 'rooms/show.webp') drop(name); }

// Draw one thing in the middle of a small canvas. look: 'full' | 'shadow'
export function icon(canvas, sprite, size, look = 'full', tone = '#4a2a16') {
  const s = catalog.shapes[sprite];
  const im = pics[`atlas/${s.room}.webp`];
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const px = Math.round(size * dpr);
  if (canvas.width !== px) canvas.width = canvas.height = px; else canvas.getContext('2d').clearRect(0, 0, px, px);
  if (!im) return;
  const c = canvas.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.imageSmoothingQuality = 'high';
  const [x, y, w, h] = s.at;
  const k = Math.min(px / w, px / h) * 0.96;
  c.drawImage(im, x, y, w, h, (px - w * k) / 2, (px - h * k) / 2, w * k, h * k);
  if (look === 'shadow') {
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = tone;
    c.fillRect(0, 0, px, px);
    c.globalCompositeOperation = 'source-over';
  }
}

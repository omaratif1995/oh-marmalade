// A personal letter, and on iPhones also the stars, travel in the part of the address after "#".
// Browsers never send that part to a server, so nobody but the person with the link can read it.
import { ROOMS, LEVELS } from './levels.js';
import { KEEPSAKES, OUTFITS } from './story.js';

const pack = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (code) => new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export const LONGEST = 900;                                  // characters in a letter

const folder = () => location.origin + location.pathname.replace(/[^/]*$/, '');

// Fireworks with a wish (js/silvester.js). Unlike a letter they open every time somebody opens the link.
// fireworks.html only gives the link a preview of its own and goes straight on to the game.
export const cardLink = (text, from) => `${folder()}fireworks.html#c=${pack(JSON.stringify([text, from]))}`;
export function readCard() {
  try {
    const [text, from] = JSON.parse(unpack(new URLSearchParams(location.hash.slice(1)).get('c')));
    return typeof text === 'string' && text.trim() ? { text: text.slice(0, LONGEST), from: String(from || '').slice(0, 40) } : null;
  } catch { return null; }
}

export const letterLink = (text, from) => `${folder()}#l=${pack(JSON.stringify([text, from]))}`;

const every = (f) => ROOMS.flatMap((r) => Array.from({ length: LEVELS }, (_, i) => f(r.id, i + 1)));

// Read what came with the address, once. Everything in it is treated as plain text.
export function readAddress(save) {
  const hash = location.hash.slice(1);
  if (!hash || save.from === hash) return;
  save.from = hash;
  const part = new URLSearchParams(hash);
  try {
    if (part.get('l')) {
      const [text, from] = JSON.parse(unpack(part.get('l')));
      if (typeof text === 'string' && text.trim() && save.letter?.text !== text) save.letter = { text: text.slice(0, LONGEST), from: String(from || '').slice(0, 40), read: false };
    }
  } catch { /* a cut-off link: simply no letter */ }
  const m = /^([0-3]{48})\.(\d+)\.(\d+)\.(\d+)\.([01])$/.exec(part.get('s') || '');
  if (m) {
    let k = 0;
    every((room, n) => {
      const s = Number(m[1][k++]), id = `${room}-${n}`;
      if (!s) return;
      save.stars[id] = Math.max(save.stars[id] || 0, s);
      const thing = KEEPSAKES[room][n - 1][0];
      if (!save.keep.includes(thing)) save.keep.push(thing);
      save.seen.letter = 1; save.seen.first = 1;
    });
    if (save.outfit === 'plain') save.outfit = OUTFITS[Number(m[2])]?.id || 'plain';
    save.treats = Math.max(save.treats, Math.min(99, Number(m[3])));
    save.fed = Math.max(save.fed, Math.min(999, Number(m[4])));
    if (save.letter && m[5] === '1') save.letter.read = true;
  }
  const p = /^([0-3])([0-3])$/.exec(part.get('p') || '');                      // the two levels of New Year
  if (p) ['silvester', 'newyear'].forEach((room, i) => { const n = Number(p[i + 1]); if (n) { save.stars[room + '-1'] = Math.max(save.stars[room + '-1'] || 0, n); const thing = KEEPSAKES[room][0][0]; if (!save.keep.includes(thing)) save.keep.push(thing); } });
}

// An iPhone gives an app on the home screen its own empty memory. So while the game is played in Safari, the address
// always carries the stars: whoever puts it on the home screen later takes them along.
export function writeAddress(save) {
  const stars = every((room, n) => save.stars[`${room}-${n}`] || 0).join('');
  const parts = [`s=${stars}.${Math.max(0, OUTFITS.findIndex((o) => o.id === save.outfit))}.${save.treats}.${save.fed}.${save.letter?.read ? 1 : 0}`];
  if (save.stars['silvester-1'] || save.stars['newyear-1']) parts.push(`p=${save.stars['silvester-1'] || 0}${save.stars['newyear-1'] || 0}`);
  if (save.letter) parts.push(`l=${pack(JSON.stringify([save.letter.text, save.letter.from]))}`);
  save.from = parts.join('&');
  history.replaceState(null, '', '#' + save.from);
}

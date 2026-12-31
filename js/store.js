// Everything the game remembers. It stays on this phone and is sent nowhere.
const KEY = 'marmalade1';

const blank = () => ({
  v: 1, stars: {}, best: {}, tries: {}, keep: [], outfit: 'plain', newOutfits: [], seen: {},
  sound: true, music: true, nudge: true, daily: { last: '', streak: 0, best: 0, log: {} }, resume: null, played: 0,
  treats: 3, fed: 0, letter: null, from: '', parked: null, party: null, card: null,
});

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export const save = Object.assign(blank(), read());

export function store() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: the game still works, it just forgets */ }
}

export function forget() {
  const { sound, music, nudge, letter, from } = save;
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, blank(), { sound, music, nudge, letter, from });
  store();
}

// Ask the phone not to clear the saved game when space runs low.
export function protect() { navigator.storage?.persist?.().catch(() => {}); }

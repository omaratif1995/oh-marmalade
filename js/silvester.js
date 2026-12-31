// New Year's Eve and New Year's Day: a party of their own beside the six rooms, open for everybody, however far they are.
// Here: the calendar, the texts, the page of the party, silver in cold water, and fireworks to send to somebody.
import { PARTY, level } from './levels.js';
import { KEEPSAKES } from './story.js';
import { homeOf } from './catalog.js';
import { catalog, atlas, icon } from './assets.js';
import { playShow, askOn, closeShow, openBay, showing, prepare } from './show.js';
import { Fireworks } from './fireworks.js';
import { sound, music, buzz, wake } from './audio.js';
import { cardLink, LONGEST } from './link.js';

const $ = (q, root = document) => root.querySelector(q);
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
let kit = null;                                              // what this page needs from main.js
export const setup = (k) => { kit = k; };

// ---------- the calendar ----------
let shift = 0;                                               // the tests turn the clock
export const setClock = (text) => { const t = new Date(text).getTime(); if (t) shift = t - Date.now(); };
export const now = () => new Date(Date.now() + shift);
export const inSeason = (d = now()) => (d.getMonth() === 11 && d.getDate() >= 27) || (d.getMonth() === 0 && d.getDate() <= 6);
export const newYear = (d = now()) => d.getFullYear() + (d.getMonth() >= 6 ? 1 : 0);
const midnight = (d = now()) => new Date(newYear(d), 0, 1).getTime();
const beforeTwelve = (d = now()) => d.getMonth() === 11;
export const nightNow = (d = now()) => beforeTwelve(d) || d.getHours() >= 17 || d.getHours() < 7;
const morningOpen = () => !beforeTwelve() || !!kit.save.stars['newyear-1'];

// ---------- words ----------
const POST = {
  silvester: ['Dear you,', 'tonight is Silvester! I have invited the whole street to your terrace for midnight. Surprise.', 'Marmalade has already unpacked the party box. All of it. Sorry.', 'Aunt Clementine'],
  newyear: ['Dear you,', 'happy new year! We saw your fireworks from the ship. Theo cried. He says it was the wind.', 'How does the terrace look this morning? No. Do not tell me.', 'Aunt Clementine'],
};

// only for those who are here at the real midnight
const PHOTO = ['s_ticket', 'A photo from midnight', 'Two people dancing on a terrace. On the back it says: "Twelve o\'clock. The cat ate the cake. It was perfect."'];

// what the silver looks like, and what that means
const LUCK = {
  boat: ['A boat!', 'There is a journey in it. Pack light, but take snacks.'],
  key: ['A key!', 'A door that was always shut will open. Knock anyway.'],
  owl: ['An owl!', 'You will know the answer before everybody else. Try to look surprised.'],
  crown: ['A crown!', 'This one is your year. Practise the wave.'],
  snail: ['A snail!', 'No hurry. Everything good will wait for you.'],
  butterfly: ['A butterfly!', 'Something is going to change, and it will suit you.'],
  anchor: ['An anchor!', 'Somebody is holding on to you. Hold on, too.'],
  luckypig: ['A pig!', 'Pure luck. The kind that lies down next to you and stays.'],
  clover: ['A clover!', 'You can stop looking for luck. It is looking for you.'],
  horseshoe: ['A horseshoe!', 'Luck is on its way to your house. Leave the light on.'],
  teapot: ['A teapot!', 'Long evenings, good friends, and nobody looks at the clock.'],
  sunglasses: ['Sunglasses!', 'A summer so bright that you will need them.'],
  partycake: ['A cake!', 'There will be something to celebrate. More than once.'],
  duck: ['A duck!', 'Calm on top, busy below the water. It will work out, you will see.'],
  rocket: ['A rocket!', 'One of your plans takes off this year. You know which one.'],
  guitar: ['A ukulele!', 'You will find a new favourite song and sing it far too loudly.'],
  starfish: ['A star!', 'Make a wish. No, a bigger one.'],
  s_silver: ['A heart!', 'This one does not need explaining.'],
  cat: ['It is a cat!', 'It is always a cat. He would like some fish.'],
};
const homeOfLuck = (k) => homeOf[k] || (k === 'cat' ? 'extras' : 'keep');
const pickLuck = (not) => { const list = Object.keys(LUCK).filter((k) => k !== not && catalog.classes[k]); return list[Math.floor(Math.random() * list.length)]; };
// a thing from the game, cast in silver: grey, and always equally bright, whatever colour it had
async function silver(canvas, k, size) {
  await atlas(homeOfLuck(k));
  icon(canvas, catalog.classes[k].sprites[0], size);
  const small = document.createElement('canvas'); small.width = small.height = 24;
  const c = small.getContext('2d', { willReadFrequently: true });
  c.drawImage(canvas, 0, 0, 24, 24);
  const d = c.getImageData(0, 0, 24, 24).data;
  let light = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { light += (d[i] * 0.21 + d[i + 1] * 0.72 + d[i + 2] * 0.07) / 255; n++; }
  canvas.style.filter = `grayscale(1) brightness(${Math.min(2.4, 0.66 / Math.max(0.1, light / Math.max(1, n))).toFixed(2)}) contrast(1.12) drop-shadow(0 .3rem .3rem rgba(30, 40, 80, .4))`;
}

// ---------- the button on the first page ----------
const two = (n) => String(n).padStart(2, '0');
function countdown() {
  const s = Math.max(0, Math.ceil((midnight() - now().getTime()) / 1000)), days = Math.floor(s / 86400), clock = `${Math.floor(s / 3600) % 24}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  return `${newYear()} begins in ${days ? `${days} ${days === 1 ? 'day' : 'days'} and ` : ''}${clock}`;
}
let ticking = 0, little = null;
export function banner(el) {
  clearInterval(ticking); little?.stop(); little = null;
  el.classList.toggle('party', inSeason());
  if (!inSeason()) return;
  const { save } = kit, before = beforeTwelve(), fresh = before ? !save.stars['silvester-1'] : !save.stars['newyear-1'];
  const b = document.createElement('button');
  b.className = 'event'; b.setAttribute('aria-label', 'Silvester special');
  b.innerHTML = `<img alt="" src="assets/cat/toast.webp"><small></small><b>${before ? 'The Silvester special' : 'New Year\'s special'}</b>${fresh ? '<i class="dot">new</i>' : ''}`;
  const words = () => { $('small', b).textContent = beforeTwelve() ? countdown() : `Happy New Year ${newYear()}!`; };
  words(); ticking = setInterval(() => (el.classList.contains('away') ? null : words()), 500);
  $('.logo', el).after(b);
  kit.tapOn(b, showParty);
  if (nightNow()) {                                          // a few small rockets, far away behind the house
    const cv = document.createElement('canvas'); cv.className = 'sparks'; el.prepend(cv);
    const s = (little = new Fireworks(cv, { most: 260, sharp: 1.5 })), { w, h, u } = kit.scene;
    s.size(w, h, u);
    const go = () => { if (little !== s) return; if (!el.classList.contains('away') && !document.hidden && !showing()) s.launch(34 + Math.random() * 325, 76 + Math.random() * 240, ['ball', 'ring', 'willow', 'ball', 'heart'][Math.floor(Math.random() * 5)], undefined, { size: 0.34 + Math.random() * 0.26, from: [170 + Math.random() * 200, 440], ms: 1200, quiet: true }); setTimeout(go, 1500 + Math.random() * 2600); };
    setTimeout(go, 700);
  }
  if (midnight() - now().getTime() < 3600000) prepare().catch(() => {});                      // the last hour: have the pictures ready
}
export const quietHome = () => { little?.stop(); };

// ---------- the page of the party ----------
export function showParty() {
  const { save, star, head, tapOn } = kit, el = $('#wall'), open = morningOpen(), mine = save.party;
  const photo = (s, i) => {
    const l = level(s.id, 1), n = save.stars[l.id] || 0, shut = s.id === 'newyear' && !open;
    return `<button class="photo big ${shut ? 'locked' : !n ? 'next' : ''}" data-s="${s.id}"><div class="view" style="background-image:url(assets/rooms/${s.id}_wide_small.webp);background-size:${n ? 100 : 118}%;background-position:50% ${n ? 40 : 46}%${shut ? ';filter:brightness(.62) saturate(.6)' : ''}">${n ? `<img alt="" src="assets/cat/${i ? 'morning' : 'toast'}.webp">` : `<span class="ask">${shut ? '' : '?'}</span>`}</div>
      <h3>${shut ? 'Opens on New Year\'s Day' : l.title}</h3><div class="stars">${[1, 2, 3].map((q) => star(n >= q)).join('')}</div></button>`;
  };
  el.innerHTML = `<div class="list"><div class="photos">${PARTY.map(photo).join('')}</div>
    <div class="wish">${save.stars['silvester-1'] || !beforeTwelve() ? '<button class="btn b-sky"><span>Set off fireworks</span></button>' : ''}<button class="btn teal b-card"><span>Send fireworks to somebody</span></button></div>
    ${mine?.luck ? luckRow(mine.luck, `Your ${mine.year}`) : ''}${mine?.yours ? luckRow(mine.yours, 'And for somebody you like') : ''}</div>${head(beforeTwelve() ? 'Silvester special' : 'New Year\'s special')}`;
  tapOn($('.b-back', el), kit.goHome);
  el.querySelectorAll('.photo').forEach((b) => tapOn(b, () => (b.classList.contains('locked') ? sound.pinned() : begin(b.dataset.s))));
  if ($('.b-sky', el)) tapOn($('.b-sky', el), again);
  tapOn($('.b-card', el), () => writeCard(kit.closeSheet));
  kit.show('wall');
  drawLuck(el);
}
const luckRow = (k, title) => `<div class="luck"><canvas data-l="${k}"></canvas><div><b>${title}: ${LUCK[k][0].toLowerCase()}</b><p>${LUCK[k][1]}</p></div></div>`;
const drawLuck = (el) => el.querySelectorAll('canvas[data-l]').forEach((c) => silver(c, c.dataset.l, 64 * kit.scene.u).catch(() => {}));

// what the album shows of it
export function album() {
  const { save } = kit, have = new Set(save.keep), mine = save.party;
  if (!inSeason() && !PARTY.some((s) => save.stars[s.id + '-1'])) return '';
  return '<h2>Silvester</h2>' + PARTY.map((s) => KEEPSAKES[s.id][0]).concat(have.has(PHOTO[0]) ? [PHOTO] : []).map(([id, name, note]) => { const on = have.has(id); return `<div class="memo ${on ? '' : 'none'}"><canvas data-k="${id}"></canvas><div><b>${on ? name : 'Still under the mess'}</b>${on ? `<p>${note}</p>` : ''}</div></div>`; }).join('')
    + (mine?.luck ? `<div class="memo"><canvas data-l="${mine.luck}"></canvas><div><b>Your ${mine.year}: ${LUCK[mine.luck][0].toLowerCase()}</b><p>${LUCK[mine.luck][1]}</p></div></div>` : '')
    + (save.card ? '<button class="btn teal b-old" style="width:100%"><span>Your New Year\'s card</span></button>' : '');
}
export function wireAlbum(el) { drawLuck(el); if ($('.b-old', el)) kit.tapOn($('.b-old', el), () => openCard(kit.save.card)); }

function begin(id) {
  const { save, store, sheet, tapOn, closeSheet, play } = kit;
  const go = () => play(level(id, 1));
  if (save.seen['post-' + id]) { go(); return; }
  const [dear, a, b, from] = POST[id], el = sheet(`<p>${dear}</p><p>${a}</p><p>${b}</p><p class="sign">${from}</p><button class="btn"><span>${id === 'silvester' ? 'We have until midnight' : 'Let me see'}</span></button>`, 'letter');
  tapOn($('.btn', el), () => { save.seen['post-' + id] = 1; store(); closeSheet(); go(); });
}

// ---------- twelve o'clock ----------
// After the first level: the countdown, the fireworks, and silver in cold water. Resolves with false when she has gone home in the meantime.
export async function theNight() {
  if (!(await playShow({ year: newYear(), hint: 'Done! And just in time. Everybody is on the terrace.' }))) return false;
  const { party } = kit.save, poured = party?.year === newYear() && party.luck;                 // one spoon a year
  if (!(await askOn(poured ? 'Happy New Year!' : `What will ${newYear()} bring?`))) return false;
  if (!poured) await fortune();
  closeShow();
  return true;
}
async function again() {
  if (!(await playShow({ year: newYear(), seconds: 3, short: true }))) return;
  if (await askOn('Back')) { closeShow(); music('home'); }
}
// The real one: the game is open while the year ends.
let rung = false;
export function watchTheClock() {
  setInterval(async () => {
    const left = midnight() - now().getTime();
    if (rung || !beforeTwelve() || left > 10400 || document.hidden || !kit.idle()) return;
    rung = true;
    kit.closeSheet();
    const year = newYear();
    if (!(await playShow({ until: midnight() - shift, year, hint: `The last seconds of ${year - 1}!` }))) return;
    if (!(await askOn('What a night!'))) return;
    const { save, store, sheet, tapOn, closeSheet, goHome, scene } = kit, el = sheet(`<canvas></canvas><h1>${PHOTO[1]}</h1><p class="say">${PHOTO[2]}</p><p class="fine">A keepsake for everybody who was here at twelve.</p><button class="btn"><span>Keep it safe</span></button>`, 'found');
    if (!save.keep.includes(PHOTO[0])) save.keep.push(PHOTO[0]);
    store(); sound.keepsake();
    atlas('keep').then(() => icon($('canvas', el), catalog.classes[PHOTO[0]].sprites[0], 170 * scene.u)).catch(() => {});
    tapOn($('.btn', el), () => { closeSheet(); closeShow(); goHome(); });
  }, 250);
  let was = now().getFullYear();
  setInterval(() => {                                        // in the middle of a level: a short hello, and play on
    const y = now().getFullYear();
    if (y === was) return;
    was = y;
    if (kit.playing() && !showing()) { kit.shout('Happy New Year!', true); kit.scene.party(); sound.win(); for (let k = 0; k < 4; k++) setTimeout(() => sound.chime(0.9), 500 + k * 1200); kit.say(`It is midnight. Welcome to ${y}! The fireworks are waiting for you on the first page.`, 8000); }
  }, 500);
}

// ---------- silver in cold water ----------
// An old custom for New Year's Eve: pour a spoon of melted silver into cold water and read the shape.
export async function fortune(forWhom = 'you') {
  const { save, store, sheet, tapOn, closeSheet, scene } = kit, year = newYear(), first = forWhom === 'you';
  const k = pickLuck(first ? null : save.party?.luck), ready = atlas(homeOfLuck(k)).catch(() => {});
  let el = sheet(`<div class="pour"><img alt="" class="flame" src="assets/ui/flame.webp"><img alt="" class="bowl" src="assets/ui/water.webp"><i class="stream"></i><img alt="" class="ladle" src="assets/ui/ladle.webp"><canvas></canvas></div>
    <h1>${first ? `What will ${year} bring?` : 'One for somebody you like'}</h1><p>${first ? 'An old custom: pour a spoon of melted silver into cold water. The shape tells you what is coming.' : 'Think of them, and pour.'}</p><button class="btn"><span>Pour</span></button>`, 'omen');
  $('#sheet').classList.add('clear');
  await new Promise((ok) => tapOn($('.btn', el), ok));
  const pour = $('.pour', el), btn = $('.btn', el);
  btn.style.visibility = 'hidden';
  pour.classList.add('go'); sound.pour(); buzz();
  await Promise.all([ready, wait(1650)]);
  sound.hiss();
  const c = $('canvas', pour);
  await silver(c, k, 140 * scene.u).catch(() => {});
  pour.classList.add('done');
  await wait(1500);
  sound.keepsake(); buzz('good');
  $('h1', el).textContent = LUCK[k][0];
  $('.card > p', el).innerHTML = `<span style="font-family:var(--hand);font-size:1.900rem;font-weight:400">${LUCK[k][1]}</span>`;
  save.party = { ...(save.party?.year === year ? save.party : {}), year, [first ? 'luck' : 'yours']: k }; store();
  btn.style.visibility = ''; $('span', btn).textContent = first ? 'I will take it' : 'I will tell them';
  let more = null;
  if (first) { more = document.createElement('button'); more.className = 'btn plain'; more.innerHTML = '<span>One more, for somebody I like</span>'; btn.after(more); }
  const next = await new Promise((ok) => { btn.onclick = () => ok(false); if (more) more.onclick = () => ok(true); });
  wake(); sound.click();
  closeSheet();
  if (next) { await wait(250); await fortune('them'); }
}

// ---------- fireworks to send ----------
export function writeCard(back) {
  const { sheet, tapOn } = kit;
  const el = sheet(`<h1>Send fireworks</h1><p>Write a wish. The link opens a countdown, fireworks over the bay, and then your words.</p>
    <textarea class="pen" maxlength="${LONGEST}" placeholder="Happy New Year, …"></textarea><input class="pen" maxlength="40" placeholder="From …" autocomplete="off">
    <button class="btn go"><span>Make the link</span></button><div class="pair"><button class="btn plain look"><span>Have a look</span></button><button class="btn plain no"><span>Back</span></button></div>
    <p class="fine">Your words are stored only inside the link. They are never uploaded, and nobody without the link can read them.</p>`);
  const words = () => [$('textarea', el).value.trim(), $('input', el).value.trim()];
  tapOn($('.no', el), back);
  tapOn($('.look', el), () => { const [text, from] = words(); kit.closeSheet(); openCard({ text: text || 'Happy New Year!', from }, true).then(() => { writeCard(back); $('#sheet textarea').value = text; $('#sheet input').value = from; }); });
  tapOn($('.go', el), async () => {
    const [text, from] = words();
    if (!text) { $('textarea', el).focus(); return; }
    const url = cardLink(text, from), data = { title: 'Fireworks for you', url };
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); $('.go span', el).textContent = 'Copied. Now paste it in a message'; } catch { const box = $('textarea', el); box.value = url; box.select(); $('.go span', el).textContent = 'Copy the text above'; }
  });
}

// Somebody sent fireworks. Their words are shown as plain text only.
export async function openCard(card, looking = false) {
  const { sheet, tapOn, closeSheet, save, store } = kit;
  if (!looking) {
    await openBay();
    const el = sheet('<img alt="" src="assets/cat/toast.webp" style="height:20rem;margin:-.6rem auto 1rem"><h1>Somebody sent you fireworks</h1><p class="who"></p><button class="btn"><span>Light the fuse</span></button><p class="fine">Best with the sound on.</p>');
    $('.who', el).textContent = card.from ? `From ${card.from}` : 'And a few words, too.';
    await new Promise((ok) => tapOn($('.btn', el), ok));                                     // a tap also allows the sound on an iPhone
    closeSheet();
    save.card = { text: card.text, from: card.from }; store();
  }
  if (!(await playShow({ year: newYear(), seconds: 5, short: true, hint: card.from && !looking ? `This is from ${kit.plain(card.from)}.` : '' }))) return;
  for (;;) {
    const el = sheet(`<div class="mine"></div><p class="sign"></p><button class="btn go"><span>${looking ? 'Back' : 'Thank you'}</span></button><button class="btn plain more"><span>More fireworks</span></button>`, 'letter');
    $('#sheet').classList.add('clear');
    $('.mine', el).textContent = card.text; $('.sign', el).textContent = card.from;
    sound.keepsake();
    const more = await new Promise((ok) => { tapOn($('.go', el), () => ok(false)); tapOn($('.more', el), () => ok(true)); });
    closeSheet();
    if (!more) break;
    if (!(await askOn('Read it again'))) return;
  }
  closeShow(); music('home');
}

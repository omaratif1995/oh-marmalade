// Runs the game: screens, taps, boxes, shelf, tips, rewards. The rules are in engine.js, the drawing in scene.js.
import { Game, makeMess, hash } from './engine.js';
import { ROOMS, PARTY, LEVELS, WIDE, WIDEST, placesFor, level, daily, free, totalStars, isOpen, nextLevel } from './levels.js';
import { wordsOf, GROUPS, COLOURS } from './catalog.js';
import { LETTER, KEEPSAKES, ENDING, OOPS, CHEERS, OUTFITS, TRICKS, owns } from './story.js';
import { readAddress, readCard, writeAddress, letterLink, LONGEST } from './link.js';
import { save, store, forget, protect } from './store.js';
import { picture, atlas, catalog, loadCatalog, icon, tidyMemory, onlyRoom } from './assets.js';
import { Scene } from './scene.js';
import { wake, sound, music, applyVolume, hush, buzz } from './audio.js';
import { sizeShow, showing, closeShow, playShow } from './show.js';
import * as party from './silvester.js';
import { Marmalade, ACTS, prepareCat } from './pet.js';
import { VERSION } from './version.js';

const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => [...root.querySelectorAll(q)];
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const any = (list) => list[Math.floor(Math.random() * list.length)];
const make = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const PAW = '<svg viewBox="0 0 24 24"><ellipse cx="6" cy="10.4" rx="2.1" ry="2.8"/><ellipse cx="10" cy="6.6" rx="2.1" ry="2.9"/><ellipse cx="14.6" cy="6.6" rx="2.1" ry="2.9"/><ellipse cx="18.6" cy="10.4" rx="2.1" ry="2.8"/><path d="M12.3 11.2c3 0 5.6 3 5.6 5.6 0 1.9-1.5 2.8-3 2.8-1.1 0-1.7-.4-2.6-.4s-1.5.4-2.6.4c-1.5 0-3-.9-3-2.8 0-2.6 2.6-5.6 5.600-5.600z"/></svg>';
const STAR = 'M12 2.4l2.95 6.1 6.65.9-4.85 4.65 1.2 6.65L12 17.45 6.050 20.700l1.200-6.650L2.400 9.400l6.650-.9z';
const star = (on) => `<svg class="star ${on ? '' : 'off'}" viewBox="0 0 24 24"><path d="${STAR}"/></svg>`;
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
const dayKey = (d = today()) => d.toISOString().slice(0, 10);

const scene = new Scene($('#stage'), $('#scene'), $('#fx'));
let game = null, lvl = null, run = null;

// ---------- screens ----------

const SCREENS = ['home', 'rooms', 'wall', 'album', 'wardrobe', 'sheet'];
function show(id) {
  for (const s of SCREENS) $('#' + s).classList.toggle('away', s !== id);
}
const sheet = (html, cls = '') => {
  const el = $('#sheet');
  el.classList.toggle('bright', cls.startsWith('win') || cls === 'ask'); el.classList.remove('clear');
  el.innerHTML = `<div class="card ${cls}">${html}</div>`;
  el.classList.remove('away');
  return el;
};
const closeSheet = () => $('#sheet').classList.add('away');
const tapOn = (el, f) => el.addEventListener('click', (e) => { wake(); sound.click(); f(e); });

function backdrop(room) { $('#backdrop').style.backgroundImage = `url(assets/rooms/${room}${PARTY.some((s) => s.id === room) ? '_wide' : ''}_small.webp)`; }

const ICONS = {
  rooms: '<svg viewBox="0 0 24 24"><path d="M12 2.500 1.500 11.600h3V21h6v-6h3v6h6v-9.400h3z"/></svg>',
  daily: '<svg viewBox="0 0 24 24"><path d="M7 2v2H4.500A1.500 1.500 0 0 0 3 5.500v14A1.500 1.500 0 0 0 4.500 21h15a1.500 1.500 0 0 0 1.500-1.500v-14A1.500 1.500 0 0 0 19.500 4H17V2h-2.200v2H9.200V2zm-1.800 7.500h13.600v9.300H5.200zM12 11l1 2.100 2.300.3-1.700 1.600.4 2.300-2-1.100-2 1.100.4-2.300-1.700-1.600 2.300-.3z"/></svg>',
  album: '<svg viewBox="0 0 24 24"><path d="M12 5.600C10 4 7 3.300 3 3.500 2.400 3.500 2 4 2 4.500v13.700c0 .6.500 1 1 1 3.800-.1 6.700.6 9 2.300 2.300-1.700 5.200-2.400 9-2.300.500 0 1-.4 1-1V4.500c0-.5-.4-1-1-1-4-.2-7 .5-9 2.100zm-1 12.300c-1.900-.8-4-1.200-6.700-1.200V5.700c2.900 0 5.100.6 6.700 1.900zm8.700-1.200c-2.700 0-4.800.4-6.700 1.200V7.600c1.600-1.300 3.800-1.900 6.700-1.900z"/></svg>',
  wardrobe: '<svg viewBox="0 0 24 24"><path d="M12 13.500c1.400 0 2.400-.8 3.200-1.300l5 2.600c.9.400 1.300 0 1.300-.9V8.100c0-.9-.4-1.300-1.300-.9l-5 2.600C14.400 9.300 13.400 8.500 12 8.500s-2.400.8-3.200 1.300l-5-2.600c-.9-.4-1.300 0-1.300.9v5.800c0 .9.400 1.300 1.300.9l5-2.600c.8.500 1.800 1.300 3.200 1.300z"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M10.200 2h3.600l.5 2.700 1.700.7 2.300-1.600 2.500 2.500-1.600 2.300.7 1.700 2.700.5v3.600l-2.700.5-.7 1.700 1.600 2.300-2.500 2.500-2.300-1.600-1.700.7-.5 2.700h-3.600l-.5-2.700-1.700-.7-2.300 1.600-2.500-2.500 1.600-2.300-.7-1.700L1.400 14.400v-3.600l2.700-.5.7-1.700-1.600-2.300 2.500-2.500L8 5.400l1.700-.7zM12 8.700a3.600 3.600 0 1 0 0 7.200 3.600 3.600 0 0 0 0-7.200z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15.500 4 7 12l8.500 8 2.200-2.200L11.500 12l6.200-5.800z"/></svg>',
};
const head = (title) => `<div class="head"><button class="round b-back" aria-label="Back">${ICONS.back}</button><h1>${title}</h1></div>`;

function outfitPic() { return save.outfit === 'plain' ? 'assets/cat/sit.webp' : `assets/cat/fit-${save.outfit}.webp`; }

function goHome() {
  stopRun();
  music('home'); backdrop(party.inSeason() ? 'silvester' : 'home');
  const next = nextLevel(save), r = save.resume;
  const name = r ? levelFrom(r.recipe) : next;
  const words = r ? ['Continue', `${roomName(name.room)} · ${name.title}`] : next ? ['Play', `${roomName(next.room)} · ${next.title}`] : ['Play', 'One more mess'];
  const el = $('#home'), hour = party.now().getHours(), asleep = (hour >= 22 || hour < 6) && !party.inSeason();      // on New Year's Eve nobody sleeps
  el.classList.toggle('night', asleep);
  el.innerHTML = `
    <img class="logo" src="assets/ui/logo.webp" alt="Oh, Marmalade!">
    <button class="count" aria-label="Stars">${star(1)}${totalStars(save)}</button>
    <button class="round gear" aria-label="Settings">${ICONS.gear}</button>
    <button class="cat" aria-label="Marmalade"></button>
    <button class="bowl" aria-label="Fish for Marmalade"><img src="assets/ui/bowl.webp" alt=""><b>${save.treats}</b></button>
    ${save.letter && !save.letter.read && totalStars(save) ? '<button class="mail" aria-label="A letter for you"><img src="assets/ui/letter.webp" alt=""></button>' : ''}
    <div class="foot">
      <button class="btn play"><span>${words[0]}<small>${words[1]}</small></span></button>
      <div class="row">
        <button class="tile t-rooms">${ICONS.rooms}Rooms</button>
        <button class="tile t-daily">${ICONS.daily}Today${save.daily.last === dayKey() ? '' : '<b class="dot">!</b>'}</button>
        <button class="tile t-album">${ICONS.album}Keepsakes</button>
        <button class="tile t-fits">${ICONS.wardrobe}Outfits${save.newOutfits.length ? `<b class="dot">${save.newOutfits.length}</b>` : ''}</button>
      </div>
    </div>`;
  tapOn($('.play', el), () => (r ? play(levelFrom(r.recipe), r) : next ? play(next) : askFree()));
  tapOn($('.t-rooms', el), showRooms); tapOn($('.t-daily', el), showDaily); tapOn($('.t-album', el), showAlbum); tapOn($('.t-fits', el), showWardrobe); tapOn($('.count', el), showWardrobe);
  tapOn($('.gear', el), showSettings);
  $('.bowl', el).addEventListener('click', () => { wake(); feed(el); });
  if ($('.mail', el)) tapOn($('.mail', el), () => openLetter(goHome));
  party.banner(el); homePicture();
  show('home');
  letOut(el);
  if (!save.seen.letter) letter();
}

// The house in its usual autumn, or in the snow while the year ends.
const homeView = () => `rooms/home${!party.inSeason() ? '' : party.nightNow() ? '_silvester' : '_newyear'}.webp`;
const homePicture = () => picture(homeView()).then((im) => { $('#home').style.backgroundImage = `url(${im.src})`; }).catch(() => {});

// ---------- Marmalade on the first page (js/pet.js) ----------
let cat = null, greeted = 0;
const petted = { last: null, at: 0 };
function letOut(el) {
  cat?.end();
  cat = new Marmalade(el, {
    scene, outfit: () => (save.outfit === 'plain' ? 'sit' : 'fit-' + save.outfit), asleep: () => { const h = party.now().getHours(); return (h >= 22 || h < 6) && !party.inSeason(); },
    winter: party.inSeason, fireworks: () => party.inSeason() && party.nightNow(), fish: () => save.treats,
  });
  const hello = Date.now() - greeted > 120000; greeted = Date.now();                          // he says hello when somebody comes, not every time a page closes
  if (!hello) cat.put(cat.spot);
  cat.live(hello);
}
const at = (e) => { const s = $('#stage').getBoundingClientRect(); return [(e.clientX - s.left) / scene.u, (e.clientY - s.top) / scene.u]; };
$('#home').addEventListener('pointerdown', (e) => {
  if (!cat || e.target.closest('button:not(.cat)') || e.target.closest('.foot')) return;
  wake(); petted.at = performance.now();
  if (e.target.closest('.cat')) { petted.last = 'cat'; const [x, y] = at(e); cat.stroke(x, y); pet(e.clientX, e.clientY); } else { petted.last = 'ground'; cat.lamp(...at(e), true); }
});
$('#home').addEventListener('pointermove', (e) => {
  if (!cat || !petted.last) return;
  if (petted.last === 'ground') { cat.lamp(...at(e), true); return; }
  if (performance.now() - petted.at < 260) return;                                             // a hand that strokes on
  petted.at = performance.now(); const [x, y] = at(e); cat.stroke(x, y); pet(e.clientX, e.clientY);
});
for (const kind of ['pointerup', 'pointercancel']) window.addEventListener(kind, () => { if (petted.last === 'ground') cat?.lamp(0, 0, false); petted.last = null; });

// Fish for the cat: he eats, and learns something new now and then.
let eating = false;
async function feed(el) {
  if (eating) return;
  if (!save.treats) { sound.pinned(); say('The bowl is empty. He gets fish for three stars, for the mess of the day and when you win his little game.', 4600); return; }
  eating = true;
  el.classList.remove('night');
  save.treats--; save.fed++; store();
  $('.bowl b', el).textContent = save.treats;
  const known = TRICKS.filter((t) => t[0] <= save.fed), fresh = TRICKS.find((t) => t[0] === save.fed), trick = fresh || any(known), me = cat;
  const box = { x: cat.x * scene.u, y: cat.y * scene.u, h: 170 * scene.u };
  sound.purr(); buzz();
  scene.burst(box.x, box.y - box.h * 0.7, 6, 'heart', { speed: 0.12, size: 7, ms: 1000 });
  const done = await cat.eat(trick[1]);
  eating = false;
  if (!done || cat !== me || $('#home').classList.contains('away')) return;
  sound.meow(any([0, 2]));
  if (fresh) { shout('New trick!', true); sound.star(1); say(`Marmalade ${fresh[2]}.`, 3400); scene.burst(box.x, box.y - box.h * 0.5, 16, 'spark', { speed: 0.26, size: 7, ms: 900 }); }
}

// A letter from somebody she knows. It came inside the link and is shown as plain text only.
function openLetter(then) {
  const el = sheet(`<img alt="" src="assets/ui/letter.webp" style="width:15rem;margin:0 auto 1rem"><h1>A letter for you</h1><p>This one is not from Aunt Clementine.</p><button class="btn"><span>Open it</span></button>`);
  sound.keepsake();
  tapOn($('.btn', el), () => readLetter(then));
}
function readLetter(then) {
  hush(true);
  const el = sheet('<div class="mine"></div><p class="sign"></p><button class="btn"><span>Keep it safe</span></button>', 'letter');
  $('.mine', el).textContent = save.letter.text;
  $('.sign', el).textContent = save.letter.from;
  const c = $('#stage').getBoundingClientRect();
  for (let k = 0; k < 4; k++) setTimeout(() => scene.burst(c.width * (0.2 + Math.random() * 0.6), c.height * 0.8, 7, 'heart', { speed: 0.3, size: 9, ms: 1700 }), k * 450);
  sound.win();
  save.letter.read = true; store(); carry();
  tapOn($('.btn', el), () => { hush(false); closeSheet(); then?.(); });
}
function writeLetter() {
  const el = sheet(`<h1>Hide a letter in the game</h1><p>Write to somebody you like. It waits in the game and shows up after the first level.</p>
    <textarea class="pen" maxlength="${LONGEST}" placeholder="Dear …"></textarea><input class="pen" maxlength="40" placeholder="From …" autocomplete="off">
    <button class="btn go"><span>Make the link</span></button><button class="btn plain no"><span>Back</span></button>
    <p class="fine">The letter is stored only inside the link you send. It is never uploaded, and nobody without the link can read it.</p>`);
  tapOn($('.no', el), showSettings);
  tapOn($('.go', el), async () => {
    const text = $('textarea', el).value.trim(), from = $('input', el).value.trim();
    if (!text) { $('textarea', el).focus(); return; }
    const url = letterLink(text, from), data = { title: 'Oh, Marmalade!', url };
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); $('.go span', el).textContent = 'Copied. Now paste it in a message'; } catch { const box = $('textarea', el); box.value = url; box.select(); $('.go span', el).textContent = 'Copy the text above'; }
  });
}

// While the game is played in Safari on an iPhone, the address carries the stars along (see link.js).
const carry = () => { if (isApple && !standalone()) writeAddress(save); };

let pets = 0;
function pet(x, y) {
  const box = $('#stage').getBoundingClientRect();
  scene.burst(x - box.left, y - box.top, 5, 'heart', { speed: 0.1, size: 7, ms: 900 });
  if (++pets % 4 === 0) sound.meow(any([0, 2])); else sound.purr();
  buzz();
}

function letter() {
  const el = sheet(`<p>${LETTER[0]}</p><p>${LETTER[1]}</p><p>${LETTER[2]}</p><p class="sign">${LETTER[3]}</p><button class="btn">Let us see this cat</button>`, 'letter');
  tapOn($('.btn', el), () => { save.seen.letter = 1; store(); closeSheet(); if (!save.resume && !totalStars(save)) play(level('kitchen', 1)); });
}

const roomName = (id) => ROOMS.concat(PARTY).find((r) => r.id === id).name;
const starsIn = (room) => Array.from({ length: LEVELS }, (_, i) => save.stars[`${room}-${i + 1}`] || 0);

function showRooms() {
  const el = $('#rooms');
  const door = `<button class="room event2" style="background-image:url(assets/rooms/silvester_wide_small.webp)"><span class="plate">${party.inSeason() ? 'The party' : 'Silvester'}<span>${star(1)}${PARTY.reduce((a, x) => a + (save.stars[x.id + '-1'] || 0), 0)}/${PARTY.length * 3}</span></span></button>`;
  el.innerHTML = `<div class="list">${party.inSeason() ? door : ''}${ROOMS.map((r, i) => {
    const s = starsIn(r.id), open = isOpen(save, i), need = i ? 6 - starsIn(ROOMS[i - 1].id).filter(Boolean).length : 0;
    return `<button class="room ${open ? '' : 'locked'}" data-r="${r.id}" style="background-image:url(assets/rooms/${r.id}_small.webp)">
      ${open ? '' : `<span class="why">Tidy ${need} more in ${ROOMS[i - 1].name.toLowerCase()} first</span>`}
      <span class="plate">${r.name}<span>${star(1)}${s.reduce((a, b) => a + b, 0)}/${LEVELS * 3}</span></span></button>`;
  }).join('')}${party.inSeason() ? '' : door}<button class="btn teal b-free" style="width:100%">One more mess<small>&nbsp;any room, any size</small></button></div>${head('The house')}`;
  tapOn($('.b-back', el), goHome);
  tapOn($('.b-free', el), askFree);
  $$('.room', el).forEach((b) => tapOn(b, () => (b.classList.contains('locked') ? null : b.dataset.r ? showWall(b.dataset.r) : party.showParty())));
  show('rooms');
  bring($('.list', el), $(`.room[data-r="${(nextLevel(save) || { room: 'kitchen' }).room}"]`, el));
}

// scroll only the list; scrollIntoView would also push the whole page up
function bring(list, el) {
  if (!el) return;
  const a = el.getBoundingClientRect(), b = list.getBoundingClientRect();
  list.scrollTop += a.top + a.height / 2 - b.top - b.height / 2;
}

const POSES = ['sit', 'box', 'walk', 'sleep', 'wash', 'back', 'stretch', 'happy'];
function showWall(room) {
  const r = ROOMS.findIndex((x) => x.id === room), el = $('#wall');
  const next = nextLevel(save), small = WIDE[room].filter((w) => w < 2).length, lone = small % 2 ? small : 0;      // no gap in the album: the last small one of an odd number is big too
  el.innerHTML = `<div class="list"><div class="photos">${Array.from({ length: LEVELS }, (_, k) => {
    const l = level(room, k + 1), s = save.stars[l.id] || 0, mine = next && next.id === l.id, open = s || mine || k === 0 || save.stars[`${room}-${k}`];
    const x = [12, 78, 40, 64, 30, 88, 20, 56][k], y = [4, 10, 30, 6, 32, 16, 36, 12][k];
    const big = l.wide >= 2 || k + 1 === lone;                          // a big room gets a big photo
    return `<button class="photo ${big ? 'big' : ''} ${open ? '' : 'locked'} ${mine ? 'next' : ''}" data-n="${k + 1}">
      <div class="view" style="background-image:url(assets/rooms/${room}${big ? '_wide' : ''}_small.webp);background-size:${big ? (s ? 100 : 150) : s ? 170 : 260}%;background-position:${big && s ? 50 : x}% ${big ? 14 : y}%${s ? '' : ';filter:sepia(.7) brightness(.72)'}">${s ? `<img alt="" src="assets/cat/${POSES[(k + r) % 8]}.webp">` : `<span class="ask">${open ? '' : '?'}</span>`}</div>
      <h3>${open ? l.title : ''}</h3><div class="stars">${[1, 2, 3].map((q) => star(s >= q)).join('')}</div></button>`;
  }).join('')}</div></div>${head(ROOMS[r].name)}`;
  tapOn($('.b-back', el), showRooms);
  $$('.photo', el).forEach((b) => tapOn(b, () => { if (!b.classList.contains('locked')) play(level(room, Number(b.dataset.n))); }));
  show('wall');
  bring($('.list', el), $('.photo.next', el));
}

async function showAlbum() {
  const el = $('#album');
  const have = new Set(save.keep);
  el.innerHTML = `<div class="list">${save.letter?.read ? '<button class="btn teal b-mine" style="width:100%"><span>A letter for you</span></button>' : ''}${ROOMS.map((r) => `<h2>${r.name}</h2>` + KEEPSAKES[r.id].map(([id, name, note]) => `<div class="memo ${have.has(id) ? '' : 'none'}"><canvas data-k="${id}"></canvas><div><b>${have.has(id) ? name : 'Still under the mess'}</b>${have.has(id) ? `<p>${note}</p>` : ''}</div></div>`).join('')).join('')}${party.album()}</div>${head('Aunt Clementine\'s keepsakes')}`;
  tapOn($('.b-back', el), goHome);
  if ($('.b-mine', el)) tapOn($('.b-mine', el), () => readLetter());
  show('album');
  await Promise.all([ready, atlas('keep')]);
  party.wireAlbum(el);
  $$('canvas[data-k]', el).forEach((c) => { const s = catalog.classes[c.dataset.k]; if (s) icon(c, s.sprites[0], 64 * scene.u, have.has(c.dataset.k) ? 'full' : 'shadow', '#b89a74'); });
}

function showWardrobe() {
  const el = $('#wardrobe'), stars = totalStars(save);
  el.innerHTML = `<div class="list"><div class="now"><img alt="" src="${outfitPic()}"></div><div class="fits">${OUTFITS.map((o) => {
    const mine = owns(save, o);
    return `<button class="fit ${mine ? '' : 'off'} ${save.outfit === o.id ? 'on' : ''}" data-o="${o.id}"><img alt="" loading="lazy" src="assets/cat/${o.id === 'plain' ? 'sit' : 'fit-' + o.id}.webp">${mine ? o.name : o.gift ? `<span>${o.from}</span>` : `<span>${star(1)}${o.stars}</span>`}</button>`;
  }).join('')}</div><p class="fine">You have ${stars} stars. Every new outfit costs nothing: it simply arrives when you have enough stars.</p></div>${head('Outfits')}`;
  save.newOutfits = []; store();
  tapOn($('.b-back', el), goHome);
  $$('.fit', el).forEach((b) => b.addEventListener('click', () => {
    wake();
    if (b.classList.contains('off')) { sound.pinned(); return; }
    save.outfit = b.dataset.o; store();
    $$('.fit', el).forEach((x) => x.classList.toggle('on', x === b));
    const now = $('.now img', el); now.src = outfitPic(); now.classList.remove('hop'); void now.offsetWidth; now.classList.add('hop');
    sound.meow(2); buzz();
  }));
  show('wardrobe');
}

function showDaily() {
  const d = save.daily, done = d.last === dayKey();
  const l = daily(today());
  const now = today(), monday = new Date(now - ((now.getUTCDay() + 6) % 7) * 86400000);
  const week = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((c, i) => { const k = dayKey(new Date(monday.getTime() + i * 86400000)); return `<i class="${d.log[k] ? 'done' : ''} ${k === dayKey() ? 'now' : ''}">${d.log[k] ? PAW : c}</i>`; }).join('');
  const el = sheet(`<h1>${l.title}</h1><p>${l.about}. Today in <b>${roomName(l.room).toLowerCase()}</b>, ${l.things} things. The same mess for everybody.</p><div class="week">${week}</div>
    <p>${d.streak > 1 ? `<b>${d.streak} days in a row!</b>` : done ? 'Done for today. Tomorrow is different.' : 'Every day of the week has its own kind of mess.'}</p>
    <button class="btn go"><span>${done ? 'Play it again' : 'Tidy up'}</span></button><button class="btn plain no">Later</button>`);
  tapOn($('.go', el), () => { closeSheet(); play(l); });
  tapOn($('.no', el), closeSheet);
}

function askFree() {
  const open = ROOMS.filter((r, i) => isOpen(save, i));
  const el = sheet(`<h1>One more mess</h1><p>How big should it be?</p><button class="btn plain" data-s="0">Small, for the tram</button><button class="btn plain" data-s="1">Medium, for the sofa</button><button class="btn plain" data-s="2">Huge. The whole wide room.</button><button class="btn teal no">Not now</button>`);
  $$('[data-s]', el).forEach((b) => tapOn(b, () => { const s = Number(b.dataset.s); closeSheet(); const r = any(open).id; play(free(r, Math.min([36, 88, 204][s] + Math.floor(Math.random() * 8), Math.round(WIDEST[r] * 74)), [0.25, 0.5, 0.85][s], 'free/' + Date.now())); }));
  tapOn($('.no', el), closeSheet);
}

const toggle = (key, label) => `<button class="switch ${save[key] ? 'on' : ''}" data-key="${key}" role="switch" aria-checked="${!!save[key]}">${label}<i></i></button>`;
function wireSwitches(el) {
  $$('.switch', el).forEach((b) => b.addEventListener('click', () => { wake(); const k = b.dataset.key; save[k] = !save[k]; b.classList.toggle('on', save[k]); b.setAttribute('aria-checked', save[k]); store(); applyVolume(); sound.click(); }));
}

const standalone = () => window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });

function showSettings() {
  const el = sheet(`<h1>Settings</h1>${toggle('music', 'Music')}${toggle('sound', 'Sounds')}${toggle('nudge', 'Gentle hints when I am stuck')}
    ${standalone() ? '' : '<button class="btn teal inst"><span>Put it on my home screen</span></button>'}
    <button class="btn plain note"><span>Hide a letter for someone</span></button><div class="pair"><button class="btn plain how"><span>How to play</span></button><button class="btn plain wipe"><span>Start over</span></button></div><button class="btn ok"><span>Done</span></button>
    <p class="fine">Oh, Marmalade! ${VERSION}<br>No ads. Nothing to buy. Nothing is sent anywhere.</p>`);
  wireSwitches(el);
  if ($('.inst', el)) tapOn($('.inst', el), () => showInstall());
  tapOn($('.how', el), showHow);
  tapOn($('.note', el), writeLetter);
  tapOn($('.ok', el), closeSheet);
  tapOn($('.wipe', el), () => {
    const s = sheet('<h1>Start all over?</h1><p>All stars, keepsakes and outfits will be gone. This cannot be undone.</p><button class="btn plain no"><span>No, keep everything</span></button><button class="btn yes" style="background:linear-gradient(#f0806c,#e5533d)"><span>Yes, erase it</span></button>');
    tapOn($('.no', s), closeSheet);
    tapOn($('.yes', s), () => { forget(); carry(); closeSheet(); goHome(); });
  });
}

function showHow() {
  const el = sheet(`<h1>How to play</h1><ul class="steps">
    <li><b>1</b>The boxes say what they want. Find it in the mess and tap it.</li>
    <li><b>2</b>Something lies on top? Then it is in the shade and cannot be taken yet. Move the top one first. It waits on your shelf.</li>
    <li><b>3</b>Tap a thing on the shelf to put it back.</li>
    <li><b>4</b>Keep one place free. One thing too many, and Marmalade sweeps it all down.</li>
    <li><b>5</b>Big rooms are wider than the screen. Swipe to look around. The map at the top shows where things still lie.</li>
    <li><b>6</b>Spread two fingers to look closer. When it is dark, slide your finger to move the light.</li></ul>
    <p class="fine">Fair play: a box only asks for things you can see at least a part of, and only when there is room on the shelf to reach them. Every level can be finished.</p>
    <button class="btn ok"><span>Got it</span></button>`);
  tapOn($('.ok', el), () => (run ? pause() : closeSheet()));
}

function showInstall(then = null) {
  if (installPrompt) { installPrompt.prompt(); installPrompt = null; return; }
  const steps = isApple
    ? ['Open this page in <b style="all:unset;font-weight:900">Safari</b>', 'Tap <span>the <b style="all:unset;font-weight:900">•••</b> or Share button at the bottom, then <b style="all:unset;font-weight:900">Share</b></span>', '<span>Scroll down to <b style="all:unset;font-weight:900">Add to Home Screen</b></span>', '<span>Leave <b style="all:unset;font-weight:900">Open as Web App</b> on and tap <b style="all:unset;font-weight:900">Add</b></span>']
    : ['Open this page in <b style="all:unset;font-weight:900">Chrome</b>', 'Tap the three dots at the top', '<span>Choose <b style="all:unset;font-weight:900">Add to home screen</b> or <b style="all:unset;font-weight:900">Install app</b></span>'];
  const el = sheet(`<h1>Put it on your home screen</h1><p>Then it opens like a real app, full screen, also without internet. Best do it early: the app keeps its own stars.</p><ul class="steps">${steps.map((s, i) => `<li><b>${i + 1}</b><span>${s}</span></li>`).join('')}</ul><button class="btn ok"><span>${then ? 'Play on' : 'Got it'}</span></button>`);
  tapOn($('.ok', el), () => { closeSheet(); then?.(); });
}

// ---------- a level begins ----------

const recipe = (l) => (l.id === 'free' ? { free: [l.room, l.things, l.hardness, l.seed] } : l.id === 'daily' ? { day: l.key } : { room: l.room, n: l.n });
function levelFrom(r) {
  if (r.free) return free(...r.free);
  if (r.day) return daily(new Date(r.day + 'T12:00:00Z'));
  return level(r.room, r.n);
}

function extrasFor(l) {
  const c = catalog.classes, out = [];
  if (l.n && c[KEEPSAKES[l.room][l.n - 1][0]]) { const k = KEEPSAKES[l.room][l.n - 1][0]; out.push({ kind: 'keepsake', cls: k, sprite: c[k].sprites[0], under: true }); }
  for (let i = 0; i < (l.blankets || 0); i++) if (c.blanket) out.push({ kind: 'blanket', cls: 'blanket', sprite: c.blanket.sprites[(i * 3 + l.things) % c.blanket.sprites.length], above: 0 });
  if (l.cat && c.cat) out.push({ kind: 'cat', cls: 'cat', sprite: c.cat.sprites[0], above: 1 });
  return out;
}

// The daily mess, one more mess and the party stand beside the rooms. A half-finished level of a room waits until they are over.
const aside = (l) => !l.n || !!l.special;

async function play(l, saved = null) {
  if (!saved) { const r = save.resume?.recipe; if (!aside(l)) save.parked = null; else if (r?.room && !PARTY.some((x) => x.id === r.room)) save.parked = save.resume; }
  stopRun();
  wake();
  lvl = l;
  const slow = setTimeout(() => $('#wait').classList.remove('away'), 180);
  try {
    await ready;
    const homes = new Set(l.classes.map((c) => catalog.shapes[catalog.classes[c].sprites[0]].room));
    tidyMemory([...homes]);
    atlas('keep').then(() => scene.redraw()).catch(() => {});                       // only needed at the end
    await Promise.all([picture(`rooms/${l.room}${l.wide > 1 ? '_wide' : ''}.webp`), atlas('extras').catch(() => {}), ...[...homes].map(atlas)]);
  } catch (e) {
    clearTimeout(slow); $('#wait').classList.add('away');
    const el = sheet('<h1>No connection</h1><p>Some pictures could not be loaded. Please try again when you are online.</p><button class="btn"><span>Back</span></button>');
    tapOn($('.btn', el), () => { closeSheet(); goHome(); });
    return;
  }
  clearTimeout(slow); $('#wait').classList.add('away');
  l.extras = extrasFor(l);
  const things = makeMess(l, catalog, l.seed);
  const mark = hash(things.map((t) => `${t.sprite}/${t.x}/${t.y}`).join());
  if (saved && saved.mark !== mark) saved = null;                                  // the level changed with an update: start it fresh
  const tries = save.tries[l.id] || 0;
  if (!saved) { save.tries[l.id] = tries + 1; }
  game = new Game(things, catalog.shapes, l.rules, `${l.seed}/${saved ? tries - 1 : tries}`, saved?.game);
  run = { seconds: saved?.seconds || 0, paws: saved?.paws ?? 2, charge: saved?.charge || 0, pets: 0, idle: 0, locked: true, over: false, ui: l.rules.open, landed: [], slots: new Array(l.rules.slots).fill(-1), keepsake: saved?.keepsake || false, placed: saved?.placed || [], places: placesFor(l), mark, clock: 0, runs: 0, next: 24 + Math.random() * 20 };
  const mine = run;
  backdrop(l.room); music(l.room);
  show(null); closeSheet();
  buildHud();
  scene.set(l, game, l.room);
  runClock();
  onlyRoom(`rooms/${l.room}${l.wide > 1 ? '_wide' : ''}.webp`);
  scene.dim = dimNow();
  run.placed.forEach((s, q) => { if (!run.places[q]) return; const [x, y, size] = run.places[q]; scene.decor.push({ sprite: s, x, y, size, pop: 1 }); });
  scene.decor.sort((a, b) => a.y - b.y);
  if (saved) {
    scene.view.z = scene.rest; scene.view.x = saved.view || 0; scene.fence();
    if (l.night) nightfall(true);
    game.shelf.forEach((i, s) => putInSlot(i, s));
    $('#hud').classList.remove('away');
    game.boxes.forEach((b, k) => { if (!b) return; if (b.need > 0) showBox(k, b, b.got.length); else { putAway(b); game.retire(k); } });
    if (game.isOver()) { finish(); return; }
    nextBoxes();
  } else {
    sound.whoosh();
    let n = 0;
    await Promise.all([scene.tumble(() => { if (n++ % 4 === 0) sound.thud(n); }), wait(300).then(() => sound.meow(0))]);
    if (run !== mine) return;
    if (l.night) { await wait(500); if (run !== mine) return; nightfall(true); }
    $('#hud').classList.remove('away');
    await Promise.all([wait(260), scene.showAll(scene.rest, 520)]);                    // one step back
    if (run !== mine) return;
    nextBoxes();
  }
  run.locked = false;
  run.clock = setInterval(second, 1000);
  progress(); remember(); intro();
}

function stopRun() {
  closeShow(); scene.clock = null; party.quietHome();
  if (run) { clearInterval(run.clock); run = null; }
  game = null;
  scene.flyers.clear();
  $$('.box').forEach((el) => { clearTimeout(el.fade); clearInterval(el.turn); });
  for (const q of ['#hud', '#bubble', '#b-zoom', '#side', '#swipe']) $(q).classList.add('away');
  scene.drift = 0;
  for (const q of ['#pusher', '#sweeper']) { $(q).classList.add('away'); $(q).classList.remove('go'); }
  nightfall(false); endRunner();
}

const dimNow = () => 0.34 * (game ? game.left() / game.total : 0);

function buildHud() {
  $('#t-name').textContent = lvl.n && !lvl.special ? `${roomName(lvl.room)} · ${lvl.n}` : lvl.title;
  $('#hud').classList.toggle('wide', lvl.wide > 1);
  const boxes = $('#boxes');
  boxes.innerHTML = ''; boxes.classList.toggle('two', lvl.rules.open === 2);
  for (let k = 0; k < lvl.rules.open; k++) boxes.append(make('<div class="box empty"></div>'));
  const shelf = $('#shelf');
  shelf.className = 'shelf'; shelf.innerHTML = '';
  for (let s = 0; s < lvl.rules.slots; s++) {
    const slot = make('<button class="slot" aria-label="Shelf"></button>');
    slot.addEventListener('pointerdown', (e) => { e.preventDefault(); putBack(s); });
    shelf.append(slot);
  }
  drawPaw();
}

function intro() {
  const mix = lvl.rules.mix;
  if (lvl.id === 'kitchen-1' && !save.seen.first) {
    save.seen.first = 1;
    const b = game.boxes.find((x) => x && x.need > 0);
    const i = game.remaining().find((j) => game.boxFor(j) === game.boxes.indexOf(b) && game.pile.isFree(j));
    say(`Marmalade made a mess. The boxes say what they want. Can you find the <b>${wordsOf[b.key].many.toLowerCase()}</b>? Any of them will do.`, 9000, 'first');
    if (i !== undefined) setTimeout(() => run && scene.shine(i, 4), 900);
    return;
  }
  const tip = (id, words, ms = 5200) => {
    if (save.seen[id]) return false;
    save.seen[id] = 1; say(words, ms);
    const mine = run; setTimeout(() => run === mine && !run.over && intro(), ms + 900);                // the next new thing, if there is one
    return true;
  };
  if (scene.wide && !lvl.night && !save.seen.swipe && !run.hinted) { run.hinted = true; const el = $('#swipe'); el.classList.remove('away'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.add('away'), 9500); }
  if (lvl.night) { tip('night', scene.wide ? 'The lights are out! Slide your finger to move the light. At the edge, the room moves along.' : 'The lights are out! Slide your finger to move the light.', 6200); return; }
  if (scene.wide && tip('wide', 'The room goes on! <b>Swipe left and right</b> to look around. The map at the top shows where things still lie.', 7000)) return;
  if (lvl.n === 1 && tip('room-' + lvl.room, ROOMS.concat(PARTY).find((r) => r.id === lvl.room).teaches, lvl.special ? 6000 : 5200)) return;
  if (lvl.cat && tip('cat', 'He fell asleep on things we need. Stroke him until he moves.', 5600)) return;
  if (lvl.blankets && tip('blanket', 'What is under the blanket? Tap it and see.', 4600)) return;
  if (mix.color > 1) tip('color', 'Now a box can also ask for a colour. Anything of that colour will do.');
}

// ---------- the little map of a wide room: where things still lie, and which part is on the screen ----------
const dotColour = (t) => { const k = Object.keys(t.color).sort((a, b) => t.color[b] - t.color[a])[0]; return k ? COLOURS[k][1] : '#a9845c'; };
let mapWidth = 0;
function drawMap() {
  if (!run || !scene.wide) return;
  const c = $('#map canvas'), w = mapWidth = c.clientWidth, h = c.clientHeight, q = Math.min(3, window.devicePixelRatio || 1);
  if (!w) return;
  c.width = Math.round(w * q); c.height = Math.round(h * q);
  const g = c.getContext('2d'), { x0, y0, x1, y1 } = lvl.floor, r = h * 0.085;
  g.setTransform(q, 0, 0, q, 0, 0);
  game.things.forEach((t, i) => {
    if (game.where[i] !== 'room' || t.kind !== 'thing') return;
    g.fillStyle = dotColour(t);
    g.beginPath(); g.arc(r + (t.x - x0) / (x1 - x0) * (w - 2 * r), r + (t.y - y0) / (y1 - y0) * (h - 2 * r), r, 0, 7); g.fill();
  });
  moveMap();
}
function moveMap() {
  if (!run || !scene.wide) return;
  const { x, z } = scene.view, all = scene.W * z, i = $('#map i'), w = mapWidth;
  i.style.width = `${Math.min(1, 393 / all) * w}px`; i.style.transform = `translateX(${Math.max(0, Math.min(1 - 393 / all, -x / all)) * w}px)`;
}
scene.onMove = moveMap;

// Something we need lies outside the picture: a paw at the edge shows the way there.
function pointAside(i) {
  const way = scene.side(i), el = $('#side');
  if (!way) return false;
  el.className = `round ${way < 0 ? 'left' : 'right'}`;
  clearTimeout(el.t); el.t = setTimeout(() => el.classList.add('away'), 4600);
  el.onclick = () => { const mine = run; el.classList.add('away'); wake(); sound.click(); scene.lookAt(i).then(() => run === mine && run && scene.shine(i, 3)); };
  return true;
}

// ---------- the boxes ----------

// middle of a box or shelf place inside the stage, also while it is still moving in
const centre = (el) => { const w = el.offsetWidth, h = el.offsetHeight; let x = w / 2, y = h / 2; for (let e = el; e && e.id !== 'stage'; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { x, y, w, h }; };

function nextBoxes() {
  if (!game) return;
  for (let k = 0; k < game.boxes.length; k++) {
    if (game.boxes[k]) continue;
    const r = game.open(k);
    if (!r.box) continue;
    showBox(k, r.box, 0);
    r.jumped.forEach((i, q) => { const s = run.slots.indexOf(i), from = centre($$('.slot')[s]); emptySlot(s); wait(330 + q * 90).then(() => flyToBox(i, k, { x: from.x, y: from.y, size: 44 * scene.u, rot: 0 })); });
  }
}

function labelFor(b) {
  const pick = (cls) => catalog.classes[cls].sprites[0];
  if (b.kind === 'name') return [`<canvas class="pic" data-s="${pick(b.key)}"></canvas><div class="words">${wordsOf[b.key].many}</div>`];
  if (b.kind === 'twin') return [`<canvas class="pic one" data-s="${b.key}"></canvas><div class="words">Exactly this</div>`];
  if (b.kind === 'shadow') return [`<canvas class="pic" data-s="${pick(b.key)}" data-look="shadow" style="width:4.600rem;height:4.600rem"></canvas>`];
  if (b.kind === 'riddle') return [`<div class="words riddle">${wordsOf[b.key].riddle}</div>`];
  if (b.kind === 'color') return [`<div class="blob" style="background:${COLOURS[b.key][1]}"></div><div class="words">${COLOURS[b.key][0]}</div>`];
  if (b.kind === 'tag') return [`<div class="words long">${GROUPS[b.key][0]}</div>`];
  if (b.kind === 'peek') return [`<div class="secret"><canvas class="pic" data-s="${pick(b.key)}"></canvas><div class="words">${wordsOf[b.key].many}</div></div><div class="again">?</div>`];
  return [`<div class="row">${b.all.map((c) => `<canvas data-s="${pick(c)}" data-c="${c}"></canvas>`).join('')}</div>`];
}

const BOXTIPS = {
  twin: 'Look closely! This box wants exactly this design and no other.',
  tag: 'This box wants a group. Everything that fits the words will do.', shadow: 'Only a shadow! Whose shape is it?', riddle: 'A riddle. What could it be?',
  peek: 'Look well! The label fades. Tap the box to see it again.', list: 'Odds and ends: this box wants one of each.',
};

function showBox(k, b, done) {
  const el = $$('.box')[k];
  run.landed[k] = done;
  el.className = 'box in';
  el.dataset.kind = b.kind;
  el.innerHTML = `<div class="art"></div><div class="tag">${labelFor(b)}<div class="pips">${Array.from({ length: b.size }, (_, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</div></div>`;
  $$('canvas', el).forEach((c) => { const size = parseFloat(getComputedStyle(c).width); icon(c, Number(c.dataset.s), size, c.dataset.look || 'full'); if (b.want && c.dataset.c && !b.want.includes(c.dataset.c)) c.classList.add('got'); });
  el.setAttribute('aria-label', b.key);
  sound.open();
  clearTimeout(el.fade); clearInterval(el.turn);
  if (b.kind === 'name' || b.kind === 'peek') {                        // any design will do: show them one after the other
    const c = $('canvas', el), all = catalog.classes[b.key].sprites;
    let q = 0;
    el.turn = setInterval(() => { if (document.hidden || el.classList.contains('fade')) return; q = (q + 1) % all.length; icon(c, all[q], parseFloat(getComputedStyle(c).width)); c.dataset.s = all[q]; }, 1700 + k * 230);
  }
  if (b.kind === 'peek') {
    const hide = (ms) => { clearTimeout(el.fade); el.classList.remove('fade'); el.fade = setTimeout(() => el.classList.add('fade'), ms); };
    hide(3600);
    el.onpointerdown = () => hide(2200);
  } else el.onpointerdown = () => { run.idle = 0; el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 240); };
  if (BOXTIPS[b.kind] && !save.seen['box-' + b.kind]) { save.seen['box-' + b.kind] = 1; setTimeout(() => run && say(BOXTIPS[b.kind], 5200), 600); }
}

async function flyToBox(i, k, from) {
  const mine = run, t = game.things[i], el = $$('.box')[k], to = centre(el);
  await scene.fly(t.sprite, from, { x: to.x, y: to.y + to.h * 0.12, size: 30 * scene.u, rot: (Math.random() - 0.5) * 0.6 }, { ms: 430, up: 54, flip: t.flip, trail: true });
  if (run !== mine) return;
  const b = game.boxes[k];
  if (!b) return;
  const n = run.landed[k]++;
  $$('.pips i', el)[n]?.classList.add('on');
  if (b.kind === 'list') $$(`canvas[data-c="${t.cls}"]`, el).find((c) => !c.classList.contains('got'))?.classList.add('got');
  el.classList.remove('in', 'hit'); void el.offsetWidth; el.classList.add('hit');
  sound.land();
  const c = centre(el);
  scene.burst(c.x, c.y, 5, 'spark', { speed: 0.13, size: 5 });
  if (run.landed[k] >= b.size) closeBox(k);
}

async function closeBox(k) {
  const mine = run, el = $$('.box')[k], c = centre(el);
  clearTimeout(el.fade); clearInterval(el.turn);
  el.className = 'box shut';
  sound.full(); buzz('good');
  scene.burst(c.x, c.y, 16, 'spark', { speed: 0.24, size: 7, ms: 760 });
  await wait(430);
  if (run !== mine) return;
  el.classList.add('out');
  await wait(300);
  if (run !== mine) return;
  putAway(game.retire(k));
  el.className = 'box empty'; el.innerHTML = '';
  if (game.isOver()) { if (!run.over && game.boxes.every((b) => !b)) finish(); return; }
  const more = game.bringMore();
  if (more) { await moreMess(more); if (run !== mine) return; }
  nextBoxes();
  shelfMood();
  remember();
  if (game.filled === 1 && !save.seen.box) { save.seen.box = 1; say('Lovely! A full box makes room for the next one.', 3400); }
}

// Half way through, the cat drags in another box. The engine has made sure that everything stays possible.
async function moreMess({ late, cat }) {
  const mine = run, p = $('#pusher');
  run.locked = true;
  for (const i of late) scene.off.set(i, { y: -3000 });                  // not to be seen before they fall
  scene.redraw();
  if (cat >= 0) { const t = game.things[cat], from = scene.place(cat); scene.fly(t.sprite, from, { x: scene.w + 120 * scene.u, y: from.y - 60 * scene.u, size: from.size, rot: 0.2 }, { ms: 520, up: 60 }); sound.meow(2); await wait(560); if (run !== mine) return; }
  if (scene.wide) { await scene.goTo(scene.W, null, 195); if (run !== mine) return; } else scene.showAll();
  p.classList.remove('away'); void p.offsetWidth; p.classList.add('go');
  sound.meow(0);
  await wait(620);
  if (run !== mine) return;
  shout('Oh, Marmalade!', true); sound.whoosh(); buzz('bad');
  let n = 0;
  await scene.pour(late, { x: scene.W - 125, y: 420 }, () => { if (n++ % 2 === 0) sound.thud(n); });
  if (run !== mine) return;
  p.classList.remove('go');
  setTimeout(() => { if (!p.classList.contains('go')) p.classList.add('away'); }, 560);
  run.locked = false;
  drawMap();
  if (!save.seen.late) { save.seen.late = 1; say('He found another box and thought you might be bored.', 4200); }
}

// One thing from every full box goes back to its place in the room. Best is one that is not standing there yet.
function putAway(box) {
  const free = run.places[run.placed.length];
  if (!free) return;
  const there = new Set(run.placed), cls = new Set(run.placed.map((s) => catalog.shapes[s].cls));
  const mine = box.got.map((i) => game.things[i].sprite);
  const s = mine.find((q) => !cls.has(catalog.shapes[q].cls)) ?? mine.find((q) => !there.has(q));
  if (s === undefined) return;
  run.placed.push(s);
  scene.settleIn({ sprite: s, x: free[0], y: free[1], size: free[2] });
}

// ---------- the shelf ----------

function putInSlot(i, s) {
  const slot = $$('.slot')[s];
  run.slots[s] = i;
  slot.classList.add('on');
  slot.innerHTML = '<canvas></canvas>';
  icon($('canvas', slot), game.things[i].sprite, 44 * scene.u);
}
function emptySlot(s) { const slot = $$('.slot')[s]; run.slots[s] = -1; slot.className = 'slot'; slot.innerHTML = ''; }
function shelfMood() { if (run) $('#shelf').classList.toggle('tight', game.isFull()); }

function putBack(s) {
  if (!run || run.locked) return;
  const i = run.slots[s];
  if (i < 0 || !$('canvas', $$('.slot')[s])) return;
  wake();
  run.idle = 0;
  if (!game.putBack(i)) return;
  const from = centre($$('.slot')[s]);
  emptySlot(s); shelfMood(); sound.back(); buzz();
  backToRoom(i, from, 0);
  remember();
}

async function backToRoom(i, from, delay, spin = 0) {
  const t = game.things[i], g = game;
  scene.hidden.add(i);
  scene.redraw();
  await scene.fly(t.sprite, { x: from.x, y: from.y, size: 44 * scene.u, rot: 0 }, scene.place(i), { ms: 480, up: 40, flip: t.flip, delay, spin });
  if (g !== game) return;
  scene.hidden.delete(i);
  scene.redraw();
  sound.thud(i);
  const p = scene.place(i);
  scene.burst(p.x, p.y + p.size * 0.3, 4, 'dust', { size: 5, speed: 0.07 });
}

// ---------- taps ----------

function onTap(x, y) {
  if (!run || run.locked) return;
  wake();
  const i = scene.hit(x, y, (j) => game.boxFor(j) >= 0);
  if (i < 0) return;
  take(i, x, y);
}

async function take(i, x, y) {
  const mine = run, t = game.things[i];
  run.idle = 0;
  if (t.kind === 'cat' && game.pile.isFree(i)) {
    scene.burst(x, y, 5, 'heart', { speed: 0.1, size: 7, ms: 900 });
    buzz();
    if (++run.pets < 3) { sound.purr(); scene.wiggle(i); return; }
    sound.meow(2);
  }
  const from = scene.place(i);
  const r = game.tap(i);
  if (r.type === 'none') return;
  if (r.type === 'pinned') {
    sound.pinned(); buzz();
    scene.wiggle(i);
    r.by.forEach((j, q) => scene.hop(j, 60 + q * 70));
    if (!save.seen.pinned) { save.seen.pinned = 1; say('Something lies on top of it. Move that first.', 4200); }
    return;
  }
  if (r.type === 'crash') return crash(r, i);
  scene.off.delete(i);
  scene.redraw();
  scene.settle(t.x, t.y, 74);
  scene.burst(from.x, from.y, 5, 'dust', { size: 5, speed: 0.06 });
  if (r.type === 'box') {
    sound.pick(r.streak); buzz();
    praise(r.streak);
    if (said.id === 'first') unsay();
    flyToBox(i, r.box, from);
    progress(); remember();
    return;
  }
  if (r.type === 'shelf') {
    const s = run.slots.indexOf(-1);
    run.slots[s] = i;
    const to = centre($$('.slot')[s]);
    sound.pick(1);
    progress(); remember();
    await scene.fly(t.sprite, from, { x: to.x, y: to.y, size: 44 * scene.u, rot: 0 }, { ms: 400, up: 46, flip: false });
    if (run !== mine || run.slots[s] !== i) return;
    putInSlot(i, s);
    sound.shelf();
    if (!r.useful) { sound.mistake(); scene.burst(to.x, to.y, 5, 'dust', { size: 6 }); }
    shelfMood();
    if (r.full) { sound.warn(); buzz('bad'); }
    if (!save.seen.shelf) { save.seen.shelf = 1; say(r.useful ? 'That was in the way, so it waits on the shelf. Tap it there to put it back.' : 'Nobody asked for that yet, so it waits on the shelf. Tap it there to put it back.', 5400); }
    else if (r.full && !save.seen.tight) { save.seen.tight = 1; say('The shelf is full! One more thing, and Marmalade sweeps it all down. Tap something on the shelf to put it back.', 6400); }
    return;
  }
  if (r.type === 'cat') { await scene.fly(t.sprite, from, { x: scene.w + 120 * scene.u, y: from.y - 60 * scene.u, size: from.size, rot: 0.2 }, { ms: 620, up: 70, flip: false }); remember(); return; }
  if (r.type === 'blanket') { sound.whoosh(); await scene.fly(t.sprite, from, { x: -130 * scene.u, y: from.y + 30 * scene.u, size: from.size * 0.7, rot: -0.7 }, { ms: 520, up: 50 }); remember(); return; }
  if (r.type === 'keepsake') {
    run.keepsake = true;
    sound.keepsake(); buzz('good');
    if (run.over) { showKeepsake(from); return; }
    const to = centre($('#t-name'));
    say('A keepsake! We will look at it when the room is tidy.', 3200);
    remember();
    await scene.fly(t.sprite, from, { x: to.x, y: to.y, size: 24 * scene.u, rot: 0 }, { ms: 700, up: 80, trail: true });
  }
}

const ROWS = { 5: '5 in a row!', 10: '10 in a row!', 15: 'Sharp eyes!', 20: '20! Amazing!', 30: '30 in a row!', 40: 'Unstoppable!' };
function praise(n) {
  if (ROWS[n]) shout(ROWS[n]);
  if (n % 10 === 0 && run.paws < 3) { run.paws++; drawPaw(); sound.star(1); const c = centre($('#b-paw')); scene.burst(c.x, c.y, 12, 'spark', { speed: 0.2, size: 6 }); if (!save.seen.paw) { save.seen.paw = 1; say('Ten in a row earns you another helping paw. It shows you where to look.', 4600); } }
}

async function crash(r, i) {
  run.locked = true;
  const mine = run, places = new Map(r.back.map((j) => [j, centre($$('.slot')[run.slots.indexOf(j)])]));
  scene.wiggle(i);
  $('#sweeper').classList.remove('away'); void $('#sweeper').offsetWidth; $('#sweeper').classList.add('go');
  sound.meow(1);
  await wait(420);
  if (run !== mine) return;
  shout(any(OOPS), true); sound.crash(); buzz('bad');
  $('#shelf').classList.remove('tight'); $('#shelf').classList.add('tip');
  for (let s = 0; s < run.slots.length; s++) if (run.slots[s] >= 0) emptySlot(s);
  await Promise.all(r.back.map((j, q) => backToRoom(j, places.get(j), q * 60, (q % 2 ? 1 : -1) * Math.PI * 2)));
  if (run !== mine) return;
  $('#sweeper').classList.remove('go'); $('#shelf').classList.remove('tip');
  setTimeout(() => $('#sweeper').classList.add('away'), 400);
  run.locked = false;
  progress(); remember();
  if (!save.seen.crash) { save.seen.crash = 1; say('Everything is back where it was. Nothing is lost, only one star. Carry on!', 5000); }
}

// ---------- the helping paw ----------

function drawPaw() {
  $('#paw-n').textContent = run.paws;
  $('#b-paw').classList.toggle('none', run.paws === 0);
  $('#paw-ring').style.strokeDashoffset = 122.5 * (1 - (run.paws ? 0 : run.charge));
}

const onScreen = (i) => scene.side(i) === 0;
function usePaw() {
  if (!run || run.locked) return;
  $('#b-paw').classList.remove('call');
  if (run.paws === 0) { sound.pinned(); say('The paw needs a little rest. The ring shows when it is back.', 2600); return; }
  const a = game.advice(onScreen);
  if (a.type === 'none') return;
  run.paws--; run.charge = 0; run.idle = 0;
  drawPaw(); sound.star(0);
  if (a.type === 'back') { const s = run.slots.indexOf(a.i); $$('.slot')[s].classList.add('call'); setTimeout(() => $$('.slot')[s]?.classList.remove('call'), 2600); say('Put this one back first. It is not in the way there.', 3400); return; }
  const mine = run;
  $('#side').classList.add('away');
  scene.lookAt(a.i).then(() => {
    if (run !== mine || !run || game.where[a.i] !== 'room') return;
    const p = scene.place(a.i);
    if (lvl.night) shineAt(p.x, p.y);
    scene.shine(a.i, 4);
    scene.burst(p.x, p.y, 10, 'spark', { speed: 0.18, size: 6, ms: 900 });
  });
  if (a.type === 'lift') say('Move this one first. Something we need is under it.', 3400);
  if (a.type === 'cover') say('Have a look under here.', 3000);
}

function second() {
  if (!run || document.hidden || run.over || !$('#sheet').classList.contains('away')) return;
  run.seconds++; run.idle++;
  if (!run.locked && run.runs < 3 && run.seconds >= run.next && game.left() > 5) release();
  if (run.paws === 0) { run.charge = Math.min(1, run.charge + 1 / 40); if (run.charge >= 1) { run.paws = 1; run.charge = 0; sound.star(0); } drawPaw(); }
  if (save.nudge && run.idle > 0 && run.idle % 24 === 0) {
    const a = game.advice(onScreen);
    if (a.type === 'take') { if (!pointAside(a.i)) scene.shine(a.i, 2); } else $('#b-paw').classList.add('call');
  }
}

// The clock on the terrace runs while the mess gets smaller. On New Year's Eve from nine o'clock to one minute to twelve.
const clockTime = () => lvl.hours[0] + Math.round((lvl.hours[1] - lvl.hours[0]) * (1 - game.left() / game.total));
function runClock() {
  if (!lvl.clock) return;
  const to = clockTime(), from = scene.clock?.min ?? to;
  $('#t-name').textContent = `${lvl.title} · ${Math.floor(to / 60)}:${String(to % 60).padStart(2, '0')}`;
  scene.clock = { at: lvl.clock, min: from };
  if (to !== from) scene.tween(700, (k) => { if (scene.clock) scene.clock.min = from + (to - from) * k; });
}

function progress() {
  const p = 1 - game.left() / game.total;
  runClock();
  $('#m-fill').style.width = Math.round(p * 100) + '%';
  drawMap();
  const from = scene.dim, to = dimNow();
  scene.tween(500, (k) => { scene.dim = from + (to - from) * k; });
}

// ---------- the room is tidy ----------

async function finish() {
  run.over = true; run.locked = true;
  clearInterval(run.clock);
  const mine = run;
  save.resume = aside(lvl) ? save.parked : null; if (aside(lvl)) save.parked = null;
  store();
  for (const q of ['#hud', '#b-zoom', '#bubble', '#side', '#swipe']) $(q).classList.add('away');
  scene.showAll(1, 420); endRunner();                                     // closer again: the whole picture without boxes
  if (lvl.night) { nightfall(false); await wait(500); if (run !== mine) return; }
  sound.win(); shout(any(CHEERS), true);
  await wait(900);
  if (run !== mine) return;
  if (scene.wide) {                                                      // a walk through the tidy room
    const twinkle = setInterval(() => { const d = any(scene.decor); if (!d) return; const [x, y] = scene.screen(d.x, d.y - d.size / 2); if (x > 0 && x < scene.w) scene.burst(x, y, 3, 'spark', { speed: 0.09, size: 6, ms: 900 }); }, 130);
    await scene.stroll();
    clearInterval(twinkle);
    if (run !== mine) return;
  }
  // anything soft that is still lying about
  for (let i = game.things.length - 1; i >= 0; i--) {
    if (game.where[i] !== 'room' || (game.things[i].kind !== 'blanket' && game.things[i].kind !== 'cat')) continue;
    run.pets = 3;
    await scene.lookAt(i);
    if (run !== mine) return;
    const p = scene.place(i);
    await take(i, p.x, p.y);
    if (run !== mine) return;
  }
  const k = game.things.findIndex((t, i) => t.kind === 'keepsake' && game.where[i] === 'room');
  if (k >= 0) {
    await scene.lookAt(k);
    if (run !== mine) return;
    say('One last thing. What is this?', 60000);
    run.locked = false;
    const beckon = () => { if (run === mine && game.where[k] === 'room') { scene.shine(k, 2); setTimeout(beckon, 1700); } };
    beckon();
    return;                                                              // take() goes on when it is tapped
  }
  if (run.keepsake) showKeepsake(null); else afterwards();
}

// ---------- his little game: what did he take? ----------
// In a wide room it is played where most of the tidy things stand together.
const around = (d) => scene.decor.filter((e) => Math.abs(e.x - d.x) < 165);
const showcase = () => scene.decor.slice().sort((a, b) => around(b).length - around(a).length)[0];
const afterwards = () => (lvl.room === 'silvester' ? twelve() : lvl.quiz && scene.decor.length >= 4 && (!scene.wide || around(showcase()).length >= 4) ? guess() : reward());

// New Year's Eve: the terrace is clean, and there are ten seconds left.
async function twelve() {
  const mine = run;
  run.locked = true;
  $('#bubble').classList.add('away');
  const result = score();
  if (await party.theNight() && run === mine) { music(lvl.room); reward(result); }
}

async function guess() {
  const mine = run;
  run.locked = true;
  const middle = showcase(), standing = scene.wide ? around(middle) : scene.decor;
  if (scene.wide) { await scene.goTo(middle.x, null, 195); if (run !== mine) return; }
  say('Marmalade wants to play! Look well: what is standing around now?', 4400);
  await wait(4600);
  if (run !== mine) return;
  $('#bubble').classList.add('away');
  const c = $('#curtain'), taken = any(standing), right = taken.sprite;
  c.classList.remove('away'); void c.offsetWidth; c.classList.add('go'); sound.whoosh();
  await wait(500);
  scene.decor = scene.decor.filter((d) => d !== taken); scene.redraw();
  sound.meow(2);
  await wait(1300);
  if (run !== mine) return;
  c.classList.add('away'); setTimeout(() => c.classList.remove('go'), 400);
  // two wrong answers: things that were in this level, but have not been standing there
  const stood = new Set(run.placed.map((s) => catalog.shapes[s].cls)), others = [];
  for (const k of lvl.classes.filter((k) => !stood.has(k)).sort(() => Math.random() - 0.5)) if (others.length < 2) others.push(any(catalog.classes[k].sprites));
  for (const s of Object.values(catalog.classes)) { if (others.length >= 2) break; const q = s.sprites[0]; if (catalog.shapes[q].room === catalog.shapes[right].room && !stood.has(catalog.shapes[q].cls) && !others.includes(q)) others.push(q); }
  const list = [right, ...others].sort(() => Math.random() - 0.5);
  const el = sheet(`<h1>What did he take?</h1><div class="quiz">${list.map((s) => `<button data-s="${s}"><canvas></canvas>${wordsOf[catalog.shapes[s].cls].one}</button>`).join('')}</div>`, 'ask');
  $$('.quiz button', el).forEach((b) => icon($('canvas', b), Number(b.dataset.s), 76 * scene.u));
  let over = false;
  $$('.quiz button', el).forEach((b) => b.addEventListener('click', async () => {
    if (over) return;
    over = true; wake();
    const good = Number(b.dataset.s) === right;
    $$('.quiz button', el).forEach((x) => x.classList.add(Number(x.dataset.s) === right ? 'right' : 'wrong'));
    if (good) { save.treats++; run.fish = (run.fish || 0) + 1; store(); sound.full(); buzz('good'); const at = centre(b); scene.burst(at.x, at.y, 16, 'spark', { speed: 0.26, size: 7, ms: 800 }); shout('Got you, cat!'); } else { sound.mistake(); shout('Clever cat!'); }
    taken.pop = 0; scene.settleIn(taken);
    await wait(1700);
    if (run !== mine) return;
    closeSheet(); await wait(250);
    if (run === mine) reward();
  }));
}

async function showKeepsake(from) {
  run.locked = true;
  $('#bubble').classList.add('away');
  const [id, name, note] = KEEPSAKES[lvl.room][lvl.n - 1];
  const sprite = catalog.classes[id].sprites[0];
  if (from) await scene.fly(sprite, from, { x: scene.w / 2, y: scene.h * 0.36, size: 160 * scene.u, rot: 0 }, { ms: 620, up: 30, trail: true });
  if (!save.keep.includes(id)) save.keep.push(id);
  store(); hush(true);
  const el = sheet(`<canvas></canvas><h1>${name}</h1><p class="say">${note}</p><button class="btn"><span>Keep it safe</span></button>`, 'found');
  icon($('canvas', el), sprite, 170 * scene.u);
  tapOn($('.btn', el), () => { closeSheet(); hush(false); afterwards(); });
}

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// The result is written down at once. The card with the stars can come later, after the fireworks for example.
function score() {
  const before = totalStars(save);
  const slips = Math.max(3, Math.round(game.total / 35)), clean = game.crashes === 0, careful = game.mistakes <= slips;      // a big room forgives a little more
  const n = 1 + clean + careful, old = save.stars[lvl.id] || 0;
  const best = save.best[lvl.id];
  const record = !best || run.seconds < best;
  if (record) save.best[lvl.id] = run.seconds;
  if (lvl.n) save.stars[lvl.id] = Math.max(old, n);
  let row = '';
  if (lvl.id === 'daily') {
    const d = save.daily, key = lvl.key;
    if (d.last !== key) {
      const y = dayKey(new Date(new Date(key + 'T12:00:00Z') - 86400000));
      d.streak = d.last === y ? d.streak + 1 : 1; d.best = Math.max(d.best, d.streak); d.last = key; d.log[key] = n;
      for (const k of Object.keys(d.log).sort().slice(0, -40)) delete d.log[k];
      save.treats += 3; run.fish = (run.fish || 0) + 3;
    }
    row = `<p style="margin-top:1rem"><b>${d.streak} ${d.streak === 1 ? 'day' : 'days in a row'}</b></p>`;
    delete save.best.daily;
  }
  if (lvl.n && n === 3 && old < 3) { save.treats++; run.fish = (run.fish || 0) + 1; }
  if (lvl.id === 'free') delete save.best.free;
  save.played++;
  const after = totalStars(save);
  const gifts = OUTFITS.filter((o) => (o.gift ? o.gift === lvl.id && !old : o.stars > before && o.stars <= after));
  gifts.forEach((g) => save.newOutfits.push(g.id));
  store(); protect(); carry();
  return { slips, clean, careful, best, record, row, gifts };
}

function reward({ slips, clean, careful, best, record, row, gifts } = score()) {
  const goal = (yes, title, text, d) => `<div class="goal ${yes ? 'yes' : 'no'}">${star(yes).replace('<svg', `<svg style="animation-delay:${d}s"`)}<span>${title}<small>${text}</small></span></div>`;
  const done = lvl.n && !lvl.special && !nextLevel(save) && !save.seen.ending;
  const next = lvl.n && !lvl.special && !done ? following() : null;
  const el = sheet(`<div class="cat"><img alt="" src="assets/cat/${lvl.special ? 'toast' : 'happy'}.webp"></div><div class="body"><h1>${any(CHEERS)}</h1>
    <div class="goals">${goal(true, 'Room tidy', `${game.total} things in ${clock(run.seconds)}${record && best ? ', a new record!' : ''}`, 0.3)}
    ${goal(clean, 'Marmalade kept calm', clean ? 'The shelf never came down' : `The shelf came down ${game.crashes === 1 ? 'once' : game.crashes + ' times'}`, 0.7)}
    ${goal(careful, 'Careful hands', game.mistakes ? `${game.mistakes} ${game.mistakes === 1 ? 'thing' : 'things'} moved without need (${slips} are fine)` : 'You only moved what you had to', 1.1)}</div>${row}
    ${gifts.map((g) => `<div class="gift"><img alt="" src="assets/cat/fit-${g.id}.webp"><span>New for Marmalade:<br>${g.name}!</span></div>`).join('')}
    ${run.fish ? `<div class="gift"><img alt="" src="assets/ui/fish.webp" style="height:3.400rem"><span>${run.fish} fish for Marmalade's bowl</span></div>` : ''}
    <button class="btn next"><span>${done ? 'What happened then?' : next ? 'Next' : lvl.special ? 'Back to the party' : 'One more mess'}</span></button>
    <div class="pair"><button class="btn plain again"><span>Again</span></button><button class="btn plain home"><span>Home</span></button></div></div>`, gifts.length > 1 ? 'win full' : 'win');
  scene.party();
  [clean, careful].reduce((d, yes, i) => { setTimeout(() => yes && sound.star(i + 1), d); return d + 400; }, 800); setTimeout(() => sound.star(0), 400);
  const here = lvl;
  tapOn($('.next', el), () => { closeSheet(); const on = () => (next ? play(next) : goHome());
    if (save.letter && !save.letter.read) { openLetter(on); return; }
    if (isApple && !standalone() && !save.seen.install && save.played >= 2) { save.seen.install = 1; store(); showInstall(on); return; } if (done) ending(); else if (next) play(next); else if (here.special) { goHome(); party.showParty(); } else { goHome(); askFree(); } });
  tapOn($('.again', el), () => { closeSheet(); play(levelFrom(recipe(here))); });
  tapOn($('.home', el), () => { closeSheet(); goHome(); });
}

function following() {
  const r = ROOMS.findIndex((x) => x.id === lvl.room);
  if (lvl.n < LEVELS) return level(lvl.room, lvl.n + 1);
  return r + 1 < ROOMS.length ? (isOpen(save, r + 1) ? level(ROOMS[r + 1].id, 1) : nextLevel(save)) : nextLevel(save);
}

function ending() {
  save.seen.ending = 1; store();
  goHome();
  sound.win(); hush(true);
  const el = sheet(`<img class="scene1" alt="" src="assets/rooms/ending.webp">${ENDING.map((t) => `<p>${t}</p>`).join('')}<button class="btn"><span>Welcome home</span></button>`, 'letter');
  scene.party(); sound.meow(0);
  tapOn($('.btn', el), () => { hush(false); closeSheet(); });
}

// ---------- pause, save, words ----------

function pause() {
  if (!run || run.over) return;
  const el = sheet(`<h1>${lvl.title}</h1><p>${game.left()} of ${game.total} things to go</p>${toggle('music', 'Music')}${toggle('sound', 'Sounds')}
    <button class="btn go"><span>Carry on</span></button><div class="pair"><button class="btn plain again"><span>Start again</span></button><button class="btn plain home"><span>Home</span></button></div><button class="btn plain how"><span>How to play</span></button>`);
  wireSwitches(el);
  tapOn($('.go', el), closeSheet);
  tapOn($('.how', el), showHow);
  tapOn($('.again', el), () => { closeSheet(); save.resume = null; play(levelFrom(recipe(lvl))); });
  tapOn($('.home', el), () => { remember(); closeSheet(); goHome(); });
}

function remember() {
  if (!run || run.over || !game) return;
  save.resume = { recipe: recipe(lvl), game: game.save(), seconds: run.seconds, paws: run.paws, charge: run.charge, keepsake: run.keepsake, placed: run.placed, mark: run.mark, view: Math.round(scene.view.x) };
  store();
}

let quiet = 0;
const said = { id: '', at: 0 };
const unsay = () => { clearTimeout(quiet); said.id = ''; quiet = setTimeout(() => $('#bubble').classList.add('away'), Math.max(0, 900 - (Date.now() - said.at))); };
function say(html, ms, id = '') {
  const b = $('#bubble');
  said.id = id; said.at = Date.now();
  $('p', b).innerHTML = html;
  b.classList.remove('away');
  clearTimeout(quiet);
  quiet = setTimeout(() => b.classList.add('away'), ms);
}
function shout(text, big = false) { const s = $('#shout'); s.innerHTML = `<b class="${big ? 'big' : ''}">${text}</b>`; clearTimeout(shout.t); shout.t = setTimeout(() => { s.innerHTML = ''; }, big ? 1900 : 1300); }

// ---------- fingers ----------

const fingers = new Map();
let pinch = null, pressed = -1;
const board = $('#scene');
const spot = (e) => { const s = board.getBoundingClientRect(); return [e.clientX - s.left, e.clientY - s.top]; };

board.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { board.setPointerCapture(e.pointerId); } catch { /* a finger that is already gone */ }
  const [x, y] = spot(e), rolling = !!run && !run.locked && scene.grab() > 0.3;                   // a touch stops a room that is still rolling, and does nothing else
  // in the dark a touch outside the light only moves the light
  const dark = run && lvl?.night && !run.over && Math.hypot(x - torch.x, y - LIFT * scene.u - torch.y) > 118 * scene.u * torch.s;
  fingers.set(e.pointerId, { x, y, x0: x, y0: y, moved: !!dark || rolling, trail: [[e.timeStamp, x, y]] });
  if (run && lvl?.night) shineAt(x, y - LIFT * scene.u);
  if (dark || rolling) return;
  if (fingers.size === 2) {
    const [a, b] = [...fingers.values()];
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: scene.view.z };
    if (pressed >= 0) scene.release(pressed);
    pressed = -1;
    fingers.forEach((f) => { f.moved = true; });
  } else if (run && !run.locked && fingers.size === 1) {
    pressed = scene.hit(x, y, (j) => game.boxFor(j) >= 0);
    if (pressed >= 0 && game.pile.isFree(pressed)) scene.press(pressed);
  }
});
board.addEventListener('pointermove', (e) => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const [x, y] = spot(e), dx = x - f.x, dy = y - f.y;
  const light = run && lvl?.night && fingers.size === 1;
  if (light) shineAt(x, y - LIFT * scene.u);
  scene.drift = light && scene.wide && !run.locked ? towardsEdge(x) * 0.36 : 0;      // carry the light to the edge, and the room moves along
  if (scene.drift) scene.run();
  f.x = x; f.y = y;
  f.trail.push([e.timeStamp, x, y]);
  if (f.trail.length > 8) f.trail.shift();
  if (!f.moved && Math.hypot(x - f.x0, y - f.y0) > 11 * scene.u) { f.moved = true; if (pressed >= 0) scene.release(pressed); pressed = -1; }
  if (fingers.size === 2 && pinch) {
    if (!run || run.locked) return;                                      // the camera is moving by itself just now
    const [a, b] = [...fingers.values()];
    scene.view.x += dx / 2 / scene.u; scene.view.y += dy / 2 / scene.u;
    scene.zoom(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(20, pinch.d), (a.x + b.x) / 2, (a.y + b.y) / 2);
    zoomButton();
  } else if (f.moved && !light && run && !run.locked && scene.canPan) {
    scene.drag(dx, dy);
    if (scene.wide && !$('#swipe').classList.contains('away')) { $('#swipe').classList.add('away'); save.seen.swipe = 1; store(); }
  }
});
const towardsEdge = (x) => { const m = 60 * scene.u, w = scene.w; return x < m ? Math.max(-1, x / m - 1) : x > w - m ? Math.min(1, 1 - (w - x) / m) : 0; };
const lift = (e) => {
  const f = fingers.get(e.pointerId);
  fingers.delete(e.pointerId);
  if (fingers.size < 2) pinch = null;
  scene.drift = 0;
  if (pressed >= 0) { scene.release(pressed); pressed = -1; }
  if (f && !f.moved && e.type === 'pointerup') onTap(f.x0, f.y0);
  if (fingers.size) { scene.grab(); return; }                             // one of two fingers is still there
  const { z } = scene.view;
  if (z !== scene.rest && normal(z) && run && !run.locked) { scene.raw = null; scene.showAll(); zoomButton(); return; }
  if (f?.moved && scene.canPan) {                                         // let it roll with the speed of the last tenth of a second
    const old = f.trail.find((q) => e.timeStamp - q[0] < 110), ms = old ? e.timeStamp - old[0] : 0;
    if (ms > 8) scene.drop((f.x - old[1]) / ms, (f.y - old[2]) / ms); else scene.drop(0, 0);
  } else scene.raw = null;
};
board.addEventListener('pointerup', lift);
board.addEventListener('pointercancel', lift);
board.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!run || run.locked) return;
  if (scene.wide && !e.ctrlKey) { scene.grab(); scene.view.x -= (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / scene.u; scene.fence(); return; }
  const [x, y] = spot(e); scene.zoom(scene.view.z * Math.exp(-e.deltaY * 0.0015), x, y); zoomButton();
}, { passive: false });
document.addEventListener('keydown', (e) => { const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (way && run && !run.locked && scene.wide) scene.goTo((393 / 2 + way * 300 - scene.view.x) / scene.view.z, null, 196); });
const normal = (z) => z / scene.rest > 0.93 && z / scene.rest < 1.08;
function zoomButton() { const { z } = scene.view, el = $('#b-zoom'); el.classList.toggle('away', !run || normal(z)); el.textContent = scene.wide ? 'Normal size' : 'Show all'; }
$('#b-zoom').addEventListener('click', () => { sound.click(); scene.showAll().then?.(zoomButton); $('#b-zoom').classList.add('away'); });
$('#b-pause').addEventListener('click', () => { wake(); sound.click(); pause(); });
$('#b-paw').addEventListener('click', () => { wake(); usePaw(); });
for (const kind of ['gesturestart', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(kind, (e) => { if (!e.target.closest?.('.pen')) e.preventDefault(); });
document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.list, .card')) e.preventDefault(); }, { passive: false });

// ---------- lights out ----------
const torch = { x: 0, y: 0, s: 1 }, LIFT = 26;                          // the light sits a little above the finger
function shineAt(x, y) { torch.x = x; torch.y = y; torch.s = 1 + 0.45 * (1 - (game ? game.left() / game.total : 1)); $('#night i').style.transform = `translate3d(${x}px,${y}px,0) scale(${4 * torch.s})`; }
function nightfall(on) {
  const el = $('#night');
  if (!on) { el.classList.add('away'); return; }
  shineAt(scene.w * 0.5, scene.h * 0.62);
  el.classList.remove('away');
  sound.pinned();
}

// ---------- something runs through the room: catch it ----------
const RUNNERS = { kitchen: ['apple', 'roll'], living: ['yarn', 'roll'], playroom: ['car', 'drive'], garden: ['butterfly', 'flutter'], beach: ['crab', 'scuttle'], winter: ['owl', 'flutter'], silvester: ['luckypig', 'scuttle'], newyear: ['luckypig', 'scuttle'] };
let dash = null;
function endRunner() { dash?.cancel(); dash = null; $('#runner').classList.add('away'); }
function release() {
  const [cls, how] = RUNNERS[lvl.room], el = $('#runner'), c = catalog.classes[cls];
  run.runs++; run.next = run.seconds + 40 + Math.random() * 35;
  if (!c || !el.classList.contains('away')) return;
  const right = how !== 'drive' && Math.random() < 0.5, w = scene.w, y0 = scene.h * (0.5 + Math.random() * 0.25), u = scene.u;
  el.className = `${how} ${right ? 'right' : ''}`;
  icon($('canvas', el), any(c.sprites), 66 * u);
  const steps = Array.from({ length: 13 }, (_, k) => { const t = k / 12, x = (right ? t : 1 - t) * (w + 120 * u) - 60 * u, wave = how === 'flutter' ? Math.sin(t * 11) * 52 : how === 'scuttle' ? Math.sin(t * 16) * 14 : how === 'roll' ? -Math.abs(Math.sin(t * 9)) * 16 : 0; return { transform: `translate3d(${x}px,${y0 + wave * u}px,0)` }; });
  dash = el.animate(steps, { duration: 6400, easing: 'linear' });
  dash.onfinish = endRunner;
  if (cls === 'luckypig') sound.oink(); else sound.meow(2);
  if (!save.seen.runner) { save.seen.runner = 1; shout('Catch it!'); }
}
$('#runner').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (!run || !dash) return;
  const s = $('#stage').getBoundingClientRect(), x = e.clientX - s.left, y = e.clientY - s.top;
  endRunner();
  scene.burst(x, y, 20, 'spark', { speed: 0.3, size: 7, ms: 850 });
  sound.star(2); buzz('good'); run.idle = 0;
  if (run.paws < 3) { run.paws++; drawPaw(); shout('Got it! +1 paw'); } else if (game.mistakes > 0) { game.mistakes--; shout('Got it! One slip forgiven'); } else { save.treats++; run.fish = (run.fish || 0) + 1; store(); shout('Got it! +1 fish'); }
  remember();
});
for (const kind of ['pointerdown', 'pointerup', 'touchend', 'click']) document.addEventListener(kind, wake, { capture: true, passive: true });   // an iPhone allows sound only from a tap
for (const el of [$('#stage'), document.body, document.documentElement]) el.addEventListener('scroll', () => { el.scrollTop = 0; el.scrollLeft = 0; });   // the page itself never moves

// ---------- the phone ----------

let sizing = 0;
for (const ms of [120, 600, 1800]) setTimeout(() => { if (document.body.clientHeight !== scene.h || document.body.clientWidth !== scene.vw) window.dispatchEvent(new Event('resize')); }, ms);
window.addEventListener('resize', () => { clearTimeout(sizing); sizing = setTimeout(() => { scene.layout(); scene.fence(); sizeShow(scene.w, scene.h, scene.u); if (run) { drawMap(); $$('.box canvas').forEach((c) => icon(c, Number(c.dataset.s), parseFloat(getComputedStyle(c).width), c.dataset.look || 'full')); run.slots.forEach((i, s) => { if (i >= 0 && $('canvas', $$('.slot')[s])) icon($('canvas', $$('.slot')[s]), game.things[i].sprite, 44 * scene.u); }); } }, 80); });
document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); else wake(); });
window.addEventListener('pagehide', remember);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (w) => { $('#news').classList.remove('away'); $('#b-update').onclick = () => { remember(); w.postMessage('update-now'); }; };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    navigator.serviceWorker.ready.then((r) => r.active?.postMessage('save-offline'));
  }).catch(() => {});
  let fresh = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!fresh && $('#news') && !$('#news').classList.contains('away')) { fresh = true; location.reload(); } });
}

const ready = loadCatalog();
ready.catch(() => window.sorry?.());
if (location.pathname.endsWith('/fireworks.html')) history.replaceState(null, '', './' + location.search + location.hash);      // the saved copy of the game answers for every page
const card = readCard();
if (!card) readAddress(save);
store();
const params = new URLSearchParams(location.search);
if (params.has('now')) party.setClock(params.get('now'));
const plain = (text) => { const b = document.createElement('b'); b.textContent = text; return b.innerHTML; };
party.setup({ save, store, sheet, closeSheet, tapOn, star, head, show, goHome, play, scene, shout, say, plain, playing: () => !!run && !run.over, idle: () => !run && !showing() && $('#wait').classList.contains('away') && !$('#sheet:not(.away) .pen') });      // nobody is disturbed while writing
sizeShow(scene.w, scene.h, scene.u);
party.watchTheClock();
prepareCat();
Promise.all([homePicture(), picture('ui/logo.webp').catch(() => {})]).then(async () => {
  if (card) await ready.catch(() => {});
  $('#wait').classList.add('away');
  if (card) { await party.openCard(card); goHome(); carry(); return; }                          // somebody sent fireworks
  if (params.has('level')) { const [r, n] = params.get('level').split('-'); save.seen.letter = 1; play(level(r, Number(n))); } else goHome();
});
if (params.has('test')) window.om = { get game() { return game; }, get run() { return run; }, get lvl() { return lvl; }, scene, save, take, play, level, daily, free, usePaw, goHome, showAlbum, showWardrobe, showRooms, showWall, finish, reward, store, guess, release, ending, openLetter, writeLetter, showSettings, showDaily, party, playShow, closeShow, ACTS, get cat() { return cat; } };

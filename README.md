# Oh, Marmalade!

A cosy tidy-up puzzle for the phone. Aunt Clementine is travelling the world and has left you her house, her notes and her cat.
The cat makes a mess. You tidy up.

**Play:** https://omaratif1995.github.io/oh-marmalade/

- 48 levels in six rooms that grow from one screen to three, a new mess every day, and as many extra messes as you like
- No ads, nothing to buy, no account. Nothing leaves the phone
- Works without internet once it has been opened

## Put it on a phone

- **iPhone:** open the link in Safari, tap the ••• or Share button, *Share*, *Add to Home Screen*, *Add*
- **Android:** open the link in Chrome, three dots, *Add to home screen*

## How it plays

The boxes at the top say what they want: a thing, a colour, a group ("It gives light"), a shadow, a riddle, exactly one design, or a
label that fades and must be remembered. Find it in the pile and tap it. A thing with something on top of it lies in the shade and
cannot be taken: move the top one first. It waits on the shelf, which has six places. One thing too many, and Marmalade sweeps the
shelf clean.

**The rooms grow.** The first levels fit on one screen. Then the same room turns out to be wider than the screen: swipe to look around,
pinch to step back or come closer. The last room is three screens wide and holds 240 things. A little map shows where things still lie.

Three stars: the room is tidy, the shelf never came down, and at most three things were moved without need (a few more in big rooms).

No two evenings are the same: he sleeps on the pile, drags in a second box half way through, the lights go out and the finger becomes
the torch, something runs through the room, and at the end he takes one thing from the shelves and asks which. Every weekday has its
own kind of mess, from Riddle Monday to Big Sunday. Fish biscuits earned in the game teach him tricks.

**Marmalade lives on the first page.** Left alone he washes, yawns, naps, dances, sneaks past with a bag, hunts a butterfly (or a
snowflake), sits on the roof, hangs from the logo and falls off it. Stroke him and he closes his eyes, stroke on and he rolls over. Hold a
finger on the ground, and he chases the light.

**A letter inside the game:** Settings, *Hide a letter for someone*, makes a link that carries a personal letter. It appears after the
first level. The letter is only inside the link, behind the "#": it is never uploaded.

**Silvester.** From 27 December to 6 January the house stands in the snow, and there is a party. The first level is New Year's Eve on
the terrace: the clock runs while you tidy up, and when the terrace is clean it is midnight. Then come a countdown and fireworks over the
bay. A tap sends up a rocket, a moving finger draws with light. After that you pour silver into cold water and read what the new year
brings. The second level, the morning after, opens on New Year's Day. When the game is open at the real midnight, it counts down by itself.
The party stays in the list of rooms all year.

**Fireworks to send:** on the page of the party, *Send fireworks to somebody* makes a link with a countdown, fireworks and your own words.
Like the letter, the words are only inside the link.

## Fair play

Many games of this kind ask for things that lie hidden at the bottom of the pile, so the shelf fills up and an advert is the only way
out. This one makes three promises:

1. When a box opens, everything it asks for is at least partly in sight, somewhere in the room.
2. It can be filled with the free places left on the shelf.
3. Things on the shelf can always go back where they lay. So every level can be finished from every position.

`node tests/fair.mjs 12` plays every level with a careful, a human and a careless player and fails if a promise is ever broken.

## Files

| | |
|---|---|
| `js/engine.js` | the rules: the pile, the boxes, the fair dealer. No page needed |
| `js/levels.js` | rooms, how wide and how full every level is, difficulty, daily mess |
| `js/catalog.js` | names, groups and riddles of the 136 kinds of objects |
| `js/story.js` | keepsakes, titles, outfits, tricks |
| `js/pet.js`, `js/puppet.js` | what Marmalade does on the first page, and how a picture of him moves |
| `js/silvester.js`, `js/show.js`, `js/fireworks.js` | the party: its calendar and texts, the countdown over the bay, the fireworks |
| `js/link.js`, `fireworks.html` | the letter, the greeting (with its own preview), and the stars that travel along when an iPhone adds the game to its home screen |
| `js/scene.js`, `js/main.js`, `js/audio.js` | drawing, game flow, sound (all of it made live from notes) |
| `art/` | how the pictures are made, see `art/README.md` |
| `tests/` | fairness test, local server, iPhone pictures |

## Change something and publish it

1. Edit, then try it: `python tests/serve.py` and open http://localhost:8820
2. Raise the number in `js/version.js`
3. `python tools_make_sw.py`
4. Commit and push `main`. GitHub Pages serves it a minute later, and the game on the phone shows an *Update* button

There is no build step and there are no packages.

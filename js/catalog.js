// What every object is called, which groups it belongs to, and a riddle for it.
// The pictures and their sizes come from assets/sprites.json (made by art/tools/build_sprites.py).

// room -> kind -> [one, many, riddle]
export const KINDS = {
  kitchen: {
    mug: ['Mug', 'Mugs', 'One ear, and a mouth full of coffee'],
    teapot: ['Teapot', 'Teapots', 'Wears a lid and pours through its nose'],
    rollingpin: ['Rolling pin', 'Rolling pins', 'It rolls, and everything gets flat'],
    pan: ['Frying pan', 'Frying pans', 'Where eggs go to get a tan'],
    cupcake: ['Cupcake', 'Cupcakes', 'A cake in a paper skirt'],
    jam: ['Jam', 'Jam jars', 'Bad on the road, good on toast'],
    croissant: ['Croissant', 'Croissants', 'A buttery moon for breakfast'],
    cheese: ['Cheese', 'Cheese', 'Say it, and smile for the photo'],
    lemon: ['Lemon', 'Lemons', 'Life hands them out, and they are sour'],
    ovenglove: ['Oven glove', 'Oven gloves', 'A hand that is not afraid of heat'],
    milk: ['Milk', 'Milk', 'A gift from a cow'],
    apple: ['Apple', 'Apples', 'One a day keeps the doctor away'],
    toaster: ['Toaster', 'Toasters', 'Bread goes in pale and jumps out tanned'],
    donut: ['Donut', 'Donuts', 'Sweet, and missing its middle'],
    spoon: ['Wooden spoon', 'Wooden spoons', 'It stirs all day and never gets dizzy'],
    eggcup: ['Egg cup', 'Egg cups', 'A tiny throne for breakfast'],
    stockpot: ['Big pot', 'Big pots', 'Soup for twenty, or for one very hungry cat'],
    shoppingbag: ['Shopping bag', 'Shopping bags', 'Goes out empty and comes home full'],
    stool: ['Stool', 'Stools', 'It makes everybody a little taller'],
  },
  living: {
    book: ['Book', 'Books', 'Full of leaves, but not a tree'],
    candle: ['Candle', 'Candles', 'The longer it stands, the shorter it gets'],
    cushion: ['Cushion', 'Cushions', 'Soft, square, and always sat on'],
    clock: ['Alarm clock', 'Alarm clocks', 'Two hands, one face, no mercy at seven'],
    headphones: ['Headphones', 'Headphones', 'Music that only you can hear'],
    camera: ['Camera', 'Cameras', 'It has one eye and remembers everything'],
    radio: ['Radio', 'Radios', 'Talks and sings, but never listens'],
    glasses: ['Glasses', 'Glasses', 'They sit on a nose and hold on to two ears'],
    cactus: ['Cactus', 'Cactuses', 'Never thirsty, never hugged'],
    frame: ['Painting', 'Paintings', 'It hangs around all day, showing off a view'],
    slippers: ['Slippers', 'Slippers', 'Shoes that never leave the house'],
    lamp: ['Lamp', 'Lamps', 'Wears a shade, but never in the sun'],
    yarn: ['Wool', 'Balls of wool', 'A sweater that has not happened yet'],
    phone: ['Telephone', 'Telephones', 'It has a ring, but no finger'],
    umbrella: ['Umbrella', 'Umbrellas', 'Goes up when the rain comes down'],
    key: ['Key', 'Keys', 'It has teeth, but never bites'],
    suitcase: ['Suitcase', 'Suitcases', 'It sees the world and never buys a ticket'],
    gramophone: ['Gramophone', 'Gramophones', 'A golden flower that sings old songs'],
    armchair: ['Armchair', 'Armchairs', 'It has arms and legs, but it only wants to be sat on'],
  },
  playroom: {
    teddy: ['Teddy bear', 'Teddy bears', 'Always stuffed, never hungry'],
    car: ['Toy car', 'Toy cars', 'Four wheels, no fuel, driven by hand'],
    robot: ['Robot', 'Robots', 'A friend made of nuts and bolts'],
    ball: ['Ball', 'Balls', 'It lives to be kicked'],
    kite: ['Kite', 'Kites', 'It flies, but only on a leash'],
    drum: ['Drum', 'Drums', 'You hit it, and it makes music'],
    train: ['Train', 'Trains', 'Follows its track and lets off steam'],
    duck: ['Rubber duck', 'Rubber ducks', 'Always first in the bath'],
    dice: ['Dice', 'Dice', 'Six faces and twenty-one eyes'],
    top: ['Spinning top', 'Spinning tops', 'It can only stand while it dances'],
    rocket: ['Rocket', 'Rockets', 'Three, two, one, gone'],
    pencil: ['Pencil', 'Pencils', 'It can draw a whole world, if it is sharp'],
    crown: ['Crown', 'Crowns', 'A hat for one, and everyone bows'],
    guitar: ['Ukulele', 'Ukuleles', 'Four strings and a holiday mood'],
    yoyo: ['Yo-yo', 'Yo-yos', 'It goes down, changes its mind, comes back up'],
    balloon: ['Balloon', 'Balloons', 'Full of air and afraid of needles'],
    rockinghorse: ['Rocking horse', 'Rocking horses', 'Gallops all day and never leaves the room'],
    dollhouse: ['Doll house', 'Doll houses', 'A whole house, and nobody pays the rent'],
    schoolbag: ['School bag', 'School bags', 'Carries books, snacks and forgotten homework'],
  },
  garden: {
    wateringcan: ['Watering can', 'Watering cans', 'A rain cloud with a handle'],
    flowerpot: ['Flower', 'Flowers', 'Pretty, thirsty, and lives in a pot'],
    boots: ['Rubber boots', 'Rubber boots', 'Born to jump in puddles'],
    trowel: ['Hand shovel', 'Hand shovels', 'Digs small holes for big plans'],
    carrot: ['Carrot', 'Carrots', 'Pulled up by its hair, loved by rabbits'],
    tomato: ['Tomato', 'Tomatoes', 'A fruit that hides among the vegetables'],
    pumpkin: ['Pumpkin', 'Pumpkins', 'It dreams of becoming a carriage'],
    birdhouse: ['Birdhouse', 'Birdhouses', 'Tiny home, round door, singing tenants'],
    lantern: ['Lantern', 'Lanterns', 'A flame that goes for a walk'],
    mushroom: ['Mushroom', 'Mushrooms', 'Grows overnight and always wears a hat'],
    sunhat: ['Sun hat', 'Sun hats', 'Shade that you can wear'],
    gnome: ['Gnome', 'Gnomes', 'Small man, big hat, guards the roses'],
    snail: ['Snail', 'Snails', 'Carries its house and still takes its time'],
    butterfly: ['Butterfly', 'Butterflies', 'It used to be a caterpillar'],
    basket: ['Basket', 'Baskets', 'Never put all your eggs in it'],
    chilli: ['Chilli', 'Chillies', 'Small, shiny, and it bites back'],
    wheelbarrow: ['Wheelbarrow', 'Wheelbarrows', 'One wheel, two handles, and you are the engine'],
    ladder: ['Ladder', 'Ladders', 'Full of steps, but it never walks'],
    sack: ['Sack of soil', 'Sacks of soil', 'Breakfast, lunch and dinner for plants'],
  },
  beach: {
    shell: ['Seashell', 'Seashells', 'Hold it to your ear and hear the sea'],
    starfish: ['Starfish', 'Starfish', 'A star that never saw the sky'],
    sunglasses: ['Sunglasses', 'Sunglasses', 'The day gets darker, and you get cooler'],
    bucket: ['Bucket', 'Buckets', 'Every sandcastle starts in one'],
    flipflops: ['Flip-flops', 'Flip-flops', 'They say their own name when you walk'],
    icecream: ['Ice cream', 'Ice creams', 'Eat it fast, or wear it'],
    swimring: ['Swim ring', 'Swim rings', 'A donut for the pool'],
    sunscreen: ['Sunscreen', 'Sunscreen', 'Forget it, and turn into a lobster'],
    boat: ['Sailing boat', 'Sailing boats', 'It goes where the wind tells it'],
    anchor: ['Anchor', 'Anchors', 'Thrown out to be used, taken in when done'],
    mask: ['Diving mask', 'Diving masks', 'A window for looking at fish'],
    melon: ['Watermelon', 'Watermelons', 'Green coat, red heart, black buttons'],
    crab: ['Crab', 'Crabs', 'Walks sideways and pinches'],
    bottle: ['Bottle post', 'Bottle post', 'A letter that travels by sea'],
    fish: ['Fish', 'Fish', 'Always wet, and never minds'],
    pineapple: ['Pineapple', 'Pineapples', 'It wears a crown and rules the fruit bowl'],
    deckchair: ['Deck chair', 'Deck chairs', 'Hard to open, impossible to leave'],
    surfboard: ['Surfboard', 'Surfboards', 'It lies on the water, and you stand on it'],
    coolbox: ['Cool box', 'Cool boxes', 'A little winter for a summer day'],
  },
  winter: {
    mitten: ['Mitten', 'Mittens', 'A glove where the fingers share a room'],
    woolhat: ['Woolly hat', 'Woolly hats', 'Warm head, silly pompom'],
    scarf: ['Scarf', 'Scarves', 'It hugs your neck all winter'],
    snowglobe: ['Snow globe', 'Snow globes', 'Shake it, and it snows'],
    present: ['Present', 'Presents', 'It wears a bow and keeps a secret'],
    candycane: ['Candy cane', 'Candy canes', 'A walking stick you can eat'],
    gingerbread: ['Gingerbread', 'Gingerbread', 'A little man who smells of cinnamon'],
    bell: ['Bell', 'Bells', 'It has a tongue and sings one note'],
    skate: ['Ice skate', 'Ice skates', 'A shoe that dances on frozen lakes'],
    thermos: ['Thermos', 'Thermos flasks', 'Keeps hot things hot and cold things cold'],
    socks: ['Socks', 'Socks', 'The washing machine always eats one'],
    snowman: ['Snowman', 'Snowmen', 'Loves winter, afraid of spring'],
    pinecone: ['Pine cone', 'Pine cones', 'A whole forest, folded up'],
    sweater: ['Sweater', 'Sweaters', 'It was a ball of wool once'],
    sled: ['Sled', 'Sleds', 'Loves going down, hates going up'],
    owl: ['Owl', 'Owls', 'Wide awake when you are asleep'],
    firtree: ['Christmas tree', 'Christmas trees', 'It wears its best jewellery once a year'],
    skis: ['Skis', 'Skis', 'Two long shoes in a hurry to get downhill'],
    logbasket: ['Firewood', 'Firewood', 'It warms you twice: when you chop it and when it burns'],
  },
  // only at the party, on New Year's Eve and the morning after
  party: {
    partyhat: ['Party hat', 'Party hats', 'A cone that goes to your head'],
    bubbly: ['Bubbly', 'Bubbly', 'It sleeps on ice and wakes up with a pop'],
    flute: ['Champagne glass', 'Champagne glasses', 'Tall and thin, and all it ever says is clink'],
    blower: ['Party blower', 'Party blowers', 'It sticks out its tongue and toots'],
    popper: ['Party popper', 'Party poppers', 'One bang, and weeks of sweeping'],
    sparkler: ['Sparkler', 'Sparklers', 'A small star on a stick'],
    skyrocket: ['Firework', 'Fireworks', 'It leaves with a whistle and comes down as stars'],
    luckypig: ['Lucky pig', 'Lucky pigs', 'Pink, round, and good news'],
    clover: ['Lucky clover', 'Lucky clovers', 'Everybody looks for the one with four leaves'],
    horseshoe: ['Horseshoe', 'Horseshoes', 'A shoe you hang on the door for luck'],
    ladybird: ['Ladybird', 'Ladybirds', 'She wears her luck in dots'],
    tophat: ['Top hat', 'Top hats', 'Tall, elegant, and there may be a rabbit in it'],
    bowtie: ['Bow tie', 'Bow ties', 'A butterfly that only goes to parties'],
    partymask: ['Party mask', 'Party masks', 'Behind it, nobody knows who ate the cake'],
    discoball: ['Disco ball', 'Disco balls', 'It turns slowly, and everybody else goes wild'],
    krapfen: ['Jam doughnut', 'Jam doughnuts', 'Jam inside. But one of them has mustard'],
    pretzel: ['Pretzel', 'Pretzels', 'A knot that you can eat'],
    microphone: ['Microphone', 'Microphones', 'It makes quiet people loud'],
    fondue: ['Fondue pot', 'Fondue pots', 'A hot bath for bread'],
    icebucket: ['Ice bucket', 'Ice buckets', 'A bottle taking a very cold bath'],
    partycake: ['Party cake', 'Party cakes', 'It has floors like a house, and everybody wants to move in'],
    speaker: ['Loudspeaker', 'Loudspeakers', 'It says the same as you, only much louder'],
  },
};

// group -> [words on the box, surely fits, also fine]. "Also fine" goes in the box too, but a box never counts on it.
export const GROUPS = {
  eat: ['You can eat it', 'cupcake croissant cheese lemon apple donut carrot tomato chilli icecream melon pineapple candycane gingerbread krapfen pretzel partycake', 'jam eggcup pumpkin mushroom milk fish fondue luckypig'],
  sweet: ['Something sweet', 'cupcake donut icecream candycane gingerbread jam krapfen partycake', 'croissant melon pineapple apple pretzel luckypig'],
  breakfast: ['For breakfast', 'croissant eggcup milk jam toaster mug', 'apple cheese teapot pan spoon donut cupcake lemon'],
  cook: ['For cooking', 'rollingpin pan spoon ovenglove stockpot', 'toaster teapot chilli eggcup fondue'],
  drink: ['It holds a drink', 'mug teapot milk thermos bubbly flute', 'bottle wateringcan bucket icebucket'],
  wear: ['You can wear it', 'glasses slippers headphones crown boots sunhat sunglasses flipflops mitten woolhat scarf skate socks sweater partyhat tophat bowtie partymask', 'ovenglove mask swimring'],
  twos: ['Comes in twos', 'slippers boots flipflops socks', 'glasses sunglasses headphones skate mitten'],
  music: ['It makes music', 'radio drum guitar bell gramophone speaker', 'headphones phone clock microphone blower'],
  light: ['It gives light', 'candle lamp lantern sparkler', 'camera discoball skyrocket'],
  wheels: ['It has wheels', 'car train wheelbarrow', ''],
  fly: ['It can fly', 'kite rocket butterfly balloon owl skyrocket ladybird', 'duck'],
  alive: ['It is alive', 'snail butterfly crab fish owl starfish ladybird', 'cactus flowerpot shell mushroom duck clover luckypig'],
  grow: ['It grows', 'carrot tomato pumpkin chilli mushroom flowerpot apple lemon cactus pineapple melon clover', 'pinecone firtree'],
  sea: ['It belongs to the sea', 'shell starfish anchor crab fish boat', 'bottle mask swimring duck bucket surfboard'],
  warm: ['Keeps you warm', 'mitten woolhat scarf socks sweater slippers', 'thermos ovenglove teapot mug candle skate cushion yarn boots logbasket armchair'],
  soft: ['Soft and cosy', 'cushion teddy yarn scarf socks slippers mitten woolhat sweater armchair', 'owl ovenglove'],
  power: ['It needs electricity', 'toaster lamp radio speaker', 'headphones phone robot camera clock microphone discoball'],
  see: ['It helps you see', 'glasses sunglasses lamp lantern candle', 'mask camera'],
  play: ['Made for playing', 'teddy car robot ball kite train duck dice top rocket yoyo rockinghorse dollhouse', 'drum balloon crown guitar pencil swimring sled bucket boat snowglobe surfboard'],
  face: ['It has a face', 'teddy robot duck gnome snail crab fish owl snowman gingerbread luckypig ladybird', 'clock butterfly slippers swimring boots starfish rockinghorse partymask'],
  round: ['Round things', 'ball yarn tomato donut yoyo apple discoball krapfen', 'lemon pumpkin cheese balloon snowglobe swimring pan clock drum cactus dice shell top ladybird pretzel fondue'],
  rings: ['It rings or dings', 'clock phone bell', 'toaster radio train duck'],
  handle: ['It has a handle', 'mug teapot pan umbrella wateringcan trowel basket bucket lantern spoon rollingpin stockpot suitcase coolbox wheelbarrow', 'thermos radio candle sled guitar mask camera shoppingbag schoolbag logbasket fondue icebucket microphone'],
  wood: ['Made of wood', 'rollingpin spoon birdhouse sled guitar pencil top stool ladder rockinghorse', 'frame radio basket yoyo boat drum pinecone dollhouse skis gramophone deckchair logbasket firtree suitcase armchair skyrocket'],
  gardener: ['For the gardener', 'wateringcan trowel flowerpot boots wheelbarrow sack', 'gnome basket sunhat birdhouse lantern ladder'],
  sun: ['For a sunny day', 'sunglasses sunhat sunscreen icecream flipflops deckchair', 'umbrella bucket swimring melon kite ball mask pineapple surfboard coolbox'],
  carry: ['For carrying things', 'suitcase schoolbag shoppingbag basket bucket coolbox wheelbarrow', 'sack logbasket'],
  snow: ['For a snowy day', 'sled skate mitten woolhat scarf skis', 'snowman socks thermos boots sweater firtree logbasket'],
  luck: ['It brings you luck', 'luckypig clover horseshoe ladybird', ''],
  bang: ['It goes bang or pop', 'skyrocket popper bubbly', 'sparkler blower icebucket'],
};

export const COLOURS = {
  red: ['Anything red', '#e5392d'], orange: ['Anything orange', '#f58a1f'], yellow: ['Anything yellow', '#f6c62e'], green: ['Anything green', '#58a845'],
  blue: ['Anything blue', '#3b8fd8'], purple: ['Anything purple', '#8f5bc4'], pink: ['Anything pink', '#f283ab'],
};

const tagsOf = {};
for (const [g, [, yes, maybe]] of Object.entries(GROUPS)) {
  for (const k of yes.split(' ').filter(Boolean)) (tagsOf[k] ||= {})[g] = 2;
  for (const k of maybe.split(' ').filter(Boolean)) (tagsOf[k] ||= {})[g] = 1;
}

export const homeOf = {};
export const wordsOf = {};
for (const [room, kinds] of Object.entries(KINDS)) for (const [k, w] of Object.entries(kinds)) { homeOf[k] = room; wordsOf[k] = { one: w[0], many: w[1], riddle: w[2] }; }

// The big ones. There are only a few of each in a level, and they lie on the small ones.
export const BIG = new Set('stockpot shoppingbag stool suitcase gramophone armchair rockinghorse dollhouse schoolbag wheelbarrow ladder sack deckchair surfboard coolbox firtree skis logbasket icebucket partycake speaker'.split(' '));

// Lying things may be turned further than standing ones. Things that would look odd in a mirror stay as they are.
const TILT = { pan: 1.2, spoon: 1.2, rollingpin: 1.0, key: 1.2, pencil: 1.2, trowel: 1.1, starfish: 1.5, dice: 0.8, ball: 1.4, lemon: 1.0, apple: 0.5, book: 0.8, cushion: 0.7, donut: 0.9, kite: 0.7, glasses: 0.5, sunglasses: 0.5,
  carrot: 1.2, chilli: 1.4, butterfly: 0.9, shell: 0.9, fish: 0.6, melon: 0.6, bottle: 1.0, candycane: 1.0, gingerbread: 0.7, mitten: 0.8, socks: 0.6, sweater: 0.6, pinecone: 1.0, anchor: 0.7, swimring: 0.7, guitar: 0.9, umbrella: 0.4, yoyo: 0.6,
  flowerpot: 0.16, candle: 0.14, lamp: 0.22, lantern: 0.22, cactus: 0.18, mug: 0.3, teapot: 0.25, eggcup: 0.18, icecream: 0.6,
  stockpot: 0.2, shoppingbag: 0.16, stool: 0.2, suitcase: 0.25, gramophone: 0.16, armchair: 0.14, rockinghorse: 0.16, dollhouse: 0.12, schoolbag: 0.25, wheelbarrow: 0.18, ladder: 0.3, sack: 0.16, deckchair: 0.2, surfboard: 0.9, coolbox: 0.22,
  firtree: 0.16, skis: 0.3, logbasket: 0.16,
  partyhat: 0.5, bubbly: 0.7, flute: 0.22, blower: 0.9, popper: 0.9, sparkler: 0.7, skyrocket: 0.8, luckypig: 0.25, clover: 0.16, horseshoe: 0.9, ladybird: 0.6, tophat: 0.4, bowtie: 0.7, partymask: 0.5, discoball: 0.5, krapfen: 0.5, pretzel: 0.9,
  microphone: 0.9, fondue: 0.18, icebucket: 0.16, partycake: 0.12, speaker: 0.14 };

function unpack(text, count) {
  const raw = typeof atob === 'function' ? atob(text) : Buffer.from(text, 'base64').toString('binary');
  const out = new Uint8Array(count);
  for (let i = 0; i < count; i++) out[i] = (raw.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
  return out;
}

export function buildCatalog(data) {
  const shapes = [], classes = {}, traits = [];
  data.sprites.forEach((s, i) => {
    const [mw, mh, bits] = s.m;
    const mask = unpack(bits, mw * mh);
    const px = s.px || data.px, w = s.at[2] / px, h = s.at[3] / px;             // picture points per screen point
    let on = 0; for (const m of mask) on += m;
    shapes.push({ w, h, px, mw, mh, mask, area: w * h * on / (mw * mh), cls: s.c, room: s.a, at: s.at, shadow: s.s });
    (classes[s.c] ||= { sprites: [], tilt: TILT[s.c] ?? 0.3, big: BIG.has(s.c) }).sprites.push(i);
    const color = {};
    for (const [c, v] of Object.entries(s.col)) if (COLOURS[c]) color[c] = v;
    traits.push({ color, tags: tagsOf[s.c] || {} });
  });
  return { classes, shapes, px: data.px, traits: (i) => traits[i] };
}

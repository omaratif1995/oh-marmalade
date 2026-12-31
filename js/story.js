// The story, told by what lies on the floor when a room is tidy: one keepsake for every level.
// Aunt Clementine went to see the world. She left you her house, her notes and her cat.

export const LETTER = [
  'Dear you,',
  'I have gone to see the world. The house is yours until I am back.',
  'So is the cat. I am sorry about the cat.',
  'Aunt Clementine',
];

// room -> eight keepsakes: [picture, name, note]
export const KEEPSAKES = {
  kitchen: [
    ['k_letter', 'A note on the fridge', 'Feed him twice a day. He will tell you it is five times. He is lying.'],
    ['k_recipe', 'Recipe for orange cake', 'The secret is two extra eggs and no witnesses.'],
    ['k_collar', 'A small red collar', 'He turned up in my bread bin one Tuesday. He got the bread. I got a cat.'],
    ['k_cutter', 'A crooked cookie cutter', 'Theo from next door made it. He says it is a leaf. It is a heart. Theo is a terrible liar.'],
    ['k_cup', 'Half a blue cup', 'I threw it at the wall in 1974. The wall won.'],
    ['k_matches', 'A box of matches', 'The night the lights went out, Theo and I cooked by candle and burned everything. Best dinner of my life.'],
    ['k_list', 'A shopping list', 'Bread, milk, onions, courage. They were out of courage.'],
    ['k_deskkey', 'A little brass key', 'It opens the writing desk. I never told anyone what is inside. Go on, then.'],
  ],
  living: [
    ['l_flower', 'A pressed flower', 'Page 112. I never finished that book. I only kept going back to page 112.'],
    ['l_tickets', 'Two concert tickets', 'Row F, seats 7 and 8. We talked the whole way through. People were furious.'],
    ['l_record', 'An old record', 'Our song. Theo cannot dance at all. In forty years I have never told him.'],
    ['l_envelope', 'A letter with a red seal', 'He asked me to sail around the world with him. I wrote back: ask me in spring.'],
    ['l_letters', 'Letters, tied with ribbon', 'In spring I wrote: after the apples. Then it was winter. You know how it goes.'],
    ['l_button', 'A big coat button', 'From his good coat. I said I would sew it back on. That was thirty-one years ago.'],
    ['l_watch', 'A pocket watch', 'It stopped at ten past four. I like ten past four, so I left it.'],
    ['l_trunkkey', 'An iron key', 'Playroom, the big trunk. Do not mind the spider. She is family.'],
  ],
  playroom: [
    ['p_drawing', 'A crayon drawing', 'Me at seven, with a ship. I said I would be a captain. Grandma said I would be sunburnt.'],
    ['p_boat', 'A paper boat', 'My first ship. It crossed the whole bath.'],
    ['p_compass', 'A toy compass', 'It always points to the kitchen. Honestly, it is not wrong.'],
    ['p_marble', 'A glass marble', 'I won it from Theo when we were nine. He still says the sun was in his eyes.'],
    ['p_places', 'A list of places', 'To see before I am old: the sea, the desert, the lights in the north, and a real camel.'],
    ['p_medal', 'A bronze medal', 'Third place in the sack race. There were three of us.'],
    ['p_torch', 'A dented torch', 'We camped in this room for a week. The bears were socks.'],
    ['p_map', 'A treasure map', 'X marks the spot, right under the greenhouse. We were very organised pirates.'],
  ],
  garden: [
    ['g_seeds', 'A bag of seeds', 'Theo wrote "surprise" on it. It was mint. It is still mint. It will always be mint.'],
    ['g_feather', 'A robin feather', 'He came every winter and I told him everything. Very discreet, robins.'],
    ['g_label', 'A plant label', 'It says "do not water". I watered it. Sorry, Gerald.'],
    ['g_book', 'A watering diary', 'There was always something to water, so I never left. Plants are a wonderful excuse.'],
    ['g_clover', 'A four-leaf clover', 'I looked for one for forty years. Marmalade was sitting on it.'],
    ['g_tin', 'A rusty tin box', 'The pirate treasure! Two marbles, a fish bone, and a promise.'],
    ['g_promise', 'The promise', '"We will sail away when we are big. Clementine and Theo." Well. We are quite big now.'],
    ['g_boatkey', 'A key on a cork', 'He still has the boat. He kept it ready. All this time, the old fool.'],
  ],
  beach: [
    ['b_photo', 'A photo of a boat', 'He named her "After the Apples". I laughed until I cried. Then I just cried.'],
    ['b_brush', 'An orange paintbrush', 'We painted her orange. Marmalade helped. You can still see where.'],
    ['b_cap', 'A captain\'s hat', 'Theo says a ship can only have one captain. I said yes. Me.'],
    ['b_knot', 'A very difficult knot', 'He taught me eleven knots. I can undo none of them.'],
    ['b_glass', 'A piece of sea glass', 'The sea spent fifty years making it soft. I know the feeling.'],
    ['b_needle', 'Needle and thread', 'The night before we left, I sewed his button back on.'],
    ['b_suitcase', 'A suitcase', 'One bag each, he said. Mine is one bag. It only takes two people to lift.'],
    ['b_paw', 'A paw print in a frame', 'Leaving him was the hardest part. So I chose you. Be good to each other.'],
  ],
  winter: [
    ['w_whale', 'A postcard with a whale', 'Day 40. We saw a whale. Theo waved. The whale has better manners than my sister.'],
    ['w_camel', 'A postcard with a camel', 'Day 96. A real camel. It spat on Theo. Best day so far.'],
    ['w_lights', 'A postcard from the north', 'Day 171. The lights. We did not say a word for an hour, and you know me.'],
    ['w_cake', 'A burnt orange cake', 'Day 203. I baked it on the ship. It tasted like home. That was the problem.'],
    ['w_chart', 'A sea chart', 'Day 204. We have turned the boat around.'],
    ['w_ring', 'A ring in a box', 'He asked me again. This time I did not say "in spring".'],
    ['w_mouse', 'A knitted mouse', 'Does he still make a mess? He is not naughty, you know. He is looking for me. Give him this.'],
    ['w_door', 'The front door key', 'Put the kettle on. We are at the door.'],
  ],
  silvester: [
    ['s_cork', 'A champagne cork', 'New Year 1974. It hit the lamp, the lamp hit the cake, and Theo kissed me in the dark. I still think he aimed.'],
  ],
  newyear: [
    ['s_list', 'Good intentions', '"Eat more. Sleep more. Say sorry: never." He wrote it himself. Look, he signed it.'],
  ],
};

export const ENDING = [
  'Two pairs of wet boots in the hall. One very loud cat.',
  '"This house has never been so tidy," says Aunt Clementine. "What have you done to my cat?"',
  'Marmalade still makes a mess, every single day. Now he just likes it.',
];

// what each level is called
export const TITLES = {
  kitchen: ['First crumbs', 'Somebody was hungry', 'The breakfast incident', 'Seeing red', 'Too many cooks, one cat', 'He is sleeping on it', 'The cupboard fell open', 'The great kitchen disaster'],
  living: ['Quiet evening, loud cat', 'He found the wool', 'Lights out', 'Off the shelf', 'Under the blanket', 'Visitors at five', 'The rainy Sunday', 'Everything but the sofa'],
  playroom: ['One small toy', 'Shadows on the wall', 'The robot did it', 'Bath time is over', 'Trains and planes', 'A party for bears', 'Who opened the trunk', 'The toy explosion'],
  garden: ['Mud on the floor', 'Riddles of the gnomes', 'Harvest festival', 'It was the snail', 'Pots and no pans', 'Rain on the roof', 'The butterfly hunt', 'The jungle at home'],
  beach: ['Sand in everything', 'Do you remember?', 'High tide', 'The crab moved in', 'Melon o\'clock', 'Lost and found at sea', 'Sunday at the beach', 'The big wave'],
  silvester: ['Before midnight'],
  newyear: ['The morning after'],
  winter: ['Snowed in', 'One sock missing', 'Unpacked too early', 'Cold paws', 'The owl saw it all', 'The longest night', 'Something at the door', 'The last mess'],
};

export const OOPS = ['Oh, Marmalade!', 'Not again, Marmalade!', 'Marmalade, no!', 'That was the cat.'];

export const CHEERS = ['Spotless!', 'What a view!', 'You can see the floor!', 'So tidy!', 'Lovely work!', 'Purrfect.', 'Clean as a whistle!'];

// What Marmalade learns when he gets his fish: [fish eaten, picture, what he does]
export const TRICKS = [
  [1, 'wash', 'washes his paw, very elegantly'],
  [3, 'stretch', 'stretches like a champion'],
  [6, 'point', 'points at the bowl, just in case'],
  [10, 'back', 'rolls over'],
  [15, 'box', 'found a box. Of course'],
  [21, 'walk', 'walks like a model'],
  [28, 'thief', 'did NOT take anything'],
  [36, 'push', 'brings you a present'],
  [45, 'happy', 'dances for you'],
];

// Clothes for the cat, earned with stars. Two of them come from the party instead (gift = the level that brings them).
export const owns = (save, o) => (o.gift ? !!save.stars[o.gift] : Object.values(save.stars).reduce((a, b) => a + b, 0) >= o.stars);
export const OUTFITS = [
  { id: 'plain', name: 'Just fur', stars: 0 },
  { id: 'bow', name: 'Red bow tie', stars: 6 },
  { id: 'chef', name: 'Chef\'s hat', stars: 14 },
  { id: 'reader', name: 'Reading glasses', stars: 24 },
  { id: 'crown', name: 'Paper crown', stars: 36 },
  { id: 'flowers', name: 'Flower crown', stars: 48 },
  { id: 'straw', name: 'Straw hat', stars: 60 },
  { id: 'sailor', name: 'Sailor hat', stars: 74 },
  { id: 'shades', name: 'Beach shades', stars: 88 },
  { id: 'scarf', name: 'Winter scarf', stars: 102 },
  { id: 'wizard', name: 'Wizard hat', stars: 118 },
  { id: 'king', name: 'King Marmalade', stars: 134 },
  { id: 'party', name: 'Party hat', gift: 'silvester-1', from: 'Silvester night' },
  { id: 'lucky', name: 'Lucky top hat', gift: 'newyear-1', from: 'New Year\'s Day' },
];

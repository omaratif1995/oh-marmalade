"""Every object in the game: 114 kinds in six rooms, four designs each. One picture per kind is made from this list.

(id, what the picture shows, four designs, size of the longest side on the screen in points)
"""

KITCHEN = [
    ("mug", "coffee mugs, every mug has only one single handle, on its right side, and a smooth left side", "a red mug with white polka dots; a blue mug with a white anchor; a yellow mug with a white heart; a green mug with a small white flower", 60),
    ("teapot", "round teapots", "a pink teapot with painted roses; a white teapot with blue flowers; a green teapot with a golden knob; an orange teapot with white dots", 80),
    ("rollingpin", "wooden rolling pins lying diagonally", "a light wooden rolling pin with red handles; a light wooden rolling pin with blue handles; a light wooden rolling pin with green handles; a dark brown wooden rolling pin with cream handles", 96),
    ("pan", "frying pans with a long handle, seen from above", "a red frying pan with a wooden handle; a blue frying pan with a wooden handle; a black cast iron frying pan; a green frying pan with a fried egg in it", 100),
    ("cupcake", "cupcakes", "a cupcake with pink frosting and a cherry; a cupcake with chocolate frosting and sprinkles; a cupcake with blue frosting and a yellow star; a cupcake with yellow lemon frosting and a raspberry", 58),
    ("jam", "small glass jam jars with a cloth over the lid", "red strawberry jam with a red checked cloth; orange apricot jam with an orange cloth; purple blueberry jam with a purple dotted cloth; green gooseberry jam with a green cloth", 58),
    ("croissant", "croissants", "a plain golden croissant; a croissant dipped in dark chocolate; a croissant with powdered sugar and almonds; a croissant filled with pink cream", 64),
    ("cheese", "pieces of cheese", "a yellow wedge of cheese with holes; an orange wedge of cheddar cheese; a round red waxed cheese with one slice cut out; a white wedge of blue cheese", 62),
    ("lemon", "lemons", "a whole yellow lemon with a green leaf; half a lemon with the cut side visible; a round lemon slice; two small lemons on a twig with leaves", 50),
    ("ovenglove", "oven mitts", "a red and white checked oven mitt; a blue oven mitt with white stars; a green oven mitt with leaves; a yellow oven mitt with a painted chicken", 70),
    ("milk", "milk drinks", "a glass milk bottle with white milk and a blue cap; a blue and white milk carton with a painted cow; a glass bottle with pink strawberry milk; a glass bottle with brown chocolate milk", 74),
    ("apple", "apples", "a shiny red apple with a leaf; a shiny green apple; a yellow apple; a red apple with one bite taken out", 48),
    ("toaster", "retro toasters with two slices of toast sticking out", "a red toaster; a green toaster; a blue toaster; a cream coloured toaster", 80),
    ("donut", "donuts", "a donut with pink glaze and sprinkles; a donut with dark chocolate glaze; a donut with blue glaze and white stripes; a donut with white glaze and orange sprinkles", 54),
    ("spoon", "wooden cooking spoons lying diagonally", "a wooden spoon with a red painted handle; a wooden spoon with a blue painted handle; a wooden spoon with a green painted handle; a wooden spoon with a heart shaped hole", 84),
    ("eggcup", "egg cups, each with one boiled egg standing in it", "a red egg cup with white dots; a blue egg cup; a yellow egg cup with chicken feet; a green striped egg cup", 54),
    # the big ones: they lie on the small ones
    ("stockpot", "big round cooking pots with two side handles and a lid", "a red enamel cooking pot; a blue enamel cooking pot; a green enamel cooking pot; a shiny copper cooking pot", 118),
    ("shoppingbag", "big paper shopping bags full of groceries, standing upright, with a long bread and green leek leaves sticking out at the top", "a brown paper bag; a red striped paper bag; a blue striped paper bag; a green paper bag", 124),
    ("stool", "wooden kitchen step stools", "a red painted step stool; a blue painted step stool; a yellow painted step stool; a plain light wooden step stool", 126),
]

LIVING = [
    ("book", "thick closed old books lying at an angle", "a red book with a golden star on the cover; a blue book with a silver moon on the cover; a green book with a leaf on the cover; a purple book with a golden key on the cover", 68),
    ("candle", "burning candles with a small flame", "a red candle in a brass holder with a ring handle; a white candle in a blue cup; a short yellow beeswax candle on a small plate; a purple candle in a glass", 62),
    ("cushion", "square sofa cushions", "a pink cushion with a heart; a blue striped cushion; a yellow cushion with a sun; a green cushion with a leaf pattern", 82),
    ("clock", "alarm clocks with two bells on top", "a red alarm clock; a blue alarm clock; a yellow alarm clock; a green alarm clock", 62),
    ("headphones", "big headphones", "red headphones; blue headphones; white headphones; purple headphones", 70),
    ("camera", "vintage photo cameras", "a black and silver camera; a brown leather camera; a green camera; a red camera", 66),
    ("radio", "retro portable radios with a round speaker and an antenna", "a red radio; an orange radio; a blue radio; a wooden radio", 76),
    ("glasses", "reading glasses with a thick coloured frame and two big light blue glass lenses", "glasses with a round red frame; glasses with a square blue frame; glasses with a round brown frame; glasses with a round pink frame", 64),
    ("cactus", "small cactus plants in pots", "a round cactus with a pink flower in an orange pot; a tall cactus in a blue pot; a cactus with two arms in a yellow pot; three tiny cactuses in a purple pot", 66),
    ("frame", "small framed paintings, every painting has a thick rectangular wooden picture frame", "a golden picture frame with a sailing boat painting; a blue picture frame with a sunflower painting; a red picture frame with a mountain painting; a green picture frame with a painting of a cottage", 74),
    ("slippers", "pairs of cozy slippers side by side", "pink bunny slippers; blue fluffy slippers; red tartan slippers; green frog slippers", 74),
    ("lamp", "small table lamps with a glowing shade", "a lamp with a yellow shade; a lamp with a red shade; a lamp with a blue shade; a lamp with a green glass shade", 86),
    ("yarn", "balls of wool with two knitting needles", "a pink ball of wool; a blue ball of wool; a yellow ball of wool; a purple ball of wool", 64),
    ("phone", "old rotary dial telephones", "a red telephone; a blue telephone; a green telephone; a cream coloured telephone", 74),
    ("umbrella", "open umbrellas lying on their side with a curved handle", "a red umbrella; a blue umbrella with white clouds; a yellow umbrella; a rainbow striped umbrella", 108),
    ("key", "big antique keys lying diagonally", "a golden key with a heart shaped handle; a silver key with a round handle; a copper key with a clover shaped handle; a golden key with a red ribbon", 60),
    # the big ones: they lie on the small ones
    ("suitcase", "old fashioned travel suitcases standing upright with leather corners and a handle on top", "a brown leather suitcase; a red suitcase; a blue suitcase; a green tartan suitcase", 124),
    ("gramophone", "old gramophones: a square wooden box with a record on it and one single big flower shaped horn, narrow at the back and wide open at the front", "a gramophone with a golden horn; a gramophone with a red horn; a gramophone with a blue horn; a gramophone with a green horn", 128),
    ("armchair", "small cosy armchairs with round arms and short wooden legs", "a yellow armchair; a red armchair; a blue armchair; a pink armchair with small flowers", 140),
]

PLAYROOM = [
    ("teddy", "sitting teddy bears", "a brown teddy bear with a red bow; a cream coloured teddy bear with a blue scarf; a pink teddy bear; a panda teddy bear", 78),
    ("car", "small toy cars", "a red toy car; a blue toy car; a yellow toy car; a green toy van", 70),
    ("robot", "old tin toy robots with a square box head, two round dial eyes, a small lamp on top of the head and a big square body with a round gauge and buttons", "a red tin robot; a blue tin robot; a yellow tin robot; a purple tin robot", 76),
    ("ball", "toy balls", "a red and white striped ball; a blue ball with yellow stars; an orange basketball; a green and yellow ball", 58),
    ("kite", "diamond shaped kites with a tail of small bows", "a red kite; a blue kite; a green kite; a yellow and orange kite", 100),
    ("drum", "toy drums with two drumsticks on top", "a red drum; a blue drum; a yellow drum; a green drum", 74),
    ("train", "wooden toy steam locomotives without any face, the front is just a plain round black plate, big wooden wheels", "a red wooden locomotive; a blue wooden locomotive; a green wooden locomotive; a yellow wooden locomotive", 82),
    ("duck", "rubber ducks", "a yellow rubber duck; a pink rubber duck with a flower; a blue rubber duck with a sailor hat; a yellow rubber duck with a red scarf", 58),
    ("dice", "single big rounded dice with white dots", "a red die; a white die with black dots; a blue die; a green die", 48),
    ("top", "wooden spinning tops", "a red and yellow striped spinning top; a blue and white striped spinning top; a green spinning top; a purple spinning top", 58),
    ("rocket", "toy rockets", "a red and white rocket; a blue rocket; a green rocket; a purple rocket", 82),
    ("pencil", "thick short colouring pencils lying diagonally", "a red pencil; a blue pencil; a yellow pencil; a green pencil", 72),
    ("crown", "toy crowns", "a golden crown with red gems; a silver crown with blue gems; a pink crown with white pearls; a golden crown with green gems", 62),
    ("guitar", "small ukuleles", "a light wooden ukulele; a red ukulele; a blue ukulele; a green ukulele", 104),
    ("yoyo", "round yo-yo toys seen from the front like a disc with a star in the middle, each with a long white string that ends in a finger loop", "a red yo-yo; a blue yo-yo; a yellow yo-yo; a green yo-yo", 58),
    ("balloon", "shiny balloons on a short string", "a red balloon; a blue balloon; a yellow balloon; a purple balloon", 84),
    # the big ones: they lie on the small ones
    ("rockinghorse", "wooden rocking horses on curved runners, side view", "a white rocking horse with a red saddle; a brown rocking horse with a blue saddle; a pink rocking horse with a purple saddle; a yellow rocking horse with a green saddle", 136),
    ("dollhouse", "wooden doll houses with a pointed roof, small windows and a door", "a pink doll house with a red roof; a blue doll house with a white roof; a yellow doll house with a green roof; a white doll house with a purple roof", 136),
    ("schoolbag", "children's school backpacks standing upright with two front buckles", "a red school backpack; a blue school backpack with stars; a green school backpack; a purple school backpack", 116),
]

GARDEN = [
    ("wateringcan", "watering cans", "a red watering can; a blue watering can; a green watering can; a yellow watering can", 88),
    ("flowerpot", "clay flower pots with blooming flowers", "a pot with red tulips; a pot with a yellow sunflower; a pot with purple lavender; a pot with pink daisies", 80),
    ("boots", "pairs of rubber boots standing side by side", "yellow rubber boots; red rubber boots with white dots; green frog rubber boots; blue rubber boots", 80),
    ("trowel", "small garden hand shovels lying diagonally", "a hand shovel with a red handle; a hand shovel with a blue handle; a hand shovel with a green handle; a hand shovel with a yellow handle", 78),
    ("carrot", "carrots with green leaves", "one big orange carrot; a bunch of three orange carrots; one purple carrot; one short round orange carrot", 70),
    ("tomato", "tomatoes", "a big red tomato with a green stem; a yellow tomato with a green stem; two small red tomatoes on a vine; half a red tomato with the cut side visible", 50),
    ("pumpkin", "pumpkins", "a big orange pumpkin; a green pumpkin; a cream coloured pumpkin; a small orange pumpkin with a leaf", 74),
    ("birdhouse", "wooden birdhouses with a round hole", "a birdhouse with a red roof; a birdhouse with a blue roof; a birdhouse with a yellow roof; a birdhouse with a green roof", 80),
    ("lantern", "old oil lanterns with a small flame", "a red lantern; a blue lantern; a green lantern; a golden brass lantern", 78),
    ("mushroom", "mushrooms", "a red mushroom with white dots; a brown mushroom; a purple mushroom; an orange mushroom", 54),
    ("sunhat", "wide straw sun hats", "a straw hat with a red ribbon; a straw hat with a blue ribbon and a flower; a pink sun hat; a green sun hat with a sunflower", 86),
    ("gnome", "friendly garden gnomes with a white beard", "a gnome with a red hat; a gnome with a blue hat; a gnome with a green hat; a gnome with a yellow hat", 76),
    ("snail", "cute smiling snails", "a snail with a pink shell; a snail with a blue shell; a snail with a yellow shell; a snail with a green shell", 56),
    ("butterfly", "butterflies with open wings", "a blue butterfly; an orange butterfly; a pink butterfly; a yellow butterfly", 58),
    ("basket", "empty wicker baskets with a handle", "a brown wicker basket; a wicker basket with a red checked cloth; a blue wicker basket; a wicker basket with a green ribbon", 90),
    ("chilli", "chilli peppers", "a red chilli pepper; a green chilli pepper; a yellow chilli pepper; an orange chilli pepper", 58),
    # the big ones: they lie on the small ones
    ("wheelbarrow", "garden wheelbarrows with one front wheel and two handles, empty", "a red wheelbarrow; a blue wheelbarrow; a green wheelbarrow; a yellow wheelbarrow", 140),
    ("ladder", "wooden folding step ladders standing open with four steps", "a plain light wooden ladder; a red painted ladder; a blue painted ladder; a green painted ladder", 146),
    ("sack", "big standing cloth sacks full of dark garden soil, open at the top, tied with a rope", "a light brown sack with a green leaf printed on it; a white sack with a red flower printed on it; a blue sack with a white leaf printed on it; a yellow sack with a brown seed printed on it", 116),
]

BEACH = [
    ("shell", "seashells", "a pink scallop shell; an orange spiral shell; a cream coloured conch shell; a purple scallop shell", 54),
    ("starfish", "starfish", "an orange starfish; a red starfish; a purple starfish; a yellow starfish", 60),
    ("sunglasses", "sunglasses with dark lenses", "red sunglasses; yellow sunglasses; pink heart shaped sunglasses; green sunglasses", 66),
    ("bucket", "sand buckets with a small spade in it", "a red bucket; a blue bucket; a yellow bucket; a green bucket", 78),
    ("flipflops", "pairs of flip-flops side by side", "pink flip-flops with a flower; blue flip-flops; yellow flip-flops; green flip-flops", 70),
    ("icecream", "ice cream cones", "an ice cream cone with pink strawberry ice cream; an ice cream cone with green mint ice cream; an ice cream cone with brown chocolate ice cream; an ice cream cone with vanilla and blue ice cream", 76),
    ("swimring", "inflatable swim rings", "a red and white striped swim ring; a blue swim ring with stars; a yellow swim ring with a duck head; a green swim ring with a turtle head", 92),
    ("sunscreen", "sunscreen lotion bottles, each with a very big smiling yellow sun printed on the front", "an orange sunscreen bottle with a big sun; a blue sunscreen bottle with a big sun; a white sunscreen bottle with a big sun; a pink sunscreen bottle with a big sun", 68),
    ("boat", "toy sailing boats", "a boat with a red sail; a boat with a blue striped sail; a boat with a yellow sail; a boat with a green sail", 88),
    ("anchor", "ship anchors with a rope", "a blue anchor; a red anchor; a golden anchor; a dark grey anchor", 76),
    ("mask", "diving masks with a snorkel", "a blue diving mask; a yellow diving mask; a pink diving mask; a green diving mask", 74),
    ("melon", "pieces of watermelon", "a triangular slice of watermelon; half a watermelon with the cut side visible; a slice of watermelon with one bite taken out; a wide curved slice of watermelon", 70),
    ("crab", "cute smiling crabs", "a red crab; an orange crab; a blue crab; a purple crab", 64),
    ("bottle", "messages in a bottle: a clear see-through glass bottle lying diagonally with a cork, and a rolled paper letter tied with a ribbon clearly visible inside the glass", "a light green glass bottle with a letter inside; a light blue glass bottle with a letter inside; a clear glass bottle with a letter inside and a red ribbon; a light purple glass bottle with a letter inside", 76),
    ("fish", "cute fish", "an orange fish with white stripes; a blue fish; a yellow fish; a pink fish", 62),
    ("pineapple", "pineapples", "a whole pineapple; half a pineapple with the cut side visible; a pineapple wearing sunglasses; a small round pineapple", 84),
    # the big ones: they lie on the small ones
    ("deckchair", "folding beach deck chairs with a wooden frame and striped cloth", "a red and white striped deck chair; a blue and white striped deck chair; a yellow and white striped deck chair; a green and white striped deck chair", 138),
    ("surfboard", "surfboards lying diagonally, seen from above", "a red surfboard with white stripes; a blue surfboard with a wave pattern; a yellow surfboard with an orange sun; a turquoise surfboard with pink flowers", 146),
    ("coolbox", "picnic cool boxes with a white lid and a carrying handle", "a red cool box; a blue cool box; a green cool box; an orange cool box", 122),
]

WINTER = [
    ("mitten", "single knitted mittens with a snowflake pattern", "a red mitten; a blue mitten; a green mitten; a purple mitten", 62),
    ("woolhat", "knitted winter hats with a pompom", "a red hat; a blue hat; a yellow hat; a green hat", 66),
    ("scarf", "folded knitted scarves with fringes", "a red tartan scarf; a blue and white striped scarf; a green scarf; an orange scarf", 80),
    ("snowglobe", "snow globes", "a snow globe with a small house on a red base; a snow globe with a fir tree on a blue base; a snow globe with a snowman on a golden base; a snow globe with a deer on a green base", 70),
    ("present", "wrapped gift boxes with a big bow", "a red gift with a golden bow; a blue gift with a white bow; a green gift with a red bow; a purple gift with a pink bow", 72),
    ("candycane", "striped candy canes", "a red and white candy cane; a green and white candy cane; a pink and white candy cane; a blue and white candy cane", 66),
    ("gingerbread", "gingerbread men with icing", "a gingerbread man with red buttons; a gingerbread man with a blue scarf; a gingerbread man with a green bow tie; a gingerbread girl with a pink skirt", 64),
    ("bell", "bells with a bow", "a golden bell with a red bow; a silver bell with a blue bow; a golden bell with a green bow; a red bell with a golden bow", 60),
    ("skate", "single ice skates with a metal blade", "a white ice skate with red laces; a blue ice skate; a pink ice skate; a red ice skate", 74),
    ("thermos", "thermos flasks with a cup on top", "a red tartan thermos flask; a blue thermos flask; a green thermos flask; a yellow thermos flask", 80),
    ("socks", "pairs of thick knitted socks", "red striped socks; blue socks with snowflakes; green striped socks; yellow socks", 70),
    ("snowman", "small smiling snowmen with a carrot nose", "a snowman with a red scarf; a snowman with a blue hat; a snowman with green earmuffs; a snowman with a purple scarf", 76),
    ("pinecone", "pine cones", "a brown pine cone; a brown pine cone with snow on it; a golden pine cone; a brown pine cone with red berries and a green twig", 54),
    ("sweater", "cosy knitted sweaters laid out flat", "a red sweater with a white reindeer; a blue sweater with white snowflakes; a green sweater with a white zigzag pattern; a yellow sweater with a heart", 78),
    ("sled", "wooden sleds with curved runners", "a red wooden sled; a blue wooden sled; a green wooden sled; a plain wooden sled with a rope", 98),
    ("owl", "cute round owls", "a white snowy owl; a brown owl; a grey owl with a red scarf; a blue owl", 66),
    # the big ones: they lie on the small ones
    ("firtree", "small decorated Christmas trees in a pot with a golden star on top", "a green tree with red baubles in a red pot; a green tree with golden baubles in a wooden pot; a snowy white tree with blue baubles in a blue pot; a green tree with colourful baubles in a green pot", 146),
    ("skis", "pairs of old wooden skis standing crossed together with two ski poles", "a pair of red skis; a pair of blue skis; a pair of yellow skis; a pair of green skis", 146),
    ("logbasket", "big round baskets full of cut firewood logs", "a brown wicker basket with firewood; a red metal bucket with firewood; a dark grey metal bucket with firewood; a white wicker basket with firewood", 118),
]

BIG = 112         # from this size on a thing counts as big: there are only a few of each, and their pictures are kept a little smaller

ROOMS = {"kitchen": KITCHEN, "living": LIVING, "playroom": PLAYROOM, "garden": GARDEN, "beach": BEACH, "winter": WINTER}

STYLE = ("cozy storybook mobile game art, chunky rounded shapes, clean thick dark brown outline, soft painted cel shading, "
         "warm light from the upper left, rich warm saturated colours, crisp and highly detailed")
SHEET = ("Exactly four separate objects arranged in a two by two grid, each one alone in its own quarter with wide empty space around it, "
         "not touching each other, whole object visible, seen in three-quarter view from slightly above")


def prompt(what, designs, ground):
    a, b, c, d = [x.strip() for x in designs.split(";")]
    return (f"Sprite sheet of {what}. {SHEET}, {ground}. The four objects: top left {a}, top right {b}, bottom left {c}, "
            f"bottom right {d}. {STYLE}.")

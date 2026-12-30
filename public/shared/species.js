// 48 flora and 48 fauna: 38 of each live on the surface, 10 of each only in caves.
// Row: id | name | rarity | hostile (0/1) | diet | adaptations | areas | description | stats
const row = (id, name, rarity, hostile, diet, adapt, areas, desc, s = {}) => ({ id, name, rarity, hostile: !!hostile, diet, adapt, areas: areas.split(' '), desc, ...s });
const [r, u, i, st, sy, an] = ['regular', 'unusual', 'irregular', 'strange', 'system', 'anomaly'];

export const FLORA = [
  row('dewbell', 'Dewbell', r, 0, 'Sunlight and fog', 'Bells tilt shut to trap dew', 'meadow hollow marsh orchard stump observatory', 'Rings once at dawn. Researchers disagree on the note, because it is different for each of them.'),
  row('pufftuft', 'Pufftuft', r, 0, 'Sunlight', 'Seeds drift on static charge', 'meadow dunes orchard shoals arches bones', 'A cloud on a stick. Blow on it and it leans away, offended, then follows you home.'),
  row('candlereed', 'Candlereed', r, 0, 'Dissolved minerals', 'Glowing tip lures pollinators at night', 'tidepools marsh hollow grove reef', 'Burns for a year without heat. Whole marshes go out at once when it rains upward.'),
  row('saucercap', 'Saucercap', r, 0, 'Dead wood', 'Flat cap collects falling food', 'hollow grove stump marsh orchard', 'Wide enough to sit on. It will let you, and it will remember.'),
  row('coilfern', 'Coilfern', r, 0, 'Sunlight', 'Uncoils to reach light, recoils from cold', 'frost hollow meadow shoals stump', 'Spends its whole life unrolling. The oldest known one is still only halfway done.'),
  row('bubblewort', 'Bubblewort', r, 0, 'Gas seeping from soil', 'Gas bladders keep it upright in floods', 'tidepools marsh cinder grove reef', 'Each bubble holds a breath of the air from the day it grew. Popping one smells like last week.'),
  row('thistlestar', 'Thistlestar', r, 0, 'Sunlight', 'Spines radiate extra heat away', 'dunes cinder arches bones choir hexstone', 'Spiky in every direction, including two that have not been named.'),
  row('paddlecactus', 'Paddle Cactus', r, 0, 'Sunlight', 'Stores water in thick pads', 'dunes arches bones cinder', 'Would look at home in Arizona if it did not wave back.'),
  row('moonclover', 'Moonclover', r, 0, 'Moonlight', 'Leaves turn silver side up at night', 'meadow orchard observatory frost court hexstone', 'Three leaves is common. Four is lucky. Five means you should leave the area.'),
  row('embergrass', 'Embergrass', r, 0, 'Ground heat', 'Fireproof, spreads by burning', 'cinder dunes choir hexstone bones', 'Smoulders for decades. Cinder Shelf creatures use it the way we use a radiator.'),
  row('homesickdaisy', 'Homesick Daisy', r, 0, 'Sunlight', 'Always faces the nearest yellow star', 'meadow orchard observatory frost unfinished', 'Genetically identical to an Earth daisy. No one has explained this. It faces Earth.'),
  row('tidefan', 'Tidefan', r, 0, 'Filters air for spores', 'Fan folds flat in high wind', 'tidepools reef shoals frost hexstone geode', 'Opens and closes with a tide that belongs to a moon this planet no longer has.'),

  row('snaplid', 'Snaplid', u, 1, 'Eats Fauna', 'Trigger hairs close the trap in 0.1 s', 'marsh hollow meadow grove reef', 'Two hinged leaves, many teeth, no patience. Cannot tell a researcher from a fly.', { hp: 45, dmg: 9, reach: 1.6 }),
  row('lanternpod', 'Lanternpod', u, 0, 'Sunlight, stored by day', 'Bioluminescent pods attract seed carriers', 'grove hollow stump marsh orchard', 'Hangs its lights lower when someone is lost. Raises them again when they are found.'),
  row('eyestalklily', 'Eyestalk Lily', u, 0, 'Sunlight', 'Light-sensing bloom tracks movement', 'observatory marsh court tidepools choir', 'It is not an eye. It blinks because the petals dry out. It is not an eye.'),
  row('frillcap', 'Frillcap', u, 0, 'Dead matter', 'Stacked gills release spores in stages', 'grove hollow stump bones geode', 'Grows one tier for each creature that has slept beneath it.'),
  row('corkscrewpalm', 'Corkscrew Palm', u, 0, 'Sunlight', 'Spiral trunk stores spring tension against storms', 'dunes tidepools arches shoals reef', 'In heavy wind it winds itself tighter. In very heavy wind, stand back.'),
  row('jellyroot', 'Jellyroot', u, 0, 'Electric fields in soil', 'Transparent dome focuses light on roots', 'tidepools marsh shoals frost reef', 'Half plant, half jellyfish, all wobble. Hums when a storm is one day out.'),
  row('whipthorn', 'Whipthorn', u, 1, 'Eats Fauna', 'Muscle-like stem strikes at vibration', 'arches bones dunes cinder hollow', 'Stands perfectly still and pretends to be dead. It is a very good actor, and very bad company.', { hp: 60, dmg: 11, reach: 2.3 }),
  row('glasstulip', 'Glass Tulip', u, 0, 'Sunlight', 'Silica petals split light into useful colours', 'choir marsh hexstone frost meadow', 'Rings like crystal when tapped. Rings before being tapped, if you were about to.'),
  row('hexbloom', 'Hexbloom', u, 0, 'Minerals', 'Six-sided cells grow in perfect lattice', 'hexstone choir court geode orchard', 'Bees would weep. Every cell is exactly the same size on every planet it has been found on.'),

  row('choirpitcher', 'Choir Pitcher', i, 0, 'Rainwater', 'Hollow throats amplify wind into song', 'marsh grove choir stump shoals', 'A cluster of singing jugs. The smallest one is always slightly flat, and always loudest.'),
  row('sporecannon', 'Spore Cannon', i, 1, 'Eats Fauna', 'Pressurised bulb fires hardened spores', 'grove cinder arches geode bones', 'Reproduces at 200 kilometres an hour. Aims.', { hp: 80, dmg: 12, reach: 9, ranged: true }),
  row('prismagave', 'Prism Agave', i, 0, 'Sunlight', 'Crystal leaves store light for the dark season', 'choir geode dunes frost hexstone', 'Blooms once every thousand years, for one second, straight up.'),
  row('heartfruit', 'Heartfruit Tree', i, 0, 'Sunlight and warmth', 'Fruit pulse to stay warm', 'orchard hollow stump meadow', 'The fruit beat in time. Stand close for a while and yours will match.'),
  row('ribbonkelp', 'Ribbon Kelp', i, 0, 'Filters the air', 'Gas-filled ribbons float without water', 'reef shoals tidepools marsh', 'Sways in a current nobody else can feel. It leans hard before earthquakes.'),
  row('mirrorlotus', 'Mirror Lotus', i, 0, 'Reflected starlight', 'Mirror petals confuse grazers', 'tidepools marsh observatory court frost', 'Shows your reflection a few seconds late. Usually it is doing the same thing.'),
  row('gravitygourd', 'Gravity Gourd', i, 0, 'Local gravity', 'Grows its fruit upward on tethers', 'shoals court arches bones', 'The fruit fall up. The stalks are there to stop them leaving.'),

  row('grinningmaw', 'Grinning Maw', st, 1, 'Eats Fauna', 'Heat-sensing tongue, regrowing teeth', 'grove marsh bones hollow geode', 'The smile is structural. The breath is not. Do not lean in to hear what it is saying.', { hp: 140, dmg: 20, reach: 2.4 }),
  row('orbitbloom', 'Orbitbloom', st, 0, 'Sunlight', 'Detached petals held in a magnetic field', 'court shoals observatory choir', 'Its petals never touch it. They circle, year after year, like it was worth it.'),
  row('stormbulb', 'Stormbulb', st, 0, 'Lightning', 'Copper-rich leaves call down strikes', 'cinder arches geode reef hexstone', 'Stores one lightning bolt per bulb. Gardeners are strongly advised to become something else.'),
  row('helixtree', 'Twin-Helix Tree', st, 0, 'Sunlight', 'Two trunks share one root and one mind', 'stump orchard frost meadow', 'Two trees that grew around each other. Cut one and both forget how to be a tree.'),
  row('medusarose', 'Medusa Rose', st, 1, 'Eats Fauna', 'Snake-like stems strike independently', 'reef observatory bones court', 'Beautiful from ten metres. Each stem has its own opinion about you at two.', { hp: 130, dmg: 18, reach: 2.2 }),

  row('starwillow', 'Starfall Willow', sy, 0, 'Cosmic dust', 'Branches comb falling dust from the sky', 'stump observatory frost meadow shoals', 'Every light on it is a real star, moved very carefully. One goes out each time someone lies nearby.'),
  row('clockdahlia', 'Clockwork Dahlia', sy, 0, 'Time', 'Petals turn in opposing rings', 'observatory court hexstone unfinished orchard', 'Keeps perfect time for a planet that has not formed yet. It is currently running down.'),
  row('leviathanorchid', 'Leviathan Orchid', sy, 0, 'Deep groundwater', 'One root runs to the planet core', 'reef marsh geode grove', 'Blooms are as large as boats. If the root is ever cut, the planet has asked to be told first.'),

  row('rememberer', 'The Flower That Remembers', an, 0, 'Memories', 'Exists slightly before it is seen', 'unfinished meadow court stump', 'You have already scanned this. You were so happy about it. You are about to be again.'),
  row('singularity', 'Singularity Blossom', an, 1, 'Eats Fauna, Flora, light', 'Event horizon in place of a stamen', 'unfinished geode choir shoals', 'A flower with a hole in it. The hole is older than the flower, and hungrier.', { hp: 260, dmg: 26, reach: 3.2 }),

  // ---- only found in caves
  row('palecap', 'Palecap', r, 0, 'Dead matter', 'Clear flesh, since nothing here can see it', 'dripstone glowgrotto undercroft sunlesslake basement', 'Grew up without light and never saw the point of colour. Blushes slightly when scanned.'),
  row('dripcup', 'Dripcup', r, 0, 'Dissolved minerals', 'Stone petals catch every falling drop', 'dripstone sunlesslake cathedral magmavein', 'Half flower, half plumbing. The drip you can hear is always from the next one along.'),
  row('lampmoss', 'Lampmoss', r, 0, 'Chemicals in bare rock', 'Glowing beads draw in grazers that spread it', 'dripstone glowgrotto undercroft enginedeep basement', 'The first miners followed it in. It has been trying to lead somebody out ever since.'),
  row('rootveil', 'Rootveil', r, 0, 'Whatever falls down the cracks', 'Hangs from its own arch to reach both floor and roof', 'undercroft dripstone glowgrotto enginedeep', 'The underside of a forest that is not there. Tug a root and something far above says ow.'),
  row('stalagbite', 'Stalagbite', u, 1, 'Eats Fauna', 'Looks exactly like a stalagmite until it opens', 'dripstone sunlesslake cathedral undercroft', 'Count the stalagmites on the way in. Count them again on the way out. Compare.', { hp: 70, dmg: 12, reach: 2.1 }),
  row('ghostorchid', 'Ghost Orchid', u, 0, 'Lives on its neighbours', 'No leaves, so nothing knows it is a plant', 'glowgrotto undercroft sunlesslake basement', 'Floats at the edge of the lamp. It is attached to something. You will not find out what.'),
  row('orecoral', 'Orecoral', i, 0, 'Metal in the groundwater', 'Plates its own branches in copper and gold', 'enginedeep magmavein cathedral dripstone', 'Worth a fortune, and knows it. Grows locks.'),
  row('magmabulb', 'Magma Bulb', i, 0, 'Heat', 'Basalt husk keeps the molten core from setting', 'magmavein enginedeep', 'Do not water it. Someone will ask. The answer is steam.'),
  row('abyssanemone', 'Abyss Anemone', st, 1, 'Eats Fauna', 'Blind, and tastes the air instead', 'sunlesslake glowgrotto magmavein cathedral', 'Waves hello with sixteen arms. One of them is a mouth, and it is not the one you were watching.', { hp: 150, dmg: 20, reach: 2.6 }),
  row('heartdeep', 'Heart of the Deep', sy, 0, 'The turning of the planet', 'Beats once for each day on the surface', 'cathedral magmavein enginedeep basement', 'The oldest living thing on any world it is found on. Every flower above grew from something it dreamed.'),
];

export const FAUNA = [
  row('mosshopper', 'Mosshopper', r, 0, 'Eats Flora', 'Moss coat hides it from above', 'meadow hollow marsh stump orchard', 'A frog-shaped lawn. Waters itself by sitting in puddles and thinking hard.', { hp: 25, spd: 2.2, hop: 1 }),
  row('pebbleback', 'Pebbleback', r, 0, 'Eats Flora', 'Stone shell shrugs off falling rock', 'tidepools dunes hexstone arches frost', 'Moves at the speed of a decision. Entire hills have turned out to be groups of them.', { hp: 60, spd: .7 }),
  row('dunescuttler', 'Dunescuttler', r, 0, 'Eats Flora and scraps', 'Wide feet stay on top of sand', 'dunes tidepools bones reef cinder', 'Only walks sideways. Has never seen where it is going and has never once been lost.', { hp: 35, spd: 2.4 }),
  row('fluffnub', 'Fluffnub', r, 0, 'Eats Flora', 'Dense down traps heat', 'frost meadow orchard shoals observatory', 'Ninety percent fluff. The remaining ten percent is concern.', { hp: 20, spd: 1.9 }),
  row('airminnow', 'Air Minnow', r, 0, 'Eats drifting spores', 'Buoyant swim bladder works in air', 'reef shoals tidepools marsh choir', 'Swims through air as if nobody told it. Please do not tell it.', { hp: 15, spd: 2.6, hover: 1.3 }),
  row('lampmoth', 'Lampmoth', r, 0, 'Eats Flora nectar', 'Glowing abdomen signals mates', 'grove hollow orchard choir stump', 'Carries its own light so that it never has to go looking for one. It has seen what happens.', { hp: 15, spd: 2.0, hover: 1.5 }),
  row('grazeling', 'Grazeling', r, 0, 'Eats Flora', 'Six legs for steady footing on slopes', 'meadow arches orchard frost stump', 'Gentle, six-legged, and always chewing. Herds arrange themselves by height for no known reason.', { hp: 50, spd: 2.3 }),
  row('snoutlet', 'Snoutlet', r, 0, 'Eats small Fauna', 'Long snout reaches into burrows', 'hollow dunes cinder bones meadow', 'Can smell a beetle through a metre of rock, and a researcher snack through three pockets.', { hp: 40, spd: 1.6 }),
  row('tumblebug', 'Tumblebug', r, 0, 'Eats Flora', 'Armoured wing cases', 'cinder arches hexstone hollow bones', 'Polishes its shell on passing rocks. The shiniest one is in charge until it rains.', { hp: 30, spd: 1.7 }),
  row('gloopsnail', 'Gloop Snail', r, 0, 'Eats Flora', 'Acid-proof slime foot', 'marsh grove tidepools hollow geode', 'Its shell is one size too big. It is saving up.', { hp: 35, spd: .5 }),
  row('skitterling', 'Skitterling', r, 1, 'Eats Fauna', 'Hunts by vibration, eight fast legs', 'cinder grove geode dunes marsh', 'Small, fast, and certain it could win. Statistically it is wrong.', { hp: 20, spd: 3.4, dmg: 6 }),
  row('longear', 'Longear', r, 0, 'Eats Flora', 'Huge ears shed heat and hear footsteps', 'meadow orchard frost observatory', 'Nearly a rabbit. The ears hear you coming. The tail hears you leaving.', { hp: 20, spd: 3.6, hop: 1 }),

  row('thornboar', 'Thornboar', u, 1, 'Eats Flora and Fauna', 'Bony spines along the back', 'hollow arches orchard bones meadow', 'Charges first. Considers second. Has never needed a third step.', { hp: 90, spd: 3.6, dmg: 14 }),
  row('glidemanta', 'Glidemanta', u, 0, 'Eats airborne spores', 'Flat body rides thermals for weeks', 'reef shoals dunes arches choir', 'Lands once in its life, to say goodbye to the ground.', { hp: 40, spd: 3.0, hover: 2.8 }),
  row('stiltwalker', 'Stiltwalker', u, 0, 'Eats Flora canopy', 'Long legs keep it above marsh gas', 'marsh tidepools shoals frost', 'All leg, small face, lofty manner. Will step over you without breaking eye contact.', { hp: 60, spd: 1.8 }),
  row('jellydrift', 'Jellydrift', u, 0, 'Eats tiny Fauna', 'Hydrogen bell for lift', 'reef tidepools shoals grove choir', 'Pulses along at head height. The glow is a greeting, or a menu.', { hp: 30, spd: .9, hover: 1.8 }),
  row('sandmaw', 'Sandmaw Worm', u, 1, 'Eats Fauna', 'Swims through sand, ring of grinding teeth', 'dunes bones cinder geode', 'Mostly mouth. The rest is a delivery system for the mouth.', { hp: 100, spd: 2.6, dmg: 15 }),
  row('frilldasher', 'Frill Dasher', u, 0, 'Eats small Fauna', 'Neck frill flares to look larger', 'arches dunes cinder reef orchard', 'Runs on two legs when startled. Is always startled.', { hp: 40, spd: 4.2 }),
  row('shellmet', 'Shellmet Crab', u, 0, 'Eats scraps', 'Wears whatever armour it can find', 'tidepools reef observatory hexstone', 'Lives in a borrowed shell. The owner would like it back.', { hp: 80, spd: 1.2 }),
  row('hootwing', 'Hootwing', u, 0, 'Eats small Fauna', 'Silent feathers, four eyes', 'hollow observatory orchard stump frost', 'Two eyes for where you are and two for where you will be.', { hp: 35, spd: 2.8, hover: 2.4 }),
  row('centiloop', 'Centiloop', u, 0, 'Eats dead matter', 'Segments can walk without each other', 'grove stump hollow geode hexstone', 'Each segment has a name. They vote on turns.', { hp: 55, spd: 1.9 }),

  row('razorprowler', 'Razorfang Prowler', i, 1, 'Eats Fauna', 'Night vision, retractable claws', 'hollow frost arches choir observatory', 'You will hear it exactly once, and only because it wanted you to.', { hp: 130, spd: 4.6, dmg: 18 }),
  row('crystalstag', 'Crystalhorn Stag', i, 0, 'Eats Flora', 'Antlers grow from absorbed minerals', 'choir frost geode meadow stump', 'Its antlers hold every colour it has walked through. It is particular about where it walks.', { hp: 90, spd: 3.4 }),
  row('cindermander', 'Cinder Salamander', i, 0, 'Eats minerals', 'Blood hot enough to melt tin', 'cinder dunes geode arches', 'Sleeps in lava, bathes in embers, and complains about the cold in both.', { hp: 80, spd: 2.0 }),
  row('mimicrock', 'Mimic Rock', i, 1, 'Eats Fauna', 'Perfect camouflage as a boulder', 'hexstone bones arches tidepools frost', 'It has been a rock for nine hundred years, waiting for you personally.', { hp: 170, spd: 2.2, dmg: 18, ambush: 1 }),
  row('triclops', 'Triclops Ape', i, 0, 'Eats Flora', 'Huge arms, three-eyed depth sight', 'hollow orchard stump grove', 'Walks on its knuckles and respects anyone else who does. That means you.', { hp: 150, spd: 2.4 }),
  row('bloatpuffer', 'Bloatpuffer', i, 0, 'Eats airborne Flora', 'Inflates with warm gas to climb', 'reef shoals tidepools marsh', 'A worried balloon with fins. Compliments make it rise.', { hp: 45, spd: 1.2, hover: 1.7 }),
  row('gardentortoise', 'Garden Tortoise', i, 0, 'Eats Flora it grows itself', 'Shell carries a living garden', 'stump meadow marsh orchard', 'Farms its own back. Harvest festival is once a century and everyone is invited.', { hp: 220, spd: .6 }),

  row('voidstalker', 'Voidstalker', st, 1, 'Eats Fauna', 'Absorbs nearly all light', 'bones court geode observatory grove', 'Tall, thin, and always at the edge of the lamp. If you see its eyes, it has allowed it.', { hp: 180, spd: 4.0, dmg: 24 }),
  row('emberwing', 'Emberwing', st, 0, 'Eats sparks', 'Feathers regrow from their own ash', 'cinder arches choir stump', 'Has died eleven times today and is in a wonderful mood.', { hp: 70, spd: 3.6, hover: 2.6 }),
  row('hydraslug', 'Hydra Slug', st, 1, 'Eats Fauna and Flora', 'Three heads, one regrows the others', 'marsh reef grove geode', 'The left head is hungry. The right head is hungry. The middle head is a vegetarian, and outvoted.', { hp: 210, spd: 1.8, dmg: 20 }),
  row('prismmantis', 'Prism Mantis', st, 1, 'Eats Fauna', 'Refractive shell bends light around it', 'choir geode shoals hexstone', 'Folds its blades as if praying. It is counting.', { hp: 150, spd: 3.8, dmg: 23 }),
  row('cloudwhale', 'Cloudwhale Calf', st, 0, 'Eats fog', 'Stores helium in its throat pouch', 'shoals reef frost observatory', 'A baby. The mother is that weather system over there.', { hp: 200, spd: 1.3, hover: 4.2 }),

  row('starserpent', 'Star Serpent', sy, 0, 'Eats starlight', 'Body follows magnetic field lines', 'court shoals choir stump', 'Old charts show it as a constellation. It came down to see who was drawing.', { hp: 260, spd: 3.0, hover: 2.6 }),
  row('mothqueen', 'Celestial Moth Queen', sy, 0, 'Eats Flora nectar', 'Wing patterns match local stars', 'grove stump observatory orchard', 'The night sky is a copy of her wings, and not a careful one.', { hp: 180, spd: 1.8, hover: 2.8 }),
  row('titanstrider', 'Titan Strider', sy, 1, 'Eats Flora and Fauna', 'Hollow bones, armoured crown', 'bones arches court cinder', 'Four legs, no hurry. It does not chase. It arrives.', { hp: 420, spd: 2.6, dmg: 34 }),

  row('echocat', 'Echo of a Cat', an, 0, 'Eats nothing, begs anyway', 'Is in several places at once', 'unfinished orchard meadow court', 'By every test, an ordinary house cat. There is no ship logged. It would like to be let in. Now out.', { hp: 90, spd: 2.6 }),
  row('observer', 'The Observer', an, 1, 'Eats attention', 'Cannot be approached unseen', 'unfinished observatory court shoals', 'It was scanning you first. Check your storage. There may be an entry with your name on it.', { hp: 360, spd: 2.0, dmg: 30, hover: 2.2, ranged: 7 }),

  // ---- only found in caves
  row('blindnewt', 'Blind Newt', r, 0, 'Eats tiny Fauna', 'Feathery gills feel every ripple', 'dripstone sunlesslake glowgrotto basement', 'No eyes, permanent smile. Has correctly concluded that it is not missing much.', { hp: 25, spd: 1.4 }),
  row('glowgrub', 'Glowgrub', r, 0, 'Eats Flora', 'Lights up when touched to startle hunters', 'glowgrotto undercroft dripstone enginedeep', 'Will be something else one day. Has not been told what, and is nervous about it.', { hp: 20, spd: .8 }),
  row('drapebat', 'Drapebat', r, 0, 'Eats airborne Fauna', 'Hears the shape of a room', 'dripstone glowgrotto cathedral basement enginedeep', 'Wears its wings like a borrowed coat. Can hear you thinking about ducking.', { hp: 20, spd: 2.6, hover: 2.3 }),
  row('stonelouse', 'Stonelouse', r, 0, 'Eats dead matter', 'Rolls into a ball no jaw can open', 'dripstone magmavein undercroft enginedeep basement', 'Forty centimetres of armour around one single, ordinary worry.', { hp: 45, spd: 1.1 }),
  row('lurespider', 'Lure Spider', u, 1, 'Eats Fauna', 'Dangles a light to bring prey to it', 'glowgrotto dripstone sunlesslake undercroft', 'You saw a small friendly lamp and walked towards it. It is very grateful that you did.', { hp: 75, spd: 3.2, dmg: 13 }),
  row('starnose', 'Starnose Digger', u, 0, 'Eats small Fauna', 'Star-shaped nose reads the soil by touch', 'undercroft dripstone enginedeep magmavein', 'Shakes hands with its face. It is considered rude to refuse.', { hp: 60, spd: 1.7 }),
  row('geodecrab', 'Geode Crab', i, 0, 'Eats minerals', 'Cracked-open geode for a shell', 'cathedral dripstone magmavein sunlesslake', 'Plain as gravel from the front. Turns round only for people it trusts.', { hp: 110, spd: 1.0 }),
  row('echohound', 'Echo Hound', i, 1, 'Eats Fauna', 'Eyeless. Hunts by the sound that comes back', 'cathedral dripstone enginedeep basement undercroft', 'Barks once, then listens. If you hear the second bark, it has finished measuring you.', { hp: 135, spd: 4.4, dmg: 18 }),
  row('deepwyrm', 'Deepwyrm', st, 1, 'Eats Fauna and stone', 'Drill-plated head bores through crust', 'magmavein enginedeep sunlesslake cathedral', 'These tunnels were not made by water.', { hp: 230, spd: 2.8, dmg: 24 }),
  row('lanternkeeper', 'The Lantern Keeper', sy, 0, 'Eats the dark', 'Weighs less than its own light', 'basement cathedral glowgrotto sunlesslake', 'Walks the caves on every world at once, relighting what went out. It nodded at you. Nobody has explained that.', { hp: 240, spd: 1.4, hover: 1.1 }),
];
import { AREAS, CAVES } from './areas.js';
import { RARITIES } from './config.js';
export const RAR = Object.fromEntries(RARITIES.map((x, n) => [x.id, { ...x, rank: n }]));
export const SPECIES = {};
for (const f of FLORA) { f.kind = 'flora'; SPECIES[f.id] = f; }
for (const f of FAUNA) { f.kind = 'fauna'; SPECIES[f.id] = f; }
for (const a of [...AREAS, ...CAVES]) { a.kind = 'area'; SPECIES[a.id] = a; }

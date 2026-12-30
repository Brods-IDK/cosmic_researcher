// Every balance number in the game lives here.
export const RARITIES = [
  { id: 'regular',   name: 'Regular',         aka: 'Common',    color: '#c9d3e6', coins: 10,  weight: 50, scan: 1.4 },
  { id: 'unusual',   name: 'Unusual',         aka: 'Uncommon',  color: '#5fe08a', coins: 35,  weight: 26, scan: 2.0 },
  { id: 'irregular', name: 'Irregular',       aka: 'Rare',      color: '#4db4ff', coins: 60,  weight: 13, scan: 2.8 },
  { id: 'strange',   name: 'Strange',         aka: 'Epic',      color: '#b67bff', coins: 100, weight: 7,  scan: 3.8 },
  { id: 'system',    name: '1 in a System',   aka: 'Legendary', color: '#ffb52e', coins: 175, weight: 3,  scan: 5.0 },
  { id: 'anomaly',   name: 'Cosmic Anomaly',  aka: 'Mythic',    color: '#ff4f9a', coins: 325, weight: 1,  scan: 6.5 },
];

export const TIMES = {
  liftoff: 15,        // seconds a queue ship waits before it launches
  vote: 30,           // seconds to choose a planet
  travel: 9,          // warp
  survey: 300,        // five minutes on the surface
  earlyLeave: 60,     // leaving early unlocks after one minute
  warning: 270,       // 4:30 - everyone outside is warned
  cards: 20,          // choosing a card
  depart: 5,          // doors closed, engines on
};
export const SHIP_CAPACITY = 8;
export const ROOM_CAPACITY = 24;

export const POWERS = {
  water: { name: 'Water', cost: 0,   use: 7.5, recharge: 10,  color: '#4cc9ff', desc: 'Revives withered plants so they can be researched.' },
  fire:  { name: 'Fire',  cost: 250, use: 5,   recharge: 8.5, color: '#ff7a2e', desc: 'Burns away wood that blocks caves and paths.' },
  regen: { name: 'Regeneration', cost: 500, needs: 'fire', uses: 2, color: '#7dff9b', desc: 'Brings the dead back: creatures, and fallen researchers.' },
};
export const POWER_ORDER = ['water', 'fire', 'regen'];
export const POWER_SELECT_HOLD = 1.75;

// One weapon of each slot can be worn. Primary hangs on the left of the waist, Other in the middle, Secondary on the right.
export const SLOTS = [
  { id: 'primary',   name: 'Primary',   key: 1, side: 'left side',  empty: 'No primary weapon. Guns are sold in the Weapons room.' },
  { id: 'secondary', name: 'Secondary', key: 2, side: 'right side', empty: 'No secondary weapon. Blades and bats are sold in the Weapons room.' },
  { id: 'other',     name: 'Other',     key: 3, side: 'middle',     empty: 'Nothing here yet. Bandages and medkits are sold in the Weapons room.' },
];
export const WEAPONS = {
  pistol:   { slot: 'primary', name: 'Small Pistol', cost: 350, dmg: 33,   ammo: 3,  reload: 4.75, rate: .28, range: 40 },
  revolver: { slot: 'primary', name: 'Revolver',     cost: 425, dmg: 25,   ammo: 6,  reload: 5.5,  rate: .34, range: 48 },
  rifle:    { slot: 'primary', name: 'Cosmic Rifle', cost: 750, dmg: 47.5, ammo: 12, reload: 12.5, rate: .17, range: 70, auto: true },
  smg:      { slot: 'primary', name: 'Rapid Fire SMG', cost: 950, dmg: 3.5, ammo: 28, reload: 5.75, rate: .07, range: 34, auto: true },
  knife:    { slot: 'secondary', name: 'Knife',    cost: 100, dmg: 10, melee: true, reach: .24 },
  sword:    { slot: 'secondary', name: 'Sword',    cost: 225, dmg: 25, melee: true, reach: .52 },
  bat:      { slot: 'secondary', name: 'Stun Bat', cost: 375, dmg: 5,  melee: true, reach: .46, stun: 3.5, cooldown: 5 },
  bandage:  { slot: 'other', name: 'Bandage', cost: 500,  heal: 25,  uses: 3, hold: 1 },
  medkit:   { slot: 'other', name: 'Medkit',  cost: 1250, heal: 100, uses: 1, hold: 1 },
};
export const WEAPON_ORDER = Object.keys(WEAPONS);
export const HEAL_REACH = 3; // metres to a teammate

// value(level) gives the stat, cost(level) the price of the NEXT level.
const cost = (a, g) => l => Math.round(a * Math.pow(g, l) / 5) * 5;
export const UPGRADES = {
  speed:   { name: 'Movement Speed',   max: 8, cost: cost(60, 1.5),  value: l => 1 + l * 0.06,  show: v => `${Math.round(v * 100)}%` },
  health:  { name: 'Health',           max: 8, cost: cost(60, 1.5),  value: l => 100 + l * 20,  show: v => `${v} HP` },
  range:   { name: 'Scan Range',       max: 8, cost: cost(50, 1.5),  value: l => 6 + l * 2,     show: v => `${v} m` },
  storage: { name: 'Research Storage', max: 10, cost: cost(50, 1.42), value: l => 6 + l * 2,    show: v => `${v} slots` },
  water:   { name: 'Water Recharge',   max: 6, cost: cost(70, 1.5),  value: l => 10 * Math.pow(0.87, l),  show: v => `${v.toFixed(1)} s`, power: 'water' },
  fire:    { name: 'Fire Recharge',    max: 6, cost: cost(90, 1.5),  value: l => 8.5 * Math.pow(0.87, l), show: v => `${v.toFixed(1)} s`, power: 'fire' },
  regen:   { name: 'Regeneration Uses', max: 5, cost: cost(150, 1.6), value: l => 2 + l,        show: v => `${v} / planet`, power: 'regen' },
};
export const UPGRADE_ORDER = ['speed', 'health', 'range', 'storage', 'water', 'fire', 'regen'];

export const CARD_RARITIES = {
  common:    { name: 'Common',    color: '#c9d3e6', weight: 55 },
  rare:      { name: 'Rare',      color: '#4db4ff', weight: 28 },
  epic:      { name: 'Epic',      color: '#b67bff', weight: 13 },
  legendary: { name: 'Legendary', color: '#ffb52e', weight: 4 },
};
// Cards last until the run ends. `mod` values are added together across the cards held.
export const CARDS = [
  { id: 'stride',   r: 'common', name: 'Solar Stride',      text: '+8% movement speed',             mod: { speed: .08 } },
  { id: 'pocket',   r: 'common', name: 'Pocket Dimension',  text: '+2 research space',              mod: { storage: 2 } },
  { id: 'lens',     r: 'common', name: 'Polished Lens',     text: '+2 m scan range',                mod: { range: 2 } },
  { id: 'skin',     r: 'common', name: 'Thicker Membrane',  text: '+20 health',                     mod: { health: 20 } },
  { id: 'steady',   r: 'common', name: 'Steady Hands',      text: 'Scans finish 10% faster',        mod: { scan: .10 } },
  { id: 'dew',      r: 'common', name: 'Morning Dew',       text: 'Powers last 15% longer',         mod: { use: .15 } },
  { id: 'comet',    r: 'rare',   name: 'Comet Legs (No Legs)', text: '+15% movement speed',         mod: { speed: .15 } },
  { id: 'archive',  r: 'rare',   name: 'Travelling Archive', text: '+4 research space',             mod: { storage: 4 } },
  { id: 'grant',    r: 'rare',   name: 'Research Grant',    text: '+15% Cosmic Coins',              mod: { coins: .15 } },
  { id: 'coil',     r: 'rare',   name: 'Quick Coil',        text: 'Powers recharge 20% faster',     mod: { recharge: .20 } },
  { id: 'edge',     r: 'rare',   name: 'Honed Edge',        text: '+25% weapon damage',             mod: { dmg: .25 } },
  { id: 'loader',   r: 'rare',   name: 'Auto-Loader',       text: 'Weapons reload 30% faster',      mod: { reload: .30 } },
  { id: 'aegis',    r: 'epic',   name: 'Aurora Aegis',      text: 'Take 25% less damage',           mod: { armor: .25 } },
  { id: 'library',  r: 'epic',   name: 'Library of Dust',   text: '+7 research space',              mod: { storage: 7 } },
  { id: 'second',   r: 'epic',   name: 'Second Wind',       text: '+1 Regeneration use',            mod: { regen: 1 } },
  { id: 'fastscan', r: 'epic',   name: 'Photographic Mind', text: 'Scans finish 30% faster',        mod: { scan: .30 } },
  { id: 'moonwalk', r: 'epic',   name: 'Moonwalker',        text: 'Fall 30% slower, leap further',  mod: { float: .30 } },
  { id: 'patron',   r: 'legendary', name: 'Galactic Patron', text: '+50% Cosmic Coins',             mod: { coins: .5 } },
  { id: 'nova',     r: 'legendary', name: 'Heart of a Nova', text: '+80 health and 15% less damage', mod: { health: 80, armor: .15 } },
  { id: 'warp',     r: 'legendary', name: 'Warpstep',       text: '+30% speed and +5 m scan range', mod: { speed: .30, range: 5 } },
];

export const COSMETICS = [
  { id: 'none_head', slot: 'head', name: 'Nothing',          cost: 0 },
  { id: 'halo',      slot: 'head', name: 'Quiet Halo',       cost: 60 },
  { id: 'antennae',  slot: 'head', name: 'Antennae',         cost: 40 },
  { id: 'tophat',    slot: 'head', name: 'Professor Hat',    cost: 120 },
  { id: 'crown',     slot: 'head', name: 'Stellar Crown',    cost: 400 },
  { id: 'horns',     slot: 'head', name: 'Meteor Horns',     cost: 150 },
  { id: 'helmet',    slot: 'head', name: 'Bubble Helmet',    cost: 220 },
  { id: 'none_face', slot: 'face', name: 'Nothing',          cost: 0 },
  { id: 'glasses',   slot: 'face', name: 'Reading Glasses',  cost: 50 },
  { id: 'visor',     slot: 'face', name: 'Survey Visor',     cost: 160 },
  { id: 'monocle',   slot: 'face', name: 'Monocle',          cost: 90 },
  { id: 'none_body', slot: 'body', name: 'Nothing',          cost: 0 },
  { id: 'rings',     slot: 'body', name: 'Saturn Rings',     cost: 200 },
  { id: 'bowtie',    slot: 'body', name: 'Bow Tie',          cost: 45 },
  { id: 'moons',     slot: 'body', name: 'Pocket Moons',     cost: 260 },
  { id: 'satchel',   slot: 'body', name: 'Field Pack',       cost: 110 },
];
export const COSMETIC_SLOTS = ['head', 'face', 'body'];

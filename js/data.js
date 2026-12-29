/* Every number and card in the game. Change balance here. */
export const DICE = [2, 4, 6, 8, 10, 12, 20];
/** Index is the level. die points into DICE. */
export const LEVELS = [null,
  { die: 1, max: 8, hp: 30, dmg: 5 },
  { die: 2, max: 12, hp: 36, dmg: 6 },
  { die: 3, max: 16, hp: 42, dmg: 8 },
  { die: 4, max: 20, hp: 48, dmg: 10 },
  { die: 5, max: 24, hp: 54, dmg: 12 }];
export const FIGHTS_PER_LEVEL = 4, START_DECK = 15, CARDS_PER_LEVEL = 3, BAG_CARDS = 2;
export const levelFor = (cards) => Math.max(1, Math.min(5, 1 + Math.floor((cards - START_DECK) / CARDS_PER_LEVEL)));

export const MAIN = ['f1', 'f2', 'f3', 'r1', 'r2', 'r3', 'max', 'small', 'undo', 'add', 'hit', 'big'];
export const HEROES = {
  bear: { name: 'BarBearian', short: 'Beginner', price: 0, hp: 6, armor: 1, claw: 3, refill: 2, awe: 0, unique: ['swipe', 'hide', 'maul'], loot: ['honey', 'hug', 'shrunk'], gear: ['arms', 'coat'],
    about: 'Lots of Health and thick fur. Deals 2 more damage below half Health.',
    names: { f1: 'Bear Down', f2: 'Beary Focused', f3: 'Grin and Bear It', r1: 'Barely There', r2: 'Paws for Breath', r3: 'Hibernate', max: 'Room to Roar', small: 'Cub Steps', undo: 'Bear With Me', add: 'Fear the Bear', hit: 'Bear Knuckle', big: 'Unbearable' } },
  lizard: { name: 'Lizard Wizard', short: 'Hard', price: 1500, hp: -6, armor: 0, claw: 2, refill: 1, awe: 5, unique: ['breath', 'mail', 'tail'], loot: ['lounge', 'swap'], gear: ['staff', 'skin'],
    about: 'Fragile, but full of magic. Regains 1 Awe each time he wins a round.',
    names: { f1: 'Scale Up', f2: 'Tip the Scales', f3: 'Full Scale', r1: 'Shed a Scale', r2: 'Scale Back', r3: 'Cold-Blooded', max: 'Thick Scales', small: 'Small Scale', undo: 'Drop the Tail', add: 'Tongue Lash', hit: 'Tail Slap', big: 'Hissy Hex' } }
};
/** Silhouettes only, until they are made. */
export const COMING = ['squirrel', 'moose'];

/* cost is [Claw, Awe, either]. text gets the player's level. weight is how often it turns up as loot. */
const c = (name, cost, text, more = {}) => ({ name, cost, text: typeof text === 'string' ? () => text : text, weight: 2, ...more });
export const CARDS = {
  f1: c('', [0, 0, 0], 'Add 1 to your power', { weight: 0 }),
  f2: c('', [1, 0, 0], 'Add 2 to your power', { weight: 3 }),
  f3: c('', [2, 0, 0], 'Add 3 to your power'),
  r1: c('', [0, 0, 0], 'Remove 1 from your power', { weight: 0 }),
  r2: c('', [1, 0, 0], 'Remove 2 from your power'),
  r3: c('', [2, 0, 0], 'Remove 3 from your power', { weight: 0 }),
  max: c('', [1, 0, 0], 'Your max goes up by 1 this round', { weight: 3 }),
  small: c('', [1, 0, 0], 'Your die is 1 size smaller this round'),
  undo: c('', [1, 0, 0], 'If your next roll would bust, undo it'),
  add: c('', [1, 0, 0], (L) => `Win: next round the badger adds ${L} to every roll`),
  hit: c('', [0, 0, 0], 'Win: 1 extra damage', { weight: 0 }),
  big: c('', [1, 0, 0], 'Win: next round the badger\u2019s die is 1 size larger'),

  swipe: c('Swipe', [1, 0, 0], (L) => `Win: ${2 + Math.floor((L - 1) / 2)} extra damage`, { hero: 'bear' }),
  hide: c('Thick Hide', [1, 0, 0], (L) => `Block ${2 + Math.floor(L / 2)} damage this round`, { hero: 'bear' }),
  maul: c('Maul', [2, 0, 0], (L) => `Win: ${3 + L} extra damage`, { hero: 'bear' }),
  honey: c('Pot of Honey', [0, 0, 0], 'Heal 6. Once per fight', { hero: 'bear', rare: true }),
  hug: c('Bear Hug', [2, 0, 0], (L) => `Deal ${4 + 2 * L} damage now, win or lose`, { hero: 'bear' }),
  shrunk: c('Honey, I Shrunk the Dice', [1, 0, 0], 'Both dice are 1 size smaller this round', { hero: 'bear' }),
  breath: c('Fire Breath', [0, 2, 0], (L) => `Deal ${3 + L} damage now. Ignores armor`, { hero: 'lizard' }),
  mail: c('Arcane Scale Mail', [0, 2, 0], (L) => `Block ${2 + L} damage this round`, { hero: 'lizard' }),
  tail: c('Re-tail Therapy', [0, 0, 0], 'Use all your Awe. Heal 2 for each', { hero: 'lizard', costLabel: 'All Awe' }),
  lounge: c('Lounge Lizard', [0, 3, 0], 'The badger sets at its current power', { hero: 'lizard' }),
  swap: c('Balance the Scales', [0, 2, 0], 'Swap power with the badger', { hero: 'lizard' }),

  heal: c('Heal-thy Drink', [0, 0, 0], 'Heal 4. Once per fight', { kind: 'Potion', weight: 6, rare: true }),
  stone: c('Stone-Cold Brew', [0, 0, 0], 'Block 3 damage this round', { kind: 'Potion', weight: 3 }),
  courage: c('Liquid Courage', [0, 0, 0], 'Win: 3 extra damage', { kind: 'Potion', weight: 3 }),
  dodge: c('See-Through Stout', [0, 0, 0], '50% chance to dodge a hit this round', { kind: 'Potion' }),
  clawfee: c('Claw-fee', [0, 0, 0], 'Gain 2 Claw and draw a card', { kind: 'Potion' }),
  sauce: c('Awe-some Sauce', [0, 0, 0], 'Gain 2 Awe and draw a card', { kind: 'Potion', needsAwe: true }),
  press: c('Hot Off the Press', [0, 2, 0], (L) => `Deal ${3 + L} damage now. Ignores armor`, { kind: 'Scroll' }),
  burn: c('Slow Burn', [0, 0, 1], (L) => `Win: the badger burns. Each hit deals ${L} more while you keep winning`, { kind: 'Scroll' }),
  roller: c('High Roller', [0, 0, 1], 'Whoever wins gets a smaller die next round', { kind: 'Scroll' }),
  trouble: c('Double Trouble', [0, 0, 1], 'Win: the badger\u2019s first 2 rolls next round are double', { kind: 'Scroll' }),
  jeopardy: c('Double Jeopardy', [0, 0, 1], 'Win: the badger\u2019s first 3 rolls next round are double', { kind: 'Scroll', weight: 1, rare: true }),
  down: c('Double Down', [0, 0, 2], 'The badger\u2019s next roll is double', { kind: 'Scroll' }),
  back: c('Scroll Back', [0, 0, 1], 'Reset your power to 0', { kind: 'Scroll' }),
  rewand: c('Re-wand', [0, 0, 1], 'Reroll your last roll', { kind: 'Wand' }),
  shrink: c('Shrink Wrap', [0, 0, 1], 'Your die is 1 size smaller this round', { kind: 'Wand' }),
  slap: c('Wand Slap', [0, 0, 1], 'The badger loses 3 power', { kind: 'Wand' }),
  badger: c('Badger the Badger', [0, 0, 1], 'A badger that has set must roll once more', { kind: 'Wand', weight: 1 }),
  tmax: c('Totem Pole Position', [0, 0, 1], 'Your max is 1 higher all fight', { kind: 'Totem', totem: true }),
  tprick: c('Totem-ly Prickly', [0, 0, 1], 'All fight, the badger takes 2 when it hits you', { kind: 'Totem', totem: true }),
  tgain: c('Totem-ly Awesome', [0, 0, 1], 'All fight, regain 1 more Claw and Awe each round', { kind: 'Totem', totem: true }),
  order: c('Claw and Order', [2, 0, 0], (L) => `Win: ${5 + L} extra damage`, { kind: 'Attack' }),
  punch: c('Sucker Paw-nch', [1, 0, 0], (L) => `Deal ${1 + L} damage now, win or lose`, { kind: 'Attack', weight: 3 }),
  crit: c('Critter Hit', [0, 0, 0], 'Win at your max or 1 below: double damage', { kind: 'Attack' }),
  safe: c('Bust a Move', [1, 0, 0], 'If you bust this round, take no damage', { kind: 'Ability' }),
  draw: c('Paws and Effect', [1, 0, 0], 'Draw 2 cards', { kind: 'Ability' }),
  tooth: c('Tooth and Nail', [1, 1, 0], (L) => `Win: ${3 + L} extra damage. Block 2`, { kind: 'Attack' }),
  bound: c('Spellbound Strike', [1, 1, 0], 'Win: 4 extra damage. Ignores armor', { kind: 'Attack' })
};
export const LOOT = Object.keys(CARDS).filter((id) => CARDS[id].weight && !CARDS[id].hero);

export const SLOTS = ['Helm', 'Shield', 'Chest', 'Cloak', 'Weapon', 'Bag'];
const g = (name, slot, text, more = {}) => ({ name, slot, text, ...more });
export const GEAR = {
  hat: g('Bucket Hat', 'Helm', '1 armor'),
  whelm: g('Over-Whelm', 'Helm', 'Your max is 1 higher', { rare: true }),
  cap: g('Thinking Cap', 'Helm', 'Hold 1 more card', { rare: true }),
  dreams: g('Shield of Dreams', 'Shield', '1 armor'),
  party: g('Block Party', 'Shield', '15% chance to block a hit'),
  point: g('Get the Point', 'Shield', 'A badger that hits you takes 2'),
  pad: g('Crash Pad', 'Shield', 'Take 2 less damage when you bust'),
  drawers: g('Chest of Drawers', 'Chest', '1 armor'),
  day: g('Chest Day', 'Chest', '8 more max Health'),
  sew: g('Sew Much Better', 'Cloak', 'Heal 2 after each fight', { rare: true }),
  thority: g('Cloak of Claw-thority', 'Cloak', '1 more max Claw, and 1 more back each round'),
  caster: g('Cape-able Caster', 'Cloak', 'Regain 1 more Awe when you win a round', { needsAwe: true }),
  unseen: g('Now You Sew Me', 'Cloak', '10% chance to dodge a hit'),
  stick: g('Pointy Stick', 'Weapon', '2 more damage'),
  model: g('Roll Model', 'Weapon', '1 more damage. Rerolls a low roll once a round'),
  fang: g('Fang You Very Much', 'Weapon', 'Heal 1 when you win a round, up to 2 a fight', { rare: true }),
  axe: g('Max Axe', 'Weapon', '4 more damage when you win at your max'),
  bag: g('Bag of Holding', 'Bag', 'Holds a spare of each item and 2 deck cards'),
  arms: g('The Right to Bear Arms', 'Weapon', '1 more damage, and 2 more below half Health', { hero: 'bear' }),
  coat: g('Fur Coat', 'Chest', '1 armor and 4 more max Health', { hero: 'bear' }),
  staff: g('Staff Meeting', 'Weapon', 'Fire Breath costs 1 less Awe', { hero: 'lizard' }),
  skin: g('Second Skin', 'Cloak', 'The first hit each fight deals no damage', { hero: 'lizard' })
};

/* Badgers. claw is [max, back each round]. Cards are [name, effect, amount, Claw cost, text]. */
export const FOE_STATS = [null,
  { hp: 12, dmg: 3, armor: 0, stop: 6, claw: [1, 1], gear: [0.05] },
  { hp: 17, dmg: 4, armor: 1, stop: 8, claw: [2, 1], gear: [0.1] },
  { hp: 22, dmg: 5, armor: 1, stop: 11, claw: [2, 1], gear: [0.15, 0.05] },
  { hp: 28, dmg: 6, armor: 2, stop: 14, claw: [3, 1], gear: [0.25, 0.1] },
  { hp: 35, dmg: 7, armor: 3, stop: 17, claw: [3, 2], gear: [0.4, 0.15, 0.05] }];
export const KING = { hp: 55, dmg: 8, armor: 3, stop: 18, claw: [4, 2], gear: [1, 0.5, 0.25] };
const f = (name, level, hint, ...cards) => ({ name, level, hint, cards: cards.map(([n, kind, amount, cost, text]) => ({ name: n, kind, amount, cost, text })) });
export const BADGERS = {
  skeleton: f('Skeletonal Badger', 1, 'Something rattles', ['Bone to Pick', 'more', 2, 1, 'Win: 2 extra damage']),
  zombie: f('Zombie Badger', 1, 'Something groans', ['Second Wind', 'heal', 3, 1, 'Heals 3']),
  goblin: f('Goblin Badger', 1, 'Something giggles', ['Sticky Paws', 'steal', 1, 0, 'You lose 1 Claw or Awe']),
  orc: f('Badger Orc', 2, 'Heavy snoring', ['Orc-ward Swing', 'more', 3, 1, 'Win: 3 extra damage']),
  skirmisher: f('Badger Skirmisher', 2, 'Quick footsteps', ['Hit and Run', 'now', 2, 1, 'Deals 2 damage now']),
  rogue: f('Rogue Badger', 2, 'Too quiet', ['Pick-pawket', 'discard', 1, 1, 'You discard a random card']),
  mage: f('Badger Mage', 2, 'A faint blue glow', ['Spell Trouble', 'double', 1, 1, 'Your next roll is double']),
  badgerian: f('Badgerian', 2, 'Angry muttering', ['Short Fuse', 'rage', 2, 1, 'Below half Health, deals 2 more']),
  troll: f('Badger Troll', 3, 'A swampy smell', ['Troll Toll', 'steal', 1, 0, 'You lose 1 Claw or Awe'], ['Regener-ate', 'heal', 4, 1, 'Heals 4']),
  fighter: f('Badger Fighter', 3, 'Clanking armor', ['Parry Animal', 'block', 3, 1, 'Blocks 3'], ['Paw-er Attack', 'more', 4, 2, 'Win: 4 extra damage']),
  sorcerer: f('Badger Sorcerer', 3, 'Crackling sparks', ['Wild Surge', 'doubles', 2, 1, 'Win: your first 2 rolls are double'], ['Fire Badge', 'now', 3, 1, 'Deals 3 damage now']),
  wizard: f('Badger Wizard', 4, 'Pages turning', ['Badger Blast', 'now', 4, 2, 'Deals 4 damage now'], ['Seeing Double', 'double', 1, 1, 'Your next roll is double'], ['Shrinking Feeling', 'small', 1, 1, 'Its die is 1 size smaller']),
  knight: f('Badger Knight', 4, 'A sword being drawn', ['Knight Night', 'more', 5, 2, 'Win: 5 extra damage'], ['Iron Hide', 'block', 4, 1, 'Blocks 4'], ['Joust Kidding', 'slap', 2, 1, 'You lose 2 power']),
  honey: f('Regular Honey Badger', 5, 'A buzzing sound', ['Couldn\u2019t Care Less', 'block', 4, 1, 'Blocks 4'], ['Sweet Tooth', 'heal', 5, 1, 'Heals 5'], ['Bee Sting', 'now', 3, 1, 'Deals 3 damage now'], ['Sticky Situation', 'stun', 1, 2, 'You can\u2019t play cards this round']),
  necromancer: f('Badger Necromancer', 5, 'Bones scraping', ['Skeleton Crew', 'minion', 1, 2, 'A minion takes the next hit'], ['Life Support', 'drain', 3, 1, 'Win: heals 3'], ['Grave Danger', 'doubles', 3, 2, 'Win: your first 3 rolls are double'], ['Dead Weight', 'slap', 2, 1, 'You lose 2 power']),
  crusader: f('Badger Crusader', 5, 'Off-key singing', ['Holy Moley', 'heal', 5, 1, 'Heals 5'], ['Smite Makes Right', 'more', 5, 2, 'Win: 5 extra damage'], ['Shield of Faith', 'block', 5, 2, 'Blocks 5'], ['Crusade Control', 'grow', 1, 1, 'Your die is 1 size larger']),
  king: f('King Honey BADger', 6, '', ['Royal Pain', 'more', 6, 2, 'Win: 6 extra damage'], ['Long Live the King', 'heal', 8, 1, 'Heals 8'], ['Reign of Terror', 'doubles', 3, 2, 'Win: your first 3 rolls are double'], ['Throne for a Loop', 'swap', 1, 2, 'Swaps power with you'], ['Bow Down', 'double', 1, 1, 'Your next roll is double'])
};
export const FOE_NAMES = { f1: 'Dig In', f2: 'Dig Deeper', f3: 'Dig Deepest', r1: 'Back Up', r2: 'Back Off', r3: 'Burrow', max: 'Bigger Den', small: 'Tiny Paws', undo: 'Dig Out', add: 'Bad Influence', hit: 'Bad Scratch', big: 'Badger Hex' };

export const GOLD = { perLevel: 5, king: 100, card: 50, gear: 75, rare: 200, shopCards: 2, shopGear: 1, stock: 6 };
export const isGear = (id) => id in GEAR;
export const cardName = (id, hero) => CARDS[id].name || HEROES[hero].names[id];
export const lootName = (id, hero) => (isGear(id) ? GEAR[id].name : cardName(id, hero));
export const price = (id) => ((GEAR[id] ?? CARDS[id]).rare ? GOLD.rare : isGear(id) ? GOLD.gear : GOLD.card);
/** Can this hero ever use it? */
export const usable = (id, hero) => {
  const item = GEAR[id] ?? CARDS[id], h = HEROES[hero];
  if (item.hero && item.hero !== hero) return false;
  if (item.needsAwe && !h.awe) return false;
  return isGear(id) || (item.cost[0] <= h.claw && item.cost[1] <= h.awe);
};
export const costText = (id) => {
  const card = CARDS[id], [claw, awe, any] = card.cost;
  if (card.costLabel) return card.costLabel;
  return [claw && `${claw} Claw`, awe && `${awe} Awe`, any && `${any} any`].filter(Boolean).join(' + ') || 'Free';
};

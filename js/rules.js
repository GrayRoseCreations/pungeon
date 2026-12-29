/* The rules of a fight and a run. No screens in here, so tests and the simulator can use it. */
import { BADGERS, BAG_CARDS, CARDS, DICE, FIGHTS_PER_LEVEL, FOE_NAMES, FOE_STATS, GEAR, GOLD, HEROES, KING, LEVELS, LOOT, MAIN, SLOTS, cardName, isGear, levelFor, price, usable } from './data.js';

export const random = { next: Math.random };
const chance = (p) => random.next() < p;
const upTo = (n) => 1 + Math.floor(random.next() * n);
const oneOf = (list) => list[Math.floor(random.next() * list.length)];
export const shuffle = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random.next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

// ---------- A run ----------
export function newRun(hero, bought = []) {
  const run = { hero, deck: [...MAIN, ...HEROES[hero].unique], gear: {}, spare: {}, stored: [], floor: 1, room: 1, gold: 0, hp: 0, doors: null };
  for (const id of bought) isGear(id) ? (run.gear[GEAR[id].slot] = id) : run.deck.push(id);
  run.hp = maxHp(run);
  run.doors = makeDoors(run);
  return run;
}
export const runLevel = (run) => levelFor(run.deck.length);
export const maxHp = (run) => LEVELS[runLevel(run)].hp + HEROES[run.hero].hp + (run.gear.Chest === 'day' ? 8 : run.gear.Chest === 'coat' ? 4 : 0);
export const isBoss = (run) => run.floor > 5;
/** Runs a change, then raises current Health by however much the max went up. */
function keepingHealth(run, change) {
  const before = maxHp(run);
  change();
  run.hp = Math.min(maxHp(run), run.hp + Math.max(0, maxHp(run) - before));
}
export function makeDoors(run) {
  if (isBoss(run)) return ['king'];
  const pool = shuffle(Object.keys(BADGERS).filter((id) => BADGERS[id].level === run.floor));
  while (pool.length < 3) pool.push(oneOf(pool));
  return pool.slice(0, 3).map((id) => ({ id, gear: foeGear(FOE_STATS[run.floor].gear) }));
}
function foeGear(odds) {
  const worn = [], slots = shuffle(SLOTS.filter((s) => s !== 'Bag'));
  for (const p of odds) {
    if (!chance(p)) break;
    const slot = slots.pop();
    worn.push(weighted(Object.keys(GEAR).filter((id) => GEAR[id].slot === slot && !GEAR[id].hero && !GEAR[id].needsAwe), (id) => (GEAR[id].rare ? 1 : 2)));
  }
  return worn;
}
export const bossDoor = () => ({ id: 'king', gear: foeGear(KING.gear) });
function weighted(list, weight) {
  let left = random.next() * list.reduce((sum, id) => sum + weight(id), 0);
  for (const id of list) { left -= weight(id); if (left < 0) return id; }
  return list[list.length - 1];
}
/** Three different loot cards. */
export function rollLoot(run) {
  const hero = HEROES[run.hero], found = new Set();
  for (let tries = 0; found.size < 3 && tries < 200; tries++) {
    if (chance(0.4)) {
      const slot = oneOf(SLOTS), own = hero.gear.find((id) => GEAR[id].slot === slot);
      const pool = Object.keys(GEAR).filter((id) => GEAR[id].slot === slot && !GEAR[id].hero && usable(id, run.hero));
      const id = own && chance(0.25) ? own : weighted(pool, (x) => (GEAR[x].rare ? 1 : 2));
      if (run.gear[slot] !== id && run.spare[slot] !== id) found.add(id);
    } else found.add(chance(0.15) ? oneOf(hero.loot) : weighted(LOOT.filter((x) => usable(x, run.hero)), (x) => CARDS[x].weight));
  }
  return [...found];
}
/** What taking this gear would need: nothing, a yes to throwing the old one out, or a choice with the bag. */
export function gearConflict(run, id) {
  const slot = GEAR[id].slot, worn = run.gear[slot];
  if (!worn || worn === id) return null;
  return { slot, worn, canStore: slot !== 'Bag' && run.gear.Bag === 'bag' && !run.spare[slot] };
}
/** how: 'wear' replaces, 'swap' wears the new one and stores the old one, 'store' keeps the old one on. */
export function takeLoot(run, id, how = 'wear') {
  if (!isGear(id)) return keepingHealth(run, () => run.deck.push(id));
  const slot = GEAR[id].slot;
  if (how === 'store') { run.spare[slot] = id; return; }
  if (how === 'swap') run.spare[slot] = run.gear[slot];
  keepingHealth(run, () => { run.gear[slot] = id; });
}
export function swapSpare(run, slot) {
  if (!run.spare[slot]) return;
  keepingHealth(run, () => { [run.gear[slot], run.spare[slot]] = [run.spare[slot], run.gear[slot]]; });
  if (!run.spare[slot]) delete run.spare[slot];
}
export const canStore = (run) => run.gear.Bag === 'bag' && run.stored.length < BAG_CARDS && levelFor(run.deck.length - 1) === runLevel(run) && run.deck.length > MAIN.length;
export function storeCard(run, index) { if (canStore(run)) run.stored.push(...run.deck.splice(index, 1)); }
export function unstoreCard(run, index) { const [id] = run.stored.splice(index, 1); if (id) keepingHealth(run, () => run.deck.push(id)); }
/** After a won fight. Returns the gold earned. */
export function winFight(run, fight) {
  const gold = fight.foe.king ? GOLD.king : GOLD.perLevel * run.floor;
  run.hp = fight.you.hp;
  if (run.gear.Cloak === 'sew') run.hp = Math.min(maxHp(run), run.hp + 2);
  run.gold += gold;
  return gold;
}
/** Moves on after loot. Returns 'hall', 'stairs' or 'throne'. */
export function nextRoom(run) {
  if (run.room < FIGHTS_PER_LEVEL) { run.room++; run.doors = makeDoors(run); return 'hall'; }
  run.room = 1; run.floor++;
  run.doors = isBoss(run) ? [bossDoor()] : makeDoors(run);
  return isBoss(run) ? 'throne' : 'stairs';
}
/** Random stock from what the player has found before. */
export function rollShop(found, hero) {
  const pool = shuffle(found.filter((id) => (GEAR[id] || CARDS[id]) && usable(id, hero)));
  const gear = pool.filter(isGear).slice(0, 2), cards = pool.filter((id) => !isGear(id)).slice(0, GOLD.stock - gear.length);
  return [...cards, ...gear];
}
export { price };

// ---------- A fight ----------
function side(base) {
  return { hand: [], pile: [], discard: [], totems: [], healed: [], carry: 0, burning: 0, nextDie: 0, nextAdd: 0, nextDoubles: 0, minion: false, raging: 0, fangs: 0, hitBefore: false, ...base, claw: base.maxClaw, awe: base.maxAwe };
}
const wears = (s, id) => s.gear.includes(id);
export function newFight(run, door) {
  const hero = HEROES[run.hero], level = runLevel(run), floor = Math.min(5, run.floor), king = door.id === 'king', stats = king ? KING : FOE_STATS[floor], foe = BADGERS[door.id];
  const gear = Object.values(run.gear);
  const armorOf = (list) => list.filter((id) => ['hat', 'dreams', 'drawers', 'coat'].includes(id)).length;
  const you = side({ name: hero.name, hero: run.hero, level, hp: run.hp, maxHp: maxHp(run), armor: hero.armor + armorOf(gear), dmg: LEVELS[level].dmg, gear, pile: shuffle(run.deck),
    maxClaw: hero.claw + (gear.includes('thority') ? 1 : 0), refill: hero.refill + (gear.includes('thority') ? 1 : 0), maxAwe: hero.awe });
  const hp = stats.hp + (door.gear.includes('day') ? 8 : 0), extra = door.gear.includes('thority') ? 1 : 0;
  const them = side({ name: foe.name, id: door.id, king, level: floor, hp, maxHp: hp, armor: stats.armor + armorOf(door.gear), dmg: stats.dmg, stop: stats.stop, gear: door.gear, pile: shuffle([...MAIN, ...foe.cards.map((_, i) => 'u' + i)]),
    maxClaw: stats.claw[0] + extra, refill: stats.claw[1] + extra, maxAwe: 0 });
  const fight = { you, foe: them, floor, round: 0, over: null, events: [] };
  startRound(fight);
  return fight;
}
const other = (F, s) => (s === F.you ? F.foe : F.you);
const who = (F, s) => (s === F.you ? 'you' : 'foe');
const see = (s) => ({ power: s.power, max: s.max, die: dieOf(s), done: s.done, bust: s.bust, hp: Math.max(0, s.hp), maxHp: s.maxHp, claw: s.claw, maxClaw: s.maxClaw, awe: s.awe, maxAwe: s.maxAwe, guard: s.guard, bonus: s.bonus, armor: s.armor, double: s.carry > 0 || s.doubles > 0, add: s.add, safe: s.safe, minion: s.minion, cards: s.hand.length, totems: [...s.totems] });
/** Numbers for the screen, so each step can be shown in turn. */
export const snapshot = (F) => ({ you: see(F.you), foe: see(F.foe) });
const say = (F, type, s, text, more = {}) => F.events.push({ type, who: s && who(F, s), text, ...more, snap: snapshot(F) });
export const takeEvents = (F) => F.events.splice(0);
const dieIndex = (s) => clamp(s.dieBase + s.dieShift, 0, DICE.length - 1);
const dieOf = (s) => DICE[dieIndex(s)];

function draw(s, size) {
  while (s.hand.length < size) {
    if (!s.pile.length) { if (!s.discard.length) return; s.pile = shuffle(s.discard); s.discard = []; }
    s.hand.push(s.pile.pop());
  }
}
function startRound(F) {
  F.round++;
  F.roller = false;
  for (const s of [F.you, F.foe]) {
    const base = LEVELS[F.floor];
    Object.assign(s, { power: 0, done: false, bust: false, rolled: false, last: 0, guard: 0, bonus: 0, pierce: false, safeBust: false, dodging: false, crit: false, safe: false, rerolled: false, stunned: false, onWin: {}, 
      dieBase: base.die, dieShift: s.nextDie, add: s.nextAdd, doubles: s.nextDoubles, nextDie: 0, nextAdd: 0, nextDoubles: 0,
      max: base.max + (wears(s, 'whelm') ? 1 : 0) + (s.totems.includes('tmax') ? 1 : 0) });
    draw(s, 3 + (wears(s, 'cap') ? 1 : 0));
  }
  say(F, 'round', null, `Round ${F.round}`);
  foeOpening(F);
}

function reach(F, s, text) {
  if (s.power === s.max && !s.done) { s.done = true; say(F, 'set', s, text ?? `${label(F, s)} hit the max exactly`); }
}
const label = (F, s) => (s === F.you ? 'You' : 'The badger');
function heal(s, n) { s.hp = Math.min(s.maxHp, s.hp + n); }

function rollDice(F, s, reroll = 0) {
  const sides = dieOf(s), isDouble = reroll ? reroll > 1 : s.carry > 0 || s.doubles > 0;
  if (!reroll && isDouble) s.carry > 0 ? s.carry-- : s.doubles--;
  let dice = isDouble ? [upTo(sides), upTo(sides)] : [upTo(sides)];
  // Roll Model only rerolls when that is safe.
  if (wears(s, 'model') && !s.rerolled && !isDouble && dice[0] <= sides / 2 && s.power + sides + s.add <= s.max) { s.rerolled = true; dice = [upTo(sides)]; }
  const total = dice.reduce((a, b) => a + b, 0) + s.add;
  s.rolled = true; s.last = total; s.lastDice = dice.length;
  const before = s.power, isSafe = s.safe;
  s.safe = false;
  if (before + total > s.max) {
    if (isSafe) { s.last = 0; say(F, 'roll', s, `${label(F, s)} rolled ${total}, but took it back`, { dice, sides }); return; }
    s.power = 0; s.bust = true; s.done = true;
    say(F, 'roll', s, `${label(F, s)} rolled ${total}`, { dice, sides });
    say(F, 'bust', s, `${label(F, s)} bust`);
    return;
  }
  s.power = before + total;
  say(F, 'roll', s, `${label(F, s)} rolled ${total}${s.add ? ` (${s.add} added)` : ''}`, { dice, sides });
  reach(F, s);
}

/** Lands damage. Returns false if nothing got through. */
function damage(F, to, amount, { pierce = false, attack = false } = {}) {
  if (to.minion) { to.minion = false; say(F, 'block', to, 'The minion takes the hit'); return false; }
  if (attack) {
    if ((to.dodging && chance(0.5)) || (wears(to, 'unseen') && chance(0.1))) { say(F, 'block', to, `${label(F, to)} dodged`); return false; }
    if (wears(to, 'party') && chance(0.15)) { say(F, 'block', to, 'Block Party stops the hit'); return false; }
    if (to.bust && to.safeBust) { say(F, 'block', to, 'Bust a Move: no damage'); return false; }
    if (wears(to, 'skin') && !to.hitBefore) { to.hitBefore = true; say(F, 'block', to, 'Second Skin takes the hit'); return false; }
    if (to.bust && wears(to, 'pad')) amount -= 2;
    amount -= to.guard;
  }
  const n = Math.max(1, amount - (pierce ? 0 : to.armor));
  to.hp -= n; to.hitBefore = true;
  say(F, 'hurt', to, `${label(F, to)} took ${n} damage`, { amount: n });
  return true;
}
function checkOver(F) {
  if (F.over) return true;
  if (F.you.hp <= 0) F.over = 'lost'; else if (F.foe.hp <= 0) F.over = 'won'; else return false;
  say(F, F.over, null, F.over === 'won' ? `${F.foe.name} is beaten` : 'You are out');
  return true;
}

// ---------- Card effects. s plays the card, o is the other side. ----------
const plus = (n) => ({ can: (F, s) => s.power + n <= s.max, run: (F, s) => { s.power += n; } });
const minus = (n) => ({ can: (F, s) => s.power >= n, run: (F, s) => { s.power -= n; } });
const win = (n) => ({ run: (F, s) => { s.bonus += typeof n === 'number' ? n : n(s.level); } });
const guard = (n) => ({ run: (F, s) => { s.guard += typeof n === 'number' ? n : n(s.level); } });
const direct = (n, pierce) => ({ run: (F, s, o) => { damage(F, o, n(s.level), { pierce }); } });
const once = (id, n) => ({ can: (F, s) => s.hp < s.maxHp && !s.healed.includes(id), run: (F, s) => { s.healed.push(id); heal(s, n); } });
const smaller = { can: (F, s) => dieIndex(s) > 0, run: (F, s) => { s.dieShift--; } };
const totem = { run() {} };
const doubles = (n) => ({ can: (F, s) => !(s.onWin.doubles >= n), run: (F, s) => { s.onWin.doubles = n; } });
const EFFECTS = {
  f1: plus(1), f2: plus(2), f3: plus(3), r1: minus(1), r2: minus(2), r3: minus(3),
  max: { run: (F, s) => { s.max++; } }, small: smaller, shrink: smaller,
  undo: { can: (F, s) => !s.safe, run: (F, s) => { s.safe = true; } },
  add: { can: (F, s) => !s.onWin.add, run: (F, s) => { s.onWin.add = s.level; } },
  hit: win(1), big: { can: (F, s) => !s.onWin.die, run: (F, s) => { s.onWin.die = 1; } },
  swipe: win((L) => 2 + Math.floor((L - 1) / 2)), maul: win((L) => 3 + L), order: win((L) => 5 + L), courage: win(3),
  hide: guard((L) => 2 + Math.floor(L / 2)), mail: guard((L) => 2 + L), stone: guard(3),
  tooth: { run: (F, s) => { s.bonus += 3 + s.level; s.guard += 2; } },
  bound: { run: (F, s) => { s.bonus += 4; s.pierce = true; } },
  honey: once('honey', 6), heal: once('heal', 4),
  tail: { can: (F, s) => s.awe > 0 && s.hp < s.maxHp, run: (F, s) => { heal(s, 2 * s.awe); s.awe = 0; } },
  hug: direct((L) => 4 + 2 * L), punch: direct((L) => 1 + L), breath: direct((L) => 3 + L, true), press: direct((L) => 3 + L, true),
  shrunk: { run: (F, s, o) => { s.dieShift--; o.dieShift--; } },
  lounge: { can: (F, s, o) => o.rolled && !o.done, run: (F, s, o) => { o.done = true; } },
  swap: { can: (F, s, o) => !o.bust && o.power <= s.max && s.power <= o.max, run: (F, s, o) => { [s.power, o.power] = [o.power, s.power]; } },
  dodge: { run: (F, s) => { s.dodging = true; } },
  clawfee: { run: (F, s) => { s.claw += 2; draw(s, s.hand.length + 1); } },
  sauce: { run: (F, s) => { s.awe += 2; draw(s, s.hand.length + 1); } },
  draw: { run: (F, s) => { draw(s, s.hand.length + 2); } },
  burn: { can: (F, s) => !s.burning && !s.onWin.burn, run: (F, s) => { s.onWin.burn = s.level; } },
  roller: { can: (F) => !F.roller, run: (F) => { F.roller = true; } },
  trouble: doubles(2), jeopardy: doubles(3),
  down: { run: (F, s, o) => { o.carry++; } },
  back: { can: (F, s) => s.power > 0, run: (F, s) => { s.power = 0; s.last = 0; } },
  rewand: { can: (F, s) => s.last > 0 && s.power >= s.last, run: (F, s) => { s.power -= s.last; rollDice(F, s, s.lastDice); } },
  slap: { can: (F, s, o) => o.power > 0, run: (F, s, o) => { o.power = Math.max(0, o.power - 3); } },
  badger: { can: (F, s, o) => o.done && !o.bust, run: (F, s, o) => { o.done = false; rollDice(F, o); o.done = true; } },
  tmax: { run: (F, s) => { s.max++; } }, tprick: totem, tgain: totem,
  crit: { can: (F, s) => !s.crit, run: (F, s) => { s.crit = true; } },
  safe: { can: (F, s) => !s.safeBust, run: (F, s) => { s.safeBust = true; } }
};
export function costOf(s, id) {
  const [claw, awe, any] = CARDS[id].cost;
  return [claw, id === 'breath' && wears(s, 'staff') ? awe - 1 : awe, any];
}
const canPay = (s, [claw, awe, any]) => claw <= s.claw && awe <= s.awe && (!any || s.claw - claw >= any || s.awe - awe >= any);
function pay(s, [claw, awe, any], prefer) {
  s.claw -= claw; s.awe -= awe;
  if (any) (prefer === 'awe' && s.awe >= any) || s.claw < any ? (s.awe -= any) : (s.claw -= any);
}
/** Why a card can't be played now, or null if it can. */
export function blocked(F, id) {
  const s = F.you;
  if (F.over || s.done) return 'You have set';
  if (s.stunned) return 'You are stuck and can\u2019t play cards this round';
  if (!canPay(s, costOf(s, id))) return 'Not enough Claw or Awe';
  const rule = EFFECTS[id].can;
  if (rule && !rule(F, s, F.foe)) return 'That would do nothing right now';
  return null;
}
export const bothPay = (F, id) => { const n = CARDS[id].cost[2]; return n > 0 && F.you.claw >= n && F.you.awe >= n; };

function runCard(F, s, id, name) {
  s.hand.splice(s.hand.indexOf(id), 1);
  (CARDS[id].totem ? s.totems : s.discard).push(id);
  say(F, 'card', s, `${label(F, s)} played ${name}`, { card: id, name });
  const before = F.events.length;
  EFFECTS[id].run(F, s, other(F, s));
  if (F.events.length === before) say(F, 'effect', s, null);
  if (!checkOver(F)) { reach(F, F.you); reach(F, F.foe); }
}
export function playCard(F, index, prefer) {
  const id = F.you.hand[index];
  if (!id || blocked(F, id)) return false;
  pay(F.you, costOf(F.you, id), prefer);
  runCard(F, F.you, id, cardName(id, F.you.hero));
  if (!F.over && F.you.done) finishAlone(F);
  return true;
}
/** Both sides act together: the badger plays and rolls when you do. */
export function roll(F) {
  if (F.over || F.you.done) return;
  foeCards(F);
  if (F.over) return;
  const foeRolls = !F.foe.done && F.foe.power < F.foe.stop;
  rollDice(F, F.you);
  foeMove(F, foeRolls);
  if (F.you.done) finishAlone(F);
}
export function setPower(F) {
  if (F.over || F.you.done) return;
  F.you.done = true;
  say(F, 'set', F.you, `You set at ${F.you.power}`);
  finishAlone(F);
}
function foeMove(F, rolls = F.foe.power < F.foe.stop) {
  const foe = F.foe;
  if (foe.done) return;
  if (rolls) rollDice(F, foe);
  else { foe.done = true; say(F, 'set', foe, `The badger set at ${foe.power}`); }
}
function finishAlone(F) {
  for (let i = 0; !F.over && !F.foe.done && i < 60; i++) { foeCards(F); if (!F.over && !F.foe.done) foeMove(F); }
  if (!F.over) endRound(F);
}

// ---------- The badger's choices ----------
const foeCard = (F, id) => (id[0] === 'u' && id !== 'undo' ? BADGERS[F.foe.id].cards[id.slice(1)] : null);
function foeUnique(F, id, card) {
  const foe = F.foe, you = F.you, n = card.amount;
  foe.claw -= card.cost;
  foe.hand.splice(foe.hand.indexOf(id), 1); foe.discard.push(id);
  say(F, 'card', foe, `${foe.name}: ${card.name}`, { name: card.name, detail: card.text });
  if (card.kind === 'more') foe.bonus += n;
  if (card.kind === 'heal') { foe.healed.push(id); heal(foe, n); }
  if (card.kind === 'steal') you.claw > 0 ? you.claw-- : you.awe--;
  if (card.kind === 'now') damage(F, you, n);
  if (card.kind === 'discard') you.discard.push(...you.hand.splice(upTo(you.hand.length) - 1, 1));
  if (card.kind === 'double') you.carry++;
  if (card.kind === 'rage') foe.raging = n;
  if (card.kind === 'block') foe.guard += n;
  if (card.kind === 'doubles') foe.onWin.doubles = n;
  if (card.kind === 'small') foe.dieShift--;
  if (card.kind === 'grow') you.dieShift++;
  if (card.kind === 'slap') you.power = Math.max(0, you.power - n);
  if (card.kind === 'stun') you.stunned = true;
  if (card.kind === 'minion') foe.minion = true;
  if (card.kind === 'drain') foe.onWin.drain = n;
  if (card.kind === 'swap') [you.power, foe.power] = [foe.power, you.power];
  say(F, 'effect', foe, card.text);
  if (!checkOver(F)) reach(F, foe);
}
/** Cards the badger plays as a round begins. */
function foeOpening(F) {
  const { foe, you } = F;
  for (const id of [...foe.hand]) {
    const card = foeCard(F, id);
    if (!card || card.cost > foe.claw || F.over) continue;
    const wants = { heal: !foe.healed.includes(id) && foe.maxHp - foe.hp >= card.amount, steal: you.claw + you.awe > 0, now: true, discard: you.hand.length > 0, rage: !foe.raging && foe.hp < foe.maxHp / 2, minion: !foe.minion }[card.kind];
    if (wants) foeUnique(F, id, card);
  }
}
function foeCards(F) {
  const { foe, you } = F;
  for (let turn = 0; turn < 4 && !foe.done && !F.over; turn++) {
    const sides = dieOf(foe), risk = Math.max(0, foe.power + sides + foe.add - foe.max) / sides, willRoll = foe.power < foe.stop, danger = willRoll && risk > 0.3;
    const pick = foe.hand.find((id) => {
      const card = foeCard(F, id);
      if (card) {
        if (card.cost > foe.claw) return false;
        const left = you.max - you.power;
        return { double: !you.bust && !you.carry && left <= dieOf(you) + 2, small: danger && dieIndex(foe) > 0, slap: !you.bust && you.power >= card.amount && left <= 3, stun: !you.done && !you.stunned && left > 3, grow: !you.done && left <= dieOf(you), swap: !you.bust && you.power > foe.power + 2 && you.power <= foe.max && foe.power <= you.max, block: !foe.guard,
          more: !willRoll, doubles: !willRoll && !foe.onWin.doubles, drain: !willRoll && !foe.onWin.drain }[card.kind];
      }
      if (CARDS[id].cost[0] > foe.claw) return false;
      if (id[0] === 'f') return foe.power > 0 && foe.power + +id[1] >= foe.stop && foe.power + +id[1] <= foe.max;
      if (id[0] === 'r') return willRoll && risk > 0.5 && foe.power >= +id[1];
      if (id === 'max' || id === 'undo') return danger && !foe.safe;
      if (id === 'small') return danger && dieIndex(foe) > 0;
      return !willRoll && (id === 'hit' || (id === 'add' && !foe.onWin.add) || (id === 'big' && !foe.onWin.die));
    });
    if (!pick) return;
    const card = foeCard(F, pick);
    if (card) foeUnique(F, pick, card);
    else { foe.claw -= CARDS[pick].cost[0]; runCard(F, foe, pick, FOE_NAMES[pick]); }
  }
}

// ---------- End of a round ----------
function strike(F, s, o) {
  const low = s.hp < s.maxHp / 2;
  let n = s.dmg + s.bonus + s.burning + (wears(s, 'stick') ? 2 : 0) + (wears(s, 'model') ? 1 : 0) + (wears(s, 'arms') ? (low ? 3 : 1) : 0) + s.raging + (s.hero === 'bear' && low ? 2 : 0);
  if (s.crit && s.power >= s.max - 1) n *= 2;
  if (wears(s, 'axe') && s.power === s.max) n += 4;
  if (damage(F, o, n, { pierce: s.pierce, attack: true })) hitBack(F, s, o);
}
function hitBack(F, s, o) {
  const n = (wears(o, 'point') ? 2 : 0) + (o.totems.includes('tprick') ? 2 : 0);
  if (n) { s.hp -= n; say(F, 'hurt', s, `${label(F, s)} got pricked for ${n}`, { amount: n }); }
}
function endRound(F) {
  const { you, foe } = F, score = (s) => (s.bust ? -1 : s.power);
  if (score(you) === score(foe)) {
    say(F, 'tie', null, you.bust ? 'Both bust' : 'It\u2019s a tie');
    you.burning = foe.burning = 0;
    for (const [s, o] of [[you, foe], [foe, you]]) if (damage(F, o, Math.floor(s.dmg / 2), { attack: true })) hitBack(F, s, o);
  } else {
    const [s, o] = score(you) > score(foe) ? [you, foe] : [foe, you];
    say(F, 'win', s, s === you ? 'You win the round' : 'The badger wins the round');
    strike(F, s, o);
    o.burning = 0;
    o.nextDie += s.onWin.die ?? 0; o.nextAdd = s.onWin.add ?? 0; o.nextDoubles = s.onWin.doubles ?? 0;
    if (s.onWin.burn) s.burning = s.onWin.burn;
    if (s.onWin.drain) heal(s, s.onWin.drain);
    if (F.roller) s.nextDie--;
    if (s.maxAwe) s.awe = Math.max(s.awe, Math.min(s.maxAwe, s.awe + (s.hero === 'lizard' ? 1 : 0) + (wears(s, 'caster') ? 1 : 0)));
    if (wears(s, 'fang') && s.fangs < 2) { s.fangs++; heal(s, 1); }
  }
  if (checkOver(F)) return;
  for (const s of [you, foe]) {
    const more = s.totems.includes('tgain') ? 1 : 0;
    s.claw = Math.min(s.maxClaw, s.claw + s.refill + more);
    s.awe = Math.min(s.maxAwe, s.awe + more);
  }
  startRound(F);
}

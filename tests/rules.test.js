import test from 'node:test';
import assert from 'node:assert/strict';
import { BADGERS, CARDS, GEAR, HEROES, MAIN, cardName, usable } from '../js/data.js';
import { blocked, canStore, gearConflict, maxHp, newFight, newRun, nextRoom, playCard, random, roll, rollLoot, rollShop, runLevel, setPower, storeCard, swapSpare, takeEvents, takeLoot, unstoreCard } from '../js/rules.js';
import { playRun } from '../tools/simulate.js';

/** A fight where the badger holds no cards, unless given some. */
function fight(hero = 'bear', hand = [], { id = 'zombie', gear = [], foeHand = [] } = {}) {
  const F = newFight(newRun(hero), { id, gear });
  Object.assign(F.you, { hand: [...hand], pile: MAIN.slice(0, 6) });
  Object.assign(F.foe, { hand: foeHand, pile: [], discard: [], claw: 1 });
  takeEvents(F);
  return F;
}
/** Makes the next rolls come out as given, on a d4. */
function dice(...rolls) { const keep = random.next; random.next = () => ((rolls.shift() ?? 1) - 0.5) / 4; return () => { random.next = keep; }; }

test('both heroes start with 15 cards at level 1', () => {
  for (const hero of Object.keys(HEROES)) { const run = newRun(hero); assert.equal(run.deck.length, 15); assert.equal(runLevel(run), 1); }
  assert.equal(newRun('bear').hp, 36); assert.equal(newRun('lizard').hp, 24);
});
test('every card has a name, words and an effect that runs', () => {
  for (const id of Object.keys(CARDS)) {
    const hero = CARDS[id].hero ?? (usable(id, 'bear') ? 'bear' : 'lizard');
    assert.ok(cardName(id, hero)); assert.ok(CARDS[id].text(3));
    const F = fight(hero, [id]);
    Object.assign(F.you, { hp: 10, claw: 3, awe: 5, power: 4, last: 2, lastDice: 1, rolled: true });
    Object.assign(F.foe, { power: 5, rolled: true, done: id === 'badger', hp: 99, maxHp: 99 });
    assert.equal(playCard(F, 0), true, id);
  }
});
test('higher power wins and deals damage minus armor', () => {
  const F = fight(); F.you.power = 7; F.foe.power = 6; setPower(F);
  assert.equal(F.foe.hp, 12 - 5); assert.equal(F.round, 2);
});
test('a bust loses the round', () => {
  const F = fight(); F.you.power = 7; F.foe.power = 6; F.foe.done = true; const undo = dice(4); roll(F); undo();
  assert.equal(F.you.hp, 36 - 2);
});
test('hitting the max sets you', () => {
  const F = fight(); F.you.power = 5; F.foe.power = 6; F.foe.done = true; const undo = dice(3); roll(F); undo();
  assert.equal(F.round, 2); assert.equal(F.foe.hp, 7);
});
test('Bear With Me takes back a bust', () => {
  const F = fight('bear', ['undo']); F.you.power = 7; F.foe.power = 6; F.foe.done = true; playCard(F, 0);
  const undo = dice(4); roll(F); undo(); assert.equal(F.you.power, 7); assert.equal(F.you.done, false);
});
test('Focus cannot push you over the max', () => { const F = fight('bear', ['f3']); F.you.power = 6; assert.ok(blocked(F, 'f3')); });
test('Fear the Bear adds your full level next round only', () => {
  const F = fight('bear', ['add']); playCard(F, 0); F.you.power = 7; F.foe.power = 6; setPower(F);
  assert.equal(F.foe.add, 1); F.you.power = 7; F.foe.power = 6; setPower(F); assert.equal(F.foe.add, 0);
});
test('Double Trouble doubles the first 2 rolls next round', () => {
  const F = fight('bear', ['trouble']); playCard(F, 0); F.you.power = 7; F.foe.power = 6; setPower(F); assert.equal(F.foe.doubles, 2);
});
test('Double Down carries over if the badger has set', () => {
  const F = fight('bear', ['down']); F.foe.power = 6; F.foe.done = true; playCard(F, 0); F.you.power = 7; setPower(F);
  assert.equal(F.foe.carry, 1);
});
test('Re-tail Therapy uses all Awe and heals 2 for each', () => {
  const F = fight('lizard', ['tail']); F.you.hp = 5; playCard(F, 0); assert.equal(F.you.hp, 15); assert.equal(F.you.awe, 0);
});
test('Arcane Scale Mail blocks 2 plus level', () => {
  const F = fight('lizard', ['mail']); F.foe.dmg = 10; playCard(F, 0); F.you.power = 5; F.foe.power = 6; setPower(F); assert.equal(F.you.hp, 24 - 7);
});
test('healing cards work once per fight', () => { const F = fight('bear', ['heal', 'heal']); F.you.hp = 5; playCard(F, 0); assert.equal(F.you.hp, 9); assert.ok(blocked(F, 'heal')); });
test('totems stay out of the deck for the fight', () => { const F = fight('bear', ['tmax']); playCard(F, 0); assert.equal(F.you.max, 9); F.you.power = 7; F.foe.power = 6; setPower(F); assert.equal(F.you.max, 9); });
test('a tie hurts both for half', () => { const F = fight(); F.you.power = F.foe.power = 6; setPower(F); assert.equal(F.foe.hp, 10); assert.equal(F.you.hp, 35); });
test('only deck cards raise your level, and leveling heals the difference', () => {
  const run = newRun('bear'); run.hp = 10; takeLoot(run, 'hat'); assert.equal(runLevel(run), 1);
  for (let i = 0; i < 3; i++) takeLoot(run, 'f2');
  assert.equal(runLevel(run), 2); assert.equal(run.hp, 16);
});
test('replacing gear asks first, and the bag gives a choice', () => {
  const run = newRun('bear'); assert.equal(gearConflict(run, 'hat'), null); takeLoot(run, 'hat');
  assert.equal(gearConflict(run, 'cap').canStore, false); takeLoot(run, 'bag'); assert.equal(gearConflict(run, 'cap').canStore, true);
  takeLoot(run, 'cap', 'swap'); assert.equal(run.gear.Helm, 'cap'); assert.equal(run.spare.Helm, 'hat');
  swapSpare(run, 'Helm'); assert.equal(run.gear.Helm, 'hat'); assert.equal(gearConflict(run, 'whelm').canStore, false);
});
test('the bag stores 2 deck cards, but never lowers your level', () => {
  const run = newRun('bear'); takeLoot(run, 'bag');
  for (let i = 0; i < 3; i++) takeLoot(run, 'f2');
  assert.equal(canStore(run), false);
  for (let i = 0; i < 3; i++) run.deck.pop();
  run.deck.push('f2', 'f2', 'f2', 'f2', 'f2');
  storeCard(run, 0); storeCard(run, 0); assert.equal(run.stored.length, 2); assert.equal(canStore(run), false);
  unstoreCard(run, 0); assert.equal(run.stored.length, 1);
});
test('loot is 3 different things the hero can use', () => {
  for (const hero of Object.keys(HEROES)) for (let i = 0; i < 300; i++) { const loot = rollLoot(newRun(hero)); assert.equal(new Set(loot).size, 3); assert.ok(loot.every((id) => usable(id, hero))); }
});
test('the shop only sells what you found and can use', () => {
  assert.deepEqual(rollShop([], 'bear'), []);
  const stock = rollShop(['heal', 'staff', 'press', 'hat', 'cap', 'stick'], 'bear');
  assert.ok(stock.includes('heal') && !stock.includes('staff') && !stock.includes('press')); assert.ok(stock.filter((id) => GEAR[id]).length <= 2);
});
test('4 fights a level, then the King after level 5', () => {
  const run = newRun('bear'), ways = []; for (let i = 0; i < 20; i++) ways.push(nextRoom(run));
  assert.equal(ways.filter((w) => w === 'stairs').length, 4); assert.equal(ways[19], 'throne'); assert.equal(run.doors[0].id, 'king'); assert.ok(run.doors[0].gear.length >= 1);
});
test('stronger badgers have more unique cards', () => { const n = [0, 1, 1, 2, 3, 4, 5]; for (const b of Object.values(BADGERS)) assert.equal(b.cards.length, n[b.level], b.name); });
test('hundreds of whole runs finish', () => { for (let i = 0; i < 120; i++) for (const hero of ['bear', 'lizard']) { const r = playRun(hero, 0.8); assert.ok(r.gold >= 0 && r.gold <= 400); } });
test('health never goes over the max', () => { const run = newRun('bear'); takeLoot(run, 'day'); assert.ok(run.hp <= maxHp(run)); });

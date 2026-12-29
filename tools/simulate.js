/* Plays whole runs with a simple player, to check difficulty. Usage: node tools/simulate.js [runs] */
import { CARDS, DICE, GEAR, isGear } from '../js/data.js';
import { blocked, isBoss, newFight, newRun, nextRoom, playCard, roll, rollLoot, runLevel, setPower, takeEvents, takeLoot, winFight } from '../js/rules.js';

const memo = new Map();
/** Chances of where a side ends up if it keeps rolling until it reaches stop. */
function finals(power, sides, max, stop, add, dbl) {
  if (power < 0 || power >= stop) return [[power, 1]];
  const key = `f${[power, sides, max, stop, add, dbl]}`;
  if (memo.has(key)) return memo.get(key);
  const out = new Map(), rolls = [];
  for (let a = 1; a <= sides; a++) if (dbl) for (let b = 1; b <= sides; b++) rolls.push(a + b); else rolls.push(a);
  for (const r of rolls) for (const [p, v] of finals(power + r + add > max ? -1 : power + r + add, sides, max, stop, add, Math.max(0, dbl - 1))) out.set(p, (out.get(p) ?? 0) + v / rolls.length);
  const list = [...out]; memo.set(key, list); return list;
}
const edge = (p, list) => list.reduce((sum, [q, v]) => sum + v * Math.sign(p - q), 0);
function value(p, sides, max, add, dbl, list, id) {
  if (p >= max) return edge(p, list);
  const key = `v${[p, sides, max, add, dbl, id]}`;
  if (memo.has(key)) return memo.get(key);
  const v = Math.max(edge(p, list), rolling(p, sides, max, add, dbl, list, id)); memo.set(key, v); return v;
}
function rolling(p, sides, max, add, dbl, list, id) {
  let sum = 0, n = 0;
  for (let a = 1; a <= sides; a++) for (let b = dbl ? 1 : 0; b <= (dbl ? sides : 0); b++) { const q = p + a + b + add; sum += q > max ? edge(-1, list) : value(q, sides, max, add, Math.max(0, dbl - 1), list, id); n++; }
  return sum / n;
}
export function playFight(F, usesCards = true) {
  for (let i = 0; i < 3000 && !F.over; i++) {
    const y = F.you, o = F.foe, die = (s, d = 0) => DICE[Math.max(0, Math.min(6, s.dieBase + s.dieShift + d))];
    const list = (q = o.power, d = 0, more = 0) => (o.bust ? [[-1, 1]] : o.done ? [[q, 1]] : finals(q, die(o, d), o.max, o.stop, o.add, o.carry + o.doubles + more));
    const at = (p, l = list(), d = 0, m = 0) => value(p, die(y, d), y.max + m, y.add, y.carry + y.doubles, l, JSON.stringify(l));
    const now = at(y.power), risky = y.power + die(y) + y.add > y.max;
    let best = [0, -1];
    if (usesCards) y.hand.forEach((id, index) => {
      if (blocked(F, id)) return;
      const [claw, awe, any] = CARDS[id].cost, cost = claw + awe + any;
      let gain = -1;
      if (/^f\d/.test(id)) gain = at(y.power + +id[1]) - now;
      else if (/^r\d/.test(id)) gain = at(y.power - +id[1]) - now;
      else if (id === 'max') gain = at(y.power, list(), 0, 1) - now;
      else if (id === 'small' || id === 'shrink') gain = at(y.power, list(), -1) - now;
      else if (id === 'shrunk') gain = at(y.power, list(o.power, -1), -1) - now;
      else if (id === 'back') gain = at(0) - now;
      else if (id === 'slap') gain = at(y.power, list(Math.max(0, o.power - 3))) - now;
      else if (id === 'down') gain = o.done || o.carry ? -1 : at(y.power, list(o.power, 0, 1)) - now;
      else if (id === 'lounge') gain = at(y.power, [[o.power, 1]]) - now;
      else if (id === 'swap') gain = o.power > y.power ? at(o.power, o.done ? [[y.power, 1]] : list(y.power)) - now : -1;
      else if (id === 'badger') gain = at(y.power, finals(o.power, die(o), o.max, o.power + 1, o.add, 0)) - now;
      else if (id === 'undo') gain = risky && now < 0.6 ? 0.3 : -1;
      else if (id === 'heal' || id === 'honey') gain = y.maxHp - y.hp >= (id === 'heal' ? 4 : 6) ? 9 : -1;
      else if (id === 'tail') gain = y.awe >= 3 && y.maxHp - y.hp >= 2 * y.awe ? 8 : -1;
      else if (['punch', 'hug', 'breath', 'press'].includes(id)) gain = y.hand.includes('tail') && y.maxHp - y.hp >= 6 && awe ? -1 : 7;
      else if (CARDS[id].totem || id === 'clawfee' || (id === 'draw' && y.claw >= 2)) gain = 6;
      else if (id === 'sauce') gain = y.awe <= y.maxAwe - 2 ? 6 : -1;
      else if (['stone', 'hide', 'mail', 'dodge'].includes(id)) gain = (risky || o.done) && now < 0.15 && y.guard < o.dmg - y.armor ? 0.5 : -1;
      else if (id === 'safe') gain = risky && now < 0.2 ? 0.4 : -1;
      else if (edge(y.power, list()) > 0.1 && rolling(y.power, die(y), y.max, y.add, y.carry + y.doubles, list(), JSON.stringify(list())) < edge(y.power, list())) gain = id === 'crit' ? (y.power >= y.max - 1 ? 1 : -1) : id === 'bound' && o.armor < 2 ? -1 : 0.5 + cost / 10;
      gain -= 0.05 + 0.04 * cost;
      if (gain > best[0]) best = [gain, index];
    });
    if (best[1] >= 0) { playCard(F, best[1]); takeEvents(F); continue; }
    const l = list(), id = JSON.stringify(l);
    if (y.safe || rolling(y.power, die(y), y.max, y.add, y.carry + y.doubles, l, id) > edge(y.power, l)) roll(F); else setPower(F);
    takeEvents(F);
  }
  return F.over;
}
const LIKE = { sew: 9, fang: 9, whelm: 8, coat: 8, skin: 8, pad: 7, dreams: 6, drawers: 6, hat: 6, cap: 6, arms: 6, stick: 5.5, party: 5, heal: 9, honey: 9, tmax: 6, badger: 6, hug: 6, lounge: 5, f2: 5, slap: 5, shrunk: 5, clawfee: 1, crit: 2, bag: 2 };
export function playRun(hero, skill = 1) {
  const run = newRun(hero);
  for (;;) {
    const door = run.doors[Math.floor(Math.random() * run.doors.length)], F = newFight(run, door);
    if (playFight(F, Math.random() < skill) !== 'won') return { won: false, floor: run.floor, gold: run.gold };
    winFight(run, F);
    if (isBoss(run)) return { won: true, floor: 6, gold: run.gold };
    const wear = (id) => { const old = run.gear[GEAR[id].slot]; if (!old || (LIKE[id] ?? 4) > (LIKE[old] ?? 4)) takeLoot(run, id); };
    door.gear.forEach(wear);
    const worth = (id) => (LIKE[id] ?? 3.5) - (isGear(id) ? LIKE[run.gear[GEAR[id].slot]] ?? (run.gear[GEAR[id].slot] ? 4 : 0) : (['heal', 'honey'].includes(id) && run.deck.includes(id) ? 8 : 0) - (runLevel(run) < run.floor + (run.room === 4) ? 1.5 : 0));
    const pick = rollLoot(run).sort((a, b) => worth(b) - worth(a))[0];
    isGear(pick) ? wear(pick) : takeLoot(run, pick);
    nextRoom(run);
  }
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const runs = +process.argv[2] || 600;
  for (const hero of ['bear', 'lizard']) for (const [name, skill] of [['uses cards well', 1], ['ignores cards in 1 of 4 fights', 0.75]]) {
    const all = Array.from({ length: runs }, () => playRun(hero, skill));
    console.log(hero.padEnd(7), name.padEnd(31), `wins ${Math.round((100 * all.filter((r) => r.won).length) / runs)}%`, `average gold ${Math.round(all.reduce((n, r) => n + r.gold, 0) / runs)}`, 'lost on level', [1, 2, 3, 4, 5, 6].map((f) => all.filter((r) => !r.won && r.floor === f).length).join(' '));
  }
}

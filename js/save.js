/* Progress on this device. Nothing leaves the browser. */
import { HEROES, MAIN } from './data.js';
const KEY = 'pungeon-save';
const blank = () => ({ gold: 0, heroes: ['bear'], hero: 'bear', seen: [], found: [], wins: 0, walks: 'full', run: null, at: 'main', fighting: null, stock: null, bought: [] });
export let save = blank();
export function load() {
  try {
    const old = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (old && typeof old === 'object') save = { ...blank(), ...old };
  } catch { /* Damaged or blocked storage starts fresh. */ }
  save.heroes = save.heroes.filter((id) => HEROES[id]);
  if (!save.heroes.includes('bear')) save.heroes.push('bear');
  if (!save.heroes.includes(save.hero)) save.hero = 'bear';
  seeOwn();
}
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* Private browsing. It lasts until the page closes. */ } }
export function erase() { const { walks } = save; save = { ...blank(), walks }; seeOwn(); store(); }
/** A character's own starting cards are never a mystery. */
function seeOwn() { save.heroes.forEach((id) => see(HEROES[id].unique.concat(MAIN.map((card) => `${id}:${card}`)))); }
export function see(ids) { save.seen = [...new Set([...save.seen, ...ids])]; }
export function find(id) { see([id]); if (!save.found.includes(id)) save.found.push(id); }

/* The screens. Rules live in rules.js, numbers and cards in data.js, pictures in art.js. */
import { paint, portrait } from './art.js';
import { levels, setLevels } from './audio/levels.js';
import { setSong } from './audio/engine.js';
import { play } from './audio/sounds.js';
import { BOSS_SONG, DUNGEON_SONG, TRAIL_SONG } from './audio/songs.js';
import { BADGERS, CARDS, COMING, FIGHTS_PER_LEVEL, GEAR, GOLD, HEROES, LOOT, MAIN, SLOTS, START_DECK, CARDS_PER_LEVEL, cardName, costText, isGear, lootName, price } from './data.js';
import { blocked, bothPay, canStore, costOf, gearConflict, isBoss, maxHp, newFight, newRun, nextRoom, playCard, roll, rollLoot, rollShop, runLevel, setPower, snapshot, storeCard, swapSpare, takeEvents, takeLoot, unstoreCard, winFight } from './rules.js';
import { erase, find, load, save, see, store } from './save.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let walk = null, F = null, moods = {}, busy = false, fast = false, chosen = -1, history = [], loot = null, picked = null, drops = [], earned = 0, page = 0, tab = 'gear', inspect = -1, before = 'main';

// ---------- The picture ----------
const canvas = $('scene');
let resized = true;
/** Matches the picture to its box. Only runs right before drawing, because resizing clears it. */
function fit() {
  if (!resized) return;
  resized = false;
  const { width, height } = $('view').getBoundingClientRect(); if (!width || !height) return;
  const ratio = width / height, wide = ratio > 256 / 150;
  const w = wide ? Math.min(460, Math.round(150 * ratio)) : 256, h = wide ? Math.round(w / ratio) : Math.round(256 / ratio);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}
new ResizeObserver(() => { resized = true; }).observe($('view'));
let lastStep = 0;
function frame(t) {
  fit();
  const run = save.run;
  paint(canvas, { at: save.at, hero: run?.hero ?? save.hero, floor: run?.floor ?? 1, boss: run && isBoss(run), foe: F?.foe.id, moods, walk }, t);
  if (walk) {
    if (walk.kind !== 'out' && t - lastStep > 300) { lastStep = t; play(['hall', 'stairs', 'throne'].includes(walk.kind) ? 'stone' : 'step'); }
    if (t - walk.at >= walk.time) arrive();
  }
  requestAnimationFrame(frame);
}
/** Plays a walk, then opens a screen. */
function go(kind, to, line) {
  save.at = to; store();
  const time = calm.matches || save.walks === 'off' ? 0 : save.walks === 'short' ? 900 : 2400;
  if (kind === 'out') play('tumble');
  if (!time) return show();
  walk = { kind, at: performance.now(), time };
  $('view').className = ''; $('ui').className = 'walk';
  $('ui').innerHTML = `<h2>${line}</h2><p class="soft">Tap the picture to skip</p>`;
}
function arrive() { if (walk) { walk = null; show(); } }
$('view').onclick = () => { if (walk) arrive(); else if (busy) fast = true; };

// ---------- Pieces ----------
const hero = () => save.run?.hero ?? save.hero;
const level = () => (F ? F.you.level : save.run ? runLevel(save.run) : 1);
const textOf = (id) => (isGear(id) ? GEAR[id].text : CARDS[id].text(level()));
const tagOf = (id) => (isGear(id) ? GEAR[id].slot : F && F.you.gear.includes('staff') && id === 'breath' ? `${costOf(F.you, id)[1]} Awe` : costText(id));
const card = (id, act, value, { on, foot, faded, who = hero() } = {}) => `<button class="card${on ? ' on' : ''}${faded ? ' faded' : ''}" data-act="${act}" data-value="${value}"><span>${lootName(id, who)}</span><small>${textOf(id)}</small><i>${foot ?? tagOf(id)}</i></button>`;
const big = (act, label, more = '') => `<button class="big" data-act="${act}" ${more}>${label}</button>`;
const button = (act, label, value = '', more = '') => `<button data-act="${act}" data-value="${value}" ${more}>${label}</button>`;
/** Fewer cards at a time on short screens, so nothing scrolls. */
const perPage = () => (innerHeight < 620 ? 6 : 9);
const gold = (n) => n.toLocaleString('en-US');

/** A pop-up. choices are [label, action, isMain]. */
function ask(title, body, choices = [['OK', null, true]]) {
  const el = $('dialog'); el.className = 'on';
  el.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${title}"><h2>${title}</h2>${body}${choices.map(([label, , main], i) => `<button ${main ? 'class="big"' : ''} data-choice="${i}">${label}</button>`).join('')}</div>`;
  el.onclick = (e) => { const b = e.target.closest('[data-choice]'); if (!b) return; play('tap'); el.className = ''; el.innerHTML = ''; choices[b.dataset.choice][1]?.(); };
  el.querySelector('[data-choice]')?.focus();
}

// ---------- Screens ----------
const SCREENS = {
  main: () => `<h2>Beware the Pungeon</h2><p class="soft">Realm of the Badger King</p>${save.run ? big('resume', 'Keep going') : big('start', 'Start a run')}
    <div class="two">${button('cards', 'All cards')}${button('rules', 'Rules')}${button('settings', 'Settings')}${button('suggest', 'Suggestion')}</div>
    ${save.run ? button('quit', 'Give up this run') : ''}<a class="link" href="https://grayrosecreations.github.io/game-hub/">Game Hub</a>`,

  camp() {
    const h = HEROES[save.hero];
    return `<h2>Who goes in?</h2><div class="heroes">${[...Object.keys(HEROES), ...COMING].map((id) => {
      const owned = save.heroes.includes(id), p = HEROES[id]?.price;
      return `<button data-act="hero" data-value="${id}" class="${save.hero === id ? 'on' : ''}" aria-label="${owned ? HEROES[id].name : 'Locked character'}"><canvas width="56" height="52" data-art="${id}" ${owned ? '' : 'data-shadow'}></canvas>${owned ? HEROES[id].name : p ? `${gold(p)} gold` : 'Locked'}</button>`;
    }).join('')}</div>
    <p><b>${h.name}</b> (${h.short}). ${h.about} ${30 + h.hp} Health, ${h.armor} armor, ${h.claw} Claw, ${h.awe} Awe.</p>
    ${big('leave', 'Head out')}${button('home', 'Back')}`;
  },

  shop() {
    const packed = save.bought, gear = packed.filter(isGear).length;
    return `<h2>The wandering merchant</h2><p class="soft">These last for this run only. Packed: ${gear} of ${GOLD.shopGear} gear, ${packed.length - gear} of ${GOLD.shopCards} cards.</p>
      <div class="three">${save.stock.map((id) => card(id, 'buy', id, { on: packed.includes(id), foot: packed.includes(id) ? 'Packed' : `${price(id)} gold` })).join('')}</div>${big('enter', 'Enter the dungeon')}`;
  },

  doors() {
    const run = save.run, bag = button('bag', 'Open your bag');
    if (isBoss(run)) return `<h2>The throne room</h2><p>King Honey BADger is behind this door. There is no way around him.</p><div class="two">${bag}${big('door', 'Go in', 'data-value="0"')}</div>`;
    return `<h2>Level ${run.floor}, fight ${run.room} of ${FIGHTS_PER_LEVEL}</h2><p>Pick a door. You fight whatever is behind it.</p>
      <div class="three">${run.doors.map((d, i) => `<button class="slot" data-act="door" data-value="${i}"><span>${BADGERS[d.id].hint}${d.gear.length ? '<br><b style="color:var(--honey)">Something glints</b>' : ''}</span></button>`).join('')}</div>
      <div class="two">${bag}${button('home', 'Take a break')}</div>`;
  },

  fight: () => '<button id="say" data-act="log"></button><div class="hand" id="hand"></div><div class="three" id="moves"></div>',

  loot() {
    return `<h2>You won. Pick 1</h2><p class="soft">${earned} gold earned.${drops.length ? ` The badger dropped ${drops.map((id) => GEAR[id].name).join(' and ')} too.` : ''}</p>
      <div class="three">${loot.map((id) => card(id, 'pick', id, { on: picked === id })).join('')}</div>${big('keep', 'Keep it', picked ? '' : 'disabled')}`;
  },

  bag() {
    const run = save.run, has = run.gear.Bag === 'bag', next = START_DECK + CARDS_PER_LEVEL * runLevel(run) - run.deck.length;
    const tabs = `<div class="two"><button data-act="tab" data-value="gear" class="${tab === 'gear' ? 'on' : ''}">Gear</button><button data-act="tab" data-value="deck" class="${tab === 'deck' ? 'on' : ''}">Deck (${run.deck.length})</button></div>`;
    if (tab === 'gear') return `${tabs}<div class="three">${SLOTS.map((slot) => {
      const worn = run.gear[slot], spare = run.spare[slot];
      return `<div class="slot"><b>${worn ? GEAR[worn].name : slot}</b>${worn ? GEAR[worn].text : '<span class="soft">Empty</span>'}${spare ? button('swap', `Swap: ${GEAR[spare].name}`, slot, 'style="font-size:.8rem;width:100%;margin-top:4px"') : ''}</div>`;
    }).join('')}</div>${big('unbag', 'Close bag')}`;
    const size = perPage(), pages = Math.ceil(run.deck.length / size); page = Math.min(page, pages - 1);
    const id = run.deck[inspect];
    return `${tabs}<div class="three">${run.deck.slice(page * size, page * size + size).map((x, i) => button('inspect', cardName(x, run.hero), page * size + i, `style="font:700 .85rem/1.1 'Atkinson Hyperlegible',sans-serif" ${inspect === page * size + i ? 'class="on"' : ''}`)).join('')}</div>
      <p style="min-height:2.7em">${id ? `<b>${costText(id)}.</b> ${textOf(id)}` : `Level ${runLevel(run)}. ${runLevel(run) < 5 ? `${next} more deck card${next === 1 ? '' : 's'} to level up.` : 'Top level.'}`}</p>
      ${has ? `<div class="three">${run.stored.map((x, i) => button('unstore', `Take out ${cardName(x, run.hero)}`, i, 'style="font-size:.85rem"')).join('')}${button('stash', 'Store in bag', '', id && canStore(run) ? '' : 'disabled')}</div>` : ''}
      <div class="row">${button('page', 'Back', -1, page ? '' : 'disabled')}<span>${page + 1} of ${pages}</span>${button('page', 'Next', 1, page < pages - 1 ? '' : 'disabled')}</div>${big('unbag', 'Close bag')}`;
  },

  cards() {
    const all = library(), size = perPage(), pages = Math.ceil(all.length / size), here = all.slice(page * size, page * size + size), count = all.filter((x) => x.seen).length;
    return `<div class="row"><h2>All cards</h2><span class="soft">${count} of ${all.length} seen</span></div>
      <div class="three">${here.map((x) => (x.seen ? card(x.id, 'none', '', { who: x.who }) : '<div class="card unseen" role="img" aria-label="Not seen yet">?</div>')).join('')}</div>
      <div class="row">${button('page', 'Back', -1, page ? '' : 'disabled')}<span>${page + 1} of ${pages}</span>${button('page', 'Next', 1, page < pages - 1 ? '' : 'disabled')}</div>${button('home', 'Close')}`;
  },

  lose: () => `<h2>Badgered out</h2><p>The badgers rolled you all the way back to camp. Your deck, gear and level are gone.</p><p>You keep your <b>${gold(save.gold)} gold</b>.</p>${big('start', 'Try again')}${button('home', 'Main page')}`,
  win: () => `<h2>The King is un-throned</h2><p>You beat King Honey BADger and earned ${GOLD.king} extra gold. Wins so far: ${save.wins}.</p><p>You have <b>${gold(save.gold)} gold</b>.</p>${big('start', 'Start a new run')}${button('home', 'Main page')}`
};
function library() {
  const list = [];
  for (const [who, h] of Object.entries(HEROES)) {
    MAIN.forEach((id) => list.push({ id, who, seen: save.seen.includes(`${who}:${id}`) }));
    [...h.unique, ...h.loot, ...h.gear].forEach((id) => list.push({ id, who, seen: save.seen.includes(id) }));
  }
  [...LOOT.filter((id) => !MAIN.includes(id)), ...Object.keys(GEAR).filter((id) => !GEAR[id].hero)].forEach((id) => list.push({ id, who: 'bear', seen: save.seen.includes(id) }));
  return list;
}
function show() {
  const at = save.at, run = save.run;
  $('view').className = at === 'fight' ? 'fighting' : '';
  $('ui').className = ''; $('ui').innerHTML = SCREENS[at]();
  $('ui').querySelectorAll('[data-art]').forEach((el) => portrait(el, el.dataset.art, 'shadow' in el.dataset));
  const place = run && ['doors', 'fight', 'loot', 'bag'].includes(at);
  $('bar').innerHTML = `<span>Gold <b>${gold(save.gold)}</b></span>${place ? `<span>Health <b>${Math.max(0, at === 'fight' ? F?.you.hp ?? run.hp : run.hp)}/${maxHp(run)}</b></span><span>Level <b>${runLevel(run)}</b></span>` : ''}<button data-act="mute" aria-pressed="${!levels.isMuted}">${levels.isMuted ? 'Sound off' : 'Sound on'}</button>`;
  setSong(!place && !(run && at === 'doors') ? TRAIL_SONG : isBoss(run) ? BOSS_SONG : DUNGEON_SONG);
  store();
  if (at !== 'fight') return;
  hud(snapshot(F)); showHand();
  if (busy || !F.events.length) return;
  const worn = F.foe.gear.map((id) => GEAR[id].name);
  history = [`${F.foe.name} wakes up${worn.length ? `, wearing ${worn.join(' and ')}` : ''}`];
  playback();
}

// ---------- The fight ----------
function sideHtml(name) { return `<div class="life"><b>${name}</b><div class="meter"><span></span></div><p></p></div><div class="power"><i></i><hr><span></span><em></em></div><div class="chips"></div><div class="dice"></div>`; }
function hud(snap) {
  for (const key of ['you', 'foe']) {
    const s = snap[key], el = $(key), q = (x) => el.querySelector(x);
    q('.meter span').style.width = `${(100 * s.hp) / s.maxHp}%`;
    q('.life p').innerHTML = `${s.hp}/${s.maxHp}<br><span style="color:var(--claw)">${s.claw} Claw</span>${s.maxAwe ? ` <span style="color:var(--awe)">${s.awe} Awe</span>` : ''}`;
    q('.power').className = `power${s.bust ? ' bust' : ''}`;
    q('.power span').style.height = `${Math.min(100, (100 * s.power) / s.max)}%`;
    q('.power em').textContent = s.bust ? 'X' : s.power; q('.power i').textContent = s.max;
    const stop = q('hr'); stop.style.display = key === 'foe' ? '' : 'none'; if (key === 'foe') stop.style.bottom = `${(100 * F.foe.stop) / s.max}%`;
    q('.chips').innerHTML = [s.done && !s.bust && 'Set', s.bust && 'Bust', s.armor && `${s.armor} armor`, s.guard && `Block ${s.guard}`, s.bonus && `+${s.bonus} damage`, s.double && 'Double roll', s.add && `+${s.add} each roll`, s.safe && 'Bust undo', s.minion && 'Minion', ...s.totems.map((id) => CARDS[id].name.split(' ')[0])].filter(Boolean).slice(0, 5).map((x) => `<span>${x}</span>`).join('');
  }
}
function showHand() {
  if (!F || F.over) return;
  const y = F.you, hand = y.hand, id = hand[chosen], why = id && blocked(F, id), row = Math.min(4, Math.max(3, hand.length));
  const el = $('hand'); el.style.setProperty('--n', hand.length > 6 ? 5 : hand.length > 4 ? 3 : row); el.className = `hand${hand.length > 3 ? ' many' : ''}`;
  el.innerHTML = hand.map((x, i) => card(x, 'choose', i, { on: i === chosen, faded: blocked(F, x) })).join('');
  if (id) $('say').innerHTML = `<span><b>${cardName(id, y.hero)}.</b> ${why ? `${why}.` : `${textOf(id)}.`}</span>`;
  const s = snapshot(F).you, dice = `${s.double ? '2' : ''}d${s.die}`, off = busy ? 'disabled' : '';
  $('moves').className = id && bothPay(F, id) ? 'two' : 'three';
  $('moves').innerHTML = (id && bothPay(F, id) ? big('use', `Play: ${CARDS[id].cost[2]} Claw`, `data-value="claw" ${off || (why ? 'disabled' : '')}`) + big('use', `Play: ${CARDS[id].cost[2]} Awe`, `data-value="awe" ${off || (why ? 'disabled' : '')}`) : big('use', 'Play', id && !why && !busy ? '' : 'disabled'))
    + `<button class="big" data-act="roll" ${off}>Roll ${dice}</button><button class="big blue" data-act="set" ${off}>Set</button>`;
}
const wait = (ms) => new Promise((done) => { const end = performance.now() + ms; (function tick() { fast || performance.now() >= end ? done() : setTimeout(tick, 25); })(); });
const mood = (who, kind) => { moods = { ...moods, [who]: { kind, at: performance.now() } }; };
function pop(who, text) { const el = document.createElement('div'); el.className = 'pop'; el.textContent = text; $(who).append(el); setTimeout(() => el.remove(), 800); }
/** Shows everything that just happened, one step at a time. */
async function playback() {
  busy = true; fast = false; chosen = -1; showHand();
  for (const e of takeEvents(F)) {
    const other = e.who === 'you' ? 'foe' : 'you', box = e.who && $(e.who).querySelector('.dice');
    if (e.text) { $('say').textContent = e.text + (e.detail ? `. ${e.detail}` : ''); history.push(e.text); }
    if (e.type === 'round') { moods = {}; document.querySelectorAll('.dice').forEach((d) => { d.innerHTML = ''; }); play('round'); hud(e.snap); await wait(420); continue; }
    if (e.type === 'roll') {
      mood(e.who, 'roll'); play('roll', e.sides, e.dice.length); box.innerHTML = e.dice.map(() => '<b class="rolling">?</b>').join(''); await wait(300);
      box.innerHTML = e.dice.map((n) => `<b>${n}</b>`).join(''); play('land', e.snap[e.who].power); hud(e.snap); await wait(380); continue;
    }
    hud(e.snap);
    if (e.type === 'card') { play(e.who === 'you' ? 'card' : 'foeCard'); await wait(e.who === 'you' ? 420 : 750); }
    if (e.type === 'effect' && e.text) await wait(350);
    if (e.type === 'set') { play('set'); await wait(380); }
    if (e.type === 'bust') { mood(e.who, 'bust'); play('bust'); pop(e.who, 'Bust!'); await wait(650); }
    if (e.type === 'win') { mood(e.who, 'attack'); await wait(260); }
    if (e.type === 'tie') { play('tie'); await wait(500); }
    if (e.type === 'block') { play('block'); pop(e.who, 'Block'); await wait(500); }
    if (e.type === 'hurt') { if (moods[other]?.kind !== 'attack') mood(other, 'attack'); mood(e.who, 'hurt'); play(e.who === 'you' ? 'hurt' : 'hit'); pop(e.who, `-${e.amount}`); await wait(600); }
    if (e.type === 'won') { mood('foe', 'down'); mood('you', 'cheer'); play('won'); await wait(1100); }
    if (e.type === 'lost') { mood('you', 'down'); mood('foe', 'cheer'); play('lost'); await wait(1300); }
  }
  busy = false; hud(snapshot(F));
  if (F.over) return finish();
  if (!moods.you || moods.you.kind !== 'bust') moods = {};
  showHand();
}
function begin(index) {
  save.fighting = index; F = newFight(save.run, save.run.doors[index]); moods = {}; chosen = -1; history = [];
  $('you').innerHTML = sideHtml(F.you.name); $('foe').innerHTML = sideHtml(F.foe.name);
}
function finish() {
  const run = save.run, boss = F.foe.king, won = F.over === 'won';
  save.fighting = null;
  if (!won) { F = null; save.run = null; return go('out', 'lose', 'Out you go'); }
  earned = winFight(run, F); save.gold += earned; drops = [...F.foe.gear]; F = null; play('coin');
  drops.forEach(find);
  if (boss) { save.wins++; save.run = null; return go('home', 'win', 'Home before supper'); }
  loot = rollLoot(run); see(loot); picked = null; save.at = 'loot'; save.loot = { loot, drops, earned }; play('chest'); show(); takeDrops([...drops]);
}
/** Gear from the badger is a bonus, so it can also be left behind. */
function takeDrops(left) {
  const id = left.shift(); if (!id) return;
  wear(id, () => { save.loot.drops = left.slice(); show(); takeDrops(left); }, true);
}
/** Puts gear on. Asks first if that slot is taken. */
function wear(id, done, isBonus) {
  const run = save.run, clash = gearConflict(run, id), take = (how) => () => { takeLoot(run, id, how); play('pick'); done(); };
  if (!clash) return run.gear[GEAR[id].slot] === id ? done() : take('wear')();
  const old = GEAR[clash.worn], item = GEAR[id], both = `<p><b>New: ${item.name}</b><br>${item.text}</p><p><b>Wearing: ${old.name}</b><br>${old.text}</p>`;
  const cancel = isBonus ? ['Leave it behind', done] : ['Go back', null];
  if (clash.canStore) return ask('Wear it or store it?', both, [[`Wear ${item.name}`, take('swap'), true], [`Store it, keep ${old.name}`, take('store')], cancel]);
  ask('Replace your gear?', `${both}<p>${old.name} will be thrown away. Are you sure?</p>`, [['Yes, replace it', take('wear'), true], cancel]);
}
function moveOn() {
  const run = save.run, way = nextRoom(run); loot = null; save.loot = null;
  go(way, 'doors', way === 'hall' ? 'Deeper into the dungeon' : way === 'stairs' ? `Down to level ${run.floor}` : 'Down to the throne room');
}

// ---------- Rules, settings, suggestions ----------
const RULES = [
  ['Rounds', 'You and the badger roll at the same time. Each roll adds to your power bar: yours is on the left, the badger\u2019s is on the right. Set to lock your power in. Go over the max and you bust.', 'The higher power wins the round and deals damage. On a tie, or if you both bust, you both take half damage. The dashed line shows where the badger stops rolling.'],
  ['Cards', 'You hold 3 cards. Tap one to read it, then play it before you roll or set. Used cards go to your discard pile and come back when your deck runs out.', '\u201cWin\u201d means it only works if you win that round. \u201cAny\u201d means you can pay with Claw or Awe.'],
  ['Claw, Awe and Health', 'Claw pays for physical cards and comes back each round. Awe pays for magic and refills after the fight.', 'Health does not refill between fights. Only cards, gear and leveling up bring it back. Armor and blocks cut damage, but every hit deals at least 1.'],
  ['Loot and levels', `Every win lets you pick 1 of 3. Deck cards join your deck, and every ${CARDS_PER_LEVEL} of them raise your level. Gear is always on, one of each type, and does not change your level.`, 'If a badger wears gear, you get that as a bonus.'],
  ['The dungeon', `There are 5 levels with ${FIGHTS_PER_LEVEL} fights each, then King Honey BADger. Lose and you start over, but you keep your gold.`, 'Gold buys new characters, and gear or cards to start a run with. The merchant only sells things you have found before.']
];
function rules(i = 0) {
  const [title, ...text] = RULES[i], last = i === RULES.length - 1;
  ask(`Rules: ${title}`, `<div class="page">${text.map((x) => `<p>${x}</p>`).join('')}</div>`, [[last ? 'Done' : `Next (${i + 1} of ${RULES.length})`, last ? null : () => rules(i + 1), true], ...(last ? [] : [['Close', null]])]);
}
function settings() {
  const pick = (id, label, value, options) => `<label>${label}<select id="${id}">${options.map((x) => `<option value="${x}" ${x === value ? 'selected' : ''}>${x[0].toUpperCase() + x.slice(1)}</option>`).join('')}</select></label>`;
  ask('Settings', pick('sound', 'Sound effects', levels.isMuted ? 'off' : levels.sound, ['off', 'quiet', 'normal']) + pick('music', 'Music', levels.isMuted ? 'off' : levels.music, ['off', 'quiet', 'normal']) + pick('walks', 'Walking scenes', save.walks, ['full', 'short', 'off']),
    [['Done', show, true], ['Erase all progress', () => ask('Erase everything?', '<p>This deletes your gold, characters, cards and current run on this device. It cannot be undone.</p>', [['Keep my progress', null, true], ['Erase it', () => { erase(); F = null; show(); }]])]]);
  for (const kind of ['sound', 'music']) $(kind).onchange = (e) => setLevels({ ...(levels.isMuted && { sound: 'off', music: 'off' }), [kind]: e.target.value, isMuted: false });
  $('walks').onchange = (e) => { save.walks = e.target.value; store(); };
}

// ---------- What buttons do ----------
const open = (at) => { save.at = at; show(); };
const ACTS = {
  none() {},
  mute() { setLevels({ isMuted: !levels.isMuted }); const b = $('bar').querySelector('[data-act=mute]'); b.textContent = levels.isMuted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', !levels.isMuted); },
  start: () => go('trail', 'camp', 'Up the trail to camp'),
  resume() { save.at = before === 'main' ? 'doors' : before; if (save.at === 'loot' && !loot) save.at = 'doors'; show(); },
  quit: () => ask('Give up this run?', '<p>You lose your deck, gear and level. You keep your gold.</p>', [['Keep playing', null, true], ['Give up', () => { save.run = null; open('main'); }]]),
  cards() { page = 0; open('cards'); }, rules: () => rules(), settings,
  suggest: () => ask('Send a suggestion', '<textarea rows="4" maxlength="2000" aria-label="Your suggestion"></textarea><p class="soft">Sending is not available yet.</p>', [['Close', null, true]]),
  home() { if (save.run && ['doors', 'bag'].includes(save.at)) before = 'doors'; open('main'); },
  hero(id) {
    if (save.heroes.includes(id)) { save.hero = id; save.stock = null; return show(); }
    const h = HEROES[id];
    if (!h) return ask('Still a mystery', '<p>This character is not ready yet, so you only get to see the shadow.</p>');
    if (save.gold < h.price) return ask('Not enough gold', `<p>Unlocking this character takes ${gold(h.price)} gold. You have ${gold(save.gold)}.</p>`);
    ask('Unlock this character?', `<p>It costs ${gold(h.price)} gold and is yours for good.</p>`, [['Unlock', () => { save.gold -= h.price; save.heroes.push(id); save.hero = id; save.stock = null; see([...h.unique, ...MAIN.map((x) => `${id}:${x}`)]); play('won'); show(); }, true], ['Not now', null]]);
  },
  leave() {
    save.bought = save.bought ?? [];
    if (!save.stock) { save.stock = rollShop(save.found, save.hero); save.bought = []; }
    if (!save.stock.length) return ACTS.enter();
    go('night', 'shop', 'Something is parked by the trail');
  },
  buy(id) {
    const packed = save.bought;
    if (packed.includes(id)) { save.bought = packed.filter((x) => x !== id); save.gold += price(id); return show(); }
    if (packed.filter((x) => isGear(x) === isGear(id)).length >= (isGear(id) ? GOLD.shopGear : GOLD.shopCards)) return ask('Your pack is full', `<p>You can bring ${isGear(id) ? `${GOLD.shopGear} piece of gear` : `${GOLD.shopCards} deck cards`} into a run.</p>`);
    if (save.gold < price(id)) { play('no'); return ask('Not enough gold', `<p>That costs ${price(id)} gold. You have ${gold(save.gold)}.</p>`); }
    save.gold -= price(id); packed.push(id); play('coin'); show();
  },
  enter() { save.run = newRun(save.hero, save.bought); save.stock = null; save.bought = []; go('enter', 'doors', 'Into the Pungeon'); },
  bag() { tab = 'gear'; page = 0; inspect = -1; open('bag'); }, unbag: () => open('doors'),
  tab(v) { tab = v; page = 0; inspect = -1; show(); }, page(v) { page += +v; inspect = -1; show(); }, inspect(v) { inspect = +v; show(); },
  swap(slot) { swapSpare(save.run, slot); show(); }, stash() { storeCard(save.run, inspect); inspect = -1; show(); }, unstore(i) { unstoreCard(save.run, +i); show(); },
  door(i) { play('door'); begin(+i); go('hall', 'fight', isBoss(save.run) ? 'The King looks up' : 'The snoring stops'); },
  choose(i) { if (busy) return; chosen = chosen === +i ? -1 : +i; showHand(); if (chosen < 0) $('say').textContent = history.at(-1) ?? ''; },
  use(v) { if (!busy && playCard(F, chosen, v)) playback(); },
  roll() { if (!busy) { roll(F); playback(); } }, set() { if (!busy) { setPower(F); playback(); } },
  log: () => ask('What happened', `<div class="page">${history.slice(-9).map((x) => `<p>${x}</p>`).join('') || '<p>Nothing yet.</p>'}</div>`),
  pick(id) { picked = id; show(); },
  keep() { const id = picked; if (!id) return; const done = () => { find(id); moveOn(); }; isGear(id) ? wear(id, done) : (takeLoot(save.run, id), done()); }
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled || walk) return;
  if (!['roll', 'set', 'use', 'none', 'buy'].includes(b.dataset.act)) play('tap');
  ACTS[b.dataset.act](b.dataset.value);
});
load();
if (save.at === 'fight' && save.run && save.fighting !== null) begin(save.fighting);
else if (save.at === 'loot' && save.run && save.loot) ({ loot, drops, earned } = save.loot);
else if (save.at === 'fight' || (['doors', 'bag', 'loot'].includes(save.at) && !save.run)) save.at = 'main';
else if (save.at === 'shop' && !save.stock) save.at = 'camp';
else if (save.at === 'cards') save.at = 'main';
show(); requestAnimationFrame(frame);

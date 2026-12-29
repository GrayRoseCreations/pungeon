import { canPlay, note, rush, tune } from './engine.js';
const SOUNDS = {
  tap: () => note(660, 520, 0, 0.05, 0.12),
  pick: () => tune([523, 659], 0.05, 0.08, 0.16),
  no: () => tune([220, 185], 0.09, 0.1, 0.2, 'triangle'),
  step: () => { rush(500, 200, 0, 0.06, 0.25); note(120, 80, 0, 0.05, 0.12, 'triangle'); },
  stone: () => { rush(1400, 500, 0, 0.05, 0.22); note(190, 120, 0, 0.05, 0.12, 'triangle'); },
  door: () => { note(90, 150, 0, 0.5, 0.2, 'sawtooth'); rush(300, 120, 0.4, 0.25, 0.6); },
  round: () => tune([392, 523], 0.09, 0.12, 0.18, 'triangle'),
  roll: (sides, dice) => { for (let i = 0; i < 4 * dice; i++) rush(2600 - sides * 80 + Math.random() * 500, 900, (i * 0.07) / dice, 0.04, 0.4); },
  land: (total) => { rush(1200, 300, 0, 0.07, 0.5); note(180 + total * 22, 160 + total * 22, 0, 0.1, 0.2, 'triangle'); },
  card: () => { rush(3000, 1200, 0, 0.09, 0.25); tune([523, 659, 784], 0.05, 0.1, 0.18); },
  foeCard: () => { rush(1500, 500, 0, 0.09, 0.25); tune([330, 294, 247], 0.06, 0.1, 0.18, 'sawtooth'); },
  set: () => { note(392, 392, 0, 0.08, 0.22); note(588, 588, 0.09, 0.24, 0.22, 'triangle'); },
  bust: () => { rush(1800, 90, 0, 0.5, 0.8); note(300, 40, 0, 0.45, 0.3, 'sawtooth'); },
  hit: () => { rush(1000, 150, 0, 0.18, 0.7); note(330, 98, 0.02, 0.22, 0.3); },
  hurt: () => { rush(700, 100, 0, 0.2, 0.8); note(196, 70, 0, 0.25, 0.3, 'sawtooth'); },
  block: () => { note(880, 1320, 0, 0.09, 0.2); note(1760, 1500, 0.06, 0.2, 0.12, 'sine'); },
  tie: () => { note(500, 1500, 0, 0.08, 0.25); rush(2000, 400, 0.03, 0.14, 0.4); },
  won: () => { tune([523, 659, 784, 1047], 0.1, 0.13, 0.22); tune([262, 330, 392], 0.2, 0.2, 0.16, 'triangle'); },
  lost: () => { tune([392, 370, 349], 0.22, 0.2, 0.18, 'sawtooth'); note(330, 196, 0.66, 0.7, 0.18, 'sawtooth'); },
  coin: () => { note(988, 988, 0, 0.07, 0.18); note(1319, 1319, 0.07, 0.28, 0.18); },
  chest: () => { note(140, 220, 0, 0.2, 0.2, 'sawtooth'); tune([659, 784, 988, 1319], 0.07, 0.16, 0.16, 'square', 0.18); },
  tumble: () => { for (let i = 0; i < 6; i++) note(400 - i * 40, 120, i * 0.16, 0.12, 0.22); }
};
export function play(name, ...args) { if (canPlay()) SOUNDS[name](...args); }

import { setVolumes } from './engine.js';
/** How loud things are. All GrayRose Creations games share this choice, so it only has to be made once. */
const VOLUME = { off: 0, quiet: 0.35, normal: 1 }, KEY = 'grayrose-audio', valid = (v) => (v in VOLUME ? v : 'normal');
export let levels = { sound: 'normal', music: 'normal', isMuted: false };
try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; levels = { sound: valid(s.sound), music: valid(s.music), isMuted: s.isMuted === true }; } catch { /* Storage is blocked. The choice then lasts until the page closes. */ }
const apply = () => setVolumes({ effects: levels.isMuted ? 0 : VOLUME[levels.sound], music: levels.isMuted ? 0 : VOLUME[levels.music] });
apply();
export function setLevels(change) {
  levels = { ...levels, ...change };
  apply();
  try { localStorage.setItem(KEY, JSON.stringify(levels)); } catch { /* As above. */ }
}

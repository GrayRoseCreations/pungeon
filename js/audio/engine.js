/*
 * Sound effects and 8-bit music, made from simple waves, so there are no files to load.
 * This file is the same in every GrayRose Creations game. Each game has its own sounds.ts and songs.ts.
 */
let context = null;
let effects = null;
let music = null;
let hiss = null;
const volumes = { effects: 1, music: 1 };
export function setVolumes(next) {
    Object.assign(volumes, next);
    if (!context)
        return;
    effects.gain.setTargetAtTime(volumes.effects, context.currentTime, 0.02);
    music.gain.setTargetAtTime(volumes.music, context.currentTime, 0.05);
}
export const canPlay = () => context?.state === 'running' && volumes.effects > 0;
/** Uses the given context for everything from now on. Tests pass one that renders to a file. */
export function attach(next) {
    context = next;
    const channel = (volume) => {
        const gain = next.createGain();
        gain.gain.value = volume;
        gain.connect(next.destination);
        return gain;
    };
    effects = channel(volumes.effects);
    music = channel(volumes.music);
    hiss = next.createBuffer(1, next.sampleRate, next.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++)
        data[i] = Math.random() * 2 - 1;
}
// Browsers only allow sound after the first tap or key press.
if (typeof window !== 'undefined') {
    const wake = () => {
        if (!context && 'AudioContext' in window)
            attach(new AudioContext());
        if (context && context.state !== 'running')
            context.resume().catch(() => { });
    };
    for (const event of ['pointerdown', 'pointerup', 'click', 'keydown'])
        window.addEventListener(event, wake, true);
}
// Sound effects
function fade(start, length, volume, to = effects) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    gain.connect(to);
    return gain;
}
/** A note that can slide from one pitch to another. Times are in seconds from now. */
export function note(from, to, at, length, volume = 0.3, type = 'square') {
    const start = context.currentTime + at;
    const wave = context.createOscillator();
    wave.type = type;
    wave.frequency.setValueAtTime(from, start);
    wave.frequency.exponentialRampToValueAtTime(to, start + length);
    wave.connect(fade(start, length, volume));
    wave.start(start);
    wave.stop(start + length + 0.02);
}
/** A burst of noise, from a rumble (low pitch) to a hiss (high pitch). */
export function rush(from, to, at, length, volume = 0.4) {
    const start = context.currentTime + at;
    const source = context.createBufferSource();
    source.buffer = hiss;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    source.connect(filter).connect(fade(start, length, volume));
    source.start(start, Math.random() * 0.5);
    source.stop(start + length + 0.02);
}
export const tune = (pitches, gap, length, volume = 0.25, type = 'square', at = 0) => pitches.forEach((pitch, i) => note(pitch, pitch, at + i * gap, length, volume, type));
const LETTERS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const semitone = (name) => LETTERS[name[0]] + (name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0);
/** The note's number, where 69 is A4. */
export function pitchOf(name) {
    const pitch = semitone(name) + 12 * (Number(name[name.length - 1]) + 1);
    if (!Number.isInteger(pitch))
        throw new Error(`Unknown note ${name}`);
    return pitch;
}
/** Root and the steps above it for names such as C, Am, G7 and Bdim. */
export function chordOf(name) {
    const [, root, kind] = /^([A-G][#b]?)(m|7|dim)?$/.exec(name) ?? [];
    if (!root)
        throw new Error(`Unknown chord ${name}`);
    return { root: (semitone(root) + 12) % 12, steps: kind === 'm' ? [0, 3, 7] : kind === 'dim' ? [0, 3, 6] : kind === '7' ? [0, 4, 7, 10] : [0, 4, 7] };
}
const hertz = (pitch) => 440 * 2 ** ((pitch - 69) / 12);
/** A square wave with a narrower pulse has the thin, reedy sound of old game consoles. */
const pulses = new WeakMap();
function pulse(width) {
    // A wave only works in the context it was made in.
    const made = pulses.get(context) ?? new Map();
    pulses.set(context, made);
    let wave = made.get(width);
    if (!wave) {
        const real = new Float32Array(32);
        for (let n = 1; n < real.length; n++)
            real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * width);
        wave = context.createPeriodicWave(real, new Float32Array(32));
        made.set(width, wave);
    }
    return wave;
}
function tone(output, pitch, start, length, volume, width) {
    const wave = context.createOscillator();
    if (width === 'triangle')
        wave.type = 'triangle';
    else
        wave.setPeriodicWave(pulse(width));
    wave.frequency.value = hertz(pitch);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.008);
    gain.gain.linearRampToValueAtTime(volume * 0.6, start + Math.max(0.03, length * 0.7));
    gain.gain.linearRampToValueAtTime(0, start + length);
    wave.connect(gain).connect(output);
    wave.start(start);
    wave.stop(start + length + 0.01);
}
function drum(output, kind, start) {
    if (kind === 'k') {
        const wave = context.createOscillator();
        wave.type = 'triangle';
        wave.frequency.setValueAtTime(160, start);
        wave.frequency.exponentialRampToValueAtTime(45, start + 0.1);
        wave.connect(fade(start, 0.14, 0.24, output));
        wave.start(start);
        wave.stop(start + 0.16);
        return;
    }
    const source = context.createBufferSource();
    source.buffer = hiss;
    const filter = context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = kind === 's' ? 1400 : 7000;
    source.connect(filter).connect(fade(start, kind === 's' ? 0.12 : 0.04, kind === 's' ? 0.09 : 0.035, output));
    source.start(start, Math.random() * 0.5, 0.2);
}
/** Every note in a line, with when it starts and how long it is held, both as part of the bar. */
export function readLine(line, swing = 0) {
    const words = line.trim().split(/\s+/);
    const when = (i) => (i + (swing && i % 2 === 1 ? swing : 0)) / words.length;
    return words.flatMap((word, i) => {
        if (word === '-' || word === '.')
            return [];
        let end = i + 1;
        while (words[end] === '-')
            end++;
        return [{ word, at: when(i), length: when(end) - when(i) }];
    });
}
export function playBar(song, count, start, output) {
    const index = count % song.chords.length;
    // Four times through before it repeats exactly: plain, fuller, lead resting for the first half, fuller.
    const pass = Math.floor(count / song.chords.length) % 4;
    const isResting = pass === 2 && index < song.chords.length / 2;
    const { root, steps } = chordOf(song.chords[index]);
    const from = (lines) => lines[index % lines.length];
    const read = (line) => readLine(line, song.swing).map(({ word, at, length }) => ({ word, start: start + at * song.bar, length: length * song.bar }));
    if (!isResting)
        for (const n of read(song.lead[index])) {
            const pitch = pitchOf(n.word);
            tone(output, pitch, n.start, n.length * 0.92, 0.075, pass % 2 === 1 ? 0.5 : 0.25);
            tone(output, pitch, n.start + song.bar * 0.1875, n.length * 0.8, 0.018, 0.25);
        }
    for (const n of read(from(song.bass))) {
        const step = { 1: 0, 3: steps[1], 5: steps[2], 8: 12 }[n.word];
        // Keeps the bass between E2 and D#3.
        tone(output, 40 + ((root + 8) % 12) + step, n.start, n.length * 0.9, 0.15, 'triangle');
    }
    for (const n of read(from(song.chime))) {
        const step = Number(n.word);
        tone(output, 60 + root - (root > 6 ? 12 : 0) + steps[step % steps.length] + 12 * Math.floor(step / steps.length), n.start, n.length * 0.6, isResting ? 0.045 : 0.022, 0.125);
    }
    for (const n of read(from(song.drums)))
        for (const kind of n.word)
            drum(output, kind, n.start);
}
let wanted = null;
let playing = null;
/** Changes the music. The same song keeps going without a break. */
export function setSong(song) { wanted = song; }
function stopSong() {
    if (!playing)
        return;
    const { output } = playing;
    output.gain.setTargetAtTime(0, context.currentTime, 0.08);
    setTimeout(() => output.disconnect(), 600);
    playing = null;
}
function keepPlaying() {
    if (context?.state !== 'running')
        return;
    const song = volumes.music > 0 && !document.hidden ? wanted : null;
    if (playing && playing.song !== song)
        stopSong();
    if (!song)
        return;
    const now = context.currentTime;
    if (!playing) {
        const output = context.createGain();
        output.connect(music);
        playing = { song, output, next: now + 0.15, count: 0 };
    }
    // A busy device can fall behind. Carry on from now instead of rushing to catch up.
    if (playing.next < now)
        playing.next = now + 0.05;
    while (playing.next < now + 0.6) {
        playBar(song, playing.count++, playing.next, playing.output);
        playing.next += song.bar;
    }
}
if (typeof window !== 'undefined')
    setInterval(keepPlaying, 150);

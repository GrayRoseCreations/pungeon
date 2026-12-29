import test from 'node:test';
import assert from 'node:assert/strict';
import { chordOf, pitchOf, readLine } from '../js/audio/engine.js';
import * as songs from '../js/audio/songs.js';
test('every song can be played', () => {
  for (const [name, song] of Object.entries(songs)) {
    assert.equal(song.lead.length, song.chords.length, name); song.chords.forEach(chordOf);
    for (const line of song.lead) for (const { word } of readLine(line)) pitchOf(word);
    for (const line of song.bass) for (const { word } of readLine(line)) assert.match(word, /^[1358]$/);
    for (const line of song.drums) for (const { word } of readLine(line)) assert.match(word, /^[ksh]+$/);
  }
});

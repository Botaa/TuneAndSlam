import { describe, expect, it } from 'vitest';
import { exporter, importer } from '@coderline/alphatab';
import { ALPHATEX_MARKER, EXAMPLE_TEX, buildAlphaTex, isInteractiveTab, loopRange, tabNotes, validateTabFile } from './interactive-tabs';
import { PRESETS } from './tunings';
import { noteToMidi } from './music';
import { alphaTabScriptUrl } from './load-alphatab';
const body = ALPHATEX_MARKER + EXAMPLE_TEX;
describe('interactive tablature', () => {
  it('gives blob workers an absolute script URL on local and public origins', () => {
    expect(alphaTabScriptUrl('https://localhost:8443/tab-player/')).toBe('https://localhost:8443/vendor/alphatab/1.8.4/alphaTab.min.js');
    expect(alphaTabScriptUrl('https://example.com/songs/test/')).toBe('https://example.com/vendor/alphatab/1.8.4/alphaTab.min.js');
  });
  it('preserves legacy ASCII tabs without guessing timing', () => {
    expect(isInteractiveTab('e|--0--2--|')).toBe(false);
    expect(tabNotes('e|--0--2--|')).toBe('e|--0--2--|');
    expect(isInteractiveTab(body.replace(/\n/g, '\r\n'))).toBe(true);
    expect(tabNotes(body)).toBe(EXAMPLE_TEX);
  });
  it.each(PRESETS)('parses real playable notes with $name and capo', tuning => {
    const score = importer.ScoreLoader.loadAlphaTex(buildAlphaTex(body, tuning.id, 2));
    expect(score.masterBars).toHaveLength(2);
    expect(score.tempo).toBe(100);
    expect(score.tracks[0].staves[0].tuning).toEqual([...tuning.notes].reverse().map(noteToMidi));
    expect(score.tracks[0].staves[0].capo).toBe(2);
    expect(score.tracks[0].staves[0].bars[0].voices[0].beats).toHaveLength(4);
  });
  it('rejects metadata overrides, empty content and invalid setup', () => {
    for (const bad of ['', ALPHATEX_MARKER, ALPHATEX_MARKER + '\\track . 0.1', ALPHATEX_MARKER + '<script>']) expect(() => buildAlphaTex(bad, 'standard', 0)).toThrow();
    expect(() => buildAlphaTex(body, 'missing', 0)).toThrow();
    expect(() => buildAlphaTex(body, 'standard', 13)).toThrow();
    expect(() => importer.ScoreLoader.loadAlphaTex(buildAlphaTex(ALPHATEX_MARKER + 'nonsense???', 'standard', 0))).toThrow();
  });
  it('uses actual playback ticks including repeated bars and pickups', () => {
    const bars = [{ start: 0, duration: 960 }, { start: 960, duration: 3840 }, { start: 4800, duration: 3840 }];
    expect(loopRange(bars, 2, 3)).toEqual({ startTick: 960, endTick: 8640 });
    expect(loopRange(bars, 1, 1, 120)).toEqual({ startTick: 120, endTick: 1080 });
    for (const [first, last] of [[0, 1], [2, 1], [1, 4], [1.2, 2], [NaN, 2]]) expect(() => loopRange(bars, first, last)).toThrow();
  });
  it('bounds local file inputs and rejects unrelated formats', () => {
    for (const name of ['test.gp','test.gp3','test.gp4','test.gp5','test.gpx','test.musicxml','test.xml','test.mxl']) expect(() => validateTabFile(name, 1000)).not.toThrow();
    for (const [name, size] of [['test.exe', 10], ['test.gp', 0], ['test.xml', 6 * 1024 * 1024]] as const) expect(() => validateTabFile(name, size)).toThrow();
  });
  it('imports a local MusicXML score using the real file importer', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list>
      <part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure></part></score-partwise>`;
    const score = importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(xml));
    expect(score.tracks).toHaveLength(1);
    expect(score.masterBars).toHaveLength(1);
    expect(() => importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode('not a music file'))).toThrow();
  });
  it('imports a binary Guitar Pro file with playable notes', () => {
    const original = importer.ScoreLoader.loadAlphaTex(buildAlphaTex(body, 'standard', 0));
    const bytes = new exporter.Gp7Exporter().export(original);
    validateTabFile('practice.gp', bytes.length);
    const score = importer.ScoreLoader.loadScoreFromBytes(bytes);
    expect(score.masterBars).toHaveLength(2);
    expect(score.tracks[0].staves[0].bars[0].voices[0].beats[0].notes[0].fret).toBe(0);
    expect(score.tracks[0].staves[0].bars[0].voices[0].beats[0].notes[0].string)
      .toBe(original.tracks[0].staves[0].bars[0].voices[0].beats[0].notes[0].string);
  });
});

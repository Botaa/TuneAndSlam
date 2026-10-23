import { PRESETS } from './tunings';
export const ALPHATEX_MARKER = '#!alphatex\n';
export const EXAMPLE_TEX = ':4 0.6 2.5 2.4 0.3 | 0.2 0.1 2.1 3.1';
export function isInteractiveTab(body: string) { return body.replace(/\r\n/g, '\n').startsWith(ALPHATEX_MARKER); }
export function tabNotes(body: string) { return isInteractiveTab(body) ? body.replace(/\r\n/g, '\n').slice(ALPHATEX_MARKER.length) : body; }
export function buildAlphaTex(body: string, tuningId: string, capo: number): string {
  const tuning = PRESETS.find(t => t.id === tuningId);
  if (!tuning || !Number.isInteger(capo) || capo < 0 || capo > 12) throw new Error('Invalid guitar setup.');
  const notes = tabNotes(body).trim();
  if (!isInteractiveTab(body) || !notes || body.length > 8000) throw new Error('Enter timed notes for interactive playback.');
  // Keep this authoring format to one guitar staff; metadata comes from the form.
  if (/[\\"<>]/.test(notes)) throw new Error('Use notes, rests and bar lines only; tuning and capo come from the form.');
  return `\\tempo 100\n\\instrument 25\n\\tuning ${[...tuning.notes].reverse().join(' ')}\n\\capo ${capo}\n.\n${notes}`;
}
export function loopRange(bars: { start: number; duration: number }[], first: number, last: number, shift = 0) {
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last < first || last > bars.length) throw new Error('Choose a valid bar range.');
  return { startTick: bars[first - 1].start + shift, endTick: bars[last - 1].start + bars[last - 1].duration + shift };
}
export function validateTabFile(name: string, size: number) {
  if (!/\.(gp[345x]?|gpx|musicxml|xml|mxl)$/i.test(name)) throw new Error('Choose a Guitar Pro or MusicXML file.');
  if (size <= 0 || size > 5 * 1024 * 1024) throw new Error('Choose a file between 1 byte and 5 MB.');
}

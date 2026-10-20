import { Chord } from "@/lib/chords";

export default function ChordDiagram({ chord }: { chord: Chord }) {
  return <svg className="chord-diagram" viewBox="0 0 260 300" role="img"
    aria-label={`${chord.name} fingering, strings 6 to 1: ${chord.frets.map((fret) => fret === null ? "muted" : fret === 0 ? "open" : `fret ${fret}`).join(", ")}. Finger numbers are inside the dots.`}>
    {[0, 1, 2, 3, 4].map((fret) => <line key={fret} x1="40" x2="220" y1={60 + fret * 44} y2={60 + fret * 44}
      stroke={fret === 0 ? "#ededf2" : "#666670"} strokeWidth={fret === 0 ? 6 : 1.5} />)}
    {chord.frets.map((fret, i) => <g key={i}>
      <line x1={40 + i * 36} x2={40 + i * 36} y1="60" y2="236" stroke="#a3a3ad" strokeWidth={2.5 - i * 0.25} />
      <text x={40 + i * 36} y="36" textAnchor="middle" fill="#ededf2" fontSize="20">{fret === null ? "×" : fret === 0 ? "○" : ""}</text>
      <text x={40 + i * 36} y="266" textAnchor="middle" fill="#a3a3ad" fontSize="13">{["E", "A", "D", "G", "B", "E"][i]}</text>
      <text x={40 + i * 36} y="287" textAnchor="middle" fill="#a3a3ad" fontSize="11">{6 - i}</text>
    </g>)}
    {chord.barre && <line x1={40 + chord.barre.from * 36} x2={40 + chord.barre.to * 36}
      y1={38 + chord.barre.fret * 44} y2={38 + chord.barre.fret * 44} stroke="#ff625b" strokeWidth="23" strokeLinecap="round" />}
    {chord.frets.map((fret, i) => fret !== null && fret > 0 && <g key={i}>
      <circle cx={40 + i * 36} cy={38 + fret * 44} r="13" fill="#ff625b" />
      <text x={40 + i * 36} y={43 + fret * 44} textAnchor="middle" fill="#171214" fontSize="14" fontWeight="bold">{chord.fingers[i]}</text>
    </g>)}
    {[1, 2, 3, 4].map((fret) => <text key={fret} x="13" y={43 + fret * 44} fill="#a3a3ad" fontSize="11">{fret}</text>)}
  </svg>;
}

export const STANDARD_TUNING = [
  { name: "Low E", openMidi: 40 },
  { name: "A", openMidi: 45 },
  { name: "D", openMidi: 50 },
  { name: "G", openMidi: 55 },
  { name: "B", openMidi: 59 },
  { name: "High E", openMidi: 64 },
] as const;

export const LAST_FRET = 24;

const PITCH_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export type Pitch = Readonly<{
  midi: number;
  pitchClass: number;
  name: string;
  octave: number;
}>;

export type FretPosition = Readonly<{
  string: number;
  fret: number;
  pitch: Pitch;
}>;

export function sameFret(a: FretPosition | null, b: FretPosition) {
  return a?.string === b.string && a.fret === b.fret;
}

/** String indices follow the tuning from low E (0) to high E (5). */
export function getFretPosition(string: number, fret: number): FretPosition {
  const tuning = STANDARD_TUNING[string];
  if (!tuning || !Number.isInteger(fret) || fret < 0 || fret > LAST_FRET) {
    throw new RangeError("Expected a string index from 0 to 5 and a fret from 0 to 24.");
  }

  const midi = tuning.openMidi + fret;
  const pitchClass = midi % PITCH_NAMES.length;

  return {
    string,
    fret,
    pitch: {
      midi,
      pitchClass,
      name: PITCH_NAMES[pitchClass],
      octave: Math.floor(midi / PITCH_NAMES.length) - 1,
    },
  };
}

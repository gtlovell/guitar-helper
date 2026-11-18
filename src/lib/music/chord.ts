import type { Pitch } from "./fretboard";

const noteLetters = ["C", "D", "E", "F", "G", "A", "B"];
const naturalPitchClasses = [0, 2, 4, 5, 7, 9, 11];

const degrees = {
  "1": { semitones: 0, letterSteps: 0, label: "Root" },
  b3: { semitones: 3, letterSteps: 2, label: "Minor third" },
  "3": { semitones: 4, letterSteps: 2, label: "Major third" },
  "5": { semitones: 7, letterSteps: 4, label: "Perfect fifth" },
  b7: { semitones: 10, letterSteps: 6, label: "Minor seventh" },
  "7": { semitones: 11, letterSteps: 6, label: "Major seventh" },
} as const;

export type ChordDegree = keyof typeof degrees;

const chordDegrees = {
  "": ["1", "3", "5"],
  m: ["1", "b3", "5"],
  "7": ["1", "3", "5", "b7"],
  maj7: ["1", "3", "5", "7"],
  m7: ["1", "b3", "5", "b7"],
} as const satisfies Record<string, readonly ChordDegree[]>;

export type ChordTone = Readonly<{
  name: string;
  pitchClass: number;
  degree: ChordDegree;
  label: string;
}>;

export type ChordAnalysis = Readonly<{
  symbol: string;
  tones: readonly ChordTone[];
}>;

export type ChordTransition = Readonly<{
  current: ChordAnalysis | null;
  upcoming: ChordAnalysis | null;
}>;

export function parseChordSymbol(input: string) {
  const symbol = input.replaceAll("♯", "#").replaceAll("♭", "b");
  const match = /^([A-G])([#b]?)(\S*)$/.exec(symbol);
  if (!match || !Object.hasOwn(chordDegrees, match[3])) return null;

  const [, letter, accidental, quality] = match;
  const rootLetter = noteLetters.indexOf(letter);
  const adjustment = accidental === "#" ? 1 : accidental === "b" ? -1 : 0;

  return {
    symbol,
    rootLetter,
    rootPitchClass: pitchClass(naturalPitchClasses[rootLetter] + adjustment),
    quality: quality as keyof typeof chordDegrees,
  };
}

function pitchClass(semitones: number) {
  return ((semitones % 12) + 12) % 12;
}

export function analyzeChord(input: string): ChordAnalysis | null {
  const chord = parseChordSymbol(input);
  if (!chord) return null;

  const tones = chordDegrees[chord.quality].map((degree): ChordTone => {
    const { semitones, letterSteps, label } = degrees[degree];
    const letter = (chord.rootLetter + letterSteps) % noteLetters.length;
    const tonePitchClass = pitchClass(chord.rootPitchClass + semitones);
    const accidental = pitchClass(tonePitchClass - naturalPitchClasses[letter] + 6) - 6;
    const spelling = accidental < 0 ? "b".repeat(-accidental) : "#".repeat(accidental);

    return { name: noteLetters[letter] + spelling, pitchClass: tonePitchClass, degree, label };
  });

  return { symbol: chord.symbol, tones };
}

export function inspectChordPitch(pitch: Pitch, chord: ChordAnalysis | null) {
  const tone = chord?.tones.find((candidate) => candidate.pitchClass === pitch.pitchClass);
  if (!tone) return { pitch, tone: null };

  const letter = noteLetters.indexOf(tone.name[0]);
  const accidentalCount = tone.name.length - 1;
  const accidental = tone.name[1] === "b" ? -accidentalCount : accidentalCount;
  // A written B-sharp or C-flat can belong to a different octave than its sounding equivalent.
  const octave = (pitch.midi - naturalPitchClasses[letter] - accidental) / 12 - 1;

  return { pitch: { ...pitch, name: tone.name, octave }, tone };
}

export function findCommonTones(current: ChordAnalysis, upcoming: ChordAnalysis) {
  return current.tones.flatMap((tone) => {
    const match = upcoming.tones.find((next) => next.pitchClass === tone.pitchClass);
    return match ? [{ current: tone, upcoming: match }] : [];
  });
}

export function classifyDominantResolution(
  { current, upcoming }: ChordTransition,
  source: ChordDegree | undefined,
  target: ChordDegree,
  interval: number,
) {
  const leadingTone = source === "3" && target === "1" && interval === 1;
  const seventh = source === "b7" && ((target === "3" && interval === -1) || (target === "b3" && interval === -2));
  if ((!leadingTone && !seventh) || !current || !upcoming) return null;

  const dominant = parseChordSymbol(current.symbol);
  const next = parseChordSymbol(upcoming.symbol);
  if (dominant?.quality !== "7" || next?.rootPitchClass !== (dominant.rootPitchClass + 5) % 12) return null;

  return leadingTone ? "leading-tone" : "seventh";
}

export function inspectChordTransition(pitch: Pitch, transition: ChordTransition) {
  const current = inspectChordPitch(pitch, transition.current);
  const upcoming = inspectChordPitch(pitch, transition.upcoming);

  return { current, upcoming, displayPitch: current.tone ? current.pitch : upcoming.pitch };
}

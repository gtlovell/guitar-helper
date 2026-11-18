import { type ChordAnalysis, type ChordTransition, parseChordSymbol } from "./chord";
import { type FretPosition, STANDARD_TUNING } from "./fretboard";
import type { PathwayOption, PathwayPosition } from "./pathway";

export type PathwayTransition = ChordTransition & { upcoming: ChordAnalysis };

function dominantResolution(
  { sourceTone, targetTone, intervalSemitones }: PathwayOption,
  { current, upcoming }: PathwayTransition,
) {
  const dominant = current && parseChordSymbol(current.symbol);
  const tonic = parseChordSymbol(upcoming.symbol);
  if (dominant?.quality !== "7" || tonic?.rootPitchClass !== (dominant.rootPitchClass + 5) % 12) {
    return "";
  }

  if (sourceTone?.degree === "3" && targetTone.degree === "1" && intervalSemitones === 1) {
    return " The leading tone resolves to the root.";
  }

  if (sourceTone?.degree === "b7" && (
    (targetTone.degree === "3" && intervalSemitones === -1)
    || (targetTone.degree === "b3" && intervalSemitones === -2)
  )) {
    return " The dominant seventh resolves to the third.";
  }

  return "";
}

function fretLocation({ string, fret }: FretPosition) {
  const name = STANDARD_TUNING[string].name;
  return fret === 0 ? `the open ${name} string (fret 0)` : `fret ${fret} on the ${name} string`;
}

function explainFretboardMove(source: FretPosition, { position: target, samePosition, stringDelta }: PathwayPosition) {
  if (samePosition) return `Hold ${fretLocation(source)}.`;

  if (stringDelta === 0) {
    const name = STANDARD_TUNING[source.string].name;
    return `Stay on the ${name} string and move from fret ${source.fret} to fret ${target.fret}.`;
  }

  return `Move from ${fretLocation(source)} to ${fretLocation(target)}.`;
}

function explainMusicalEffect(option: PathwayOption, transition: PathwayTransition) {
  const { source, sourceTone, targetPitch, targetTone, intervalSemitones } = option;
  const { current, upcoming } = transition;
  const sourceName = source.pitch.name;
  const targetName = targetPitch.name;
  const from = sourceTone && current
    ? `the ${sourceTone.label.toLowerCase()} of ${current.symbol}`
    : current ? `a note outside ${current.symbol}` : "the starting pitch";
  const to = `the ${targetTone.label.toLowerCase()} of ${upcoming.symbol}`;

  if (intervalSemitones === 0) {
    if (sourceName !== targetName) {
      return `${sourceName} and ${targetName} are two spellings of the same pitch (0 semitones). ${sourceName} is ${from} and ${targetName} is ${to}.`;
    }

    return `${sourceName} stays at the same pitch (0 semitones), from ${from} to ${to}.`;
  }

  const size = Math.abs(intervalSemitones);
  const motion = size === 1
    ? intervalSemitones > 0 ? "an ascending half step (+1 semitone)" : "a descending half step (−1 semitone)"
    : `a move of ${size} semitones ${intervalSemitones > 0 ? "up" : "down"}`;

  return `${sourceName} → ${targetName} is ${motion}, from ${from} to ${to}.${dominantResolution(option, transition)}`;
}

export function explainPathway(option: PathwayOption, destination: PathwayPosition, transition: PathwayTransition) {
  return {
    musical: explainMusicalEffect(option, transition),
    fretboard: explainFretboardMove(option.source, destination),
  };
}

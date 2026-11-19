import type { ChordAnalysis } from "./chord";
import type { PathwayOption, PathwayPosition } from "./pathway";
import type { PlaybackSound } from "./playback";

type ComparisonChord = { chord: ChordAnalysis; durationBeats: number };

export type ComparisonPlan = Readonly<{
  changeAt: number;
  duration: number;
  sounds: readonly PlaybackSound[];
}>;

export function compileComparison(
  current: ComparisonChord,
  upcoming: ComparisonChord,
  source: PathwayOption["source"],
  destination: PathwayPosition,
  tempo: number,
): ComparisonPlan {
  const secondsPerBeat = 60 / tempo;
  const changeAt = Math.min(2, current.durationBeats) * secondsPerBeat;
  const tail = Math.min(2, upcoming.durationBeats) * secondsPerBeat;
  const duration = changeAt + tail;
  const sounds: PlaybackSound[] = [
    { kind: "chord", chord: current.chord, offset: 0, duration: changeAt },
    { kind: "chord", chord: upcoming.chord, offset: changeAt, duration: tail },
    { kind: "note", midi: source.pitch.midi, offset: 0, duration: destination.samePosition ? duration : changeAt },
  ];
  if (!destination.samePosition) {
    sounds.push({ kind: "note", midi: destination.position.pitch.midi, offset: changeAt, duration: tail });
  }
  return { changeAt, duration, sounds };
}

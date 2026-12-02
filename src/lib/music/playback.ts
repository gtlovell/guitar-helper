import { analyzeChord, type ChordAnalysis } from "./chord";
import type { Pins } from "./pins";
import { BEATS_PER_BAR, type ChordEvent } from "./progression";

export const TEMPO = { min: 40, max: 220, initial: 100 } as const;

type PlaybackChord = ChordEvent & { analysis: ChordAnalysis | null };
export type PlaybackNote = Readonly<{ midi: number; startBeat: number; endBeat: number }>;

export type PlaybackPlan = Readonly<{
  chords: readonly PlaybackChord[];
  clicks: readonly { beat: number; accent: boolean }[];
  lead: readonly PlaybackNote[];
  endBeat: number;
}>;

export type PlaybackSound =
  | { kind: "chord"; chord: ChordAnalysis; offset: number; duration: number; gain?: number }
  | { kind: "note"; midi: number; offset: number; duration: number }
  | { kind: "click"; accent: boolean; offset: number; gain?: number };

type PlaybackTracks = { chordLevel?: number; clickLevel?: number; lead?: readonly PlaybackNote[]; endBeat?: number };

export type PlaybackClock = Readonly<{ beat: number; time: number; tempo: number }>;

export function compilePlayback(events: readonly ChordEvent[], pins?: Pins): PlaybackPlan {
  const last = events.at(-1);
  const endBeat = last ? last.startBeat + last.durationBeats : 0;
  return {
    chords: events.map((event) => ({ ...event, analysis: analyzeChord(event.symbol) })),
    clicks: Array.from({ length: endBeat }, (_, beat) => ({ beat, accent: beat % BEATS_PER_BAR === 0 })),
    lead: events.flatMap(({ id, startBeat, durationBeats }) => {
      const pin = pins?.get(id);
      return pin ? [{ midi: pin.pitch.midi, startBeat, endBeat: startBeat + durationBeats }] : [];
    }),
    endBeat,
  };
}

export function chordIndexAtBeat({ chords }: PlaybackPlan, beat: number) {
  return chords.findLastIndex((chord) => chord.startBeat <= beat);
}

export function readPlayhead(clock: PlaybackClock, time: number, endBeat: number) {
  return Math.min(endBeat, clock.beat + Math.max(0, time - clock.time) * clock.tempo / 60_000);
}

export function playbackSounds(
  plan: PlaybackPlan,
  fromBeat: number,
  untilBeat: number,
  playhead: number,
  secondsPerBeat: number,
  metronome: boolean,
  includeCurrent: boolean,
  { chordLevel = 1, clickLevel = 1, lead = plan.lead, endBeat = plan.endBeat }: PlaybackTracks = {},
): PlaybackSound[] {
  const sounds: PlaybackSound[] = [];
  for (let index = Math.max(0, chordIndexAtBeat(plan, Math.max(playhead, fromBeat))); chordLevel > 0 && index < plan.chords.length; index += 1) {
    const { analysis, startBeat, durationBeats } = plan.chords[index];
    const end = Math.min(endBeat, startBeat + durationBeats);
    if (startBeat >= untilBeat) break;
    if (!analysis || end <= playhead || (startBeat < fromBeat && !includeCurrent)) continue;

    const start = Math.max(startBeat, playhead);
    sounds.push({ kind: "chord", chord: analysis, offset: (start - playhead) * secondsPerBeat, duration: (end - start) * secondsPerBeat,
      ...(chordLevel !== 1 ? { gain: chordLevel } : {}) });
  }

  for (const note of lead) {
    const end = Math.min(endBeat, note.endBeat);
    if (note.startBeat >= untilBeat) break;
    if (end <= playhead || (note.startBeat < fromBeat && !includeCurrent)) continue;
    const start = Math.max(note.startBeat, playhead);
    sounds.push({ kind: "note", midi: note.midi, offset: (start - playhead) * secondsPerBeat, duration: (end - start) * secondsPerBeat });
  }

  if (metronome && clickLevel > 0) {
    // A click at the transport start can be a few milliseconds behind the first scheduler tick.
    const firstClick = Math.ceil(Math.max(fromBeat, playhead - 0.03 / secondsPerBeat));
    for (let index = firstClick; index < untilBeat && index < plan.clicks.length; index += 1) {
      const { beat, accent } = plan.clicks[index];
      sounds.push({ kind: "click", accent, offset: Math.max(0, beat - playhead) * secondsPerBeat,
        ...(clickLevel !== 1 ? { gain: clickLevel } : {}) });
    }
  }

  return sounds;
}

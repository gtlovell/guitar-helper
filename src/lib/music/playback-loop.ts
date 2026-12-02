import { type PlaybackNote, type PlaybackPlan, type PlaybackSound, playbackSounds } from "./playback";
import { BEATS_PER_BAR } from "./progression";

export type LoopRange = Readonly<{ startBeat: number; endBeat: number }>;
export type Loop = LoopRange & { lead?: readonly PlaybackNote[] };
export type LoopMix = Readonly<{ metronome: boolean; chordLevel: number; clickLevel: number; lead?: readonly PlaybackNote[] }>;

export function loopPosition(loop: LoopRange, beat: number) {
  return beat < loop.startBeat ? beat : loop.startBeat + (beat - loop.startBeat) % (loop.endBeat - loop.startBeat);
}

export function loopPlaybackSounds(
  plan: PlaybackPlan, loop: LoopRange, from: number, until: number, playhead: number,
  secondsPerBeat: number, mix: LoopMix, includeCurrent: boolean,
): PlaybackSound[] {
  const sounds: PlaybackSound[] = [];
  const length = loop.endBeat - loop.startBeat;
  const countInStart = loop.startBeat - BEATS_PER_BAR;
  if (mix.clickLevel > 0) {
    for (let beat = Math.max(countInStart, Math.ceil(from), Math.ceil(playhead - 0.03 / secondsPerBeat)); beat < Math.min(until, loop.startBeat); beat += 1) {
      sounds.push({ kind: "click", accent: beat === countInStart, offset: Math.max(0, beat - playhead) * secondsPerBeat, gain: mix.clickLevel });
    }
  }

  const firstCycle = Math.max(0, Math.floor((Math.max(from, playhead) - loop.startBeat) / length));
  for (let cycle = firstCycle; loop.startBeat + cycle * length < until; cycle += 1) {
    const shift = cycle * length;
    const position = playhead - shift;
    sounds.push(...playbackSounds(
      plan, Math.max(loop.startBeat, from - shift), Math.min(loop.endBeat, until - shift),
      position, secondsPerBeat, mix.metronome, includeCurrent && position >= loop.startBeat,
      { ...mix, endBeat: loop.endBeat },
    ));
  }
  return sounds;
}

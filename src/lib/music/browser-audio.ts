import type { ChordAnalysis } from "./chord";

const noteDuration = 0.42;
const releaseDuration = 0.025;

type AudioEvent = {
  notes: readonly number[];
  offset: number;
  duration: number;
};

type Voice = { oscillator: OscillatorNode; start: number; end: number };
type Audition = { context: AudioContext; output: GainNode; voices: Set<Voice> };
export type AuditionResult = "started" | "unavailable" | "cancelled";

function backingVoicing({ tones }: ChordAnalysis) {
  const root = tones[0].pitchClass;
  // Place the root in C3–B3, then stack the chord tones above it.
  return tones.map(({ pitchClass }) => 48 + root + (pitchClass - root + 12) % 12);
}

function scheduleVoice({ context, output, voices }: Audition, midi: number, start: number, end: number, peak: number) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(440 * 2 ** ((midi - 69) / 12), start);
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(peak, start + 0.012);
  envelope.gain.linearRampToValueAtTime(peak * 0.35, end - 0.06);
  envelope.gain.linearRampToValueAtTime(0, end);
  oscillator.connect(envelope);
  envelope.connect(output);
  const voice = { oscillator, start, end };
  voices.add(voice);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
    voices.delete(voice);
    if (voices.size === 0) output.disconnect();
  };
  oscillator.start(start);
  oscillator.stop(end);
}

export function createBrowserAudio() {
  let context: AudioContext | null = null;
  let active: Audition | null = null;
  let request = 0;

  function stop() {
    request += 1;
    const audition = active;
    active = null;
    if (!audition?.voices.size) return;

    const now = audition.context.currentTime;
    const releaseEnd = now + releaseDuration;
    audition.output.gain.setValueAtTime(1, now);
    audition.output.gain.linearRampToValueAtTime(0, releaseEnd);
    for (const { oscillator, start, end } of audition.voices) {
      if (start >= now) oscillator.stop(now);
      else if (end > releaseEnd) oscillator.stop(releaseEnd);
    }
  }

  async function play(events: readonly AudioEvent[]): Promise<AuditionResult> {
    stop();
    if (typeof AudioContext === "undefined") return "unavailable";

    const auditionRequest = request;
    try {
      if (!context || context.state === "closed") context = new AudioContext();
      const audio = context;
      if (audio.state !== "running") await audio.resume();
      if (auditionRequest !== request) return "cancelled";
      if (audio.state !== "running") return "unavailable";

      const output = audio.createGain();
      output.connect(audio.destination);
      const audition: Audition = { context: audio, output, voices: new Set() };
      active = audition;
      const startTime = audio.currentTime + 0.01;
      for (const { notes, offset, duration } of events) {
        const start = startTime + offset;
        for (const midi of notes) {
          scheduleVoice(audition, midi, start, start + duration, 0.2 / notes.length);
        }
      }
      return "started";
    } catch {
      if (auditionRequest !== request) return "cancelled";
      stop();
      return "unavailable";
    }
  }

  function dispose() {
    stop();
    if (context && context.state !== "closed") void context.close().catch(() => {});
    context = null;
  }

  return {
    playNote: (midi: number) => play([{ notes: [midi], offset: 0, duration: noteDuration }]),
    playChord: (chord: ChordAnalysis) => play([{ notes: backingVoicing(chord), offset: 0, duration: 0.75 }]),
    playMove: (source: number, target: number) => play([
      { notes: [source], offset: 0, duration: noteDuration },
      { notes: [target], offset: noteDuration + 0.06, duration: noteDuration },
    ]),
    stop,
    dispose,
  };
}

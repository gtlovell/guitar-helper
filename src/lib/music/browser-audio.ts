import type { ChordAnalysis } from "./chord";
import type { PlaybackSound } from "./playback";

const noteDuration = 0.42;
const releaseDuration = 0.025;

type Voice = { oscillator: OscillatorNode; start: number; end: number };
type AudioBatch = { context: AudioContext; output: GainNode; voices: Set<Voice> };
export type AuditionResult = "started" | "unavailable" | "cancelled";
type AuditionStart = { status: "started"; elapsed: () => number } | { status: "unavailable" | "cancelled" };

function backingVoicing({ tones }: ChordAnalysis) {
  const root = tones[0].pitchClass;
  // Place the root in C3–B3, then stack the chord tones above it.
  return tones.map(({ pitchClass }) => 48 + root + (pitchClass - root + 12) % 12);
}

function createBatch(context: AudioContext): AudioBatch {
  const output = context.createGain();
  output.connect(context.destination);
  return { context, output, voices: new Set() };
}

function scheduleVoice({ context, output, voices }: AudioBatch, frequency: number, start: number, end: number, peak: number) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  const duration = end - start;
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(frequency, start);
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(peak, start + Math.min(0.012, duration / 4));
  envelope.gain.linearRampToValueAtTime(peak * 0.35, end - Math.min(0.06, duration / 3));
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

function scheduleNotes(batch: AudioBatch, notes: readonly number[], start: number, duration: number, gain = 1) {
  for (const midi of notes) {
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    scheduleVoice(batch, frequency, start, start + duration, 0.2 * gain / notes.length);
  }
}

function scheduleSounds(batch: AudioBatch, sounds: readonly PlaybackSound[], startTime: number) {
  for (const sound of sounds) {
    const start = startTime + sound.offset;
    if (sound.kind === "chord") {
      scheduleNotes(batch, backingVoicing(sound.chord), start, sound.duration, sound.gain);
    } else if (sound.kind === "note") {
      scheduleNotes(batch, [sound.midi], start, sound.duration);
    } else {
      scheduleVoice(batch, sound.accent ? 1320 : 880, start, start + 0.055, 0.12 * (sound.gain ?? 1));
    }
  }
}

function releaseBatch(batch: AudioBatch | null) {
  if (!batch?.voices.size) return;

  const now = batch.context.currentTime;
  const releaseEnd = now + releaseDuration;
  batch.output.gain.setValueAtTime(1, now);
  batch.output.gain.linearRampToValueAtTime(0, releaseEnd);
  for (const { oscillator, start, end } of batch.voices) {
    if (start >= now) oscillator.stop(now);
    else if (end > releaseEnd) oscillator.stop(releaseEnd);
  }
}

export function createBrowserAudio() {
  let context: AudioContext | null = null;
  let active: AudioBatch | null = null;
  let playback: AudioBatch | null = null;
  let request = 0;

  function stop() {
    request += 1;
    releaseBatch(active);
    active = null;
  }

  function stopPlayback() {
    releaseBatch(playback);
    playback = null;
  }

  async function activate() {
    if (typeof AudioContext === "undefined") return null;
    if (!context || context.state === "closed") context = new AudioContext();
    const audio = context;
    if (audio.state !== "running") await audio.resume();
    return audio.state === "running" ? audio : null;
  }

  async function preparePlayback() {
    try {
      return await activate() !== null;
    } catch {
      return false;
    }
  }

  function schedulePlayback(sounds: readonly PlaybackSound[]) {
    if (context?.state !== "running" || !sounds.length) return;

    if (!playback?.voices.size || playback.context !== context) playback = createBatch(context);
    scheduleSounds(playback, sounds, context.currentTime + 0.01);
  }

  async function startAudition(sounds: readonly PlaybackSound[]): Promise<AuditionStart> {
    stop();
    const auditionRequest = request;
    try {
      const audio = await activate();
      if (auditionRequest !== request) return { status: "cancelled" };
      if (!audio) return { status: "unavailable" };

      active = createBatch(audio);
      const startTime = audio.currentTime + 0.01;
      scheduleSounds(active, sounds, startTime);
      return { status: "started", elapsed: () => Math.max(0, audio.currentTime - startTime) };
    } catch {
      if (auditionRequest !== request) return { status: "cancelled" };
      stop();
      return { status: "unavailable" };
    }
  }

  async function play(sounds: readonly PlaybackSound[]): Promise<AuditionResult> {
    return (await startAudition(sounds)).status;
  }

  function dispose() {
    stop();
    stopPlayback();
    if (context && context.state !== "closed") void context.close().catch(() => {});
    context = null;
  }

  return {
    playNote: (midi: number) => play([{ kind: "note", midi, offset: 0, duration: noteDuration }]),
    playChord: (chord: ChordAnalysis) => play([{ kind: "chord", chord, offset: 0, duration: 0.75 }]),
    playMove: (source: number, target: number) => play([
      { kind: "note", midi: source, offset: 0, duration: noteDuration },
      { kind: "note", midi: target, offset: noteDuration + 0.06, duration: noteDuration },
    ]),
    playComparison: startAudition,
    stop,
    dispose,
    preparePlayback,
    schedulePlayback,
    stopPlayback,
    canSchedulePlayback: () => context?.state === "running",
  };
}

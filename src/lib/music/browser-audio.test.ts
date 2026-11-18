import { afterEach, expect, it, vi } from "vitest";
import { createBrowserAudio } from "./browser-audio";
import { analyzeChord } from "./chord";

class TestOscillator {
  frequency = { setValueAtTime: vi.fn<(value: number, time: number) => void>() };
  connect = vi.fn();
  disconnect = vi.fn();
  start = vi.fn<(time: number) => void>();
  stop = vi.fn<(time: number) => void>();
  onended: (() => void) | null = null;
}

class TestAudioContext {
  currentTime = 1;
  state = "running";
  destination = {};
  oscillators: TestOscillator[] = [];
  resume = vi.fn(async () => { this.state = "running"; });
  close = vi.fn(async () => { this.state = "closed"; });

  createGain() {
    return {
      gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
    };
  }

  createOscillator() {
    const oscillator = new TestOscillator();
    this.oscillators.push(oscillator);
    return oscillator;
  }
}

function useTestAudio(context = new TestAudioContext()) {
  const construct = vi.fn(function () { return context; });
  vi.stubGlobal("AudioContext", construct);
  return { construct, context };
}

afterEach(() => vi.unstubAllGlobals());

it("initializes audio on first audition and plays the selected MIDI octave", async () => {
  const { construct, context } = useTestAudio();
  const audio = createBrowserAudio();
  expect(construct).not.toHaveBeenCalled();

  expect(await audio.playNote(81)).toBe("started");
  expect(construct).toHaveBeenCalledTimes(1);
  expect(context.oscillators[0].frequency.setValueAtTime.mock.calls[0][0]).toBe(880);
  expect(context.oscillators[0].start).toHaveBeenCalledTimes(1);
});

it("plays a repeatable root-position voicing for the active chord", async () => {
  const { context } = useTestAudio();
  const audio = createBrowserAudio();
  const chord = analyzeChord("G7")!;
  await audio.playChord(chord);
  await audio.playChord(chord);

  const frequencies = context.oscillators.map(({ frequency }) => Math.round(frequency.setValueAtTime.mock.calls[0][0]));
  expect(frequencies).toEqual([196, 247, 294, 349, 196, 247, 294, 349]);
  expect(new Set(context.oscillators.slice(0, 4).map(({ start }) => start.mock.calls[0][0])).size).toBe(1);
});

it("plays the two pitches in order and releases the move when a new audition starts", async () => {
  const { context } = useTestAudio();
  const audio = createBrowserAudio();
  await audio.playMove(59, 60);

  const [source, target] = context.oscillators;
  expect(Math.round(source.frequency.setValueAtTime.mock.calls[0][0])).toBe(247);
  expect(Math.round(target.frequency.setValueAtTime.mock.calls[0][0])).toBe(262);
  expect(target.start.mock.calls[0][0]).toBeGreaterThan(source.stop.mock.calls[0][0]);

  context.currentTime = 1.1;
  expect(await audio.playNote(64)).toBe("started");
  expect(source.stop.mock.lastCall?.[0]).toBeCloseTo(1.125);
  expect(target.stop).toHaveBeenLastCalledWith(1.1);
  target.onended?.();
  expect(target.disconnect).toHaveBeenCalledTimes(1);
});

it("resumes a suspended context and plays only the latest request", async () => {
  const { context } = useTestAudio();
  context.state = "suspended";
  let finishResume!: () => void;
  const resumed = new Promise<void>((resolve) => { finishResume = resolve; });
  context.resume.mockReturnValue(resumed);
  const audio = createBrowserAudio();

  const earlier = audio.playMove(59, 60);
  const latest = audio.playNote(69);
  expect(context.resume).toHaveBeenCalled();
  expect(context.oscillators).toHaveLength(0);
  context.state = "running";
  finishResume();

  await expect(earlier).resolves.toBe("cancelled");
  await expect(latest).resolves.toBe("started");
  expect(context.oscillators).toHaveLength(1);
  expect(context.oscillators[0].frequency.setValueAtTime.mock.calls[0][0]).toBe(440);
});

it("cancels a queued audition when sound is stopped during resume", async () => {
  const { context } = useTestAudio();
  context.state = "suspended";
  let finishResume!: () => void;
  context.resume.mockReturnValue(new Promise<void>((resolve) => { finishResume = resolve; }));
  const audio = createBrowserAudio();

  const pending = audio.playNote(59);
  audio.stop();
  context.state = "running";
  finishResume();

  await expect(pending).resolves.toBe("cancelled");
  expect(context.oscillators).toHaveLength(0);
});

it("reports unavailable audio and retries after a failed resume", async () => {
  vi.stubGlobal("AudioContext", undefined);
  const audio = createBrowserAudio();
  await expect(audio.playNote(59)).resolves.toBe("unavailable");

  const { context } = useTestAudio();
  context.state = "suspended";
  context.resume.mockRejectedValueOnce(new Error("Audio is interrupted"));
  await expect(audio.playNote(59)).resolves.toBe("unavailable");
  expect(context.oscillators).toHaveLength(0);

  await expect(audio.playNote(59)).resolves.toBe("started");
  audio.dispose();
  expect(context.close).toHaveBeenCalledTimes(1);
});

it("replaces timed backing and metronome sounds independently of an audition", async () => {
  const { context } = useTestAudio();
  const audio = createBrowserAudio();
  await audio.preparePlayback();
  audio.schedulePlayback([
    { kind: "chord", chord: analyzeChord("G7")!, offset: 0, duration: 2 },
    { kind: "click", accent: true, offset: 0.5 },
  ]);
  const [chordRoot, , , , click] = context.oscillators;
  expect(click.frequency.setValueAtTime.mock.calls[0][0]).toBe(1320);
  context.currentTime = 1.1;
  await audio.playNote(69);
  expect(chordRoot.stop).toHaveBeenCalledTimes(1);

  audio.stopPlayback();
  expect(chordRoot.stop.mock.lastCall?.[0]).toBeCloseTo(1.125);
  expect(click.stop).toHaveBeenLastCalledWith(1.1);
  expect(context.oscillators.at(-1)?.stop).toHaveBeenCalledTimes(1);
});

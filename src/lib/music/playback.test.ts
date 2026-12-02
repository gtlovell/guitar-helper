import { expect, it } from "vitest";
import { getFretPosition } from "./fretboard";
import { compilePlayback, chordIndexAtBeat, playbackSounds, readPlayhead } from "./playback";
import { editProgression, STARTER_PROGRESSION_STATE } from "./progression";
import { loopPlaybackSounds, loopPosition } from "./playback-loop";

const splitChart = editProgression(STARTER_PROGRESSION_STATE, "| Dm7 G7 | Cmaj7 |");

it("schedules a split-bar loop across the repeat without replaying the count-in", () => {
  const plan = compilePlayback(splitChart.events);
  const loop = { startBeat: 2, endBeat: 8 };
  const mix = { chordLevel: 0.5, clickLevel: 0, metronome: true };
  expect(loopPosition(loop, 8.25)).toBe(2.25);
  expect(loopPlaybackSounds(plan, loop, 7.9, 8.1, 7.9, 0.5, mix, false)).toEqual([
    expect.objectContaining({ kind: "chord", chord: expect.objectContaining({ symbol: "G7" }), gain: 0.5, offset: expect.closeTo(0.05) }),
  ]);
  expect(loopPlaybackSounds(plan, loop, -2, -1.8, -2, 1, { ...mix, clickLevel: 0.3 }, true)).toEqual([
    { kind: "click", accent: true, offset: 0, gain: 0.3 },
  ]);
  expect(loopPlaybackSounds(plan, loop, 7.9, 8.1, 7.9, 1, { ...mix, chordLevel: 0, clickLevel: 1 }, false)).toEqual([
    { kind: "click", accent: false, offset: expect.closeTo(0.1) },
  ]);
});

it("uses the chart's split bars for both chord highlights and scheduled backing", () => {
  const plan = compilePlayback(splitChart.events);

  expect(plan.endBeat).toBe(8);
  expect(chordIndexAtBeat(plan, 1.99)).toBe(0);
  expect(chordIndexAtBeat(plan, 2)).toBe(1);
  expect(chordIndexAtBeat(plan, 4)).toBe(2);
  expect(chordIndexAtBeat(plan, 8)).toBe(2);

  expect(playbackSounds(plan, 1.9, 2.1, 1.9, 0.5, true, true)).toEqual([
    expect.objectContaining({ kind: "chord", chord: expect.objectContaining({ symbol: "Dm7" }), offset: 0, duration: expect.closeTo(0.05) }),
    expect.objectContaining({ kind: "chord", chord: expect.objectContaining({ symbol: "G7" }), offset: expect.closeTo(0.05), duration: 1 }),
    { kind: "click", accent: false, offset: expect.closeTo(0.05) },
  ]);
});

it("plays one lead note at its pinned chord and keeps the other lead events silent", () => {
  const pin = (fret: number) => new Map([[splitChart.events[1].id, getFretPosition(3, fret)]]);
  const heardLead = (fret: number) => playbackSounds(compilePlayback(splitChart.events, pin(fret)), 0, 8, 0, 0.5, false, true)
    .filter(({ kind }) => kind === "note");
  expect(heardLead(4)).toEqual([{ kind: "note", midi: 59, offset: 1, duration: 1 }]);
  expect(heardLead(5)).toEqual([{ kind: "note", midi: 60, offset: 1, duration: 1 }]);
});

it("re-enters a chord at the seek point and schedules only subsequent boundaries on later ticks", () => {
  const plan = compilePlayback(splitChart.events);
  expect(playbackSounds(plan, 2.5, 2.75, 2.5, 0.5, true, true)).toEqual([
    expect.objectContaining({ kind: "chord", chord: expect.objectContaining({ symbol: "G7" }), offset: 0, duration: 0.75 }),
  ]);
  expect(playbackSounds(plan, 2.75, 4.05, 3.98, 0.5, true, false)).toEqual([
    expect.objectContaining({ kind: "chord", chord: expect.objectContaining({ symbol: "Cmaj7" }), offset: expect.closeTo(0.01), duration: 2 }),
    { kind: "click", accent: true, offset: expect.closeTo(0.01) },
  ]);
});

it("can keep a beat when changing tempo and caps playback at the chart end", () => {
  const beat = readPlayhead({ beat: 1, time: 1000, tempo: 120 }, 1500, 8);
  expect(beat).toBe(2);
  const newClock = { beat, time: 1500, tempo: 60 };
  expect(readPlayhead(newClock, 2000, 8)).toBe(2.5);
  expect(readPlayhead(newClock, 10000, 8)).toBe(8);
});

it("retains the same committed playback plan through invalid or formatting-only drafts", () => {
  const invalid = editProgression(splitChart, "| Dm7 G7 | ? |");
  expect(invalid.diagnostic).not.toBeNull();
  expect(invalid.events).toBe(splitChart.events);
  const formatted = editProgression(invalid, " Dm7   G7 | Cmaj7 ");
  expect(formatted.diagnostic).toBeNull();
  expect(formatted.events).toBe(splitChart.events);
  const replaced = editProgression(formatted, "| Dm7 F7 | Cmaj7 |");
  expect(compilePlayback(replaced.events).chords[1].symbol).toBe("F7");
});

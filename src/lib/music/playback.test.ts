import { expect, it } from "vitest";
import { compilePlayback, chordIndexAtBeat, playbackSounds, readPlayhead } from "./playback";
import { editProgression, STARTER_PROGRESSION_STATE } from "./progression";

const splitChart = editProgression(STARTER_PROGRESSION_STATE, "| Dm7 G7 | Cmaj7 |");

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

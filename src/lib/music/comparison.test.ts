import { expect, it } from "vitest";
import { analyzeChord } from "./chord";
import { compileComparison } from "./comparison";
import { getFretPosition } from "./fretboard";
import { FULL_FRET_RANGE } from "./fret-window";
import { rankPathways } from "./pathway";

const current = analyzeChord("G7")!;
const upcoming = analyzeChord("Cmaj7")!;
const source = getFretPosition(3, 4);
const options = rankPathways(source, { current, upcoming }, FULL_FRET_RANGE);

function comparison(midi: number, position = 0, tempo = 120, beats = 4) {
  const option = options.find(({ targetPitch }) => targetPitch.midi === midi)!;
  return compileComparison({ chord: current, durationBeats: beats }, { chord: upcoming, durationBeats: 4 },
    source, option.positions[position], tempo);
}

it("uses identical backing and transition timing for the three jazz moves", () => {
  const moves = [60, 59, 55].map((midi) => comparison(midi));
  const backing = [
    { kind: "chord", chord: current, offset: 0, duration: 1 },
    { kind: "chord", chord: upcoming, offset: 1, duration: 1 },
  ];
  for (const move of moves) {
    expect(move.changeAt).toBe(1);
    expect(move.duration).toBe(2);
    expect(move.sounds.filter(({ kind }) => kind === "chord")).toEqual(backing);
  }
  expect(moves[0].sounds.at(-1)).toEqual({ kind: "note", midi: 60, offset: 1, duration: 1 });
  expect(moves[2].sounds.at(-1)).toEqual({ kind: "note", midi: 55, offset: 1, duration: 1 });
});

it("sustains a held fret and rearticulates the same pitch across strings", () => {
  const held = comparison(59);
  const alternate = comparison(59, 1);
  expect(held.sounds.filter(({ kind }) => kind === "note")).toEqual([
    { kind: "note", midi: 59, offset: 0, duration: 2 },
  ]);
  expect(alternate.sounds.filter(({ kind }) => kind === "note")).toEqual([
    { kind: "note", midi: 59, offset: 0, duration: 1 },
    { kind: "note", midi: 59, offset: 1, duration: 1 },
  ]);
});

it("uses the tempo and fits a one-beat source chord without adding an extra beat", () => {
  const plan = comparison(60, 0, 60, 1);
  expect(plan.changeAt).toBe(1);
  expect(plan.duration).toBe(3);
  expect(plan.sounds.at(-1)).toEqual({ kind: "note", midi: 60, offset: 1, duration: 2 });
});

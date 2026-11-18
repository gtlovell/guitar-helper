import { expect, it } from "vitest";
import { analyzeChord } from "./chord";
import { getFretPosition } from "./fretboard";
import { FULL_FRET_RANGE } from "./fret-window";
import { rankPathways } from "./pathway";
import { explainPathway } from "./pathway-explanation";

function findMove(chords: [string, string], source: [number, number], targetMidi: number) {
  const transition = { current: analyzeChord(chords[0])!, upcoming: analyzeChord(chords[1])! };
  const option = rankPathways(getFretPosition(...source), transition, FULL_FRET_RANGE)
    .find(({ targetPitch }) => targetPitch.midi === targetMidi)!;

  return { transition, option };
}

it("explains the leading-tone resolution and the one-fret move from B to C", () => {
  const { transition, option } = findMove(["G7", "Cmaj7"], [3, 4], 60);
  const { musical, fretboard } = explainPathway(option, option.positions[0], transition);

  expect(musical).toContain("ascending half step (+1 semitone)");
  expect(musical).toContain("from the major third of G7 to the root of Cmaj7");
  expect(musical).toContain("leading tone resolves");
  expect(fretboard).toBe("Stay on the G string and move from fret 4 to fret 5.");
});

it("keeps the musical effect when C4 is played on a different string", () => {
  const { transition, option } = findMove(["G7", "Cmaj7"], [3, 4], 60);
  const alternate = option.positions.find(({ position }) => position.string === 4)!;
  const preferred = explainPathway(option, option.positions[0], transition);

  expect(explainPathway(option, alternate, transition)).toEqual({
    musical: preferred.musical,
    fretboard: "Move from fret 4 on the G string to fret 1 on the B string.",
  });
});

it("calls C the seventh of Dm7 when the same half step leads there", () => {
  const { transition, option } = findMove(["G7", "Dm7"], [3, 4], 60);
  const { musical } = explainPathway(option, option.positions[0], transition);

  expect(musical).toContain("ascending half step (+1 semitone)");
  expect(musical).toContain("from the major third of G7 to the minor seventh of Dm7");
  expect(musical).not.toMatch(/resolv/);
});

it("explains the descending dominant seventh resolution from F to E", () => {
  const { transition, option } = findMove(["G7", "Cmaj7"], [2, 3], 52);
  const { musical } = explainPathway(option, option.positions[0], transition);

  expect(musical).toContain("descending half step (−1 semitone)");
  expect(musical).toContain("from the minor seventh of G7 to the major third of Cmaj7");
  expect(musical).toContain("dominant seventh resolves");
});

it("recognizes the whole-step seventh resolution into a minor chord", () => {
  const { transition, option } = findMove(["G7", "Cm"], [2, 3], 51);
  const { musical } = explainPathway(option, option.positions[0], transition);

  expect(musical).toContain("F → Eb is a move of 2 semitones down");
  expect(musical).toContain("to the minor third of Cm");
  expect(musical).toContain("dominant seventh resolves");
});

it("explains both spellings and roles when a common tone stays on the same fret", () => {
  const { transition, option } = findMove(["Emaj7", "Ab7"], [3, 1], 56);
  const { musical, fretboard } = explainPathway(option, option.positions[0], transition);

  expect(musical).toContain("G# and Ab are two spellings of the same pitch (0 semitones)");
  expect(musical).toContain("G# is the major third of Emaj7 and Ab is the root of Ab7");
  expect(fretboard).toBe("Hold fret 1 on the G string.");
});

it("changes the fretboard instruction for a cross-string unison", () => {
  const { transition, option } = findMove(["G7", "Cmaj7"], [3, 4], 59);
  const alternate = option.positions.find(({ position }) => position.string === 4)!;
  const { musical, fretboard } = explainPathway(option, alternate, transition);

  expect(musical).toBe(explainPathway(option, option.positions[0], transition).musical);
  expect(musical).toContain("B stays at the same pitch (0 semitones)");
  expect(musical).toContain("from the major third of G7 to the major seventh of Cmaj7");
  expect(fretboard).toBe("Move from fret 4 on the G string to the open B string (fret 0).");
});

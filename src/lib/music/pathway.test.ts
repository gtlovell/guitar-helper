import { describe, expect, it } from "vitest";
import { analyzeChord } from "./chord";
import { getFretPosition } from "./fretboard";
import { FULL_FRET_RANGE } from "./fret-window";
import { rankPathways } from "./pathway";

const transition = { current: analyzeChord("G7"), upcoming: analyzeChord("Cmaj7") };
const b3 = getFretPosition(3, 4);

describe("rankPathways", () => {
  it("groups alternate positions for C4 and keeps C5 as a separate pitch", () => {
    const options = rankPathways(b3, transition, FULL_FRET_RANGE);
    const c4 = options.filter(({ targetPitch }) => targetPitch.midi === 60);
    const c5 = options.filter(({ targetPitch }) => targetPitch.midi === 72);

    expect(c4).toHaveLength(1);
    expect(c5).toHaveLength(1);
    expect(c4[0].positions[0].position).toMatchObject({ string: 3, fret: 5 });
    expect(c4[0].positions.map(({ position }) => [position.string, position.fret]))
      .toContainEqual([4, 1]);
    expect(c5[0].intervalSemitones).toBe(13);
  });

  it("offers an ascent, a held note, and a descent first for the starter change", () => {
    const options = rankPathways(b3, transition, FULL_FRET_RANGE).slice(0, 3);

    expect(options.map(({ targetPitch, intervalSemitones }) =>
      [targetPitch.midi, intervalSemitones]
    )).toEqual([[60, 1], [59, 0], [55, -4]]);
    expect(options[0].sourceTone?.degree).toBe("3");
    expect(options[0].targetTone.degree).toBe("1");
  });

  it("distinguishes a held fret from a cross-string unison and an octave", () => {
    const options = rankPathways(b3, transition, FULL_FRET_RANGE);
    const unison = options.find(({ targetPitch }) => targetPitch.midi === 59)!;
    const octave = options.find(({ targetPitch }) => targetPitch.midi === 71)!;

    expect(unison.sharedPitchClass).toBe(true);
    expect(unison.intervalSemitones).toBe(0);
    expect(unison.positions[0]).toMatchObject({
      position: { string: 3, fret: 4 }, samePosition: true, fretDelta: 0, stringDelta: 0,
    });
    expect(unison.positions).toContainEqual({
      position: getFretPosition(4, 0), samePosition: false, fretDelta: -4, stringDelta: 1,
    });
    expect(octave.sharedPitchClass).toBe(true);
    expect(octave.intervalSemitones).toBe(12);
    expect(octave.positions.every(({ samePosition }) => !samePosition)).toBe(true);
  });

  it("filters the positions within a pitch group to the chosen fret window", () => {
    const options = rankPathways(b3, transition, { first: 4, last: 5 });
    const c4 = options.find(({ targetPitch }) => targetPitch.midi === 60)!;

    expect(c4.positions.map(({ position }) => [position.string, position.fret]))
      .toEqual([[3, 5]]);
    expect(options.every(({ positions }) =>
      positions.every(({ position }) => position.fret >= 4 && position.fret <= 5)
    )).toBe(true);
  });

  it("retains different spellings when the same fret serves both chords", () => {
    const source = getFretPosition(3, 1);
    const options = rankPathways(source, {
      current: analyzeChord("Emaj7"),
      upcoming: analyzeChord("Ab7"),
    }, FULL_FRET_RANGE);
    const unison = options.find(({ intervalSemitones }) => intervalSemitones === 0)!;

    expect(unison.source.pitch.name).toBe("G#");
    expect(unison.targetPitch.name).toBe("Ab");
    expect(unison.positions[0].samePosition).toBe(true);
  });

  it("has no destinations when the source is hidden, the chord is final, or the range misses the chord", () => {
    const openG = getFretPosition(3, 0);

    expect(rankPathways(b3, transition, { first: 5, last: 10 })).toEqual([]);
    expect(rankPathways(b3, { ...transition, upcoming: null }, FULL_FRET_RANGE)).toEqual([]);
    expect(rankPathways(openG, { current: transition.current, upcoming: analyzeChord("C#") },
      { first: 0, last: 0 })).toEqual([]);
  });
});

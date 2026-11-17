import { describe, expect, it } from "vitest";
import { analyzeChord, inspectChordPitch } from "./chord";
import { getFretPosition } from "./fretboard";

describe("analyzeChord", () => {
  it("identifies the root, third, fifth, and seventh of G7", () => {
    expect(analyzeChord("G7")?.tones.map(({ name, pitchClass, degree }) =>
      [name, pitchClass, degree]
    )).toEqual([
      ["G", 7, "1"],
      ["B", 11, "3"],
      ["D", 2, "5"],
      ["F", 5, "b7"],
    ]);
  });

  it.each([
    ["Bb", ["Bb", "D", "F"], ["1", "3", "5"]],
    ["Bbm", ["Bb", "Db", "F"], ["1", "b3", "5"]],
    ["B♭maj7", ["Bb", "D", "F", "A"], ["1", "3", "5", "7"]],
    ["Abm7", ["Ab", "Cb", "Eb", "Gb"], ["1", "b3", "5", "b7"]],
    ["G#maj7", ["G#", "B#", "D#", "F##"], ["1", "3", "5", "7"]],
  ])("spells each degree of %s using its own letter", (symbol, names, chordDegrees) => {
    const chord = analyzeChord(symbol);

    expect(chord?.tones.map(({ name }) => name)).toEqual(names);
    expect(chord?.tones.map(({ degree }) => degree)).toEqual(chordDegrees);
  });

  it("does not analyze chord symbols outside the editor's supported vocabulary", () => {
    expect(analyzeChord("G13")).toBeNull();
    expect(analyzeChord("C#dim")).toBeNull();
  });
});

describe("inspectChordPitch", () => {
  it("spells a fret pitch as the chord's flat instead of its sharp equivalent", () => {
    const pitch = getFretPosition(3, 3).pitch;
    const inspected = inspectChordPitch(pitch, analyzeChord("Bbmaj7"));

    expect(inspected.pitch).toEqual({ ...pitch, name: "Bb", octave: 3 });
    expect(inspected.tone).toMatchObject({ degree: "1", label: "Root" });
  });

  it("preserves the exact MIDI pitch when its written octave changes", () => {
    const c4 = getFretPosition(4, 1).pitch;
    const b3 = getFretPosition(4, 0).pitch;

    expect(inspectChordPitch(c4, analyzeChord("C#maj7")).pitch).toEqual({
      ...c4, name: "B#", octave: 3,
    });
    expect(inspectChordPitch(b3, analyzeChord("Abm7")).pitch).toEqual({
      ...b3, name: "Cb", octave: 4,
    });
  });

  it("leaves a pitch outside the chord available for inspection", () => {
    const pitch = getFretPosition(5, 0).pitch;
    expect(inspectChordPitch(pitch, analyzeChord("G7"))).toEqual({ pitch, tone: null });
  });
});

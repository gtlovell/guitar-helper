import { describe, expect, it } from "vitest";
import { getFretPosition } from "./fretboard";

describe("standard-tuning fretboard", () => {
  it("identifies the starter note as B3 at G-string fret 4", () => {
    expect(getFretPosition(3, 4)).toEqual({
      string: 3,
      fret: 4,
      pitch: { midi: 59, pitchClass: 11, name: "B", octave: 3 },
    });
  });

  it.each([
    [0, "E", 2, 40],
    [1, "A", 2, 45],
    [2, "D", 3, 50],
    [3, "G", 3, 55],
    [4, "B", 3, 59],
    [5, "E", 4, 64],
  ])("identifies open string %i as %s%i (MIDI %i)", (string, name, octave, midi) => {
    expect(getFretPosition(string, 0).pitch).toMatchObject({ midi, name, octave });
  });

  it("raises fret 24 by exactly two octaves on both E strings", () => {
    expect(getFretPosition(0, 24).pitch).toEqual({
      midi: 64, pitchClass: 4, name: "E", octave: 4,
    });
    expect(getFretPosition(5, 24).pitch).toEqual({
      midi: 88, pitchClass: 4, name: "E", octave: 6,
    });
  });

  it("keeps alternate positions for an identical pitch distinct", () => {
    const gString = getFretPosition(3, 5);
    const bString = getFretPosition(4, 1);

    expect(gString.pitch).toEqual({ midi: 60, pitchClass: 0, name: "C", octave: 4 });
    expect(bString.pitch).toEqual(gString.pitch);
    expect(bString.string).not.toBe(gString.string);
  });

  it.each([[0, -1], [5, 25], [6, 0], [0, 2.5]])(
    "rejects an invalid string index and fret (%i, %s)",
    (string, fret) => expect(() => getFretPosition(string, fret)).toThrow(RangeError),
  );
});

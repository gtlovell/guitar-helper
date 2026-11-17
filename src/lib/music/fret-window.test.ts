import { describe, expect, it } from "vitest";
import {
  FULL_FRET_RANGE,
  getFrets,
  getPhoneFretRange,
  isFretVisible,
  setFretBound,
} from "./fret-window";

describe("phone fret windows", () => {
  it("keeps six frets visible at both ends of the instrument", () => {
    expect(getPhoneFretRange(-1)).toEqual({ first: 0, last: 5 });
    expect(getPhoneFretRange(24)).toEqual({ first: 19, last: 24 });
  });

  it("steps the entire window by one fret", () => {
    expect(getFrets(getPhoneFretRange(4))).toEqual([4, 5, 6, 7, 8, 9]);
  });
});

describe("desktop fret bounds", () => {
  it("includes both ends of the selected range", () => {
    const range = setFretBound(setFretBound(FULL_FRET_RANGE, "first", 7), "last", 9);
    expect(getFrets(range)).toEqual([7, 8, 9]);
    expect(isFretVisible(range, 7)).toBe(true);
    expect(isFretVisible(range, 9)).toBe(true);
    expect(isFretVisible(range, 6)).toBe(false);
    expect(isFretVisible(range, 10)).toBe(false);
  });

  it("supports a single fret when the bounds meet or cross", () => {
    expect(getFrets(setFretBound({ first: 7, last: 9 }, "first", 24))).toEqual([24]);
    expect(getFrets(setFretBound({ first: 7, last: 9 }, "last", 0))).toEqual([0]);
  });
});

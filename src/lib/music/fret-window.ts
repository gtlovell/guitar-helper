import { LAST_FRET } from "./fretboard";

export type FretRange = Readonly<{ first: number; last: number }>;

export const FULL_FRET_RANGE: FretRange = { first: 0, last: LAST_FRET };

const PHONE_FRET_COUNT = 6;
export const LAST_PHONE_START = LAST_FRET - PHONE_FRET_COUNT + 1;

export function getPhoneFretRange(start: number): FretRange {
  const first = Math.max(0, Math.min(start, LAST_PHONE_START));
  return { first, last: first + PHONE_FRET_COUNT - 1 };
}

export function getFrets({ first, last }: FretRange): number[] {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

export function isFretVisible({ first, last }: FretRange, fret: number): boolean {
  return fret >= first && fret <= last;
}

export function setFretBound(range: FretRange, bound: keyof FretRange, fret: number): FretRange {
  return bound === "first"
    ? { first: fret, last: Math.max(range.last, fret) }
    : { first: Math.min(range.first, fret), last: fret };
}

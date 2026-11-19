import { expect, it } from "vitest";
import { getFretPosition } from "./fretboard";
import { reconcilePins, setPin } from "./pins";
import { editProgression, STARTER_PROGRESSION_STATE } from "./progression";

const starter = STARTER_PROGRESSION_STATE;
const [, g7, cmaj7] = starter.events;
const b3 = getFretPosition(3, 4);
const c4 = getFretPosition(4, 1);

it("stores one exact pitch and fingering per event, including replacements and removal", () => {
  const source = setPin(new Map(), g7.id, b3);
  const first = setPin(source, cmaj7.id, c4);
  const alternate = getFretPosition(3, 5);
  const replaced = setPin(first, cmaj7.id, alternate);
  expect(first.get(cmaj7.id)).toBe(c4);
  expect(replaced.get(cmaj7.id)).toBe(alternate);
  expect(alternate.pitch.midi).toBe(c4.pitch.midi);
  const removed = setPin(replaced, cmaj7.id, null);
  expect([...removed]).toEqual([[g7.id, b3]]);
});

it("reports the incompatible pin and preserves the other chord's choice", () => {
  const pins = new Map([[g7.id, b3], [cmaj7.id, c4]]);
  const compatible = editProgression(starter, "| Dm7 | Em | Cmaj7 |");
  expect(reconcilePins(pins, starter.events, compatible.events).pins).toBe(pins);
  const changed = editProgression(starter, "| Dm7 | G7 | D |");
  const result = reconcilePins(pins, starter.events, changed.events);
  expect([...result.pins]).toEqual([[g7.id, b3]]);
  expect(result.issues).toEqual([{ event: cmaj7, note: "C4", reason: "incompatible", replacement: "D" }]);
});

it("reports removed chord pins and leaves pins untouched during invalid drafts", () => {
  const pins = new Map([[g7.id, b3], [cmaj7.id, c4]]);
  const invalid = editProgression(starter, "| G7 | ? |");
  expect(reconcilePins(pins, starter.events, invalid.events)).toEqual({ pins, issues: [] });
  const changed = editProgression(starter, "| Dm7 | G7 |");
  const result = reconcilePins(pins, starter.events, changed.events);
  expect([...result.pins]).toEqual([[g7.id, b3]]);
  expect(result.issues).toEqual([{ event: cmaj7, note: "C4", reason: "removed" }]);
});

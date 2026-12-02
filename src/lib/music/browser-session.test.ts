import { afterEach, expect, it, vi } from "vitest";
import { captureComposition, restoreDraft, restoreSession, saveSession, STARTER_SESSION } from "./browser-session";
import { getFretPosition } from "./fretboard";
import { editProgression, STARTER_PROGRESSION_STATE } from "./progression";

function useStorage() {
  const values = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
  });
  return values;
}

afterEach(() => vi.unstubAllGlobals());

it("starts with the starter session when storage is empty", () => {
  useStorage();
  expect(restoreSession()).toEqual(STARTER_SESSION);
});

it("restores both fret windows and playback preferences with the last valid chart", () => {
  useStorage();
  const valid = editProgression(STARTER_PROGRESSION_STATE, "| Dm7 G7 | Cmaj7 |");
  const invalid = editProgression(valid, "| Dm7 G7 | H7 |");
  expect(invalid.draft).not.toBe(valid.draft);
  const session = { chart: invalid.committedChart, desktopRange: { first: 2, last: 12 }, phoneStart: 4,
    tempo: 130, metronome: true, muted: true };
  saveSession(session);
  expect(restoreSession()).toEqual({ ...session, chart: valid.draft });
});

it("restores an edited chart's event IDs and exact fingering from the committed draft", () => {
  useStorage();
  const inserted = editProgression(STARTER_PROGRESSION_STATE, "| F | Dm7 G7 | Cmaj7 |");
  const edited = editProgression(inserted, "| G | F | Dm7 G7 | Cmaj7 |");
  const invalid = editProgression(edited, "| H7 |");
  const f = edited.events[1];
  const position = getFretPosition(4, 1);
  saveSession({ ...STARTER_SESSION, chart: invalid.committedChart,
    composition: captureComposition(invalid.events, invalid.nextEventNumber, new Map([[f.id, position]])) });

  const { progression, pins } = restoreDraft(restoreSession());
  expect(progression.draft).toBe(edited.committedChart);
  expect(progression.events).toEqual(edited.events);
  expect(progression.nextEventNumber).toBe(edited.nextEventNumber);
  expect(pins).toEqual(new Map([[f.id, position]]));
});

it("retains valid pins when another stored pitch disagrees with its fret", () => {
  useStorage();
  const { events, nextEventNumber } = STARTER_PROGRESSION_STATE;
  const valid = getFretPosition(4, 1);
  const composition = captureComposition(events, nextEventNumber, new Map([
    [events[1].id, getFretPosition(3, 4)], [events[2].id, valid],
  ]))!;
  composition.pins[0].midi += 12;
  saveSession({ ...STARTER_SESSION, composition });
  expect(restoreDraft(restoreSession()).pins).toEqual(new Map([[events[2].id, valid]]));
});

it.each([
  "{",
  JSON.stringify({ ...STARTER_SESSION, version: 0 }),
  JSON.stringify({ ...STARTER_SESSION, version: 1, chart: "| H7 |" }),
  JSON.stringify({ ...STARTER_SESSION, version: 1, desktopRange: { first: 8, last: 2 } }),
  JSON.stringify({ ...STARTER_SESSION, version: 1, phoneStart: 20 }),
  JSON.stringify({ ...STARTER_SESSION, version: 1, tempo: 500 }),
  JSON.stringify({ ...STARTER_SESSION, version: 1, metronome: "true" }),
])("falls back for malformed or unsupported stored data %s", (raw) => {
  const values = useStorage();
  saveSession(STARTER_SESSION);
  const [key] = values.keys();
  values.set(key, raw);
  expect(restoreSession()).toEqual(STARTER_SESSION);
});

it("can read and save gracefully when storage access is blocked", () => {
  vi.stubGlobal("window", { get localStorage() { throw new DOMException("Blocked", "SecurityError"); } });
  expect(restoreSession()).toEqual(STARTER_SESSION);
  expect(() => saveSession(STARTER_SESSION)).not.toThrow();
});

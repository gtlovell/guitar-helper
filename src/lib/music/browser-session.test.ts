import { afterEach, expect, it, vi } from "vitest";
import { restoreSession, saveSession, STARTER_SESSION } from "./browser-session";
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

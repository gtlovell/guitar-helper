import { LAST_FRET } from "./fretboard";
import { type FretRange, FULL_FRET_RANGE, LAST_PHONE_START } from "./fret-window";
import { TEMPO } from "./playback";
import { parseProgression, STARTER_PROGRESSION_STATE } from "./progression";

const storageKey = "voicepath:session";
const version = 1;

type Session = Readonly<{
  chart: string;
  desktopRange: FretRange;
  phoneStart: number;
  tempo: number;
  metronome: boolean;
  muted: boolean;
}>;

export const STARTER_SESSION: Session = {
  chart: STARTER_PROGRESSION_STATE.committedChart,
  desktopRange: FULL_FRET_RANGE,
  phoneStart: 0,
  tempo: TEMPO.initial,
  metronome: false,
  muted: false,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

export function restoreSession(): Session {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return STARTER_SESSION;

    const data: unknown = JSON.parse(saved);
    if (!isRecord(data) || data.version !== version) return STARTER_SESSION;

    const { chart, desktopRange, phoneStart, tempo, metronome, muted } = data;
    if (typeof chart !== "string" || !parseProgression(chart).ok
      || !isRecord(desktopRange) || !isIntegerInRange(desktopRange.first, 0, LAST_FRET)
      || !isIntegerInRange(desktopRange.last, desktopRange.first, LAST_FRET)
      || !isIntegerInRange(phoneStart, 0, LAST_PHONE_START) || !isIntegerInRange(tempo, TEMPO.min, TEMPO.max)
      || typeof metronome !== "boolean" || typeof muted !== "boolean") return STARTER_SESSION;

    return { chart, desktopRange: { first: desktopRange.first, last: desktopRange.last }, phoneStart, tempo, metronome, muted };
  } catch {
    return STARTER_SESSION;
  }
}

export function saveSession(session: Session) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({ ...session, version }));
  } catch {
    // A blocked or full storage area should not affect the current session.
  }
}

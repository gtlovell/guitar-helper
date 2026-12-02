import { type FretPosition, getFretPosition, LAST_FRET, STANDARD_TUNING } from "./fretboard";
import { type FretRange, FULL_FRET_RANGE, LAST_PHONE_START } from "./fret-window";
import type { Pins } from "./pins";
import { TEMPO } from "./playback";
import { type ChordEvent, editProgression, parseProgression, STARTER_PROGRESSION_STATE } from "./progression";

const storageKey = "voicepath:session";
const version = 1;
const starterIds = new Set(STARTER_PROGRESSION_STATE.events.map(({ id }) => id));

type SavedPin = { eventId: string; string: number; fret: number; midi: number };
type Composition = { eventIds: string[]; nextEventNumber: number; pins: SavedPin[] };

type Session = Readonly<{
  chart: string;
  desktopRange: FretRange;
  phoneStart: number;
  tempo: number;
  metronome: boolean;
  muted: boolean;
  composition?: Composition;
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

export function captureComposition(events: readonly ChordEvent[], nextEventNumber: number, pins: Pins): Composition | undefined {
  if (!pins.size) return undefined;
  return {
    eventIds: events.map(({ id }) => id),
    nextEventNumber,
    pins: Array.from(pins, ([eventId, { string, fret, pitch }]) => ({ eventId, string, fret, midi: pitch.midi })),
  };
}

function readComposition(value: unknown, eventCount: number): Composition | undefined {
  if (!isRecord(value)) return undefined;
  const { eventIds, nextEventNumber, pins } = value;
  if (!isIntegerInRange(nextEventNumber, 1, Number.MAX_SAFE_INTEGER - 1)
    || !Array.isArray(eventIds) || eventIds.length !== eventCount
    || !eventIds.every((id): id is string => typeof id === "string" && (starterIds.has(id)
      || (/^chord-[1-9]\d*$/.test(id) && Number(id.slice(6)) < nextEventNumber)))) return undefined;

  const ids = new Set(eventIds);
  if (ids.size !== eventCount) return undefined;
  const validPins = new Map<string, SavedPin>();
  if (Array.isArray(pins)) {
    for (const pin of pins) {
      if (!isRecord(pin)) continue;
      const { eventId, string, fret, midi } = pin;
      if (typeof eventId !== "string" || !ids.has(eventId) || !isIntegerInRange(string, 0, STANDARD_TUNING.length - 1)
        || !isIntegerInRange(fret, 0, LAST_FRET) || getFretPosition(string, fret).pitch.midi !== midi) continue;
      validPins.set(eventId, { eventId, string, fret, midi });
    }
  }
  return { eventIds, nextEventNumber, pins: [...validPins.values()] };
}

export function restoreDraft({ chart, composition }: Session) {
  const progression = editProgression(STARTER_PROGRESSION_STATE, chart);
  const pins = new Map<string, FretPosition>();
  if (!composition) return { progression, pins };

  const events = progression.events.map((event, index) => ({ ...event, id: composition.eventIds[index] }));
  const activeIndex = progression.events.findIndex(({ id }) => id === progression.activeEventId);
  for (const { eventId, string, fret } of composition.pins) pins.set(eventId, getFretPosition(string, fret));
  return { progression: { ...progression, events, activeEventId: events[activeIndex].id, nextEventNumber: composition.nextEventNumber }, pins };
}

export function restoreSession(): Session {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return STARTER_SESSION;

    const data: unknown = JSON.parse(saved);
    if (!isRecord(data) || data.version !== version) return STARTER_SESSION;

    const { chart, desktopRange, phoneStart, tempo, metronome, muted } = data;
    if (typeof chart !== "string" || !isRecord(desktopRange) || !isIntegerInRange(desktopRange.first, 0, LAST_FRET)
      || !isIntegerInRange(desktopRange.last, desktopRange.first, LAST_FRET)
      || !isIntegerInRange(phoneStart, 0, LAST_PHONE_START) || !isIntegerInRange(tempo, TEMPO.min, TEMPO.max)
      || typeof metronome !== "boolean" || typeof muted !== "boolean") return STARTER_SESSION;

    const parsed = parseProgression(chart);
    if (!parsed.ok) return STARTER_SESSION;
    const composition = readComposition(data.composition, parsed.events.length);
    return { chart, desktopRange: { first: desktopRange.first, last: desktopRange.last }, phoneStart, tempo, metronome, muted,
      ...(composition ? { composition } : {}) };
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

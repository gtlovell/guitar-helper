import { analyzeChord, type ChordAnalysis, inspectChordPitch } from "./chord";
import { type FretPosition, STANDARD_TUNING } from "./fretboard";
import type { ChordEvent } from "./progression";

export type Pins = ReadonlyMap<string, FretPosition>;

export type PinIssue = Readonly<{
  event: ChordEvent;
  note: string;
  reason: "removed" | "incompatible";
  replacement?: string;
}>;

export function pinNoteName(position: FretPosition, chord: ChordAnalysis | null) {
  const { pitch } = inspectChordPitch(position.pitch, chord);
  return `${pitch.name}${pitch.octave}`;
}

export function pinLocation({ string, fret }: FretPosition) {
  return `${STANDARD_TUNING[string].name} string · Fret ${fret}`;
}

export function setPin(pins: Pins, eventId: string, position: FretPosition | null): Pins {
  const updated = new Map(pins);
  if (position) updated.set(eventId, position);
  else updated.delete(eventId);
  return updated;
}

export function reconcilePins(pins: Pins, previous: readonly ChordEvent[], next: readonly ChordEvent[]) {
  const issues: PinIssue[] = [];
  if (!pins.size || next === previous) return { pins, issues };

  const kept = new Map(pins);
  const nextById = new Map(next.map((event) => [event.id, event]));
  for (const event of previous) {
    const position = pins.get(event.id);
    if (!position) continue;
    const replacement = nextById.get(event.id);
    const nextChord = replacement && replacement.symbol !== event.symbol ? analyzeChord(replacement.symbol) : null;
    if (replacement && (!nextChord || inspectChordPitch(position.pitch, nextChord).tone)) continue;

    kept.delete(event.id);
    issues.push({
      event,
      note: pinNoteName(position, analyzeChord(event.symbol)),
      reason: replacement ? "incompatible" : "removed",
      replacement: replacement?.symbol,
    });
  }
  return { pins: issues.length ? kept : pins, issues };
}

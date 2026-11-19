import { parseChordSymbol } from "./chord";

export type ChordEvent = Readonly<{
  id: string;
  symbol: string;
  startBeat: number;
  durationBeats: number;
}>;

export const BEATS_PER_BAR = 4;

export const STARTER_PROGRESSION = [
  { id: "starter-dm7", symbol: "Dm7", startBeat: 0, durationBeats: 4 },
  { id: "starter-g7", symbol: "G7", startBeat: 4, durationBeats: 4 },
  { id: "starter-cmaj7", symbol: "Cmaj7", startBeat: 8, durationBeats: 4 },
] as const satisfies readonly ChordEvent[];

type ParsedChordEvent = Omit<ChordEvent, "id">;

export type ProgressionDiagnostic = Readonly<{
  message: string;
  start: number;
  end: number;
}>;

type ParseResult =
  | { ok: true; events: readonly ParsedChordEvent[] }
  | { ok: false; diagnostic: ProgressionDiagnostic };

const beatAllocations = [[4], [2, 2], [2, 1, 1], [1, 1, 1, 1]];

function invalidProgression(message: string, start: number, end: number): ParseResult {
  return { ok: false, diagnostic: { message, start, end } };
}

export function parseProgression(input: string): ParseResult {
  const measures = input.split("|");
  const first = measures.length > 1 && !measures[0].trim() ? 1 : 0;
  const last = measures.length - (measures.length > 1 && !measures.at(-1)?.trim() ? 1 : 0);

  if (first === last || !input.trim()) {
    return invalidProgression("Enter a chord to start your chart.", 0, input.length);
  }

  const events: ParsedChordEvent[] = [];
  let offset = first ? measures[0].length + 1 : 0;

  for (let index = first; index < last; index += 1) {
    const measure = measures[index];
    const bar = index - first + 1;
    const tokens = [...measure.matchAll(/\S+/g)];
    const durations = beatAllocations[tokens.length - 1];

    if (!tokens.length) {
      return invalidProgression(`Bar ${bar} is empty.`, offset, offset + measure.length);
    }
    if (!durations) {
      return invalidProgression(
        `Bar ${bar} can have up to four chords.`,
        offset + tokens[4].index,
        offset + measure.length,
      );
    }

    let startBeat = (bar - 1) * BEATS_PER_BAR;
    for (const [position, token] of tokens.entries()) {
      const text = token[0];
      const chord = parseChordSymbol(text);
      if (!chord) {
        return invalidProgression(
          `Unsupported chord “${text}” in bar ${bar}.`,
          offset + token.index,
          offset + token.index + text.length,
        );
      }

      const durationBeats = durations[position];
      events.push({ symbol: chord.symbol, startBeat, durationBeats });
      startBeat += durationBeats;
    }

    offset += measure.length + 1;
  }

  return { ok: true, events };
}

type ProgressionState = Readonly<{
  draft: string;
  committedChart: string;
  events: readonly ChordEvent[];
  activeEventId: string;
  diagnostic: ProgressionDiagnostic | null;
  nextEventNumber: number;
}>;

const starterChart = `| ${STARTER_PROGRESSION.map(({ symbol }) => symbol).join(" | ")} |`;

export const STARTER_PROGRESSION_STATE: ProgressionState = {
  draft: starterChart,
  committedChart: starterChart,
  events: STARTER_PROGRESSION,
  activeEventId: STARTER_PROGRESSION[1].id,
  diagnostic: null,
  nextEventNumber: 1,
};

export function editProgression(state: ProgressionState, draft: string): ProgressionState {
  const result = parseProgression(draft);
  if (!result.ok) {
    return { ...state, draft, diagnostic: result.diagnostic };
  }

  const previous = state.events;
  const parsed = result.events;
  if (previous.length === parsed.length && parsed.every(({ symbol, startBeat, durationBeats }, index) => {
    const event = previous[index];
    return symbol === event.symbol && startBeat === event.startBeat && durationBeats === event.durationBeats;
  })) {
    return { ...state, draft, committedChart: draft, diagnostic: null };
  }

  let prefix = 0;
  let previousEnd = previous.length;
  let parsedEnd = parsed.length;

  // Reserve unchanged edges before matching repeated symbols in the edited span.
  while (previous[prefix] && parsed[prefix]?.symbol === previous[prefix].symbol) {
    prefix += 1;
  }
  while (
    previousEnd > prefix && parsedEnd > prefix
    && previous[previousEnd - 1].symbol === parsed[parsedEnd - 1].symbol
  ) {
    previousEnd -= 1;
    parsedEnd -= 1;
  }

  const availableBySymbol = new Map<string, string[]>();
  for (let index = previousEnd - 1; index >= prefix; index -= 1) {
    const { symbol, id } = previous[index];
    const ids = availableBySymbol.get(symbol) ?? [];
    ids.push(id);
    availableBySymbol.set(symbol, ids);
  }

  const matchingIds = parsed.slice(prefix, parsedEnd).map(({ symbol }) =>
    availableBySymbol.get(symbol)?.pop()
  );
  const reused = new Set(matchingIds);
  let nextEventNumber = state.nextEventNumber;
  const events = parsed.map((event, index): ChordEvent => {
    if (index < prefix) return { ...event, id: previous[index].id };
    if (index >= parsedEnd) {
      return { ...event, id: previous[previousEnd + index - parsedEnd].id };
    }

    const match = matchingIds[index - prefix];
    if (match) return { ...event, id: match };

    const replaced = index < previousEnd ? previous[index].id : undefined;
    const id = replaced && !reused.has(replaced) ? replaced : `chord-${nextEventNumber++}`;
    return { ...event, id };
  });

  const priorIndex = previous.findIndex(({ id }) => id === state.activeEventId);
  const fallback = events[Math.max(0, Math.min(priorIndex, events.length - 1))];
  const active = events.find(({ id }) => id === state.activeEventId) ?? fallback;

  return { draft, committedChart: draft, events, activeEventId: active.id, diagnostic: null, nextEventNumber };
}

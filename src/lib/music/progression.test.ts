import { describe, expect, it } from "vitest";
import { editProgression, parseProgression, STARTER_PROGRESSION_STATE } from "./progression";

describe("parseProgression", () => {
  it("places the chords of a split 4/4 bar on their starting beats", () => {
    expect(parseProgression("| Dm7 G7 | Cmaj7 |")).toEqual({
      ok: true,
      events: [
        { symbol: "Dm7", startBeat: 0, durationBeats: 2 },
        { symbol: "G7", startBeat: 2, durationBeats: 2 },
        { symbol: "Cmaj7", startBeat: 4, durationBeats: 4 },
      ],
    });
  });

  it("accepts all supported chord qualities and normalizes accidental glyphs", () => {
    const result = parseProgression("A♯ Bbm C#7 D♭maj7 |\nEm7 F G");
    expect(result).toEqual({
      ok: true,
      events: [
        { symbol: "A#", startBeat: 0, durationBeats: 1 },
        { symbol: "Bbm", startBeat: 1, durationBeats: 1 },
        { symbol: "C#7", startBeat: 2, durationBeats: 1 },
        { symbol: "Dbmaj7", startBeat: 3, durationBeats: 1 },
        { symbol: "Em7", startBeat: 4, durationBeats: 2 },
        { symbol: "F", startBeat: 6, durationBeats: 1 },
        { symbol: "G", startBeat: 7, durationBeats: 1 },
      ],
    });
  });

  it.each(["Dm7 | G7", " | Dm7 | G7", "Dm7 | G7 | "])(
    "handles optional outer bars in %s",
    (input) => {
      expect(parseProgression(input)).toEqual({
        ok: true,
        events: [
          { symbol: "Dm7", startBeat: 0, durationBeats: 4 },
          { symbol: "G7", startBeat: 4, durationBeats: 4 },
        ],
      });
    },
  );

  it("locates an unsupported token in the original chart", () => {
    const input = " | Cmaj7 |\n Dm7 G13 | ";
    expect(parseProgression(input)).toEqual({
      ok: false,
      diagnostic: {
        message: "Unsupported chord “G13” in bar 2.",
        start: input.indexOf("G13"),
        end: input.indexOf("G13") + 3,
      },
    });
  });

  it.each([
    ["  ", "Enter a chord to start your chart.", "  "],
    ["C || G", "Bar 2 is empty.", ""],
    ["C |  | G", "Bar 2 is empty.", "  "],
    ["C D E F G", "Bar 1 can have up to four chords.", "G"],
  ])("rejects an invalid measure or empty draft in %j", (input, message, span) => {
    const result = parseProgression(input);
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("Expected an inline diagnostic.");
    expect(result.diagnostic.message).toBe(message);
    expect(input.slice(result.diagnostic.start, result.diagnostic.end)).toBe(span);
  });
});

describe("editing a progression", () => {
  it("keeps the last valid chart and active chord while an edit is invalid", () => {
    const initial = STARTER_PROGRESSION_STATE;
    const edited = editProgression(initial, "| Dm7 | G13 | Cmaj7 |");

    expect(edited.draft).toBe("| Dm7 | G13 | Cmaj7 |");
    expect(edited.diagnostic?.message).toContain("G13");
    expect(edited.events).toBe(initial.events);
    expect(edited.activeEventId).toBe(initial.activeEventId);

    const fixed = editProgression(edited, "| Dm7 E7 | Cmaj7 |");
    expect(fixed.diagnostic).toBeNull();
    expect(fixed.events[1]).toEqual({
      id: initial.activeEventId, symbol: "E7", startBeat: 2, durationBeats: 2,
    });
    expect(fixed.activeEventId).toBe(initial.activeEventId);
  });

  it("preserves a selected repeat when a chord is inserted before it", () => {
    const chart = editProgression(STARTER_PROGRESSION_STATE, "| Dm7 G7 | Cmaj7 | G7 |");
    const repeated = chart.events[3];
    const selected = { ...chart, activeEventId: repeated.id };
    const edited = editProgression(selected, "| Am7 | Dm7 G7 | Cmaj7 | G7 |");

    expect(edited.events.slice(1).map(({ id }) => id)).toEqual(chart.events.map(({ id }) => id));
    expect(edited.events[4]).toEqual({ ...repeated, startBeat: 12 });
    expect(edited.activeEventId).toBe(repeated.id);
    expect(new Set(edited.events.map(({ id }) => id)).size).toBe(5);
  });

  it("keeps matching IDs when chords are rearranged", () => {
    const initial = STARTER_PROGRESSION_STATE;
    const edited = editProgression(initial, "| G7 | Cmaj7 | Dm7 |");

    expect(edited.events.map(({ id }) => id)).toEqual([
      initial.events[1].id, initial.events[2].id, initial.events[0].id,
    ]);
    expect(edited.activeEventId).toBe(initial.activeEventId);
  });

  it("selects the nearest remaining slot if the active chord is deleted", () => {
    const initial = STARTER_PROGRESSION_STATE;
    const edited = editProgression(initial, "| Dm7 | Cmaj7 |");

    expect(edited.activeEventId).toBe(initial.events[2].id);
  });
});

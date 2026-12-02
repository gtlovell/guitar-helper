import { expect, it } from "vitest";
import { analyzeChord } from "./chord";
import { getFretPosition } from "./fretboard";
import { getPhoneFretRange } from "./fret-window";
import { FEATURED_PATHWAY_COUNT, rankPathways } from "./pathway";
import { explainPathway } from "./pathway-explanation";
import { parseProgression } from "./progression";
import { PROGRESSION_EXAMPLES } from "./progression-examples";

const firstPosition = getPhoneFretRange(0);

function loadExample(id: string) {
  const example = PROGRESSION_EXAMPLES.find((candidate) => candidate.id === id)!;
  const parsed = parseProgression(example.chart);
  if (!parsed.ok) throw new Error(parsed.diagnostic.message);
  return { example, chords: parsed.events.map(({ symbol }) => analyzeChord(symbol)!) };
}

it("surfaces a dominant landing before a physically closer held pitch in the jazz example", () => {
  const { example, chords } = loadExample("jazz");
  const transition = { current: chords[example.startingChordIndex], upcoming: chords[example.startingChordIndex + 1] };
  const ranked = rankPathways(example.source, transition, firstPosition);
  const [landing, hold] = ranked;

  expect(ranked.slice(0, FEATURED_PATHWAY_COUNT).map(({ targetPitch }) => targetPitch.midi)).toEqual([60, 59, 55]);
  expect(landing.positions[0]).toMatchObject({ fretDelta: 1, stringDelta: 0 });
  expect(hold.positions[0]).toMatchObject({ samePosition: true, fretDelta: 0, stringDelta: 0 });
  expect(landing.positions[1].position).toMatchObject({ string: 4, fret: 1 });
  expect(rankPathways(example.source, transition, firstPosition)).toEqual(ranked);
});

it("keeps a pop line on the high E string in the six-fret window", () => {
  const { example, chords } = loadExample("pop");
  let source = example.source;
  const line = [source.fret];
  for (let index = example.startingChordIndex; index < chords.length - 1; index += 1) {
    const [choice] = rankPathways(source, { current: chords[index], upcoming: chords[index + 1] }, firstPosition);
    source = choice.positions[0].position;
    expect(source.string).toBe(5);
    line.push(source.fret);
  }
  expect(line).toEqual([3, 3, 5, 5]);
});

it("recommends a closer pop destination before a near-octave leap in a narrow window", () => {
  const { chords } = loadExample("pop");
  const ranked = rankPathways(getFretPosition(1, 3), { current: chords[0], upcoming: chords[1] }, { first: 1, last: 4 });

  expect(ranked.slice(0, FEATURED_PATHWAY_COUNT).map(({ targetPitch }) => targetPitch.midi)).toEqual([47, 43, 59]);
});

it("ranks the blues half step to a strong chord tone without calling IV7 to I7 a dominant resolution", () => {
  const { example, chords } = loadExample("blues");
  expect(chords).toHaveLength(12);
  const transition = { current: chords[example.startingChordIndex], upcoming: chords[example.startingChordIndex + 1] };
  const [path] = rankPathways(example.source, transition, firstPosition);
  expect(path.targetPitch).toMatchObject({ name: "C#", octave: 4 });
  expect(path.positions[0].position).toMatchObject({ string: 4, fret: 2 });
  const explanation = explainPathway(path, path.positions[0], transition);
  expect(explanation.musical).toContain("from the minor seventh of D7 to the major third of A7");
  expect(explanation.musical).not.toContain("resolves");

  const [commonTone] = rankPathways(getFretPosition(3, 2), transition, firstPosition);
  expect(commonTone).toMatchObject({ sharedPitchClass: true, intervalSemitones: 0 });
});

it("keeps the blues common tone and favors the third over a similarly distant seventh", () => {
  const { chords } = loadExample("blues");
  const ranked = rankPathways(getFretPosition(3, 2), { current: chords[0], upcoming: chords[1] }, { first: 2, last: 3 });

  expect(ranked.slice(0, FEATURED_PATHWAY_COUNT).map(({ targetPitch }) => targetPitch.midi)).toEqual([57, 62, 66]);
});

it("offers closer motion and more harmonic color without changing the playable pitch groups", () => {
  const orders = [];
  for (const id of ["jazz", "pop", "blues"]) {
    const { example, chords } = loadExample(id);
    const transition = { current: chords[example.startingChordIndex], upcoming: chords[example.startingChordIndex + 1] };
    const rank = (mode: "smooth" | "balanced" | "harmonicColor") => rankPathways(example.source, transition, firstPosition, mode);
    const balanced = rank("balanced");
    const smooth = rank("smooth");
    const color = rank("harmonicColor");

    expect(balanced).toEqual(rankPathways(example.source, transition, firstPosition));
    for (const options of [smooth, color]) {
      expect(options).toHaveLength(balanced.length);
      expect(new Map(options.map((option) => [option.targetPitch.midi, option.positions])))
        .toEqual(new Map(balanced.map((option) => [option.targetPitch.midi, option.positions])));
    }
    orders.push([balanced, smooth, color].map((options) => options.slice(0, 3).map(({ targetPitch }) => targetPitch.midi)));
  }
  expect(orders).toEqual([
    [[60, 59, 55], [59, 60, 55], [60, 59, 52]], // Jazz: Smooth holds B3, Harmonic color suggests E3.
    [[67, 62, 59], [67, 62, 59], [67, 62, 59]], // Pop: Each mode retains the G4 hold.
    [[61, 57, 64], [61, 57, 64], [61, 57, 55]], // Blues: Harmonic color suggests the seventh (G3).
  ]);
});

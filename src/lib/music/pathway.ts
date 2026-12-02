import { type ChordTone, type ChordTransition, classifyDominantResolution, findCommonTones, inspectChordPitch } from "./chord";
import { type FretPosition, type Pitch, getFretPosition, STANDARD_TUNING } from "./fretboard";
import { type FretRange, getFrets, isFretVisible } from "./fret-window";

export type PathwayPosition = Readonly<{
  position: FretPosition;
  fretDelta: number;
  stringDelta: number;
  samePosition: boolean;
}>;

export type PathwayOption = Readonly<{
  source: FretPosition;
  sourceTone: ChordTone | null;
  targetPitch: Pitch;
  targetTone: ChordTone;
  intervalSemitones: number;
  sharedPitchClass: boolean;
  positions: readonly [PathwayPosition, ...PathwayPosition[]];
}>;

export const FEATURED_PATHWAY_COUNT = 3;
export type PathwayPreference = "balanced" | "smooth" | "harmonicColor";

export function selectPathway(options: readonly PathwayOption[], choice?: FretPosition) {
  const option = options.find(({ targetPitch }) => targetPitch.midi === choice?.pitch.midi) ?? options[0];
  if (!option) return null;

  const destination = option.positions.find(({ position }) =>
    position.string === choice?.string && position.fret === choice?.fret
  ) ?? option.positions[0];
  return { option, destination };
}

const targetWeight = {
  "1": 6,
  b3: 5,
  "3": 5,
  "5": 2,
  b7: 3,
  "7": 3,
} satisfies Record<ChordTone["degree"], number>;
const maxFeaturedLeap = 7;

function positionEffort(position: PathwayPosition) {
  return Math.abs(position.fretDelta) + 2 * Math.abs(position.stringDelta);
}

function musicalScore(
  { sourceTone, targetTone, intervalSemitones, sharedPitchClass, positions }: PathwayOption,
  transition: ChordTransition,
  preference: PathwayPreference,
) {
  const distance = Math.abs(intervalSemitones);
  const registerPenalty = 4 * Math.floor(distance / 12);
  const resolution = classifyDominantResolution(transition, sourceTone?.degree, targetTone.degree, intervalSemitones);
  const resolutionBonus = resolution ? 5 : 0;
  const commonToneBonus = distance === 0 && sharedPitchClass ? 3 : 0;
  const balanced = targetWeight[targetTone.degree] + resolutionBonus + commonToneBonus - 2 * distance - registerPenalty;
  if (preference === "smooth") return balanced - 4 * distance - positionEffort(positions[0]);
  if (preference === "harmonicColor") {
    const degree = targetTone.degree;
    const color = degree === "3" || degree === "b3" ? 8 : degree === "7" || degree === "b7" ? 5 : 0;
    return balanced + color + resolutionBonus;
  }
  return balanced;
}

export function rankPathways(
  source: FretPosition,
  transition: ChordTransition,
  range: FretRange,
  preference: PathwayPreference = "balanced",
): PathwayOption[] {
  const { current, upcoming } = transition;
  if (!upcoming || !isFretVisible(range, source.fret)) return [];

  const sourceNote = inspectChordPitch(source.pitch, current);
  const spelledSource = { ...source, pitch: sourceNote.pitch };
  const shared = new Set(
    current ? findCommonTones(current, upcoming).map(({ upcoming }) => upcoming.pitchClass) : [],
  );
  const groups = new Map<number, {
    tone: ChordTone;
    positions: [PathwayPosition, ...PathwayPosition[]];
  }>();
  const frets = getFrets(range);

  for (let string = 0; string < STANDARD_TUNING.length; string += 1) {
    for (const fret of frets) {
      const position = getFretPosition(string, fret);
      const { pitch, tone } = inspectChordPitch(position.pitch, upcoming);
      if (!tone) continue;

      const fretDelta = fret - source.fret;
      const stringDelta = string - source.string;
      const destination = {
        position: { ...position, pitch },
        fretDelta,
        stringDelta,
        samePosition: fretDelta === 0 && stringDelta === 0,
      };
      const group = groups.get(pitch.midi);
      if (group) group.positions.push(destination);
      else groups.set(pitch.midi, { tone, positions: [destination] });
    }
  }

  const ranked = Array.from(groups.values(), ({ tone, positions }): PathwayOption => {
    const targetPitch = positions[0].position.pitch;
    positions.sort((a, b) =>
      positionEffort(a) - positionEffort(b)
      || Math.abs(a.stringDelta) - Math.abs(b.stringDelta)
      || a.position.fret - b.position.fret
      || a.position.string - b.position.string
    );

    return {
      source: spelledSource,
      sourceTone: sourceNote.tone,
      targetPitch,
      targetTone: tone,
      intervalSemitones: targetPitch.midi - source.pitch.midi,
      sharedPitchClass: shared.has(targetPitch.pitchClass),
      positions,
    };
  }).sort((a, b) =>
    musicalScore(b, transition, preference) - musicalScore(a, transition, preference)
    || Math.abs(a.intervalSemitones) - Math.abs(b.intervalSemitones)
    || a.targetPitch.midi - b.targetPitch.midi
  );

  // Surface different kinds of nearby motion without promoting a large leap for variety.
  const directions = new Set<number>();
  const featured = new Set(ranked.filter(({ intervalSemitones }) => {
    const direction = Math.sign(intervalSemitones);
    if (Math.abs(intervalSemitones) > maxFeaturedLeap || directions.has(direction)) return false;
    directions.add(direction);
    return true;
  }));

  return [...featured, ...ranked.filter((option) => !featured.has(option))];
}

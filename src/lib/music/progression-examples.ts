import { type FretPosition, getFretPosition } from "./fretboard";
import { STARTER_PROGRESSION_STATE } from "./progression";

export type ProgressionExample = Readonly<{
  id: "jazz" | "pop" | "blues";
  label: string;
  chart: string;
  startingChordIndex: number;
  source: FretPosition;
}>;

export const PROGRESSION_EXAMPLES = [
  {
    id: "jazz",
    label: "Jazz · ii–V–I in C",
    chart: STARTER_PROGRESSION_STATE.draft,
    startingChordIndex: 1,
    source: getFretPosition(3, 4),
  },
  {
    id: "pop",
    label: "Pop · I–V–vi–IV in C",
    chart: "| C | G | Am | F |",
    startingChordIndex: 0,
    source: getFretPosition(5, 3),
  },
  {
    id: "blues",
    label: "Blues · 12 bars in A",
    chart: "| A7 | D7 | A7 | A7 | D7 | D7 | A7 | A7 | E7 | D7 | A7 | E7 |",
    startingChordIndex: 1,
    source: getFretPosition(4, 1),
  },
] as const satisfies readonly ProgressionExample[];

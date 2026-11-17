export type ChordEvent = Readonly<{
  id: string;
  symbol: string;
  startBeat: number;
  durationBeats: number;
}>;

export const STARTER_PROGRESSION = [
  { id: "starter-dm7", symbol: "Dm7", startBeat: 0, durationBeats: 4 },
  { id: "starter-g7", symbol: "G7", startBeat: 4, durationBeats: 4 },
  { id: "starter-cmaj7", symbol: "Cmaj7", startBeat: 8, durationBeats: 4 },
] as const satisfies readonly ChordEvent[];

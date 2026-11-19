import { Button } from "@/components/ui/button";
import type { ChordAnalysis } from "@/lib/music/chord";
import { type FretPosition, sameFret } from "@/lib/music/fretboard";
import { pinLocation, pinNoteName } from "@/lib/music/pins";
import styles from "./voicepath.module.css";

export type PinActions = {
  chord: ChordAnalysis;
  pin?: FretPosition;
  onPin: (position: FretPosition) => void;
  onRemove: () => void;
  onContinue?: () => void;
};

export function PinControls({ chord, pin, candidate, onPin, onRemove, onContinue }: PinActions & { candidate?: FretPosition }) {
  const candidateNote = candidate ? pinNoteName(candidate, chord) : "";
  return (
    <div className={styles.pinControls} role="group" aria-label={`Pin for ${chord.symbol}`}>
      {pin ? <p role="status">Pinned {pinNoteName(pin, chord)} · {pinLocation(pin)}</p> : null}
      <div className={styles.pinActions}>
        {candidate && !sameFret(pin ?? null, candidate) ? (
          <Button type="button" variant="outline" className={styles.compactButton} onClick={() => onPin(candidate)}>
            {pin ? `Replace ${chord.symbol} pin with ${candidateNote}` : `Pin ${candidateNote} to ${chord.symbol}`}
          </Button>
        ) : null}
        {pin && onContinue ? (
          <Button type="button" variant="outline" className={styles.compactButton} onClick={onContinue}>
            Continue from {chord.symbol} pin
          </Button>
        ) : null}
        {pin ? (
          <Button type="button" variant="outline" className={styles.compactButton} onClick={onRemove}>
            Remove {chord.symbol} pin
          </Button>
        ) : null}
      </div>
    </div>
  );
}

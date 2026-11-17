import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  type FretRange,
  FULL_FRET_RANGE,
  getFrets,
  getPhoneFretRange,
  LAST_PHONE_START,
  setFretBound,
} from "@/lib/music/fret-window";
import styles from "./voicepath.module.css";

const frets = getFrets(FULL_FRET_RANGE);
const phoneRanges = Array.from({ length: LAST_PHONE_START + 1 }, (_, start) =>
  getPhoneFretRange(start)
);

type FretWindowControlsProps = {
  range: FretRange;
  phone: boolean;
  onChange: (range: FretRange) => void;
};

export function FretWindowControls({ range, phone, onChange }: FretWindowControlsProps) {
  if (phone) {
    return (
      <div className={styles.phoneFretControls} role="group" aria-label="Fret window">
        <Button
          type="button"
          variant="outline"
          className={styles.fretStep}
          aria-label="Move fret window left"
          disabled={range.first === 0}
          onClick={() => onChange(getPhoneFretRange(range.first - 1))}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </Button>
        <select
          className={styles.fretSelect}
          aria-label="Visible frets"
          value={range.first}
          onChange={(event) => onChange(getPhoneFretRange(Number(event.target.value)))}
        >
          {phoneRanges.map(({ first, last }) => (
            <option key={first} value={first}>Frets {first}–{last}</option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          className={styles.fretStep}
          aria-label="Move fret window right"
          disabled={range.first === LAST_PHONE_START}
          onClick={() => onChange(getPhoneFretRange(range.first + 1))}
        >
          <ChevronRight size={18} aria-hidden="true" />
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.desktopFretControls} role="group" aria-label="Fret window">
      <label>
        First fret
        <select
          className={styles.fretSelect}
          value={range.first}
          onChange={(event) => onChange(setFretBound(range, "first", Number(event.target.value)))}
        >
          {frets.map((fret) => <option key={fret} value={fret}>{fret}</option>)}
        </select>
      </label>
      <label>
        Last fret
        <select
          className={styles.fretSelect}
          value={range.last}
          onChange={(event) => onChange(setFretBound(range, "last", Number(event.target.value)))}
        >
          {frets.map((fret) => <option key={fret} value={fret}>{fret}</option>)}
        </select>
      </label>
      <Button
        type="button"
        variant="ghost"
        disabled={range.first === FULL_FRET_RANGE.first && range.last === FULL_FRET_RANGE.last}
        onClick={() => onChange(FULL_FRET_RANGE)}
      >
        Show all frets
      </Button>
    </div>
  );
}

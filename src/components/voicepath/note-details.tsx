import { type ChordAnalysis, inspectChordPitch } from "@/lib/music/chord";
import { type FretPosition, STANDARD_TUNING } from "@/lib/music/fretboard";
import styles from "./voicepath.module.css";

type NoteDetailsProps = {
  position: FretPosition;
  visible: boolean;
  chord: ChordAnalysis | null;
};

export function NoteDetails({ position, visible, chord }: NoteDetailsProps) {
  const { pitch, tone } = inspectChordPitch(position.pitch, chord);
  const stringName = STANDARD_TUNING[position.string].name;
  const role = chord && (tone ? `${tone.label} of ${chord.symbol}` : `Outside ${chord.symbol}`);

  return (
    <section className={styles.panel} aria-labelledby="selected-note-title">
      <div className={styles.panelHeading}>
        <h2 id="selected-note-title">Selected note</h2>
      </div>
      <output className={styles.selection} aria-atomic="true">
        {visible ? (
          <>
            <span className={styles.pitch}>{pitch.name}{pitch.octave}</span>
            <span className={styles.noteFacts}>
              <span className={styles.noteLocation}>
                {stringName} string · Fret {position.fret}
              </span>
              {role ? <span className={styles.noteRole}>{role}</span> : null}
            </span>
          </>
        ) : (
          <span className={styles.noteLocation}>
            Fret {position.fret} is outside the visible range. Select a visible fret.
          </span>
        )}
      </output>
    </section>
  );
}

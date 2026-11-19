import { type ChordTransition, inspectChordTransition } from "@/lib/music/chord";
import { type FretPosition, STANDARD_TUNING } from "@/lib/music/fretboard";
import { AuditionButton } from "./audition-button";
import { PinControls, type PinActions } from "./pin-controls";
import styles from "./voicepath.module.css";

type NoteDetailsProps = {
  position: FretPosition;
  visible: boolean;
  transition: ChordTransition;
  audioMuted: boolean;
  onAudition: (midi: number) => void;
  pinActions?: PinActions;
};

export function NoteDetails({ position, visible, transition, audioMuted, onAudition, pinActions }: NoteDetailsProps) {
  const { current, upcoming, displayPitch } = inspectChordTransition(position.pitch, transition);
  const stringName = STANDARD_TUNING[position.string].name;
  const role = transition.current && (current.tone
    ? `${current.tone.label} of ${transition.current.symbol}`
    : `Outside ${transition.current.symbol}`);

  return (
    <section className={styles.panel} aria-labelledby="selected-note-title">
      <div className={styles.panelHeading}>
        <h2 id="selected-note-title" tabIndex={-1}>Selected note</h2>
        {visible ? (
          <AuditionButton label="Play note" muted={audioMuted} onPlay={() => onAudition(position.pitch.midi)} />
        ) : null}
      </div>
      <output className={styles.selection} aria-atomic="true">
        {visible ? (
          <>
            <span className={styles.pitch}>{displayPitch.name}{displayPitch.octave}</span>
            <span className={styles.noteFacts}>
              <span className={styles.noteLocation}>
                {stringName} string · Fret {position.fret}
              </span>
              {role ? <span className={styles.noteRole}>{role}</span> : null}
              {upcoming.tone && transition.upcoming ? (
                <span className={styles.nextNoteRole}>
                  Next · {upcoming.pitch.name}{upcoming.pitch.octave} · {upcoming.tone.label} of {transition.upcoming.symbol}
                </span>
              ) : null}
            </span>
          </>
        ) : (
          <span className={styles.noteLocation}>
            Fret {position.fret} is outside the visible range. Select a visible fret.
          </span>
        )}
      </output>
      {pinActions && (visible || pinActions.pin) ? <PinControls {...pinActions} candidate={visible ? position : undefined} /> : null}
    </section>
  );
}

import type { PathwayOption, PathwayPosition } from "@/lib/music/pathway";
import { explainPathway, type PathwayTransition } from "@/lib/music/pathway-explanation";
import { AuditionButton } from "./audition-button";
import { PinControls, type PinActions } from "./pin-controls";
import styles from "./voicepath.module.css";

type VoiceLeadingInspectorProps = {
  option: PathwayOption;
  destination: PathwayPosition;
  transition: PathwayTransition;
  audioMuted: boolean;
  onAudition: (source: number, target: number) => void;
  pinActions?: PinActions;
};

export function VoiceLeadingInspector({ option, destination, transition, audioMuted, onAudition, pinActions }: VoiceLeadingInspectorProps) {
  const { musical, fretboard } = explainPathway(option, destination, transition);
  const source = option.source.pitch;
  const target = option.targetPitch;

  return (
    <section className={`${styles.panel} ${styles.inspector}`} aria-labelledby="inspector-title">
      <div className={styles.panelHeading}>
        <h2 id="inspector-title">Voice-leading inspector</h2>
        <AuditionButton label="Play move" muted={audioMuted} onPlay={() => onAudition(source.midi, target.midi)} />
      </div>
      <p className={styles.inspectorPitch}>
        {source.name}{source.octave} → {target.name}{target.octave}
      </p>
      <dl className={styles.inspectorDetails}>
        <div>
          <dt>Musical effect</dt>
          <dd aria-live="polite">{musical}</dd>
        </div>
        <div>
          <dt>Fretboard move</dt>
          <dd aria-live="polite">{fretboard}</dd>
        </div>
      </dl>
      {pinActions ? <PinControls {...pinActions} candidate={destination.position} /> : null}
    </section>
  );
}

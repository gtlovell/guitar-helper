import type { PathwayOption, PathwayPosition } from "@/lib/music/pathway";
import { explainPathway, type PathwayTransition } from "@/lib/music/pathway-explanation";
import styles from "./voicepath.module.css";

type VoiceLeadingInspectorProps = {
  option: PathwayOption;
  destination: PathwayPosition;
  transition: PathwayTransition;
};

export function VoiceLeadingInspector({ option, destination, transition }: VoiceLeadingInspectorProps) {
  const { musical, fretboard } = explainPathway(option, destination, transition);
  const source = option.source.pitch;
  const target = option.targetPitch;

  return (
    <section className={`${styles.panel} ${styles.inspector}`} aria-labelledby="inspector-title">
      <div className={styles.panelHeading}>
        <h2 id="inspector-title">Voice-leading inspector</h2>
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
    </section>
  );
}

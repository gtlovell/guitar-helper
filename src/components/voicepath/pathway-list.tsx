import { type FretPosition, STANDARD_TUNING } from "@/lib/music/fretboard";
import type { PathwayOption } from "@/lib/music/pathway";
import styles from "./voicepath.module.css";

const featuredCount = 3;

function fretLocation({ string, fret }: FretPosition) {
  return `${STANDARD_TUNING[string].name} string · Fret ${fret}`;
}

function movementLabel(interval: number, samePosition: boolean) {
  if (samePosition) return "Hold this fret";
  if (interval === 0) return "Same pitch";

  const size = Math.abs(interval);
  return `${interval > 0 ? "Up" : "Down"} ${size} ${size === 1 ? "semitone" : "semitones"}`;
}

function PathwayRow({ option }: { option: PathwayOption }) {
  const [preferred, ...alternates] = option.positions;
  const { targetPitch, targetTone, intervalSemitones, sharedPitchClass } = option;

  return (
    <li className={styles.pathwayCard}>
      <div className={styles.pathwayCardTitle}>
        <h3>{targetPitch.name}{targetPitch.octave}</h3>
        <span>{targetTone.label}</span>
      </div>
      <p className={styles.pathwayMotion}>
        {movementLabel(intervalSemitones, preferred.samePosition)}
        {sharedPitchClass ? <span> · Shared chord tone</span> : null}
      </p>
      <p className={styles.pathwayPosition}>
        <strong>Preferred</strong> · {fretLocation(preferred.position)}
      </p>
      {alternates.length ? (
        <details className={styles.pathwayAlternates}>
          <summary>Alternate positions ({alternates.length})</summary>
          <ul>
            {alternates.map(({ position }) => (
              <li key={`${position.string}-${position.fret}`}>
                {fretLocation(position)}
                {intervalSemitones === 0 ? <span> · Same pitch across strings</span> : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </li>
  );
}

type PathwayListProps = {
  options: readonly PathwayOption[];
  hasSource: boolean;
  upcomingSymbol?: string;
};

export function PathwayList({ options, hasSource, upcomingSymbol }: PathwayListProps) {
  const featured = options.slice(0, featuredCount);
  const remaining = options.slice(featuredCount);
  let emptyMessage = "Move or widen the fret window to find a playable destination.";
  if (!upcomingSymbol) emptyMessage = "Select an earlier chord or add another chord to the chart.";
  else if (!hasSource) emptyMessage = "Select a starting note in the visible fret window.";

  return (
    <section className={`${styles.panel} ${styles.pathwayPanel}`} aria-labelledby="pathways-title">
      <div className={styles.panelHeading}>
        <h2 id="pathways-title">Pathway options</h2>
        {upcomingSymbol ? <p>To {upcomingSymbol}</p> : null}
      </div>
      {options.length ? (
        <>
          <ol className={styles.pathwayGrid} aria-label="Recommended destinations">
            {featured.map((option) => <PathwayRow key={option.targetPitch.midi} option={option} />)}
          </ol>
          {remaining.length ? (
            <details className={styles.morePathways}>
              <summary>More destinations ({remaining.length})</summary>
              <ol className={styles.pathwayGrid} aria-label="Other destinations" start={featuredCount + 1}>
                {remaining.map((option) => <PathwayRow key={option.targetPitch.midi} option={option} />)}
              </ol>
            </details>
          ) : null}
        </>
      ) : (
        <p className={styles.pathwayPosition}>{emptyMessage}</p>
      )}
    </section>
  );
}

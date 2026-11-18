import { useState } from "react";
import type { ChordTransition } from "@/lib/music/chord";
import { type FretPosition, STANDARD_TUNING } from "@/lib/music/fretboard";
import type { PathwayOption, PathwayPosition } from "@/lib/music/pathway";
import { VoiceLeadingInspector } from "./voice-leading-inspector";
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

type PathwayRowProps = {
  option: PathwayOption;
  selected: PathwayPosition | undefined;
  onSelect: (position: FretPosition) => void;
};

function PathwayRow({ option, selected, onSelect }: PathwayRowProps) {
  const [preferred, ...alternates] = option.positions;
  const { targetPitch, targetTone, intervalSemitones, sharedPitchClass } = option;
  const pitchLabel = `${targetPitch.name}${targetPitch.octave}`;

  function positionButton(destination: PathwayPosition, isPreferred = false) {
    const location = fretLocation(destination.position);
    const unison = !isPreferred && intervalSemitones === 0;

    return (
      <button
        className={styles.pathwayChoice}
        type="button"
        aria-label={`${isPreferred ? "Preferred position for " : ""}${pitchLabel} · ${location}${unison ? " · Same pitch across strings" : ""}`}
        aria-pressed={selected === destination}
        onClick={() => onSelect(destination.position)}
      >
        {isPreferred ? <><strong>Preferred</strong> · </> : null}{location}
        {unison ? <span className={styles.pathwayUnison}>Same pitch across strings</span> : null}
      </button>
    );
  }

  return (
    <li className={styles.pathwayCard}>
      <div className={styles.pathwayCardTitle}>
        <h3>{pitchLabel}</h3>
        <span>{targetTone.label}</span>
      </div>
      <p className={styles.pathwayMotion}>
        {movementLabel(intervalSemitones, preferred.samePosition)}
        {sharedPitchClass ? <span> · Shared chord tone</span> : null}
      </p>
      {positionButton(preferred, true)}
      {alternates.length ? (
        <details className={styles.pathwayAlternates}>
          <summary>Alternate positions ({alternates.length})</summary>
          <ul>
            {alternates.map((destination) => (
              <li key={destination.position.string}>
                {positionButton(destination)}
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
  transition: ChordTransition;
  audioMuted: boolean;
  onAudition: (source: number, target: number) => void;
  onSelectionChange: () => void;
};

export function PathwayList({ options, hasSource, transition, audioMuted, onAudition, onSelectionChange }: PathwayListProps) {
  const [choice, setChoice] = useState<FretPosition | null>(null);
  const { current, upcoming } = transition;
  const featured = options.slice(0, featuredCount);
  const remaining = options.slice(featuredCount);
  const activeOption = options.find(({ targetPitch }) => targetPitch.midi === choice?.pitch.midi) ?? options[0];
  const destination = activeOption?.positions.find(({ position }) =>
    position.string === choice?.string && position.fret === choice?.fret
  ) ?? activeOption?.positions[0];
  let emptyMessage = "Move or widen the fret window to find a playable destination.";
  if (!upcoming) emptyMessage = "Select an earlier chord or add another chord to the chart.";
  else if (!hasSource) emptyMessage = "Select a starting note in the visible fret window.";

  function selectPosition(position: FretPosition) {
    onSelectionChange();
    setChoice(position);
  }

  function renderRow(option: PathwayOption) {
    return <PathwayRow key={option.targetPitch.midi} option={option} selected={destination} onSelect={selectPosition} />;
  }

  return (
    <div className={styles.pathwayArea}>
      <section className={styles.panel} aria-labelledby="pathways-title">
        <div className={styles.panelHeading}>
          <h2 id="pathways-title">Pathway options</h2>
          {upcoming ? <p>To {upcoming.symbol}</p> : null}
        </div>
        {options.length ? (
          <>
            <ol className={styles.pathwayGrid} aria-label="Recommended destinations">
              {featured.map(renderRow)}
            </ol>
            {remaining.length ? (
              <details className={styles.morePathways}>
                <summary>More destinations ({remaining.length})</summary>
                <ol className={styles.pathwayGrid} aria-label="Other destinations" start={featuredCount + 1}>
                  {remaining.map(renderRow)}
                </ol>
              </details>
            ) : null}
          </>
        ) : (
          <p className={styles.pathwayPosition}>{emptyMessage}</p>
        )}
      </section>
      {activeOption && destination && upcoming ? (
        <VoiceLeadingInspector
          option={activeOption}
          destination={destination}
          transition={{ current, upcoming }}
          audioMuted={audioMuted}
          onAudition={onAudition}
        />
      ) : null}
    </div>
  );
}

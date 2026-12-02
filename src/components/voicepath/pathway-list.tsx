import { Fragment } from "react";
import type { ChordTransition } from "@/lib/music/chord";
import { type FretPosition, sameFret, STANDARD_TUNING } from "@/lib/music/fretboard";
import { FEATURED_PATHWAY_COUNT, type PathwayOption, type PathwayPosition, type PathwayPreference } from "@/lib/music/pathway";
import { AuditionButton } from "./audition-button";
import { PathwayPreferenceControl } from "./pathway-preference-control";
import type { PinActions } from "./pin-controls";
import { VoiceLeadingInspector } from "./voice-leading-inspector";
import styles from "./voicepath.module.css";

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
  audioMuted: boolean;
  playing: FretPosition | null;
  onCompare: (option: PathwayOption, position: PathwayPosition) => void;
  onStopComparison: () => void;
};

function PathwayRow({ option, selected, onSelect, audioMuted, playing, onCompare, onStopComparison }: PathwayRowProps) {
  const [preferred, ...alternates] = option.positions;
  const { targetPitch, targetTone, intervalSemitones, sharedPitchClass } = option;
  const pitchLabel = `${targetPitch.name}${targetPitch.octave}`;
  const selectedHere = selected && option.positions.includes(selected);
  const isPlaying = option.positions.some(({ position }) => sameFret(playing, position));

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
    <li className={styles.pathwayCard} data-selected={selectedHere || undefined}>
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
      <div className={styles.compareAction}>
        <AuditionButton
          label={isPlaying ? `Stop ${pitchLabel}` : `Compare ${pitchLabel}`}
          muted={audioMuted}
          playing={isPlaying}
          onPlay={() => isPlaying ? onStopComparison() : onCompare(option, selectedHere ? selected : preferred)}
        />
      </div>
    </li>
  );
}

type PathwayListProps = {
  contextKey: string;
  preference: PathwayPreference;
  onChangePreference: (preference: PathwayPreference) => void;
  options: readonly PathwayOption[];
  selection: { option: PathwayOption; destination: PathwayPosition } | null;
  hasSource: boolean;
  transition: ChordTransition;
  audioMuted: boolean;
  onAudition: (source: number, target: number) => void;
  onSelect: (position: FretPosition) => void;
  playing: FretPosition | null;
  onCompare: PathwayRowProps["onCompare"];
  onStopComparison: () => void;
  pinActions?: PinActions;
};

export function PathwayList({ contextKey, preference, onChangePreference, options, selection, hasSource, transition, audioMuted, onAudition, onSelect, playing, onCompare, onStopComparison, pinActions }: PathwayListProps) {
  const { current, upcoming } = transition;
  const featured = options.slice(0, FEATURED_PATHWAY_COUNT);
  const remaining = options.slice(FEATURED_PATHWAY_COUNT);
  let emptyMessage = "Move or widen the fret window to find a playable destination.";
  if (!upcoming) emptyMessage = "Select an earlier chord or add another chord to the chart.";
  else if (!hasSource) emptyMessage = "Select a starting note in the visible fret window.";

  function renderRow(option: PathwayOption) {
    return <PathwayRow key={option.targetPitch.midi} option={option} selected={selection?.destination} onSelect={onSelect}
      audioMuted={audioMuted} playing={playing} onCompare={onCompare} onStopComparison={onStopComparison}
    />;
  }

  return (
    <div className={styles.pathwayArea}>
      <section className={styles.panel} aria-labelledby="pathways-title">
        <div className={styles.panelHeading}>
          <h2 id="pathways-title">Pathway options</h2>
          {upcoming ? <p>To {upcoming.symbol}</p> : null}
        </div>
        <PathwayPreferenceControl preference={preference} onChange={onChangePreference} />
        {options.length ? (
          <Fragment key={contextKey}>
            <ol className={styles.pathwayGrid} aria-label="Recommended destinations">
              {featured.map(renderRow)}
            </ol>
            {remaining.length ? (
              <details className={styles.morePathways}>
                <summary>More destinations ({remaining.length})</summary>
                <ol className={styles.pathwayGrid} aria-label="Other destinations" start={FEATURED_PATHWAY_COUNT + 1}>
                  {remaining.map(renderRow)}
                </ol>
              </details>
            ) : null}
          </Fragment>
        ) : (
          <p className={styles.pathwayPosition}>{emptyMessage}</p>
        )}
      </section>
      {selection && upcoming ? (
        <VoiceLeadingInspector
          option={selection.option}
          destination={selection.destination}
          transition={{ current, upcoming }}
          audioMuted={audioMuted}
          onAudition={onAudition}
          pinActions={pinActions}
        />
      ) : null}
    </div>
  );
}

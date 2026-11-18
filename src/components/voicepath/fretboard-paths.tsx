import { type FretPosition, sameFret, STANDARD_TUNING } from "@/lib/music/fretboard";
import type { FretRange } from "@/lib/music/fret-window";
import styles from "./voicepath.module.css";

type FretboardPathsProps = {
  range: FretRange;
  source: FretPosition;
  destinations: readonly FretPosition[];
  selected: FretPosition | null;
};

export function FretboardPaths({ range, source, destinations, selected }: FretboardPathsProps) {
  const x = ({ fret }: FretPosition) => fret - range.first + 0.5;
  const y = ({ string }: FretPosition) => STANDARD_TUNING.length - string - 0.5;

  return (
    <svg
      className={styles.fretboardPaths}
      viewBox={`0 0 ${range.last - range.first + 1} ${STANDARD_TUNING.length}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {destinations.map((destination) => sameFret(source, destination) ? null : (
        <line
          key={`${destination.string}:${destination.fret}`}
          x1={x(source)} y1={y(source)} x2={x(destination)} y2={y(destination)}
          className={styles.fretboardPath}
          data-selected={sameFret(selected, destination) || undefined}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

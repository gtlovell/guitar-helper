import { type CSSProperties, type KeyboardEvent, useRef } from "react";
import { type ChordTransition, inspectChordTransition } from "@/lib/music/chord";
import {
  type FretPosition,
  getFretPosition,
  STANDARD_TUNING,
} from "@/lib/music/fretboard";
import { type FretRange, FULL_FRET_RANGE, getFrets, isFretVisible } from "@/lib/music/fret-window";
import styles from "./voicepath.module.css";

const allFrets = getFrets(FULL_FRET_RANGE);
const markers = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
const strings = STANDARD_TUNING.map((tuning, string) => ({
  name: tuning.name,
  string,
  positions: allFrets.map((fret) => getFretPosition(string, fret)),
})).reverse();

const cursorOffsets = new Map([
  ["ArrowLeft", { fret: -1, string: 0 }],
  ["ArrowRight", { fret: 1, string: 0 }],
  ["ArrowUp", { fret: 0, string: 1 }],
  ["ArrowDown", { fret: 0, string: -1 }],
]);

type FretboardProps = {
  range: FretRange;
  selected: FretPosition | null;
  transition: ChordTransition;
  onSelect: (position: FretPosition) => void;
};

type FretCellProps = {
  position: FretPosition;
  selected: boolean;
  transition: ChordTransition;
  tabStop: boolean;
  onSelect: FretboardProps["onSelect"];
  onMove: (string: number, fret: number) => void;
};

function FretCell({ position, selected, transition, tabStop, onSelect, onMove }: FretCellProps) {
  const { current, upcoming, displayPitch } = inspectChordTransition(position.pitch, transition);
  const note = `${displayPitch.name}${displayPitch.octave}`;
  const nextNote = `${upcoming.pitch.name}${upcoming.pitch.octave}`;
  const stringName = STANDARD_TUNING[position.string].name;
  const role = current.tone && transition.current
    ? `, ${current.tone.label} of ${transition.current.symbol}`
    : "";
  const nextRole = upcoming.tone && transition.upcoming
    ? `, next ${nextNote !== note ? `${nextNote}, ` : ""}${upcoming.tone.label} of ${transition.upcoming.symbol}`
    : "";

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const offset = cursorOffsets.get(event.key);
    if (!offset || event.altKey || event.ctrlKey || event.metaKey) return;

    event.preventDefault();
    onMove(position.string + offset.string, position.fret + offset.fret);
  }

  return (
    <button
      type="button"
      className={styles.fretCell}
      data-string={position.string}
      data-fret={position.fret}
      data-tone={current.tone?.degree}
      data-upcoming-tone={upcoming.tone?.degree}
      aria-label={`${stringName} string, fret ${position.fret}, ${note}${role}${nextRole}`}
      aria-pressed={selected}
      tabIndex={tabStop ? 0 : -1}
      onClick={() => onSelect(position)}
      onKeyDown={handleKeyDown}
    >
      <span className={styles.fretNote} aria-hidden="true">
        {(current.tone || upcoming.tone) && !selected ? displayPitch.name : note}
      </span>
    </button>
  );
}

function FretboardGeometry({ range, frets }: { range: FretRange; frets: readonly number[] }) {
  return (
    <svg
      className={styles.fretboardGeometry}
      viewBox={`0 0 ${frets.length} ${strings.length}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {range.first === 0 ? (
        <rect width="1" height={strings.length} className={styles.openFret} />
      ) : null}
      {frets.slice(1).map((fret) => (
        <line
          key={fret}
          x1={fret - range.first}
          x2={fret - range.first}
          y1={0}
          y2={strings.length}
          vectorEffect="non-scaling-stroke"
          className={fret === 1 ? styles.nut : styles.fretWire}
        />
      ))}
      {strings.map(({ string }, row) => (
        <line
          key={string}
          x1={0}
          x2={frets.length}
          y1={row + 0.5}
          y2={row + 0.5}
          strokeWidth={0.8 + row * 0.23}
          vectorEffect="non-scaling-stroke"
          className={styles.stringLine}
        />
      ))}
    </svg>
  );
}

export function Fretboard({ range, selected, transition, onSelect }: FretboardProps) {
  const board = useRef<HTMLDivElement>(null);
  const frets = getFrets(range);
  const boardDimensions = { "--fret-count": frets.length } as CSSProperties;

  function moveSelection(string: number, fret: number) {
    if (!isFretVisible(range, fret)) return;
    const position = strings[STANDARD_TUNING.length - 1 - string]?.positions[fret];
    if (!position) return;

    onSelect(position);
    board.current
      ?.querySelector<HTMLButtonElement>(`[data-string="${string}"][data-fret="${fret}"]`)
      ?.focus();
  }

  return (
    <div className={styles.fretboard} style={boardDimensions}>
      <div className={styles.stringLabels} aria-hidden="true">
        <span className={styles.stringLabelHeading}>Fret</span>
        {strings.map(({ string, positions }) => (
          <span key={string} className={styles.stringLabel}>
            {positions[0].pitch.name}
          </span>
        ))}
      </div>
      <div>
        <div className={styles.fretNumbers} aria-hidden="true">
          {frets.map((fret) => <span key={fret}>{fret}</span>)}
        </div>
        <div
          ref={board}
          className={styles.fretPositions}
          role="group"
          aria-label="Fret positions"
          aria-describedby="fretboard-keyboard"
        >
          <FretboardGeometry range={range} frets={frets} />
          {markers.filter((fret) => isFretVisible(range, fret)).map((fret) => (
            (fret % 12 === 0 ? [2, 4] : [3]).map((row) => (
              <span
                key={`${fret}-${row}`}
                className={styles.inlay}
                aria-hidden="true"
                style={{
                  left: `${((fret - range.first + 0.5) / frets.length) * 100}%`,
                  top: `${(row / strings.length) * 100}%`,
                }}
              />
            ))
          ))}
          {strings.map(({ string, positions }, row) => (
            <div key={string} className={styles.fretRow}>
              {frets.map((fret) => {
                const isSelected = selected?.string === string && selected.fret === fret;
                return (
                  <FretCell
                    key={fret}
                    position={positions[fret]}
                    selected={isSelected}
                    transition={transition}
                    tabStop={selected ? isSelected : row === 0 && fret === range.first}
                    onSelect={onSelect}
                    onMove={moveSelection}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

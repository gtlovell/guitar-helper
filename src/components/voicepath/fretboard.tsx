import { type CSSProperties, type KeyboardEvent, useRef, useState } from "react";
import { Pin } from "lucide-react";
import { type ChordTransition, inspectChordTransition } from "@/lib/music/chord";
import {
  type FretPosition,
  getFretPosition,
  sameFret,
  STANDARD_TUNING,
} from "@/lib/music/fretboard";
import { type FretRange, FULL_FRET_RANGE, getFrets, isFretVisible } from "@/lib/music/fret-window";
import { FretboardPaths } from "./fretboard-paths";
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
  destinations: readonly FretPosition[];
  target: FretPosition | null;
  sounding: FretPosition | null;
  currentPin?: FretPosition;
  upcomingPin?: FretPosition;
  pickingSource: boolean;
  transition: ChordTransition;
  onSelect: (position: FretPosition) => void;
  onSelectTarget: (position: FretPosition) => void;
};

type FretCellProps = {
  position: FretPosition;
  selected: boolean;
  target: "selected" | "available" | undefined;
  sounding: boolean;
  pinned?: string;
  transition: ChordTransition;
  tabStop: boolean;
  onSelect: FretboardProps["onSelect"];
  onFocus: FretboardProps["onSelect"];
  onMove: (string: number, fret: number) => void;
};

function FretCell({ position, selected, target, sounding, pinned, transition, tabStop, onSelect, onFocus, onMove }: FretCellProps) {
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
  const sourceLabel = selected ? ", starting fret" : "";
  const targetLabel = target === "selected" ? ", selected pathway destination" : target ? ", pathway destination" : "";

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
      data-source={selected || undefined}
      data-pathway={target}
      data-sounding={sounding || undefined}
      data-pinned={pinned ? true : undefined}
      aria-label={`${stringName} string, fret ${position.fret}, ${note}${role}${nextRole}${sourceLabel}${targetLabel}${sounding ? ", sounding" : ""}${pinned ? `, pinned to ${pinned}` : ""}`}
      aria-pressed={selected || target === "selected"}
      tabIndex={tabStop ? 0 : -1}
      onClick={() => onSelect(position)}
      onFocus={() => onFocus(position)}
      onKeyDown={handleKeyDown}
    >
      <span className={styles.fretNote} aria-hidden="true">
        {(current.tone || upcoming.tone) && !selected && !pinned && target !== "selected" ? displayPitch.name : note}
      </span>
      {target ? <span className={styles.pathwayMarker} aria-hidden="true" /> : null}
      {pinned ? <Pin className={styles.fretPin} aria-hidden="true" /> : null}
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

export function Fretboard({ range, selected, destinations, target, sounding, currentPin, upcomingPin, pickingSource, transition, onSelect, onSelectTarget }: FretboardProps) {
  const board = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState<FretPosition | null>(null);
  const frets = getFrets(range);
  const boardDimensions = { "--fret-count": frets.length } as CSSProperties;
  const tabPosition = focused && isFretVisible(range, focused.fret) ? focused : selected;

  function activate(position: FretPosition) {
    const destination = pickingSource ? undefined : destinations.find((candidate) => sameFret(candidate, position));
    if (destination) onSelectTarget(destination);
    else onSelect(position);
  }

  function moveSelection(string: number, fret: number) {
    if (!isFretVisible(range, fret)) return;
    const position = strings[STANDARD_TUNING.length - 1 - string]?.positions[fret];
    if (!position) return;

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
          {selected && !pickingSource && destinations.length ? (
            <FretboardPaths range={range} source={selected} destinations={destinations} selected={target} />
          ) : null}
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
                const position = positions[fret];
                const isTarget = !pickingSource && destinations.some((candidate) => sameFret(candidate, position));
                const pinnedChords = [];
                if (sameFret(currentPin ?? null, position) && transition.current) pinnedChords.push(transition.current.symbol);
                if (sameFret(upcomingPin ?? null, position) && transition.upcoming) pinnedChords.push(transition.upcoming.symbol);
                return (
                  <FretCell
                    key={fret}
                    position={position}
                    selected={sameFret(selected, position)}
                    sounding={sameFret(sounding, position)}
                    pinned={pinnedChords.join(" and ") || undefined}
                    target={isTarget ? sameFret(target, position) ? "selected" : "available" : undefined}
                    transition={transition}
                    tabStop={tabPosition ? sameFret(tabPosition, position) : row === 0 && fret === range.first}
                    onSelect={activate}
                    onFocus={setFocused}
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

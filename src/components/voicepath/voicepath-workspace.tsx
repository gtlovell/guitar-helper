"use client";

import { useState, useSyncExternalStore } from "react";
import { AudioLines } from "lucide-react";
import { getFretPosition, STANDARD_TUNING } from "@/lib/music/fretboard";
import { FULL_FRET_RANGE, getPhoneFretRange, isFretVisible } from "@/lib/music/fret-window";
import { editProgression, STARTER_PROGRESSION_STATE } from "@/lib/music/progression";
import { Fretboard } from "./fretboard";
import { FretWindowControls } from "./fret-window-controls";
import { ProgressionEditor } from "./progression-editor";
import { ProgressionTimeline } from "./progression-timeline";
import styles from "./voicepath.module.css";

const phoneQuery = "(max-width: 48rem)";

function subscribeToPhoneLayout(onChange: () => void) {
  const query = window.matchMedia(phoneQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function usesPhoneLayout() {
  return window.matchMedia(phoneQuery).matches;
}

function initialPhoneLayout() {
  return true;
}

export function VoicePathWorkspace() {
  const [progression, setProgression] = useState(STARTER_PROGRESSION_STATE);
  const [selected, setSelected] = useState(() => getFretPosition(3, 4));
  const [desktopRange, setDesktopRange] = useState(FULL_FRET_RANGE);
  const [phoneRange, setPhoneRange] = useState(() => getPhoneFretRange(0));
  const phone = useSyncExternalStore(subscribeToPhoneLayout, usesPhoneLayout, initialPhoneLayout);
  const range = phone ? phoneRange : desktopRange;
  const visibleSelection = isFretVisible(range, selected.fret) ? selected : null;
  const { name, octave } = selected.pitch;
  const stringName = STANDARD_TUNING[selected.string].name;

  return (
    <div className={styles.workspace}>
      <header className={styles.banner}>
        <div className={styles.bannerInner}>
          <span className={styles.brandMark} aria-hidden="true">
            <AudioLines size={20} strokeWidth={1.75} />
          </span>
          <span className={styles.brand}>VoicePath</span>
        </div>
      </header>

      <main className={styles.main}>
        <h1 className={styles.title}>Fretboard explorer</h1>

        <div className={styles.overview}>
          <section className={styles.panel} aria-labelledby="progression-title">
            <div className={styles.panelHeading}>
              <h2 id="progression-title">Chord progression</h2>
              <p>4/4</p>
            </div>
            <ProgressionTimeline
              events={progression.events}
              activeEventId={progression.activeEventId}
              onSelect={(activeEventId) => setProgression((state) => ({ ...state, activeEventId }))}
            />
            <ProgressionEditor
              draft={progression.draft}
              diagnostic={progression.diagnostic}
              onEdit={(draft) => setProgression((state) => editProgression(state, draft))}
            />
          </section>

          <section className={styles.panel} aria-labelledby="selected-note-title">
            <div className={styles.panelHeading}>
              <h2 id="selected-note-title">Selected note</h2>
            </div>
            <output className={styles.selection} aria-atomic="true">
              {visibleSelection ? (
                <>
                  <span className={styles.pitch}>{name}{octave}</span>
                  <span className={styles.noteLocation}>
                    {stringName} string · Fret {selected.fret}
                  </span>
                </>
              ) : (
                <span className={styles.noteLocation}>
                  Fret {selected.fret} is outside the visible range. Select a visible fret.
                </span>
              )}
            </output>
          </section>
        </div>

        <section className={`${styles.panel} ${styles.instrument}`} aria-labelledby="fretboard-title">
          <div className={styles.panelHeading}>
            <h2 id="fretboard-title">Fretboard</h2>
            <p>Standard tuning</p>
          </div>
          <FretWindowControls
            range={range}
            phone={phone}
            onChange={phone ? setPhoneRange : setDesktopRange}
          />
          <Fretboard range={range} selected={visibleSelection} onSelect={setSelected} />
          <p className={styles.keyboardHint} id="fretboard-keyboard">
            Select a fret to identify its note. Use arrow keys to move within the visible range.
          </p>
        </section>
      </main>
    </div>
  );
}

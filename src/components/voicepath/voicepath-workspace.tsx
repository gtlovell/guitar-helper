"use client";

import { useState, useSyncExternalStore } from "react";
import { AudioLines } from "lucide-react";
import { analyzeChord } from "@/lib/music/chord";
import { getFretPosition } from "@/lib/music/fretboard";
import { FULL_FRET_RANGE, getPhoneFretRange, isFretVisible } from "@/lib/music/fret-window";
import { editProgression, STARTER_PROGRESSION_STATE } from "@/lib/music/progression";
import { Fretboard } from "./fretboard";
import { FretWindowControls } from "./fret-window-controls";
import { NoteDetails } from "./note-details";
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
  const activeEvent = progression.events.find(({ id }) => id === progression.activeEventId);
  const chord = activeEvent ? analyzeChord(activeEvent.symbol) : null;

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

          <NoteDetails position={selected} visible={visibleSelection !== null} chord={chord} />
        </div>

        <section className={`${styles.panel} ${styles.instrument}`} aria-labelledby="fretboard-title">
          <div className={styles.panelHeading}>
            <h2 id="fretboard-title">Fretboard</h2>
            <p>Standard tuning</p>
          </div>
          {chord ? (
            <div className={styles.chordToneSummary}>
              <span id="chord-tones-title">{chord.symbol} chord tones</span>
              <ul aria-labelledby="chord-tones-title">
                {chord.tones.map((tone) => (
                  <li key={tone.degree} data-tone={tone.degree}>
                    <strong>{tone.name}</strong>
                    <span>{tone.degree === "1" ? tone.label : tone.degree.replace("b", "♭")}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <FretWindowControls
            range={range}
            phone={phone}
            onChange={phone ? setPhoneRange : setDesktopRange}
          />
          <Fretboard range={range} selected={visibleSelection} chord={chord} onSelect={setSelected} />
          <p className={styles.keyboardHint} id="fretboard-keyboard">
            Select a fret to identify its note. Use arrow keys to move within the visible range.
          </p>
        </section>
      </main>
    </div>
  );
}

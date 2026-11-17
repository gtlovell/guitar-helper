"use client";

import { useState } from "react";
import { AudioLines } from "lucide-react";
import { getFretPosition, LAST_FRET, STANDARD_TUNING } from "@/lib/music/fretboard";
import { editProgression, STARTER_PROGRESSION_STATE } from "@/lib/music/progression";
import { Fretboard } from "./fretboard";
import { ProgressionEditor } from "./progression-editor";
import { ProgressionTimeline } from "./progression-timeline";
import styles from "./voicepath.module.css";

export function VoicePathWorkspace() {
  const [progression, setProgression] = useState(STARTER_PROGRESSION_STATE);
  const [selected, setSelected] = useState(() => getFretPosition(3, 4));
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
              <span className={styles.pitch}>{name}{octave}</span>
              <span className={styles.noteLocation}>
                {stringName} string · Fret {selected.fret}
              </span>
            </output>
          </section>
        </div>

        <section className={`${styles.panel} ${styles.instrument}`} aria-labelledby="fretboard-title">
          <div className={styles.panelHeading}>
            <h2 id="fretboard-title">Fretboard</h2>
            <p>Standard tuning · Frets 0–{LAST_FRET}</p>
          </div>
          <Fretboard selected={selected} onSelect={setSelected} />
          <p className={styles.keyboardHint} id="fretboard-keyboard">
            Select a fret to identify its note. Scroll for higher frets or use arrow keys when a fret is focused.
          </p>
        </section>
      </main>
    </div>
  );
}

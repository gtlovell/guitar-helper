"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AudioLines, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createBrowserAudio, type AuditionResult } from "@/lib/music/browser-audio";
import { analyzeChord } from "@/lib/music/chord";
import { getFretPosition, sameFret, type FretPosition } from "@/lib/music/fretboard";
import { FULL_FRET_RANGE, getPhoneFretRange, isFretVisible, type FretRange } from "@/lib/music/fret-window";
import { FEATURED_PATHWAY_COUNT, rankPathways, selectPathway } from "@/lib/music/pathway";
import { editProgression, STARTER_PROGRESSION_STATE } from "@/lib/music/progression";
import { AuditionButton } from "./audition-button";
import { Fretboard } from "./fretboard";
import { FretboardLegend } from "./fretboard-legend";
import { FretWindowControls } from "./fret-window-controls";
import { NoteDetails } from "./note-details";
import { PathwayList } from "./pathway-list";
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
  const [pathChoice, setPathChoice] = useState<{ context: string; position: FretPosition } | null>(null);
  const [pickingSource, setPickingSource] = useState(false);
  const [desktopRange, setDesktopRange] = useState(FULL_FRET_RANGE);
  const [phoneRange, setPhoneRange] = useState(() => getPhoneFretRange(0));
  const [audio] = useState(createBrowserAudio);
  const [audioMuted, setAudioMuted] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const phone = useSyncExternalStore(subscribeToPhoneLayout, usesPhoneLayout, initialPhoneLayout);
  useEffect(() => audio.dispose, [audio]);
  const range = phone ? phoneRange : desktopRange;
  const visibleSelection = isFretVisible(range, selected.fret) ? selected : null;
  const activeIndex = progression.events.findIndex(({ id }) => id === progression.activeEventId);
  const activeEvent = progression.events[activeIndex];
  const upcomingEvent = activeEvent ? progression.events[activeIndex + 1] : undefined;
  const currentChord = activeEvent ? analyzeChord(activeEvent.symbol) : null;
  const transition = {
    current: currentChord,
    upcoming: upcomingEvent ? analyzeChord(upcomingEvent.symbol) : null,
  };
  const pathways = visibleSelection ? rankPathways(visibleSelection, transition, range) : [];
  const pathContext = [activeEvent?.id, activeEvent?.symbol, upcomingEvent?.id, upcomingEvent?.symbol, selected.string, selected.fret].join(":");
  const matchingChoice = pathChoice?.context === pathContext ? pathChoice.position : undefined;
  if (pathChoice && !matchingChoice) setPathChoice(null);
  const pathway = selectPathway(pathways, matchingChoice);
  const target = pathway?.destination.position ?? null;
  const destinations = pathways.slice(0, FEATURED_PATHWAY_COUNT).map(({ positions }) => positions[0].position);
  if (target && !destinations.some((position) => sameFret(target, position))) destinations.push(target);

  function audition(play: () => Promise<AuditionResult>) {
    if (audioMuted) return;

    void play().then((result) => {
      if (result !== "cancelled") setAudioUnavailable(result === "unavailable");
    });
  }

  function auditionNote(midi: number) {
    audition(() => audio.playNote(midi));
  }

  function auditionMove(source: number, target: number) {
    audition(() => audio.playMove(source, target));
  }

  function toggleMute() {
    audio.stop();
    setAudioMuted((muted) => !muted);
  }

  function selectFret(position: FretPosition) {
    setSelected(position);
    setPathChoice(null);
    setPickingSource(false);
    auditionNote(position.pitch.midi);
  }

  function selectTarget(position: FretPosition) {
    audio.stop();
    setPickingSource(false);
    setPathChoice({ context: pathContext, position });
  }

  function selectChord(activeEventId: string) {
    audio.stop();
    setProgression((state) => ({ ...state, activeEventId }));
  }

  function editChart(draft: string) {
    audio.stop();
    setProgression((state) => editProgression(state, draft));
  }

  function changeFretRange(nextRange: FretRange) {
    audio.stop();
    if (phone) setPhoneRange(nextRange);
    else setDesktopRange(nextRange);
  }

  return (
    <div className={styles.workspace}>
      <header className={styles.banner}>
        <div className={styles.bannerInner}>
          <span className={styles.brandMark} aria-hidden="true">
            <AudioLines size={20} strokeWidth={1.75} />
          </span>
          <span className={styles.brand}>VoicePath</span>
          <div className={styles.audioControls}>
            <span className={styles.audioStatus} role="status">
              {audioUnavailable && !audioMuted ? "Audio unavailable" : ""}
            </span>
            <Button type="button" variant="outline" className={styles.compactButton} onClick={toggleMute}>
              {audioMuted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
              {audioMuted ? "Unmute audio" : "Mute audio"}
            </Button>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <h1 className={styles.title}>Fretboard explorer</h1>

        <div className={styles.overview}>
          <section className={styles.panel} aria-labelledby="progression-title">
            <div className={styles.panelHeading}>
              <h2 id="progression-title">Chord progression</h2>
              <div className={styles.panelControls}>
                <p>4/4</p>
                {currentChord ? (
                  <AuditionButton
                    label={`Play ${currentChord.symbol}`}
                    muted={audioMuted}
                    onPlay={() => audition(() => audio.playChord(currentChord))}
                  />
                ) : null}
              </div>
            </div>
            <ProgressionTimeline
              events={progression.events}
              activeEventId={progression.activeEventId}
              upcomingEventId={upcomingEvent?.id}
              onSelect={selectChord}
            />
            <ProgressionEditor
              draft={progression.draft}
              diagnostic={progression.diagnostic}
              onEdit={editChart}
            />
          </section>

          <NoteDetails
            position={selected}
            visible={visibleSelection !== null}
            transition={transition}
            audioMuted={audioMuted}
            onAudition={auditionNote}
          />
        </div>

        <section className={`${styles.panel} ${styles.instrument}`} aria-labelledby="fretboard-title">
          <div className={styles.panelHeading}>
            <h2 id="fretboard-title">Fretboard</h2>
            <div className={styles.panelControls}>
              <p>Standard tuning</p>
              <Button type="button" variant="outline" className={styles.compactButton}
                onClick={() => setPickingSource((picking) => !picking)}
              >
                {pickingSource ? "Cancel picking" : "Pick starting fret"}
              </Button>
            </div>
          </div>
          <FretboardLegend transition={transition} />
          <FretWindowControls
            range={range}
            phone={phone}
            onChange={changeFretRange}
          />
          <Fretboard range={range} selected={visibleSelection} destinations={destinations} target={target}
            pickingSource={pickingSource} transition={transition} onSelect={selectFret} onSelectTarget={selectTarget}
          />
          <p className={styles.keyboardHint} id="fretboard-keyboard">
            {pickingSource ? "Select any fret as the starting note." : "Select a diamond to inspect its pathway. Other frets set the starting note."}
            {" "}Use arrow keys to focus a fret and Enter or Space to select it.
          </p>
        </section>
        <PathwayList
          key={pathContext}
          options={pathways}
          selection={pathway}
          hasSource={visibleSelection !== null}
          transition={transition}
          audioMuted={audioMuted}
          onAudition={auditionMove}
          onSelect={selectTarget}
        />
      </main>
    </div>
  );
}

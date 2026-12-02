"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AudioLines, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createBrowserAudio, type AuditionResult } from "@/lib/music/browser-audio";
import { captureComposition, restoreDraft, restoreSession, saveSession, STARTER_SESSION } from "@/lib/music/browser-session";
import { compileComparison } from "@/lib/music/comparison";
import { sameFret, type FretPosition } from "@/lib/music/fretboard";
import { FULL_FRET_RANGE, getPhoneFretRange, isFretVisible, type FretRange } from "@/lib/music/fret-window";
import { FEATURED_PATHWAY_COUNT, rankPathways, selectPathway, type PathwayOption, type PathwayPosition, type PathwayPreference } from "@/lib/music/pathway";
import { type PinIssue, type Pins, reconcilePins, setPin } from "@/lib/music/pins";
import { chordIndexAtBeat, compilePlayback } from "@/lib/music/playback";
import { type Loop, type LoopRange } from "@/lib/music/playback-loop";
import { BEATS_PER_BAR, type ChordEvent, editProgression, STARTER_PROGRESSION } from "@/lib/music/progression";
import { PROGRESSION_EXAMPLES, type ProgressionExample } from "@/lib/music/progression-examples";
import { AuditionButton } from "./audition-button";
import { ExamplePicker } from "./example-picker";
import { Fretboard } from "./fretboard";
import { FretboardLegend } from "./fretboard-legend";
import { FretWindowControls } from "./fret-window-controls";
import { LoopControls } from "./loop-controls";
import { NoteDetails } from "./note-details";
import { PathwayList } from "./pathway-list";
import { ProgressionEditor } from "./progression-editor";
import { ProgressionTimeline } from "./progression-timeline";
import { TransportControls } from "./transport-controls";
import { useComparison } from "./use-comparison";
import { useTransport } from "./use-transport";
import styles from "./voicepath.module.css";

const phoneQuery = "(max-width: 48rem)";
const starterExample = PROGRESSION_EXAMPLES[0];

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

function revealFret(range: FretRange, fret: number, phone: boolean) {
  if (isFretVisible(range, fret)) return range;
  return phone ? getPhoneFretRange(fret < range.first ? fret : fret - (range.last - range.first))
    : { first: Math.min(range.first, fret), last: Math.max(range.last, fret) };
}

export function VoicePathWorkspace() {
  const canRestore = useSyncExternalStore(subscribeToHydration, browserReady, serverPending);
  return <WorkspaceSession key={String(canRestore)} canRestore={canRestore} />;
}

function subscribeToHydration() { return () => {}; }
function browserReady() { return true; }
function serverPending() { return false; }

function WorkspaceSession({ canRestore }: { canRestore: boolean }) {
  const [initial] = useState(() => canRestore ? restoreSession() : STARTER_SESSION);
  const [draft] = useState(() => restoreDraft(initial));
  const [progression, setProgression] = useState(draft.progression);
  const [source, setSource] = useState<{ position: FretPosition; eventId?: string }>({ position: starterExample.source });
  const [pins, setPins] = useState<Pins>(draft.pins);
  const [loop, setLoop] = useState<Loop | null>(null);
  const [pinIssues, setPinIssues] = useState<readonly PinIssue[]>([]);
  const [pathChoice, setPathChoice] = useState<{ context: string; position: FretPosition } | null>(null);
  const [preference, setPreference] = useState<PathwayPreference>("balanced");
  const [pickingSource, setPickingSource] = useState(false);
  const [desktopRange, setDesktopRange] = useState(initial.desktopRange);
  const [phoneRange, setPhoneRange] = useState(() => getPhoneFretRange(initial.phoneStart));
  const [audio] = useState(createBrowserAudio);
  const [audioMuted, setAudioMuted] = useState(initial.muted);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const { playing: comparison, start: startComparison, stop: stopComparison } = useComparison(audio, setAudioUnavailable);
  const phone = useSyncExternalStore(subscribeToPhoneLayout, usesPhoneLayout, initialPhoneLayout);
  useEffect(() => audio.dispose, [audio]);
  useEffect(() => subscribeToPhoneLayout(stopComparison), [stopComparison]);
  const preferredRange = phone ? phoneRange : desktopRange;
  const { committedChart, events, nextEventNumber } = progression;
  const plan = useMemo(() => compilePlayback(events, pins), [events, pins]);
  const transport = useTransport({
    plan, audio, muted: audioMuted, loop,
    initialBeat: initial.chart === STARTER_SESSION.chart ? STARTER_PROGRESSION[starterExample.startingChordIndex].startBeat : 0,
    initialTempo: initial.tempo, initialMetronome: initial.metronome, onAudioUnavailable: setAudioUnavailable,
  });
  const { tempo, metronome } = transport;
  useEffect(() => {
    if (canRestore) saveSession({ chart: committedChart, desktopRange, phoneStart: phoneRange.first, tempo, metronome, muted: audioMuted,
      composition: captureComposition(events, nextEventNumber, pins) });
  }, [canRestore, committedChart, desktopRange, events, nextEventNumber, phoneRange.first, pins, tempo, metronome, audioMuted]);
  const activeIndex = chordIndexAtBeat(plan, transport.beat);
  const activeEvent = plan.chords[activeIndex];
  const upcomingEvent = plan.chords[activeIndex + 1];
  const currentPin = activeEvent ? pins.get(activeEvent.id) : undefined;
  const playingPin = transport.playingPins ? currentPin : undefined;
  const range = useMemo(() => playingPin ? revealFret(preferredRange, playingPin.fret, phone) : preferredRange,
    [preferredRange, playingPin, phone]);
  const upcomingPin = upcomingEvent ? pins.get(upcomingEvent.id) : undefined;
  const changingChord = source.eventId !== activeEvent?.id;
  const selected = changingChord && currentPin ? currentPin : source.position;
  if (changingChord) setSource({ position: selected, eventId: activeEvent?.id });
  const visibleSelection = isFretVisible(range, selected.fret) ? selected : null;
  const currentChord = activeEvent?.analysis ?? null;
  const upcomingChord = upcomingEvent?.analysis ?? null;
  const transition = useMemo(() => ({ current: currentChord, upcoming: upcomingChord }), [currentChord, upcomingChord]);
  const pathways = useMemo(() => visibleSelection ? rankPathways(visibleSelection, transition, range, preference) : [],
    [visibleSelection, transition, range, preference]);
  const pathContext = [activeEvent?.id, activeEvent?.symbol, upcomingEvent?.id, upcomingEvent?.symbol, selected.string, selected.fret].join(":");
  const matchingChoice = pathChoice?.context === pathContext ? pathChoice.position : undefined;
  if (pathChoice && !matchingChoice) setPathChoice(null);
  const pathway = selectPathway(pathways, matchingChoice);
  const target = pathway?.destination.position ?? null;
  const destinations = pathways.slice(0, FEATURED_PATHWAY_COUNT).map(({ positions }) => positions[0].position);
  if (target && !destinations.some((position) => sameFret(target, position))) destinations.push(target);

  function audition(play: () => Promise<AuditionResult>) {
    if (audioMuted) return;

    stopComparison();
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
    stopComparison();
    transport.refreshSound(audioMuted);
    setAudioMuted(!audioMuted);
  }

  function selectFret(position: FretPosition) {
    setSource({ position, eventId: activeEvent?.id });
    setPathChoice(null);
    setPickingSource(false);
    auditionNote(position.pitch.midi);
  }

  function selectTarget(position: FretPosition) {
    stopComparison();
    setPickingSource(false);
    setPathChoice({ context: pathContext, position });
  }

  function comparePath(option: PathwayOption, destination: PathwayPosition) {
    if (audioMuted || !activeEvent?.analysis || !upcomingEvent?.analysis) return;

    if (transport.playing) transport.cue(transport.beat);
    setPickingSource(false);
    setPathChoice({ context: pathContext, position: destination.position });
    const comparisonPlan = compileComparison(
      { chord: activeEvent.analysis, durationBeats: activeEvent.durationBeats },
      { chord: upcomingEvent.analysis, durationBeats: upcomingEvent.durationBeats },
      option.source, destination, tempo,
    );
    void startComparison(comparisonPlan, destination.position);
  }

  function selectChord(event: ChordEvent) {
    stopComparison();
    const pin = pins.get(event.id);
    if (pin) {
      setSource({ position: pin, eventId: event.id });
      const visibleRange = revealFret(preferredRange, pin.fret, phone);
      if (phone) setPhoneRange(visibleRange);
      else setDesktopRange(visibleRange);
    }
    if (loop && (event.startBeat < loop.startBeat || event.startBeat >= loop.endBeat)) {
      setLoop(null);
      transport.cue(event.startBeat);
    } else {
      transport.seek(event.startBeat);
    }
  }

  function setLoopRange(next: LoopRange) {
    stopComparison();
    const lead = pathway && activeEvent && upcomingEvent
      && activeEvent.startBeat >= next.startBeat && upcomingEvent.startBeat < next.endBeat
      ? [{ midi: pathway.option.source.pitch.midi, startBeat: activeEvent.startBeat,
        endBeat: pathway.destination.samePosition ? upcomingEvent.startBeat + upcomingEvent.durationBeats : upcomingEvent.startBeat },
      ...(pathway.destination.samePosition ? [] : [{ midi: pathway.destination.position.pitch.midi, startBeat: upcomingEvent.startBeat,
        endBeat: upcomingEvent.startBeat + upcomingEvent.durationBeats }])]
      : undefined;
    transport.cue(next.startBeat);
    setLoop({ ...next, lead });
  }

  function clearLoop() {
    stopComparison();
    transport.cue(transport.readPosition());
    setLoop(null);
  }

  function playPinnedLine() {
    stopComparison();
    setLoop(null);
    transport.playFromStart();
  }

  function updatePin(eventId: string, position: FretPosition | null) {
    setPins((existing) => setPin(existing, eventId, position));
  }

  function applyPinChanges(events: readonly ChordEvent[]) {
    const reconciled = reconcilePins(pins, progression.events, events);
    setPins(reconciled.pins);
    if (reconciled.issues.length) setPinIssues(reconciled.issues);
  }

  function editChart(draft: string) {
    const current = plan.chords[chordIndexAtBeat(plan, transport.readPosition())];
    const next = editProgression({ ...progression, activeEventId: current?.id ?? progression.activeEventId }, draft);
    if (next.events !== progression.events) {
      stopComparison();
      applyPinChanges(next.events);
      const cue = next.events.find(({ id }) => id === next.activeEventId) ?? next.events[0];
      if (loop) {
        setLoop(null);
        transport.cue(cue.startBeat);
      } else {
        transport.seek(cue.startBeat);
      }
    }
    setProgression(next);
  }

  function loadExample(example: ProgressionExample) {
    const next = editProgression(progression, example.chart);
    const chord = next.events[example.startingChordIndex];
    stopComparison();
    applyPinChanges(next.events);
    transport.cue(chord.startBeat);
    setLoop(null);
    setProgression({ ...next, activeEventId: chord.id });
    setSource({ position: example.source, eventId: chord.id });
    setDesktopRange(FULL_FRET_RANGE);
    setPhoneRange(getPhoneFretRange(0));
    setPathChoice(null);
    setPickingSource(false);
  }

  function changeFretRange(nextRange: FretRange) {
    stopComparison();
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

      <main className={styles.main} aria-busy={!canRestore}>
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
            <TransportControls transport={transport} endBeat={plan.endBeat} loop={loop} comparing={comparison !== null} onInteract={stopComparison}
              onPlayPinnedLine={pins.size ? playPinnedLine : undefined} />
            <ProgressionTimeline
              events={progression.events}
              activeEventId={activeEvent?.id}
              upcomingEventId={upcomingEvent?.id}
              auditionEventId={comparison?.phase === "source" ? activeEvent?.id : comparison ? upcomingEvent?.id : undefined}
              pins={pins}
              playingPinEventId={playingPin ? activeEvent?.id : undefined}
              loop={loop}
              onSelect={selectChord}
            />
            <LoopControls key={plan.endBeat} loop={loop} barCount={plan.endBeat / BEATS_PER_BAR}
              canLoopChange={Boolean(upcomingEvent)} transport={transport} onSetRange={setLoopRange} onClear={clearLoop}
              onLoopChange={() => {
                if (activeEvent && upcomingEvent) setLoopRange({
                  startBeat: activeEvent.startBeat, endBeat: upcomingEvent.startBeat + upcomingEvent.durationBeats,
                });
              }} />
            <ExamplePicker onLoad={loadExample} />
            <ProgressionEditor
              draft={progression.draft}
              diagnostic={progression.diagnostic}
              onEdit={editChart}
            />
            {pinIssues.length ? (
              <div className={styles.pinNotices}>
                <ul role="status" aria-label="Pin changes">
                  {pinIssues.map(({ event, note, reason, replacement }) => (
                    <li key={event.id}>
                      {note} unpinned from {event.symbol} (bar {Math.floor(event.startBeat / BEATS_PER_BAR) + 1}, beat {event.startBeat % BEATS_PER_BAR + 1}).{" "}
                      {reason === "removed" ? "The chord was removed." : `The note is outside the replacement chord ${replacement}.`}
                    </li>
                  ))}
                </ul>
                <Button type="button" variant="outline" className={styles.compactButton} onClick={() => setPinIssues([])}>
                  Dismiss pin changes
                </Button>
              </div>
            ) : null}
          </section>

          <NoteDetails
            position={selected}
            visible={visibleSelection !== null}
            transition={transition}
            audioMuted={audioMuted}
            onAudition={auditionNote}
            pinActions={activeEvent && currentChord ? {
              chord: currentChord, pin: currentPin,
              onPin: (position) => updatePin(activeEvent.id, position), onRemove: () => updatePin(activeEvent.id, null),
            } : undefined}
          />
        </div>

        <section className={`${styles.panel} ${styles.instrument}`} aria-labelledby="fretboard-title">
          <div className={styles.panelHeading}>
            <h2 id="fretboard-title">Fretboard</h2>
            <div className={styles.panelControls}>
              <p>Standard tuning</p>
              <Button type="button" variant="outline" className={styles.compactButton}
                onClick={() => { stopComparison(); setPickingSource((picking) => !picking); }}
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
            sounding={comparison?.phase === "source" ? visibleSelection : comparison?.destination ?? playingPin ?? null}
            currentPin={currentPin} upcomingPin={upcomingPin}
            pickingSource={pickingSource} transition={transition} onSelect={selectFret} onSelectTarget={selectTarget}
          />
          <p className={styles.keyboardHint} id="fretboard-keyboard">
            {pickingSource ? "Select any fret as the starting note." : "Select a diamond to inspect its pathway. Other frets set the starting note."}
            {" "}Use arrow keys to focus a fret and Enter or Space to select it.
          </p>
        </section>
        <PathwayList
          contextKey={pathContext}
          preference={preference}
          onChangePreference={(next) => { stopComparison(); setPreference(next); }}
          options={pathways}
          selection={pathway}
          hasSource={visibleSelection !== null}
          transition={transition}
          audioMuted={audioMuted}
          onAudition={auditionMove}
          onSelect={selectTarget}
          playing={comparison?.destination ?? null}
          onCompare={comparePath}
          onStopComparison={stopComparison}
          pinActions={upcomingEvent?.analysis ? {
            chord: upcomingEvent.analysis, pin: upcomingPin,
            onPin: (position) => updatePin(upcomingEvent.id, position), onRemove: () => updatePin(upcomingEvent.id, null),
            onContinue: () => {
              selectChord(upcomingEvent);
              requestAnimationFrame(() => document.getElementById("selected-note-title")?.focus());
            },
          } : undefined}
        />
      </main>
    </div>
  );
}

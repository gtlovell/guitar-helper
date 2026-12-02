import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { analyzeChord } from "@/lib/music/chord";
import { pinLocation, pinNoteName, type Pins } from "@/lib/music/pins";
import type { LoopRange } from "@/lib/music/playback-loop";
import { BEATS_PER_BAR, type ChordEvent } from "@/lib/music/progression";
import styles from "./voicepath.module.css";

type ProgressionTimelineProps = {
  events: readonly ChordEvent[];
  activeEventId?: string;
  upcomingEventId?: string;
  auditionEventId?: string;
  pins: Pins;
  playingPinEventId?: string;
  loop: LoopRange | null;
  onSelect: (event: ChordEvent) => void;
};

export function ProgressionTimeline({
  events,
  activeEventId,
  upcomingEventId,
  auditionEventId,
  pins,
  playingPinEventId,
  loop,
  onSelect,
}: ProgressionTimelineProps) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const timeline = list.current;
    const active = timeline?.querySelector('[data-auditioning]') ?? timeline?.querySelector('[aria-current="step"]');
    if (!timeline || !active) return;

    const viewport = timeline.getBoundingClientRect();
    const card = active.getBoundingClientRect();
    if (card.left < viewport.left) timeline.scrollLeft += card.left - viewport.left;
    else if (card.right > viewport.right) timeline.scrollLeft += card.right - viewport.right;
  }, [activeEventId, auditionEventId, events]);

  return (
    <ol ref={list} className={styles.timeline} aria-label="Progression chords">
      {events.map((event) => {
        const isCurrent = event.id === activeEventId;
        const isNext = event.id === upcomingEventId;
        const isAuditioning = event.id === auditionEventId;
        const bar = Math.floor(event.startBeat / BEATS_PER_BAR) + 1;
        const beat = event.startBeat % BEATS_PER_BAR + 1;
        const pin = pins.get(event.id);
        const pinPlaying = event.id === playingPinEventId;
        const inLoop = loop && event.startBeat >= loop.startBeat && event.startBeat < loop.endBeat;

        return (
          <li key={event.id}>
            <Button
              type="button"
              variant="ghost"
              className={styles.chord}
              data-event-id={event.id}
              data-auditioning={isAuditioning || undefined}
              data-in-loop={inLoop || undefined}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => onSelect(event)}
            >
              <span className={styles.chordSymbol}>{event.symbol}</span>
              {isCurrent || isNext || isAuditioning ? (
                <span className={styles.chordState}>
                  {isAuditioning ? "Auditioning" : isCurrent ? "Current" : "Next"}
                </span>
              ) : null}
              <span className={styles.chordTiming}>
                Bar {bar} · Beat {beat} · {event.durationBeats} {event.durationBeats === 1 ? "beat" : "beats"}
              </span>
              {pin ? (
                <span className={styles.timelinePin} data-playing={pinPlaying || undefined}>
                  {pinPlaying ? "Playing pin" : "Pinned"} {pinNoteName(pin, analyzeChord(event.symbol))} · {pinLocation(pin)}
                </span>
              ) : null}
              {inLoop ? <span className={styles.chordLoop}>In loop</span> : null}
            </Button>
          </li>
        );
      })}
    </ol>
  );
}

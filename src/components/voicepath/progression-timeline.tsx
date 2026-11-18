import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { BEATS_PER_BAR, type ChordEvent } from "@/lib/music/progression";
import styles from "./voicepath.module.css";

type ProgressionTimelineProps = {
  events: readonly ChordEvent[];
  activeEventId?: string;
  upcomingEventId?: string;
  onSelect: (event: ChordEvent) => void;
};

export function ProgressionTimeline({
  events,
  activeEventId,
  upcomingEventId,
  onSelect,
}: ProgressionTimelineProps) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const timeline = list.current;
    const active = timeline?.querySelector('[aria-current="step"]');
    if (!timeline || !active) return;

    const viewport = timeline.getBoundingClientRect();
    const card = active.getBoundingClientRect();
    if (card.left < viewport.left) timeline.scrollLeft += card.left - viewport.left;
    else if (card.right > viewport.right) timeline.scrollLeft += card.right - viewport.right;
  }, [activeEventId]);

  return (
    <ol ref={list} className={styles.timeline} aria-label="Progression chords">
      {events.map((event) => {
        const isCurrent = event.id === activeEventId;
        const isNext = event.id === upcomingEventId;
        const bar = Math.floor(event.startBeat / BEATS_PER_BAR) + 1;
        const beat = event.startBeat % BEATS_PER_BAR + 1;

        return (
          <li key={event.id}>
            <Button
              type="button"
              variant="ghost"
              className={styles.chord}
              data-event-id={event.id}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => onSelect(event)}
            >
              <span className={styles.chordSymbol}>{event.symbol}</span>
              {isCurrent || isNext ? (
                <span className={styles.chordState}>
                  {isCurrent ? "Current" : "Next"}
                </span>
              ) : null}
              <span className={styles.chordTiming}>
                Bar {bar} · Beat {beat} · {event.durationBeats} {event.durationBeats === 1 ? "beat" : "beats"}
              </span>
            </Button>
          </li>
        );
      })}
    </ol>
  );
}

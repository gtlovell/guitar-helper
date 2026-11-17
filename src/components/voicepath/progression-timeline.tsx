import { Button } from "@/components/ui/button";
import type { ChordEvent } from "@/lib/music/progression";
import styles from "./voicepath.module.css";

type ProgressionTimelineProps = {
  events: readonly ChordEvent[];
  activeEventId: string;
  onSelect: (id: string) => void;
};

export function ProgressionTimeline({
  events,
  activeEventId,
  onSelect,
}: ProgressionTimelineProps) {
  const activeIndex = events.findIndex((event) => event.id === activeEventId);

  return (
    <ol className={styles.timeline} aria-label="Progression chords">
      {events.map((event, index) => {
        const isCurrent = event.id === activeEventId;
        const isNext = activeIndex >= 0 && index === activeIndex + 1;

        return (
          <li key={event.id}>
            <Button
              type="button"
              variant="ghost"
              className={styles.chord}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => onSelect(event.id)}
            >
              <span className={styles.chordSymbol}>{event.symbol}</span>
              {isCurrent || isNext ? (
                <span className={styles.chordState}>
                  {isCurrent ? "Current" : "Next"}
                </span>
              ) : null}
            </Button>
          </li>
        );
      })}
    </ol>
  );
}

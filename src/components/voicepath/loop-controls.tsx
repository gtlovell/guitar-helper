import { useState } from "react";
import { Button } from "@/components/ui/button";
import { type LoopRange } from "@/lib/music/playback-loop";
import { BEATS_PER_BAR } from "@/lib/music/progression";
import type { useTransport } from "./use-transport";
import styles from "./voicepath.module.css";

type LoopControlsProps = {
  loop: LoopRange | null;
  barCount: number;
  canLoopChange: boolean;
  transport: ReturnType<typeof useTransport>;
  onLoopChange: () => void;
  onSetRange: (range: LoopRange) => void;
  onClear: () => void;
};

export function LoopControls({ loop, barCount, canLoopChange, transport, onLoopChange, onSetRange, onClear }: LoopControlsProps) {
  const [firstBar, setFirstBar] = useState(1);
  const [lastBar, setLastBar] = useState(barCount);
  const bars = Array.from({ length: barCount }, (_, index) => index + 1);
  const { countIn, leadMuted, chordLevel, clickLevel } = transport;

  return (
    <details className={styles.loopControls}>
      <summary>Practice loop{loop ? " · On" : ""}</summary>
      <div className={styles.loopActions}>
        <Button type="button" variant="outline" className={styles.compactButton} disabled={!canLoopChange} onClick={onLoopChange}>
          Loop this change
        </Button>
        {loop ? <Button type="button" variant="outline" className={styles.compactButton} onClick={onClear}>Turn loop off</Button> : null}
      </div>
      <div className={styles.loopActions}>
        <label>First bar <select value={firstBar} onChange={(event) => {
          const next = Number(event.currentTarget.value);
          setFirstBar(next);
          setLastBar(Math.max(next, lastBar));
        }}>
          {bars.map((bar) => <option key={bar}>{bar}</option>)}
        </select></label>
        <label>Last bar <select value={lastBar} onChange={(event) => setLastBar(Number(event.currentTarget.value))}>
          {bars.slice(firstBar - 1).map((bar) => <option key={bar}>{bar}</option>)}
        </select></label>
        <Button type="button" variant="outline" className={styles.compactButton} onClick={() => onSetRange({
          startBeat: (firstBar - 1) * BEATS_PER_BAR, endBeat: lastBar * BEATS_PER_BAR,
        })}>Loop bars</Button>
      </div>
      <div className={styles.loopActions}>
        <label><input type="checkbox" checked={countIn} onChange={transport.toggleCountIn} /> One-bar count-in</label>
        <label><input type="checkbox" checked={leadMuted} onChange={transport.toggleLead} /> Mute melody</label>
      </div>
      <div className={styles.loopLevels}>
        <label className={styles.transportSlider}>
          <span>Backing level <span aria-hidden="true">{Math.round(chordLevel * 100)}%</span></span>
          <input type="range" min={0} max={100} value={Math.round(chordLevel * 100)}
            aria-valuetext={`${Math.round(chordLevel * 100)}%`}
            onChange={(event) => transport.setChordLevel(event.currentTarget.valueAsNumber / 100)} />
        </label>
        <label className={styles.transportSlider}>
          <span>Metronome level <span aria-hidden="true">{Math.round(clickLevel * 100)}%</span></span>
          <input type="range" min={0} max={100} value={Math.round(clickLevel * 100)}
            aria-valuetext={`${Math.round(clickLevel * 100)}%`}
            onChange={(event) => transport.setClickLevel(event.currentTarget.valueAsNumber / 100)} />
        </label>
      </div>
    </details>
  );
}

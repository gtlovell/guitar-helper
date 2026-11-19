import { Pause, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TEMPO } from "@/lib/music/playback";
import { BEATS_PER_BAR } from "@/lib/music/progression";
import type { useTransport } from "./use-transport";
import styles from "./voicepath.module.css";

type TransportControlsProps = {
  transport: ReturnType<typeof useTransport>;
  endBeat: number;
  comparing: boolean;
  onInteract: () => void;
};

export function TransportControls({ transport, endBeat, comparing, onInteract }: TransportControlsProps) {
  const { beat, playing, tempo, metronome } = transport;
  const displayBeat = Math.max(0, Math.min(Math.floor(beat), endBeat - 1));
  const location = `Bar ${Math.floor(displayBeat / BEATS_PER_BAR) + 1} · Beat ${displayBeat % BEATS_PER_BAR + 1}`;

  function act(action: () => void) {
    onInteract();
    action();
  }

  return (
    <div className={styles.transport} role="group" aria-label="Progression playback">
      <div className={styles.transportActions}>
        <Button type="button" variant="outline" className={styles.compactButton} onClick={() => act(transport.togglePlayback)}>
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          {playing ? "Pause progression" : "Play progression"}
        </Button>
        <Button type="button" variant="outline" className={styles.compactButton} onClick={() => act(transport.stop)}
          disabled={!comparing && !playing && beat === 0}
        >
          <Square aria-hidden="true" /> Stop
        </Button>
        <Button type="button" variant="outline" className={styles.compactButton} onClick={() => act(transport.toggleMetronome)}
          aria-pressed={metronome}
        >
          Metronome
        </Button>
      </div>
      <label className={styles.transportSlider}>
        <span>Tempo <span>{tempo} BPM</span></span>
        <input type="range" aria-label="Tempo" min={TEMPO.min} max={TEMPO.max} step={1} value={tempo} aria-valuetext={`${tempo} BPM`}
          onChange={(event) => act(() => transport.changeTempo(event.currentTarget.valueAsNumber))}
        />
      </label>
      <label className={styles.transportSlider}>
        <span>Playhead <span>{location}</span></span>
        <input type="range" aria-label="Playhead" min={0} max={endBeat} step={0.25} value={beat} aria-valuetext={location}
          onChange={(event) => act(() => transport.seek(event.currentTarget.valueAsNumber))}
        />
      </label>
    </div>
  );
}

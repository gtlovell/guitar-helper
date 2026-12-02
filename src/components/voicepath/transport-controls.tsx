import { Pause, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TEMPO } from "@/lib/music/playback";
import { type LoopRange } from "@/lib/music/playback-loop";
import { BEATS_PER_BAR } from "@/lib/music/progression";
import type { useTransport } from "./use-transport";
import styles from "./voicepath.module.css";

type TransportControlsProps = {
  transport: ReturnType<typeof useTransport>;
  endBeat: number;
  loop: LoopRange | null;
  comparing: boolean;
  onInteract: () => void;
  onPlayPinnedLine?: () => void;
};

export function TransportControls({ transport, endBeat, loop, comparing, onInteract, onPlayPinnedLine }: TransportControlsProps) {
  const { beat, playing, tempo, metronome, countRemaining } = transport;
  const displayBeat = Math.max(0, Math.min(Math.floor(beat), endBeat - 1));
  const location = countRemaining ? `Count-in · ${countRemaining}`
    : `Bar ${Math.floor(displayBeat / BEATS_PER_BAR) + 1} · Beat ${displayBeat % BEATS_PER_BAR + 1}`;

  function act(action: () => void) {
    onInteract();
    action();
  }

  return (
    <div className={styles.transport} role="group" aria-label="Progression playback">
      <div className={styles.transportActions}>
        <Button type="button" variant="outline" className={styles.compactButton} onClick={() => act(transport.togglePlayback)}>
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          {playing ? (loop ? "Pause loop" : "Pause progression") : (loop ? "Play loop" : "Play progression")}
        </Button>
        <Button type="button" variant="outline" className={styles.compactButton} onClick={() => act(transport.stop)}
          disabled={!comparing && !playing && beat === (loop?.startBeat ?? 0)}
        >
          <Square aria-hidden="true" /> Stop
        </Button>
        <Button type="button" variant="outline" className={styles.compactButton} onClick={() => act(transport.toggleMetronome)}
          aria-pressed={metronome}
        >
          Metronome
        </Button>
        {onPlayPinnedLine ? (
          <Button type="button" variant="outline" className={styles.compactButton} onClick={onPlayPinnedLine}>
            Play pinned line
          </Button>
        ) : null}
      </div>
      <label className={styles.transportSlider}>
        <span>Tempo <span>{tempo} BPM</span></span>
        <input type="range" aria-label="Tempo" min={TEMPO.min} max={TEMPO.max} step={1} value={tempo} aria-valuetext={`${tempo} BPM`}
          onChange={(event) => act(() => transport.changeTempo(event.currentTarget.valueAsNumber))}
        />
      </label>
      <label className={styles.transportSlider}>
        <span>Playhead <span>{location}</span></span>
        <input type="range" aria-label="Playhead" min={loop?.startBeat ?? 0} max={loop ? loop.endBeat - 0.25 : endBeat} step={0.25} value={beat} aria-valuetext={location}
          onChange={(event) => act(() => transport.seek(event.currentTarget.valueAsNumber))}
        />
      </label>
    </div>
  );
}

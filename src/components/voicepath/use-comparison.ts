import { useCallback, useEffect, useRef, useState } from "react";
import type { createBrowserAudio } from "@/lib/music/browser-audio";
import type { ComparisonPlan } from "@/lib/music/comparison";
import type { FretPosition } from "@/lib/music/fretboard";

type PlayingComparison = {
  destination: FretPosition;
  phase: "source" | "target";
};

export function useComparison(audio: ReturnType<typeof createBrowserAudio>, onUnavailable: (unavailable: boolean) => void) {
  const [playing, setPlaying] = useState<PlayingComparison | null>(null);
  const generation = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const clearTimer = useCallback(() => {
    generation.current += 1;
    window.clearInterval(timer.current);
    timer.current = undefined;
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const stop = useCallback(() => {
    clearTimer();
    audio.stop();
    setPlaying(null);
  }, [audio, clearTimer]);

  async function start(plan: ComparisonPlan, destination: FretPosition) {
    stop();
    const request = generation.current;
    const result = await audio.playComparison(plan.sounds);
    if (generation.current !== request || result.status === "cancelled") return;
    onUnavailable(result.status === "unavailable");
    if (result.status !== "started") return;

    setPlaying({ destination, phase: "source" });
    let reachedTarget = false;
    timer.current = window.setInterval(() => {
      if (generation.current !== request) return;
      const elapsed = result.elapsed();
      if (elapsed >= plan.duration) {
        clearTimer();
        setPlaying(null);
      } else if (!reachedTarget && elapsed >= plan.changeAt) {
        reachedTarget = true;
        setPlaying({ destination, phase: "target" });
      }
    }, 25);
  }

  return { playing, start, stop };
}

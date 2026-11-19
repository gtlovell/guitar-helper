import { useEffect, useRef, useState } from "react";
import type { createBrowserAudio } from "@/lib/music/browser-audio";
import { type PlaybackClock, type PlaybackPlan, playbackSounds, readPlayhead, TEMPO } from "@/lib/music/playback";

type TransportOptions = {
  plan: PlaybackPlan;
  audio: ReturnType<typeof createBrowserAudio>;
  muted: boolean;
  initialBeat: number;
  initialTempo?: number;
  initialMetronome?: boolean;
  onAudioUnavailable: (unavailable: boolean) => void;
};

export function useTransport({ plan, audio, muted, initialBeat, initialTempo = TEMPO.initial, initialMetronome = false, onAudioUnavailable }: TransportOptions) {
  const [beat, setBeat] = useState(initialBeat);
  const [tempo, setTempo] = useState(initialTempo);
  const [metronome, setMetronome] = useState(initialMetronome);
  const [clock, setClock] = useState<PlaybackClock | null>(null);
  const currentClock = useRef<PlaybackClock | null>(null);

  useEffect(() => {
    if (!clock) return;

    const secondsPerBeat = 60 / clock.tempo;
    let scheduledThrough: number | undefined;

    function tick() {
      if (!clock || clock !== currentClock.current) return;

      const position = readPlayhead(clock, performance.now(), plan.endBeat);
      if (position === plan.endBeat) {
        currentClock.current = null;
        audio.stopPlayback();
        setBeat(position);
        setClock(null);
        return;
      }

      setBeat(Math.max(clock.beat, Math.floor(position * 4) / 4));
      if (muted || !audio.canSchedulePlayback()) {
        if (scheduledThrough !== undefined) audio.stopPlayback();
        scheduledThrough = undefined;
        return;
      }

      // Use the same running beat for the highlight and the next short audio scheduling window.
      const until = Math.min(plan.endBeat, position + 0.15 / secondsPerBeat);
      const from = scheduledThrough ?? Math.max(clock.beat, position - 0.03 / secondsPerBeat);
      if (until <= from) return;
      audio.schedulePlayback(playbackSounds(plan, from, until, position, secondsPerBeat, metronome, scheduledThrough === undefined));
      scheduledThrough = until;
    }

    tick();
    const timer = window.setInterval(tick, 25);
    return () => {
      window.clearInterval(timer);
      audio.stopPlayback();
    };
  }, [audio, clock, metronome, muted, plan]);

  function readPosition() {
    return currentClock.current ? readPlayhead(currentClock.current, performance.now(), plan.endBeat) : beat;
  }

  function moveTo(position: number, playing: boolean, bpm = tempo) {
    audio.stopPlayback();
    const nextClock = playing ? { beat: position, time: performance.now(), tempo: bpm } : null;
    currentClock.current = nextClock;
    setBeat(position);
    setClock(nextClock);
  }

  function prepareSound() {
    void audio.preparePlayback().then((available) => onAudioUnavailable(!available));
  }

  function togglePlayback() {
    if (currentClock.current) {
      moveTo(readPosition(), false);
      return;
    }

    if (!muted) prepareSound();
    moveTo(beat >= plan.endBeat ? 0 : beat, true);
  }

  function seek(position: number) {
    if (currentClock.current && !muted && !audio.canSchedulePlayback()) prepareSound();
    moveTo(position, currentClock.current !== null);
  }

  function changeTempo(bpm: number) {
    if (currentClock.current) moveTo(readPosition(), true, bpm);
    setTempo(bpm);
  }

  function toggleMetronome() {
    if (currentClock.current) moveTo(readPosition(), true);
    setMetronome((enabled) => !enabled);
  }

  function refreshSound(enabled: boolean) {
    if (!currentClock.current) return;
    if (enabled) prepareSound();
    moveTo(readPosition(), true);
  }

  return {
    beat,
    tempo,
    metronome,
    playing: clock !== null,
    readPosition,
    togglePlayback,
    seek,
    cue: (position: number) => moveTo(position, false),
    stop: () => moveTo(0, false),
    changeTempo,
    toggleMetronome,
    refreshSound,
  };
}

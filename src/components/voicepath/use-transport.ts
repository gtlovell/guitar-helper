import { useEffect, useRef, useState } from "react";
import type { createBrowserAudio } from "@/lib/music/browser-audio";
import { type PlaybackClock, type PlaybackNote, type PlaybackPlan, playbackSounds, readPlayhead, TEMPO } from "@/lib/music/playback";
import { type Loop, loopPlaybackSounds, loopPosition } from "@/lib/music/playback-loop";
import { BEATS_PER_BAR } from "@/lib/music/progression";

const noLead: readonly PlaybackNote[] = [];

type TransportOptions = {
  plan: PlaybackPlan;
  audio: ReturnType<typeof createBrowserAudio>;
  muted: boolean;
  loop: Loop | null;
  initialBeat: number;
  initialTempo?: number;
  initialMetronome?: boolean;
  onAudioUnavailable: (unavailable: boolean) => void;
};

export function useTransport({ plan, audio, muted, loop, initialBeat, initialTempo = TEMPO.initial, initialMetronome = false, onAudioUnavailable }: TransportOptions) {
  const [beat, setBeat] = useState(initialBeat);
  const [tempo, setTempo] = useState(initialTempo);
  const [metronome, setMetronome] = useState(initialMetronome);
  const [countIn, setCountIn] = useState(true);
  const [leadMuted, setLeadMuted] = useState(false);
  const [chordLevel, setChordLevel] = useState(1);
  const [clickLevel, setClickLevel] = useState(1);
  const [clock, setClock] = useState<PlaybackClock | null>(null);
  const currentClock = useRef<PlaybackClock | null>(null);
  const end = loop ? Infinity : plan.endBeat;
  const loopHasPins = loop !== null && plan.lead.some(({ startBeat }) => startBeat >= loop.startBeat && startBeat < loop.endBeat);
  const loopLead = leadMuted ? noLead : loopHasPins ? plan.lead : loop?.lead ?? noLead;

  useEffect(() => {
    if (!clock) return;

    const secondsPerBeat = 60 / clock.tempo;
    let scheduledThrough: number | undefined;

    function tick() {
      if (!clock || clock !== currentClock.current) return;

      const position = readPlayhead(clock, performance.now(), end);
      if (position === end) {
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
      const until = Math.min(end, position + 0.15 / secondsPerBeat);
      const from = scheduledThrough ?? Math.max(clock.beat, position - 0.03 / secondsPerBeat);
      if (until <= from) return;
      const restarting = scheduledThrough === undefined;
      const sounds = loop
        ? loopPlaybackSounds(plan, loop, from, until, position, secondsPerBeat, {
          metronome, chordLevel, clickLevel, lead: loopLead,
        }, restarting)
        : playbackSounds(plan, from, until, position, secondsPerBeat, metronome, restarting);
      audio.schedulePlayback(sounds);
      scheduledThrough = until;
    }

    tick();
    const timer = window.setInterval(tick, 25);
    return () => {
      window.clearInterval(timer);
      audio.stopPlayback();
    };
  }, [audio, chordLevel, clickLevel, clock, end, loop, loopLead, metronome, muted, plan]);

  function readClock() {
    return currentClock.current ? readPlayhead(currentClock.current, performance.now(), end) : beat;
  }

  function readPosition() {
    const position = readClock();
    return loop ? Math.max(loop.startBeat, loopPosition(loop, position)) : position;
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
    if (loop && (beat <= loop.startBeat || beat >= loop.endBeat)) {
      moveTo(loop.startBeat - (countIn ? BEATS_PER_BAR : 0), true);
    } else {
      moveTo(beat >= plan.endBeat ? 0 : beat, true);
    }
  }

  function seek(position: number) {
    if (currentClock.current && !muted && !audio.canSchedulePlayback()) prepareSound();
    const inLoop = loop && (position < loop.startBeat || position >= loop.endBeat) ? loop.startBeat : position;
    moveTo(inLoop, currentClock.current !== null);
  }

  function playFromStart() {
    if (!muted) prepareSound();
    moveTo(0, true);
  }

  function changeTempo(bpm: number) {
    if (currentClock.current) moveTo(readClock(), true, bpm);
    setTempo(bpm);
  }

  function toggleMetronome() {
    setMetronome((enabled) => !enabled);
  }

  function refreshSound(enabled: boolean) {
    if (!currentClock.current) return;
    if (enabled) prepareSound();
    moveTo(readClock(), true);
  }

  const displayBeat = loop ? Math.max(loop.startBeat, loopPosition(loop, beat)) : beat;
  const countRemaining = loop && clock ? Math.max(0, Math.ceil(loop.startBeat - beat)) : 0;
  return {
    beat: displayBeat,
    tempo,
    metronome,
    countIn,
    countRemaining,
    leadMuted,
    chordLevel,
    clickLevel,
    playing: clock !== null,
    playingPins: clock !== null && (!loop || (loopHasPins && !leadMuted && !countRemaining)),
    readPosition,
    togglePlayback,
    playFromStart,
    seek,
    cue: (position: number) => moveTo(position, false),
    stop: () => moveTo(loop?.startBeat ?? 0, false),
    changeTempo,
    toggleMetronome,
    refreshSound,
    toggleCountIn: () => setCountIn((enabled) => !enabled),
    toggleLead: () => setLeadMuted((muted) => !muted),
    setChordLevel,
    setClickLevel,
  };
}

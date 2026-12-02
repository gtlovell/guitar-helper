import type { Page } from "@playwright/test";

type Voice = { frequency: number; start: number; stops: number[] };
type AudioProbe = Window & { voicepathVoices?: Voice[] };

export async function observeAudio(page: Page) {
  await page.addInitScript(() => {
    const voices: Voice[] = [];
    (window as AudioProbe).voicepathVoices = voices;
    const createOscillator = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      const oscillator = createOscillator.call(this);
      const voice = { frequency: 0, start: 0, stops: [] as number[] };
      voices.push(voice);
      const tune = oscillator.frequency.setValueAtTime.bind(oscillator.frequency);
      const start = oscillator.start.bind(oscillator);
      const stop = oscillator.stop.bind(oscillator);
      oscillator.frequency.setValueAtTime = (frequency, time) => {
        voice.frequency = frequency;
        return tune(frequency, time);
      };
      oscillator.start = (when = 0) => { voice.start = when; start(when); };
      oscillator.stop = (when = 0) => { voice.stops.push(when); stop(when); };
      return oscillator;
    };
  });
  return () => page.evaluate(() => (window as AudioProbe).voicepathVoices ?? []);
}

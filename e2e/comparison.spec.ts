import { expect, test, type Page } from "@playwright/test";

type Voice = { frequency: number; start: number; stops: number[] };
type AudioProbe = Window & { comparisonVoices?: Voice[] };

async function observeAudio(page: Page) {
  await page.addInitScript(() => {
    const voices: Voice[] = [];
    (window as AudioProbe).comparisonVoices = voices;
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
}

test("replays all three jazz moves over the same change and cancels a superseded comparison", async ({ page }) => {
  await observeAudio(page);
  await page.goto("/");
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
  const board = page.getByRole("group", { name: "Fret positions" });
  const timeline = page.getByRole("list", { name: "Progression chords" });
  const choices = page.getByRole("list", { name: "Recommended destinations" });
  const compare = (note: string) => choices.getByRole("button", { name: `Compare ${note}`, exact: true });
  const stop = (note: string) => choices.getByRole("button", { name: `Stop ${note}`, exact: true });
  const voices = () => page.evaluate(() => (window as AudioProbe).comparisonVoices ?? []);
  const playhead = page.getByRole("slider", { name: "Playhead" });

  await compare("C4").click();
  await expect(stop("C4")).toBeVisible();
  await expect(board.getByRole("button", { name: /^G string, fret 4, B3.*sounding/ })).toBeVisible();
  await expect(timeline.getByRole("button", { name: /^Cmaj7 Auditioning/ })).toBeVisible();
  await expect(board.getByRole("button", { name: /^G string, fret 5, C4.*sounding/ })).toBeVisible();
  await expect(playhead).toHaveValue("4");
  const landing = (await voices()).slice(0, 10);
  expect(landing).toHaveLength(10);
  expect(Math.round(landing[9].frequency)).toBe(262);
  expect(landing[9].start - landing[8].start).toBeCloseTo(1.2, 5);

  await compare("B3").click();
  await expect(stop("B3")).toBeVisible();
  await expect(compare("C4")).toBeVisible();
  const hold = (await voices()).slice(10, 19);
  expect(hold).toHaveLength(9);
  expect(hold[8].stops[0] - hold[8].start).toBeCloseTo(2.4, 5);

  await compare("G3").click();
  await expect(stop("G3")).toBeVisible();
  await expect(page.getByRole("region", { name: "Voice-leading inspector" })).toContainText("B3 → G3");
  const current = await voices();
  const descent = current.slice(19, 29);
  expect(Math.round(descent[9].frequency)).toBe(196);
  expect(descent[9].start - descent[8].start).toBeCloseTo(1.2, 5);
  for (const replacement of [hold, descent]) {
    expect(replacement.slice(0, 8).map(({ frequency }) => frequency)).toEqual(landing.slice(0, 8).map(({ frequency }) => frequency));
    expect(replacement[4].start - replacement[0].start).toBeCloseTo(1.2, 5);
  }
  expect(current[14].stops.at(-1)).toBeLessThan(current[14].start);
  await stop("G3").click();
  await expect(timeline.getByRole("button", { name: /Auditioning/ })).toHaveCount(0);
  await expect(board.getByRole("button", { name: /sounding/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Play progression" }).click();
  await expect(page.getByRole("button", { name: "Pause progression" })).toBeVisible();
});

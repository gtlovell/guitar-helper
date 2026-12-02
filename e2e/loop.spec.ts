import { expect, test } from "@playwright/test";
import { observeAudio } from "./audio-probe";

test("loops the chosen change and a custom bar range with a count-in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
  await page.getByRole("button", { name: "Mute audio" }).click();
  const timeline = page.getByRole("list", { name: "Progression chords" });
  const current = timeline.locator('[aria-current="step"]');
  const playhead = page.getByRole("slider", { name: "Playhead" });
  await page.getByText("Practice loop", { exact: true }).click();
  await page.getByRole("button", { name: "Loop this change" }).click();
  await expect(timeline.getByRole("button", { name: /In loop/ })).toHaveCount(2);
  await expect(timeline.getByRole("button", { name: /^Dm7/ })).not.toContainText("In loop");
  await page.getByRole("checkbox", { name: "Mute melody" }).check();
  await page.getByRole("slider", { name: "Backing level" }).focus();
  await page.keyboard.press("Home");
  await expect(page.getByRole("slider", { name: "Backing level" })).toHaveValue("0");
  await expect(page.getByRole("slider", { name: "Metronome level" })).toHaveValue("100");

  await page.getByRole("button", { name: "Play loop" }).click();
  await expect(playhead).toHaveAttribute("aria-valuetext", /^Count-in/);
  await page.getByRole("slider", { name: "Tempo" }).focus();
  await page.keyboard.press("End");
  await expect(current).toContainText("Cmaj7");
  await expect(current).toContainText("G7");
  await expect(playhead).toHaveAttribute("aria-valuetext", /^Bar 2/);
  await page.getByRole("button", { name: "Turn loop off" }).click();

  await page.getByRole("textbox", { name: "Chord chart" }).fill("| Dm7 G7 | Cmaj7 | F | Dm7 |");
  const loopControls = page.getByText("Practice loop", { exact: true });
  if (await loopControls.evaluate((element) => !element.closest("details")?.open)) await loopControls.click();
  await page.getByLabel("Last bar").selectOption("2");
  await page.getByRole("button", { name: "Loop bars" }).click();
  await expect(timeline.getByRole("button", { name: /In loop/ })).toHaveCount(3);
  await expect(playhead).toHaveAttribute("max", "7.75");
  await expect(current).toContainText("Dm7");
});

test("keeps the count-in and backing audible with melody muted and mixes clicks separately", async ({ page }) => {
  const voices = await observeAudio(page);
  await page.goto("/");
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
  await page.getByText("Practice loop", { exact: true }).click();
  await page.getByRole("button", { name: "Loop this change" }).click();
  await page.getByRole("checkbox", { name: "Mute melody" }).check();
  await page.getByRole("button", { name: "Metronome", exact: true }).click();
  await page.getByRole("slider", { name: "Tempo" }).press("End");
  const play = page.getByRole("button", { name: "Play loop" });
  const stop = page.getByRole("button", { name: "Stop", exact: true });
  const isClick = ({ frequency }: { frequency: number }) => frequency === 880 || frequency === 1320;

  await play.click();
  await expect.poll(async () => (await voices()).some(({ frequency }) => Math.round(frequency) === 131)).toBe(true);
  const firstPass = await voices();
  expect(firstPass.findIndex((voice) => !isClick(voice))).toBe(4);
  expect(firstPass.some(({ frequency }) => Math.round(frequency) === 262)).toBe(false);
  await stop.click();

  await page.getByRole("checkbox", { name: "One-bar count-in" }).uncheck();
  const backing = page.getByRole("slider", { name: "Backing level" });
  await backing.press("Home");
  const clickStart = (await voices()).length;
  await play.click();
  await expect.poll(async () => (await voices()).length - clickStart).toBeGreaterThanOrEqual(2);
  expect((await voices()).slice(clickStart).every(isClick)).toBe(true);
  await stop.click();

  await backing.press("End");
  await page.getByRole("slider", { name: "Metronome level" }).press("Home");
  const backingStart = (await voices()).length;
  await play.click();
  await expect.poll(async () => (await voices()).length - backingStart).toBeGreaterThanOrEqual(4);
  expect((await voices()).slice(backingStart).some(isClick)).toBe(false);

  await page.getByRole("checkbox", { name: "Mute melody" }).uncheck();
  await expect.poll(async () => (await voices()).slice(backingStart)
    .some(({ frequency }) => Math.round(frequency) === 262)).toBe(true);
});

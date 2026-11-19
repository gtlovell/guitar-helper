import { expect, test, type Page } from "@playwright/test";
import { STARTER_PROGRESSION_STATE } from "../src/lib/music/progression";

async function waitForSession(page: Page) {
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
}

test("restores the last valid chart, fret window, and playback preferences", async ({ page, isMobile }) => {
  await page.goto("/");
  await waitForSession(page);
  const chart = page.getByRole("textbox", { name: "Chord chart" });
  const tempo = page.getByRole("slider", { name: "Tempo" });
  const metronome = page.getByRole("button", { name: "Metronome" });
  await expect(chart).toHaveValue(STARTER_PROGRESSION_STATE.draft);
  const validChart = "| Dm7 G7 | Cmaj7 | F |";
  await chart.fill(validChart);
  await tempo.press("End");
  await metronome.click();
  await page.getByRole("button", { name: "Mute audio" }).click();
  if (isMobile) {
    await page.getByRole("combobox", { name: "Visible frets" }).selectOption("3");
  } else {
    await page.getByRole("combobox", { name: "First fret" }).selectOption("3");
    await page.getByRole("combobox", { name: "Last fret" }).selectOption("12");
  }
  await chart.fill("| Dm7 G7 | H7 |");
  await expect(chart).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("list", { name: "Progression chords" }).getByRole("button")).toHaveCount(4);

  await page.reload();
  await waitForSession(page);
  await expect(chart).toHaveValue(validChart);
  await expect(chart).not.toHaveAttribute("aria-invalid", "true");
  await expect(tempo).toHaveValue("220");
  await expect(metronome).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Unmute audio" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Play progression" })).toBeVisible();
  if (isMobile) {
    await expect(page.getByRole("combobox", { name: "Visible frets" })).toHaveValue("3");
  } else {
    await expect(page.getByRole("combobox", { name: "First fret" })).toHaveValue("3");
    await expect(page.getByRole("combobox", { name: "Last fret" })).toHaveValue("12");
  }
});

test("corrupt storage falls back to a usable starter session", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("voicepath:session", "{invalid"));
  await page.goto("/");
  await waitForSession(page);
  const chart = page.getByRole("textbox", { name: "Chord chart" });
  await expect(chart).toHaveValue(STARTER_PROGRESSION_STATE.draft);
  await chart.fill("| C | G |");
  await expect(page.getByRole("list", { name: "Progression chords" }).getByRole("button")).toHaveCount(2);
});

test("blocked storage still lets a player edit and inspect the chart", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new DOMException("Blocked", "SecurityError"); },
  }));
  await page.goto("/");
  await waitForSession(page);
  const chart = page.getByRole("textbox", { name: "Chord chart" });
  await expect(chart).toHaveValue(STARTER_PROGRESSION_STATE.draft);
  await chart.fill("| G7 | Dm7 |");
  await expect(page.getByRole("region", { name: "Voice-leading inspector" })).toContainText("minor seventh of Dm7");
});

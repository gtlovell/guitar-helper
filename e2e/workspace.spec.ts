import { expect, test, type Locator } from "@playwright/test";
import { PROGRESSION_EXAMPLES } from "../src/lib/music/progression-examples";

test("explores the starter, edits a split bar, and follows muted playback through reload", async ({ page, isMobile }) => {
  function activate(locator: Locator) {
    return isMobile ? locator.tap() : locator.click();
  }

  await page.goto("/");
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
  const chart = page.getByRole("textbox", { name: "Chord chart" });
  const board = page.getByRole("group", { name: "Fret positions" });
  const choices = page.getByRole("list", { name: "Recommended destinations" });
  const inspector = page.getByRole("region", { name: "Voice-leading inspector" });
  const timeline = page.getByRole("list", { name: "Progression chords" });
  const play = page.getByRole("button", { name: "Play progression" });
  const source = board.getByRole("button", { name: /^G string, fret 4, B3.*starting fret/ });
  const landing = board.getByRole("button", { name: /^G string, fret 5, C4.*pathway destination/ });
  await expect(chart).toHaveValue(PROGRESSION_EXAMPLES[0].chart);
  await expect(timeline.getByRole("button", { name: /^G7 Current/ })).toHaveAttribute("aria-current", "step");
  await expect(choices.getByRole("heading")).toHaveText(["C4", "B3", "G3"]);

  if (isMobile) {
    await landing.tap();
  } else {
    await source.focus();
    await source.press("ArrowRight");
    await expect(landing).toBeFocused();
    await expect(landing).toHaveCSS("outline-style", "solid");
    await landing.press("Enter");
  }
  await expect(choices.getByRole("button", { name: /Preferred position for C4/ })).toHaveAttribute("aria-pressed", "true");
  const c4 = choices.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "C4", exact: true }) });
  await activate(c4.getByText(/^Alternate positions/));
  await activate(c4.getByRole("button", { name: /C4 · B string · Fret 1/ }));
  await expect(board.getByRole("button", { name: /^B string, fret 1, C4.*selected pathway destination/ })).toBeVisible();
  await expect(inspector).toContainText("fret 1 on the B string");
  await activate(inspector.getByRole("button", { name: "Play move" }));

  await activate(page.getByRole("button", { name: "Mute audio" }));
  await expect(inspector.getByRole("button", { name: "Play move" })).toBeDisabled();
  const editedChart = "| Dm7 G7 | Cmaj7 | F |";
  await chart.fill(editedChart);
  await expect(timeline.getByRole("button", { name: /^G7 Current/ })).toContainText("Beat 3 · 2 beats");
  await activate(play);
  await chart.fill("| Dm7 G7 | H7 |");
  await expect(chart).toHaveAttribute("aria-invalid", "true");
  await expect(timeline.getByRole("button", { name: /^Cmaj7 Current/ })).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("list", { name: "Current chord tones for Cmaj7" })).toBeVisible();
  await activate(page.getByRole("button", { name: "Stop", exact: true }));
  await expect(timeline.getByRole("button", { name: /^Dm7 Current/ })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
  await expect(chart).toHaveValue(editedChart);
  await expect(page.getByRole("button", { name: "Unmute audio" })).toBeVisible();

  await page.getByRole("combobox", { name: "Load example" }).selectOption(PROGRESSION_EXAMPLES[1].id);
  await expect(chart).toHaveValue(PROGRESSION_EXAMPLES[1].chart);
  await expect(timeline.getByRole("button", { name: /^C Current/ })).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("region", { name: "Selected note" })).toContainText("High E string · Fret 3");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
});

import { expect, test, type Locator } from "@playwright/test";
import { observeAudio } from "./audio-probe";

test("pins an alternate fingering, continues from it, then replaces and removes the pin", async ({ page, isMobile }) => {
  const activate = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  await page.goto("/");
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
  await activate(page.getByRole("button", { name: "Mute audio" }));
  const timeline = page.getByRole("list", { name: "Progression chords" });
  const note = page.getByRole("region", { name: "Selected note" });
  const board = page.getByRole("group", { name: "Fret positions" });
  const inspector = page.getByRole("region", { name: "Voice-leading inspector" });
  const c4 = page.getByRole("list", { name: "Recommended destinations" }).getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: "C4", exact: true }) });

  await activate(note.getByRole("button", { name: "Pin B3 to G7" }));
  await expect(timeline.getByRole("button", { name: /^G7 Current.*Pinned B3/ })).toContainText("G string · Fret 4");
  await expect(board.getByRole("button", { name: /^G string, fret 4, B3.*pinned to G7/ })).toBeVisible();

  await activate(c4.getByText(/^Alternate positions/));
  await activate(c4.getByRole("button", { name: /C4 · B string · Fret 1/ }));
  await activate(inspector.getByRole("button", { name: "Pin C4 to Cmaj7" }));
  await expect(timeline.getByRole("button", { name: /^Cmaj7 Next.*Pinned C4/ })).toContainText("B string · Fret 1");
  await expect(board.getByRole("button", { name: /^B string, fret 1, C4.*pinned to Cmaj7/ })).toBeVisible();

  await activate(inspector.getByRole("button", { name: "Continue from Cmaj7 pin" }));
  await expect(note.getByRole("heading", { name: "Selected note" })).toBeFocused();
  await expect(timeline.getByRole("button", { name: /^Cmaj7 Current.*Pinned C4/ })).toHaveAttribute("aria-current", "step");
  await expect(board.getByRole("button", { name: /^B string, fret 1, C4.*starting fret.*pinned to Cmaj7/ })).toBeVisible();

  await activate(board.getByRole("button", { name: /^G string, fret 5, C4/ }));
  await activate(note.getByRole("button", { name: "Replace Cmaj7 pin with C4" }));
  await expect(timeline.getByRole("button", { name: /^Cmaj7 Current.*Pinned C4/ })).toContainText("G string · Fret 5");
  await activate(note.getByRole("button", { name: "Remove Cmaj7 pin" }));
  await expect(timeline.getByRole("button", { name: /^Cmaj7 Current/ })).not.toContainText("Pinned");
  await expect(timeline.getByRole("button", { name: /^G7 .*Pinned B3/ })).toHaveCount(1);
});

test("reports pins affected by an edit and keeps the valid choices", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
  const chart = page.getByRole("textbox", { name: "Chord chart" });
  const timeline = page.getByRole("list", { name: "Progression chords" });
  await page.getByRole("button", { name: "Pin B3 to G7" }).click();
  await page.getByRole("button", { name: "Pin C4 to Cmaj7" }).click();
  await chart.fill("| Dm7 | G7 | H7 |");
  await expect(chart).toHaveAttribute("aria-invalid", "true");
  await expect(timeline.getByRole("button", { name: /^Cmaj7 Next.*Pinned C4/ })).toBeVisible();

  await chart.fill("| Dm7 | G7 | D |");
  await expect(page.getByRole("status", { name: "Pin changes" })).toContainText("C4 unpinned from Cmaj7 (bar 3, beat 1). The note is outside the replacement chord D.");
  await expect(timeline.getByRole("button", { name: /^G7 Current.*Pinned B3/ })).toBeVisible();
  await expect(timeline.getByRole("button", { name: /^D Next/ })).not.toContainText("Pinned");
  await page.getByRole("button", { name: "Dismiss pin changes" }).click();
  await expect(page.getByRole("status", { name: "Pin changes" })).toHaveCount(0);
});

test("restores a pinned split-bar line, highlights it in playback, and replays a replacement", async ({ page, isMobile }) => {
  const activate = (locator: Locator) => isMobile ? locator.tap() : locator.click();
  const voices = await observeAudio(page);
  await page.goto("/");
  const ready = () => expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
  await ready();
  const chart = page.getByRole("textbox", { name: "Chord chart" });
  const timeline = page.getByRole("list", { name: "Progression chords" });
  const chord = (name: RegExp) => timeline.getByRole("button", { name });
  const board = page.getByRole("group", { name: "Fret positions" });
  const playLine = page.getByRole("button", { name: "Play pinned line" });
  const stop = page.getByRole("button", { name: "Stop", exact: true });
  const frequency = (note: number) => (voice: { frequency: number }) => Math.round(voice.frequency) === note;

  await chart.fill("| Dm7 G7 | Cmaj7 |");
  await activate(chord(/^G7/));
  await activate(board.getByRole("button", { name: /^High E string, fret 2,/ }));
  await activate(page.getByRole("button", { name: /^Pin F[#♯]4 to G7$/ }));
  await activate(chord(/^Cmaj7/));
  await activate(board.getByRole("button", { name: /^B string, fret 1,/ }));
  await activate(page.getByRole("button", { name: "Pin C4 to Cmaj7" }));
  await chart.fill("| Dm7 G7 | H7 |");
  await expect(chart).toHaveAttribute("aria-invalid", "true");
  await page.reload();
  await ready();
  await expect(chart).toHaveValue("| Dm7 G7 | Cmaj7 |");
  await expect(chord(/^G7/)).toContainText("High E string · Fret 2");
  await expect(chord(/^Cmaj7/)).toContainText("B string · Fret 1");

  await activate(playLine);
  await expect(chord(/^Dm7 Current/)).not.toContainText("Playing pin");
  await expect(chord(/^G7 Current/)).toContainText("Playing pin");
  await expect(board.getByRole("button", { name: /^High E string, fret 2,.*sounding.*pinned to G7/ })).toBeVisible();
  await expect(chord(/^Cmaj7 Current/)).toContainText("Playing pin C4");
  await expect(board.getByRole("button", { name: /^B string, fret 1, C4.*sounding.*pinned to Cmaj7/ })).toBeVisible();
  const firstPlayback = await voices();
  expect(firstPlayback.findIndex(frequency(370))).toBe(8);
  expect(firstPlayback[8].start - firstPlayback[0].start).toBeCloseTo(1.2, 1);
  await activate(stop);

  await activate(chord(/^G7/));
  await activate(board.getByRole("button", { name: /^High E string, fret 4,/ }));
  await activate(page.getByRole("button", { name: /^Replace G7 pin with G[#♯]4$/ }));
  const replacementStart = (await voices()).length;
  await activate(playLine);
  await expect(chord(/^G7 Current/)).toContainText(/Playing pin G[#♯]4/);
  const replacement = (await voices()).slice(replacementStart);
  expect(replacement.some(frequency(415))).toBe(true);
  expect(replacement.some(frequency(370))).toBe(false);
});

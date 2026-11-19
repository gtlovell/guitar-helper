import { expect, test, type Locator } from "@playwright/test";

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

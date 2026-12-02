import { expect, test } from "@playwright/test";

test("reranks the jazz change while keeping a selected alternate fingering", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("main")).toHaveAttribute("aria-busy", "false");
  const preference = page.getByRole("combobox", { name: "Ranking preference" });
  const choices = page.getByRole("list", { name: "Recommended destinations" });
  const first = choices.getByRole("heading").first();
  await expect(preference).toHaveValue("balanced");
  await expect(first).toHaveText("C4");
  const landing = choices.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "C4", exact: true }) });
  await landing.getByText(/^Alternate positions/).click();
  const alternate = landing.getByRole("button", { name: "C4 · B string · Fret 1", exact: true });
  await alternate.click();

  await preference.selectOption("Smooth");
  await expect(first).toHaveText("B3");
  await expect(alternate).toHaveAttribute("aria-pressed", "true");
  await preference.selectOption("Harmonic color");
  await expect(preference).toHaveAccessibleDescription("Favors thirds, sevenths, and dominant resolutions.");
  await expect(alternate).toHaveAttribute("aria-pressed", "true");
  await preference.selectOption("Balanced");
  await expect(first).toHaveText("C4");
});

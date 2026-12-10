import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

// Read with fs rather than a JSON import: tsconfig lacks resolveJsonModule (AUDIT F5).
const editionIndex: Record<string, unknown[]> = JSON.parse(
  readFileSync(new URL("../../src/data/keyed_songs_metadata.json", import.meta.url), "utf8"),
);

test("each edition index lists all of its songs", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));

  for (const edition of ["2", "3", "4", "5", "6"]) {
    await test.step(`edition ${edition}`, async () => {
      const expected = editionIndex[edition].length;

      await page.goto(`/index/${edition}`);
      await expect(
        page.getByRole("heading", { level: 1, name: new RegExp(`Edition ${edition}\\b`) }),
      ).toBeVisible();

      // One link per song, each pointing at that edition's PDFs.
      await expect(page.locator(`a[href^="/jrb-${edition}-ed/"]`)).toHaveCount(expected);
    });
  }

  expect(errors).toEqual([]);
});

test("an unknown URL shows the app's not-found page", async ({ page }) => {
  await page.goto("/this-page-does-not-exist");
  await expect(page.getByText(/not found/i)).toBeVisible();
  await expect(page.getByRole("link", { name: /home/i }).first()).toBeVisible();
});

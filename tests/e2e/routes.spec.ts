import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { results } from "./helpers";

const songs: { found: { edition_found: number }[] }[] = JSON.parse(
  readFileSync(new URL("../../src/data/songs_metadata.json", import.meta.url), "utf8"),
);

test("each edition filter lists all of its songs", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));

  for (const edition of [2, 3, 4, 5, 6]) {
    await test.step(`edition ${edition}`, async () => {
      const expected = songs.filter((s) => s.found.some((f) => f.edition_found === edition)).length;
      await page.goto(`/?ed=${edition}`);
      await expect(results(page)).toHaveCount(expected);
    });
  }

  expect(errors).toEqual([]);
});

test("an unknown URL shows the app's not-found page", async ({ page }) => {
  await page.goto("/this-page-does-not-exist");
  await expect(page.getByRole("heading", { name: "This page isn't in the book." })).toBeVisible();
  await page.getByRole("link", { name: "Back to search" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("How it works loads", async ({ page }) => {
  await page.goto("/how-it-works");
  await expect(page.getByRole("heading", { level: 1, name: "How it works" })).toBeVisible();
});

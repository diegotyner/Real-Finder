import { test, expect } from "@playwright/test";
import { openSong } from "./helpers";

test("songs added from search and from an edition index persist in the setlist across reloads", async ({
  page,
}) => {
  // Add from the search modal.
  await openSong(page, "all blues", "All Blues");
  await page.getByRole("button", { name: /add/i }).first().click();

  // Add from the edition index (heart button in the song's row).
  await page.goto("/index/6");
  await page
    .getByRole("row", { name: /Afro Blue/ })
    .getByRole("button")
    .click();

  await page.goto("/SetList/Personal");
  const allBlues = page.getByRole("listitem").filter({ hasText: "All Blues" });
  const afroBlue = page.getByRole("listitem").filter({ hasText: "Afro Blue" });
  await expect(allBlues).toBeVisible();
  await expect(afroBlue).toBeVisible();

  await page.reload();
  await expect(allBlues).toBeVisible();
  await expect(afroBlue).toBeVisible();
});

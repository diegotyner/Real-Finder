import { test, expect } from "@playwright/test";
import { search, openSong, results, searchBox, servesPdf, tuneHeading } from "./helpers";

test("home loads with no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));

  await page.goto("/");
  await expect(searchBox(page)).toBeVisible();
  await page.waitForLoadState("networkidle");

  expect(errors).toEqual([]);
});

test("no query shows the whole index", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("1,624 tunes, A to Z")).toBeVisible();
  await expect(results(page)).toHaveCount(1624);
});

test("search returns songs from several editions", async ({ page }) => {
  await search(page, "blue");

  // Each of these songs is in exactly one edition (checked against songs_metadata.json).
  await expect(results(page).filter({ hasText: "Basin Street Blues" })).toHaveCount(1); // ed. 2 only
  await expect(results(page).filter({ hasText: "Blue Daniel" })).toHaveCount(1); // ed. 3 only
  await expect(results(page).filter({ hasText: "The Blue Room" })).toHaveCount(1); // ed. 6 only, stored as "Blue Room, The"
});

test("exact title matches come first; close spellings fill in", async ({ page }) => {
  await search(page, "autumn leaves");
  await expect(results(page).first()).toContainText("Autumn Leaves");

  await searchBox(page).fill("blue bosa");
  await expect(results(page).filter({ hasText: "Blue Bossa" })).toHaveCount(1);
});

test("the edition filter narrows the list, from a column heading or the URL", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("group", { name: "Filter by edition", exact: true }).getByRole("button", { name: "2nd edition only" }).click();
  await expect(page).toHaveURL(/\?ed=2$/);
  await expect(page.getByText(/^\d+ tunes in the 2nd edition$/)).toBeVisible();

  // The old per-edition pages redirect to the filter.
  await page.goto("/index/6");
  await expect(page).toHaveURL(/\?ed=6$/);
  await expect(page.getByText(/^\d+ tunes in the 6th edition$/)).toBeVisible();
});

test("opening a result shows its details and every edition it's in; clicking it again unpins it", async ({ page }) => {
  await openSong(page, "all blues", "All Blues");
  const panel = page.getByRole("complementary", { name: "Tune details" });
  await expect(panel.getByText("Miles Davis")).toBeVisible();
  await expect(panel.getByRole("img", { name: "Key signature, G major" })).toBeVisible();

  // All Blues is in ed. 5 (p.13) and ed. 6 (p.18): one PDF link each.
  const hrefs = await panel.getByRole("link", { name: "open PDF" }).evaluateAll((els) => els.map((el) => el.getAttribute("href")));
  expect(hrefs).toEqual([expect.stringContaining("/jrb-5-ed/13/"), expect.stringContaining("/jrb-6-ed/18/")]);

  await results(page).filter({ hasText: "All Blues" }).first().getByRole("button").click();
  await page.mouse.move(0, 0);
  await expect(page).not.toHaveURL(/tune=/);
});

test("on a phone, a tune opens in a bottom sheet that Escape closes", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await openSong(page, "all blues", "All Blues");
  await expect(page.getByRole("dialog", { name: "All Blues" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tuneHeading(page, "All Blues")).toBeHidden();
});

test("a known-good open PDF link serves the PDF", async ({ page, request }) => {
  await openSong(page, "all blues", "All Blues");

  const hrefs = await page.getByRole("link", { name: "open PDF" }).evaluateAll((els) => els.map((el) => el.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) {
    expect(await servesPdf(request, href), href).toBe(true);
  }
});

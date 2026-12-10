import { test, expect } from "@playwright/test";
import { search, openSong, modalHeading, servesPdf } from "./helpers";

test("home loads with no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(err.message));

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForLoadState("networkidle");

  expect(errors).toEqual([]);
});

test("search returns songs from several editions", async ({ page }) => {
  await search(page, "blue");

  // Each of these songs is in exactly one edition (checked against songs_metadata.json).
  await expect(page.getByText("Basin Street Blues").first()).toBeVisible(); // ed. 2 only
  await expect(page.getByText("Blue Daniel").first()).toBeVisible(); // ed. 3 only
  await expect(page.getByText("Blue Room, The").first()).toBeVisible(); // ed. 6 only
});

test("opening a result shows its details and every edition it's in; close button dismisses it", async ({
  page,
}) => {
  await openSong(page, "all blues", "All Blues");

  await expect(page.getByRole("heading", { name: "All Blues" })).toBeVisible();
  await expect(page.getByText("Miles Davis")).toBeVisible();

  // All Blues is in ed. 5 (p.13) and ed. 6 (p.18): one PDF link each.
  const pdfLinks = page.getByRole("link", { name: /view pdf/i });
  await expect(pdfLinks).toHaveCount(2);
  const hrefs = await pdfLinks.evaluateAll((els) =>
    els.map((el) => el.getAttribute("href")),
  );
  expect(hrefs).toEqual(
    expect.arrayContaining([
      expect.stringContaining("/jrb-5-ed/13/"),
      expect.stringContaining("/jrb-6-ed/18/"),
    ]),
  );

  // Today the close button's only accessible name is "×" (AUDIT F7).
  await page.getByRole("button", { name: /^(×|close)$/i }).click();
  await expect(modalHeading(page)).toBeHidden();
});

test("a known-good View PDF link serves the PDF", async ({ page, request }) => {
  await openSong(page, "all blues", "All Blues");

  const hrefs = await page
    .getByRole("link", { name: /view pdf/i })
    .evaluateAll((els) => els.map((el) => el.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThan(0);

  for (const href of hrefs) {
    expect(await servesPdf(request, href), href).toBe(true);
  }
});

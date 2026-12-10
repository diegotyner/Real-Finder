/**
 * Known bugs from docs/AUDIT.md. Each test asserts the CORRECT behavior and is
 * marked test.fail(), so it passes while the bug exists. When a bug is fixed,
 * Playwright reports "expected to fail, but passed": remove the marker then.
 */
import { test, expect } from "@playwright/test";
import { openSong, modalHeading, servesPdf } from "./helpers";

test("F1: a song added from the edition index opens its PDF from the setlist", async ({
  page,
  request,
}) => {
  test.fail(); // AUDIT F1: setlist stores the canonical title, not the scanned filename title

  // Be-Bop (ed. 2 p.21): canonical title "Be-Bop", file BE_BOP.pdf.
  await page.goto("/index/2");
  await page.getByRole("row", { name: /Be-bop/i }).getByRole("button").click();

  await page.goto("/SetList/Personal");
  const href = await page
    .getByRole("listitem")
    .filter({ hasText: /Be-bop/i })
    .getByRole("link", { name: /view pdf/i })
    .getAttribute("href");

  expect(await servesPdf(request, href!), href!).toBe(true);
});

test("F2: every location of a song in search links to an existing PDF", async ({
  page,
  request,
}) => {
  test.fail(); // AUDIT F2: data says HAVE_YOU_MET_MISS_JONES?.pdf, file is HAVE_YOU_MET_MISS_JONES.pdf

  await openSong(page, "miss jones", "Have You Met Miss Jones?");
  const hrefs = await page
    .getByRole("link", { name: /view pdf/i })
    .evaluateAll((els) => els.map((el) => el.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThan(0);

  for (const href of hrefs) {
    expect(await servesPdf(request, href), href).toBe(true);
  }
});

test("F7: Escape closes the song modal", async ({ page }) => {
  test.fail(); // AUDIT F7: modal has no Escape handling (not a <dialog>)

  await openSong(page, "all blues", "All Blues");
  await page.keyboard.press("Escape");
  await expect(modalHeading(page)).toBeHidden({ timeout: 2_000 });
});

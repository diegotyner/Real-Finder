/**
 * Known bugs from docs/AUDIT.md. Each test asserts the CORRECT behavior; open bugs are marked test.fail(),
 * so they pass while the bug exists. When a bug is fixed, Playwright reports "expected to fail, but passed":
 * remove the marker then.
 */
import { test, expect } from "@playwright/test";
import { openSong, servesPdf } from "./helpers";

test("F1: a set list entry saved by the old edition index opens its PDF", async ({ page, request }) => {
  // Fixed in the redesign: entries resolve by edition + page, and links are built from the scanned title.
  // Be-Bop (ed. 2 p.21): the old index saved the canonical title "be-bop"; the file is BE_BOP.pdf.
  await page.goto("/SetList");
  await page.evaluate(() => localStorage.setItem("jrb_setlist", JSON.stringify(["be-bop|2|21"])));
  await page.reload();
  const href = await page.getByRole("link", { name: "Be-Bop" }).getAttribute("href");
  expect(await servesPdf(request, href!), href!).toBe(true);
});

test("F2: every location of a song in search links to an existing PDF", async ({ page, request }) => {
  test.fail(); // AUDIT F2: data says HAVE_YOU_MET_MISS_JONES?.pdf, file is HAVE_YOU_MET_MISS_JONES.pdf

  await openSong(page, "miss jones", "Have You Met Miss Jones?");
  const hrefs = await page.getByRole("link", { name: "open PDF" }).evaluateAll((els) => els.map((el) => el.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const href of hrefs) {
    expect(await servesPdf(request, href), href).toBe(true);
  }
});

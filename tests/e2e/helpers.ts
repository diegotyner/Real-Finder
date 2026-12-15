import { expect, type Page, type APIRequestContext } from "@playwright/test";

export const searchBox = (page: Page) => page.getByRole("searchbox", { name: "Search titles" });

/** The result list (rehearsal-letter dividers are presentational, so listitems are tunes only). */
export const results = (page: Page) => page.getByRole("list", { name: "Tunes" }).getByRole("listitem");

export async function search(page: Page, query: string) {
  await page.goto("/");
  await searchBox(page).fill(query);
}

/** The tune panel (desktop side panel, or the bottom sheet on phones) is identified by its level-2 title heading. */
export const tuneHeading = (page: Page, title: string) => page.getByRole("heading", { level: 2, name: title, exact: true });

/** Search for `query`, click the result titled `title`, and wait for its details. */
export async function openSong(page: Page, query: string, title: string) {
  await search(page, query);
  await results(page).filter({ hasText: title }).first().getByRole("button").click();
  await expect(tuneHeading(page, title)).toBeVisible();
}

/**
 * True if `href` serves an actual PDF. The dev server answers unknown paths with
 * 200 + the app's HTML shell, so status alone isn't enough.
 */
export async function servesPdf(request: APIRequestContext, href: string) {
  const res = await request.get(href);
  return res.status() === 200 && (res.headers()["content-type"] ?? "").includes("application/pdf");
}

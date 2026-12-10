import { expect, type Page, type APIRequestContext } from "@playwright/test";

/** The search input. Today it's an unlabeled <input type="text"> (AUDIT F7). Also accepts type="search". */
export const searchBox = (page: Page) =>
  page.getByRole("searchbox").or(page.getByRole("textbox")).first();

export async function search(page: Page, query: string) {
  await page.goto("/");
  await searchBox(page).fill(query);
}

/** The song details modal is identified by its "Locations Found" heading. */
export const modalHeading = (page: Page) =>
  page.getByRole("heading", { name: /locations found/i });

/** Search for `query`, click the first result labelled `title`, and wait for the modal. */
export async function openSong(page: Page, query: string, title: string) {
  await search(page, query);
  await page.getByText(title).first().click();
  await expect(modalHeading(page)).toBeVisible();
}

/**
 * True if `href` serves an actual PDF. The dev server answers unknown paths with
 * 200 + the app's HTML shell, so status alone isn't enough.
 */
export async function servesPdf(request: APIRequestContext, href: string) {
  const res = await request.get(href);
  return (
    res.status() === 200 &&
    (res.headers()["content-type"] ?? "").includes("application/pdf")
  );
}

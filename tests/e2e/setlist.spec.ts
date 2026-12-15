import { test, expect } from "@playwright/test";
import { openSong } from "./helpers";

test("tunes added from the panel persist in the set list across reloads", async ({ page }) => {
  await openSong(page, "all blues", "All Blues");
  await page.getByRole("button", { name: "add to set" }).first().click();
  await expect(page.getByRole("button", { name: "on set list" })).toHaveCount(1);

  await openSong(page, "afro blue", "Afro Blue");
  await page.getByRole("button", { name: "add to set" }).first().click();

  await page.goto("/SetList");
  const allBlues = page.getByRole("listitem").filter({ hasText: "All Blues" });
  const afroBlue = page.getByRole("listitem").filter({ hasText: "Afro Blue" });
  await expect(allBlues).toBeVisible();
  await expect(afroBlue).toBeVisible();

  await page.reload();
  await expect(allBlues).toBeVisible();
  await expect(afroBlue).toBeVisible();
});

test("removing crosses a tune out in place, and put back restores it", async ({ page }) => {
  await openSong(page, "all blues", "All Blues");
  await page.getByRole("button", { name: "add to set" }).first().click();
  await page.goto("/SetList");

  await page.getByRole("button", { name: "Remove All Blues from set list" }).click();
  await expect(page.getByText("0 tunes, 1 crossed out.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "put back" }).click();
  await expect(page.getByText(/^1 tune\./)).toBeVisible();

  await page.getByRole("button", { name: "Remove All Blues from set list" }).click();
  await page.reload();
  await expect(page.getByText("Nothing saved yet.")).toBeVisible();
});

test("the starter standards copy into your list, and a copied link opens read-only", async ({ page }) => {
  await page.goto("/SetList/Example");
  await expect(page.getByRole("heading", { level: 1, name: "Starter standards" })).toBeVisible();
  await page.getByRole("button", { name: "Copy it to my set list" }).click();
  await expect(page).toHaveURL(/\/SetList$/);
  await expect(page.getByText("Added 48 tunes.")).toBeVisible();

  await page.goto("/SetList/Shared?list=5-13.6-277");
  await expect(page.getByRole("heading", { level: 1, name: "Shared set list" })).toBeVisible();
  await expect(page.getByRole("link", { name: "All Blues" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Misty" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Remove/ })).toHaveCount(0);
});

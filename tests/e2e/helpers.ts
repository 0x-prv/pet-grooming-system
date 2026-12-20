import { expect, type Page } from "@playwright/test";

export const PASSWORD = "password123";

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.fill("input[name=email]", email);
  await page.fill("input[name=password]", password);
  await page.click("button[type=submit]");
  await expect(page).toHaveURL(/\/dashboard/);
}

/** Natatanging pangalan para hindi magbanggaan ang data ng bawat test run */
export const unique = (prefix: string) => `${prefix} ${Date.now().toString(36).slice(-5)}`;

export const column = (page: Page, status: string) => page.locator(`section[aria-labelledby="col-${status}"]`);

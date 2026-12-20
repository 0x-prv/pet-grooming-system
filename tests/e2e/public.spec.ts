import { expect, test } from "@playwright/test";
import { login, unique } from "./helpers";

test("homepage: may presyo at security headers", async ({ page }) => {
  const res = await page.goto("/");
  expect(res?.status()).toBe(200);
  const h = res!.headers();
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-powered-by"]).toBeUndefined();
  await expect(page.getByText("Full Groom").first()).toBeVisible();
});

test("404 page", async ({ page }) => {
  const res = await page.goto("/wala-ito");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("link", { name: /home/i }).first()).toBeVisible();
});

test("online booking → pending → in-approve ng shop", async ({ page, browser }) => {
  const pet = unique("Pogi");
  await page.goto("/book");
  await page.locator("label", { hasText: "Full Groom" }).first().click();
  await page.locator('button[aria-label$="may bakante"]').first().click();
  const slot = page.locator("[role=radiogroup] [role=radio]").first();
  await slot.click();
  await page.fill("input[name=name]", "Test Online");
  await page.fill("input[name=phone]", "0917 555 1234");
  await page.fill("input[name=petName]", pet);
  await page.click("button[type=submit]");
  await expect(page).toHaveURL(/\/book\/done\//, { timeout: 15_000 });

  // Shop: makikita sa pending at ma-a-approve
  const staff = await browser.newPage();
  await login(staff, "reception@shop.com");
  await staff.goto("/appointments");
  await staff.locator("#pending li a", { hasText: pet }).click();
  await staff.click('button:has-text("I-approve")');
  await expect(staff).toHaveURL(/saved=approved/);
  await staff.close();
});

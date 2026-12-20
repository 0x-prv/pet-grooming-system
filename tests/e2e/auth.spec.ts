import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("protektado ang staff pages", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  const api = await page.request.get("/api/customers/search?q=Maria");
  expect(api.status()).toBe(401);
});

test("maling password, tapos hinaharang pagkatapos ng 5 subok", async ({ page }) => {
  await page.goto("/login");
  const email = `wala-${Date.now()}@shop.com`;
  for (let i = 0; i < 5; i++) {
    await page.fill("input[name=email]", email);
    await page.fill("input[name=password]", "mali-mali");
    await page.click("button[type=submit]");
    await expect(page.getByText("Mali ang email o password.")).toBeVisible();
  }
  await page.fill("input[name=password]", "mali-ulit");
  await page.click("button[type=submit]");
  await expect(page.getByText(/Masyadong maraming subok/)).toBeVisible();
});

test("groomer: hindi makapasok sa admin pages", async ({ page }) => {
  await login(page, "mark@shop.com");
  for (const path of ["/staff", "/settings", "/reports"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/dashboard/);
  }
  const csv = await page.request.get("/api/reports/payments");
  expect([401, 403]).toContain(csv.status());
});

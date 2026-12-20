import { expect, test } from "@playwright/test";
import { login, unique } from "./helpers";

test("gumawa ng staff, mag-login siya, tapos i-disable", async ({ page, browser }) => {
  const name = unique("Ana");
  const email = `${name.replace(/\s/g, "").toLowerCase()}@shop.com`;
  await login(page, "admin@shop.com");
  await page.goto("/staff/new");
  await page.fill("input[name=name]", name);
  await page.fill("input[name=email]", email);
  await page.locator("label", { hasText: "Groomer" }).first().click();
  await page.fill("input[name=password]", "simula12345");
  await page.click("button:has-text('Gawin ang account')");
  await expect(page).toHaveURL(/saved=created/);
  const staffUrl = page.url().split("?")[0];

  const ana = await browser.newPage();
  await login(ana, email, "simula12345");

  await page.goto(staffUrl);
  await page.click("button:has-text('I-disable')");
  await page.click("button:has-text('Oo, i-disable')");
  await expect(page).toHaveURL(/saved=disabled/);

  // Na-logout agad si Ana
  await ana.goto("/dashboard");
  await expect(ana).toHaveURL(/\/login/);
  await ana.close();
});

test("settings: na-sa-save at naibabalik", async ({ page }) => {
  await login(page, "admin@shop.com");
  await page.goto("/settings");
  const tagline = page.locator("input[name=tagline]");
  const original = await tagline.inputValue();
  await tagline.fill("Tagline mula sa test");
  await page.click("button:has-text('I-save ang settings')");
  await expect(page).toHaveURL(/saved=1/);
  await page.goto("/");
  await expect(page.getByText("Tagline mula sa test")).toBeVisible();

  await page.goto("/settings");
  await page.locator("input[name=tagline]").fill(original);
  await page.click("button:has-text('I-save ang settings')");
  await expect(page).toHaveURL(/saved=1/);
});
